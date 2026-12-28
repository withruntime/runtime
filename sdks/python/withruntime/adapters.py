"""What a Runtime adapter does with a sandbox it makes: its create fields, a lease that deletes it when the process
that made it dies, its delete when the framework's run ends, and the four tools a model calls in it.

The one home every framework adapter (pydantic-ai, google-adk, smolagents, langchain-withruntime) imports, where each
once held a copy of its own. A sandbox an adapter made is deleted, never stopped: on Runtime a stopped sandbox is
paused, and a paused one keeps its disk, billed, until someone deletes it.
"""
# No `from __future__ import annotations`: frameworks build each tool's argument schema from its annotations.
import asyncio
import logging
import posixpath
import threading
from typing import Any, Callable, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, urlsplit

from withruntime import NotFoundError, RuntimeApiError

WORKSPACE = "/workspace"
DEFAULT_TIMEOUT_SECONDS = 300
DEFAULT_MAX_OUTPUT_CHARS = 20_000
LEASE_SECONDS = 600
"""A sandbox an adapter made is deleted this long after the last renewal: renewed every ``RENEW_SECONDS`` while the
process that made it holds it, so one whose process dies is gone within ten minutes."""
RENEW_SECONDS = 120
DELETE_WAIT_SECONDS = 30
GB_PER_GIB = 1.073741824
"""Runtime's GB is 10^9 bytes; docker's and Harbor's are 2^30, so a task is given what it asked for in theirs."""
MEMORY_GB_PER_VCPU = 8
"""The most memory a sandbox may have for each of its vCPUs."""
IMAGE_SECONDS = 7 * 24 * 3600

logger = logging.getLogger("withruntime.adapters")


def create_fields(create: Optional[Dict[str, Any]], created_by: str) -> Tuple[Dict[str, Any], bool]:
    """``sandboxes.create``'s fields for a sandbox the adapter makes, and whether the adapter keeps its lease ahead.

    The caller's fields, a ``created_by`` label, and a ``delete_after_seconds`` lease of ``LEASE_SECONDS``, kept
    ahead while the process lives. A life the caller sets (``delete_after_seconds``, or 0.x's ``timeout_seconds``) is
    theirs and is never renewed. 0.x's ``memory_mib`` is read as ``memory_gb``; its ``on_lease_end`` and ``region``
    say nothing on 1.x and are dropped.
    """
    fields = dict(create or {})
    old_lease = fields.pop("timeout_seconds", None)
    fields.pop("on_lease_end", None)
    fields.pop("region", None)
    if "memory_mib" in fields:
        fields["memory_gb"] = fields.pop("memory_mib") * 1048576 / 1e9
    if old_lease is not None:
        fields.setdefault("delete_after_seconds", int(old_lease))
    renew = "delete_after_seconds" not in fields
    if renew:
        fields["delete_after_seconds"] = LEASE_SECONDS
    fields["labels"] = {"created_by": created_by, **(fields.get("labels") or {})}
    return fields, renew


class Lease:
    """Keeps a sandbox's ``delete_after_seconds`` ``LEASE_SECONDS`` ahead from a daemon thread until ``end()``."""

    def __init__(self, sandbox: Any) -> None:
        self._done = threading.Event()
        self._thread = threading.Thread(target=self._run, args=(sandbox,), daemon=True, name=f"runtime-lease-{sandbox.id}")
        self._thread.start()

    def _run(self, sandbox: Any) -> None:
        while not self._done.wait(RENEW_SECONDS):
            try:
                sandbox.update(delete_after_seconds=LEASE_SECONDS)
            except NotFoundError:
                return
            except Exception as error:  # noqa: BLE001 - the next renewal tries again
                logger.warning("Runtime: could not renew sandbox %s's lease: %s", sandbox.id, error)

    def end(self) -> None:
        self._done.set()


class AsyncLease:
    """``Lease`` for an ``AsyncSandbox``: a task on the running loop, until ``end()`` or the loop's end."""

    def __init__(self, sandbox: Any) -> None:
        self._task = asyncio.get_running_loop().create_task(self._run(sandbox))

    @staticmethod
    async def _run(sandbox: Any) -> None:
        while True:
            await asyncio.sleep(RENEW_SECONDS)
            try:
                await sandbox.update(delete_after_seconds=LEASE_SECONDS)
            except NotFoundError:
                return
            except Exception as error:  # noqa: BLE001 - the next renewal tries again
                logger.warning("Runtime: could not renew sandbox %s's lease: %s", sandbox.id, error)

    def end(self) -> None:
        self._task.cancel()


def delete(sandbox: Any) -> None:
    """Deletes a sandbox; one already gone is fine."""
    try:
        sandbox.delete()
    except NotFoundError:
        pass


async def adelete(sandbox: Any) -> None:
    """Deletes an ``AsyncSandbox``, waiting at most ``DELETE_WAIT_SECONDS``. The delete runs in a task of its own, so
    a cancel of the run that is ending (Ctrl-C, a timeout) never cuts it short."""

    async def run() -> None:
        try:
            await sandbox.delete()
        except NotFoundError:
            pass

    task = asyncio.ensure_future(run())
    try:
        await asyncio.wait_for(asyncio.shield(task), DELETE_WAIT_SECONDS)
    except asyncio.TimeoutError:
        logger.warning("Runtime: sandbox %s's delete did not answer in %s s; its lease deletes it", sandbox.id, DELETE_WAIT_SECONDS)


async def kept_image(
    runtime: Any, name: str, created_by: str, again: bool = False, pack: Optional[Callable[[], bytes]] = None, **pulled: Any
) -> str:
    """The id of the image kept under ``name``, else of one made now and kept a week: of the Dockerfile's folder
    ``pack`` packs, or as ``pulled`` says (``images.create``'s own fields). ``runtime`` is an ``AsyncRuntime``."""
    image = None
    if not again:
        try:
            image = await runtime.images.get(name)
        except NotFoundError:
            pass
    if image is None or image.state in ("failed", "deleted"):
        packed = await asyncio.to_thread(pack) if pack else None
        source = {**pulled, "context": "upload"} if pack else pulled
        image = await runtime.images.create(name=name, delete_after_seconds=IMAGE_SECONDS, labels={"created_by": created_by}, **source)
        if pack:
            to = urlsplit(image.upload_to)
            await runtime.builds.write(to.path.split("/")[3], packed, path=parse_qs(to.query)["path"][0])
    while image.state == "making":
        image = await runtime.images.get(image.id, wait=50, if_state="making")
    if image.state != "ready":
        raise RuntimeError(f"The image was not made: {image.error}")
    return image.id


EXEC_DOC = """Run a shell command (bash) in the sandbox and return its exit code, stdout and stderr.

Args:
    command: The command line, run under `bash -lc`, for example `pytest -q` or `pip install requests`.
    cwd: Directory to run in. Relative paths are under /workspace, the default.
    timeout_seconds: Seconds before the command is stopped and reported as timed out.
"""
READ_DOC = """Read a text file from the sandbox.

Args:
    path: The file's path. Relative paths are under /workspace.
"""
WRITE_DOC = """Create or replace a text file in the sandbox, making parent directories.

Args:
    path: The file's path. Relative paths are under /workspace.
    content: The file's full new content.
"""
LIST_DOC = """List a directory in the sandbox: each entry's path, type and size.

Args:
    path: The directory. Relative paths are under /workspace, the default.
    depth: How many levels below it to include; 1 lists only its children.
"""


def _clip(text: Optional[str], limit: int) -> str:
    text = text or ""
    if len(text) <= limit:
        return text
    return f"[{len(text) - limit} earlier characters omitted]\n" + text[-limit:]


def sandbox_tools(
    sandbox: Any,
    *,
    root: str = WORKSPACE,
    timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS,
    max_output_chars: int = DEFAULT_MAX_OUTPUT_CHARS,
) -> List[Callable[..., Any]]:
    """``runtime_exec``, ``runtime_read_file``, ``runtime_write_file`` and ``runtime_list_files`` as coroutines bound
    to an ``AsyncSandbox``. Relative paths are under ``root``; output is cut to ``max_output_chars``, keeping its end."""
    base = posixpath.normpath(root)
    default_timeout = timeout_seconds

    def at(value: Optional[str]) -> str:
        return posixpath.normpath(posixpath.join(base, value or "."))

    async def runtime_exec(command: str, cwd: Optional[str] = None, timeout_seconds: Optional[int] = None) -> Dict[str, Any]:
        result = await sandbox.exec(command, cwd=at(cwd), timeout_seconds=timeout_seconds or default_timeout)
        return {
            "exit_code": result.exit_code,
            "stdout": _clip(result.stdout, max_output_chars),
            "stderr": _clip(result.stderr, max_output_chars),
            "timed_out": result.state == "timed_out",
        }

    async def runtime_read_file(path: str) -> str:
        target = at(path)
        try:
            return _clip((await sandbox.files.read(target)).decode("utf-8", "replace"), max_output_chars)
        except NotFoundError:
            return f"No such file: {target}"
        except RuntimeApiError as error:
            return f"Could not read {target}: {error}"

    async def runtime_write_file(path: str, content: str) -> str:
        target = at(path)
        try:
            await sandbox.files.write(target, content)
        except RuntimeApiError as error:
            return f"Could not write {target}: {error}"
        return f"Wrote {len(content.encode())} bytes to {target}"

    async def runtime_list_files(path: str = ".", depth: int = 1) -> List[Dict[str, Any]]:
        levels = str(max(1, min(int(depth), 10)))
        find = 'find "$1" -mindepth 1 -maxdepth "$2" -printf "%y\\t%s\\t%p\\n" | sort -k3 | head -n 1000'
        result = await sandbox.exec(["sh", "-c", find, "sh", at(path), levels])
        if result.exit_code != 0 and not result.stdout:
            return [{"error": (result.stderr or "").strip() or f"find exited with {result.exit_code}"}]
        kinds = {"f": "file", "d": "directory", "l": "symlink"}
        entries: List[Dict[str, Any]] = []
        for line in (result.stdout or "").splitlines():
            kind, size, found = ([*line.split("\t", 2), "", ""])[:3]
            entries.append({"path": found, "type": kinds.get(kind, "other"), "size": int(size) if size.isdigit() else 0})
        return entries

    tools =[runtime_exec, runtime_read_file, runtime_write_file, runtime_list_files]
    for tool, doc in zip(tools, [EXEC_DOC, READ_DOC, WRITE_DOC, LIST_DOC]):
        tool.__doc__ = doc
    return tools
