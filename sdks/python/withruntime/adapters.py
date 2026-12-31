"""Shared code of the framework adapters (pydantic-ai, google-adk, smolagents, langchain-withruntime): creates a sandbox,
renews its expiry while the process runs, deletes it when the framework's run ends, and defines the four tools a model
can call.

Adapters delete their sandboxes instead of stopping them, because a stopped sandbox is only paused and its disk is
billed until it is deleted.
"""
import asyncio
import base64
import hashlib
import logging
import posixpath
import tarfile
import threading
from io import BytesIO
from pathlib import Path
from typing import Any, Awaitable, Callable, Dict, Iterable, List, Optional, Set, Tuple
from urllib.parse import parse_qs, urlsplit

from withruntime import ImageFile, NotFoundError, RuntimeApiError
from withruntime.generated._runtime import no_undo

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
MEMORY_GB_PER_MAX_VCPU = 4
"""The same for a sandbox on ``cpu="max"``."""
DISK_GB_PER_MEMORY_GB = 8
"""The most disk a sandbox may have for each GB of its memory."""
IMAGE_SECONDS = 7 * 24 * 3600
AT_ONCE = ("runningVcpu", "runningMemoryGib")
"""The limits on what an account runs at once: one of its sandboxes ending makes room for the next."""
INLINE_FILES, INLINE_BYTES = 256, 1 << 20
"""The most files, and bytes of them, an image's create takes in the call itself."""
BUILDER = {"vcpu": 4, "memory_gb": 16, "disk_gb": 120}
"""The sandbox that builds a task's services. One started from its disk has as large a one."""
UNPACKED = """python3 - <<'X'
import json, os, subprocess
path = "/etc/docker/daemon.json"
said = json.load(open(path)) if os.path.exists(path) else {}
its = ["/var/lib/docker/containers", "/var/lib/docker/volumes", "/var/lib/docker/image", "/var/lib/containerd/io.containerd.content.v1.content/blobs/sha256"]
held = [p for p in its if os.path.isdir(p) and set(os.listdir(p)) - {"metadata.db", "backingFsBlockDev"}]
if "features" not in said and not held:
    said["features"] = {"containerd-snapshotter": False}
    with open(path + ".new", "w") as f: json.dump(said, f, indent=2)
    os.replace(path + ".new", path)
    subprocess.run(["systemctl", "try-restart", "docker"], check=False)
X"""
"""Docker's classic store, which holds a layer once, for a Docker that holds nothing yet: its other packs each layer as it is built and keeps
both. One build of PyTorch took 145 s and 14 GB of disk against 381 s and 32 GB (4 vCPUs, 28 December 2026)."""
_ours: Set[str] = set()
_waiting: List["asyncio.Future[None]"] = []
_making: Dict[str, "asyncio.Task[str]"] = {}

logger = logging.getLogger("withruntime.adapters")


def create_fields(create: Optional[Dict[str, Any]], created_by: str) -> Tuple[Dict[str, Any], bool]:
    """The ``sandboxes.create`` fields for a sandbox created by an adapter, and whether the adapter renews its
    expiry."""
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
    """Keeps a sandbox alive while this process runs: a daemon thread keeps moving ``delete_after_seconds``
    ``LEASE_SECONDS`` ahead, until ``end()``."""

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
    """``Lease`` for an ``AsyncSandbox``. Runs as a task in the current event loop, until ``end()`` or the loop ends."""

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


def _next() -> None:
    """Lets one waiting create ask again: it lets the next do so once it has its answer."""
    for freed in _waiting:
        if not freed.done():
            freed.get_loop().call_soon_threadsafe(lambda: freed.done() or freed.set_result(None))
            return


async def acreate(runtime: Any, **fields: Any) -> Any:
    """Calls ``sandboxes.create``. If the account is at its concurrency limit and this process holds some of the
    sandboxes, waits for one of them to end, so tasks in a large run don't fail because of the limit."""
    woken = False
    try:
        while True:
            freed = asyncio.get_running_loop().create_future()
            _waiting.append(freed)
            try:
                sandbox = await runtime.sandboxes.create(**fields)
                _ours.add(sandbox.id)
                return sandbox
            except RuntimeApiError as error:
                if not _ours or (getattr(error, "details", None) or {}).get("limit") not in AT_ONCE:
                    raise
                await freed
            finally:
                _waiting.remove(freed)
                woken = woken or freed.done()
    finally:
        if woken:
            _next()


def delete(sandbox: Any) -> None:
    """Deletes a sandbox. Does nothing if it is already gone."""
    try:
        with no_undo():
            sandbox.delete()
    except NotFoundError:
        pass


async def adelete(sandbox: Any) -> None:
    """Deletes an ``AsyncSandbox``, waiting at most ``DELETE_WAIT_SECONDS``. The delete runs in its own task, so
    canceling the run (Ctrl-C, a timeout) doesn't interrupt it."""

    async def run() -> None:
        try:
            with no_undo():
                await sandbox.delete()
        except NotFoundError:
            pass
        _ours.discard(sandbox.id)
        _next()

    task = asyncio.ensure_future(run())
    try:
        await asyncio.wait_for(asyncio.shield(task), DELETE_WAIT_SECONDS)
    except asyncio.TimeoutError:
        logger.warning("Runtime: deleting sandbox %s took longer than %s s; it will be deleted when its lease ends", sandbox.id, DELETE_WAIT_SECONDS)


async def kept_image(
    runtime: Any, name: str, created_by: str, again: bool = False, pack: Optional[Callable[[], bytes]] = None, **pulled: Any
) -> str:
    """Returns the ID of the image called ``name``. If there is none, builds it from the folder that ``pack`` packs, or
    creates it with the ``images.create`` fields in ``pulled``, and keeps it for a week. ``runtime`` is an
    ``AsyncRuntime``."""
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


def folder_held(folder: Path) -> bytes:
    """A hash of ``folder`` that identifies its build: each file's path, size, contents and executable bit."""
    held = hashlib.sha256()
    for file in sorted(f for f in folder.rglob("*") if f.is_file()):
        held.update(f"{file.relative_to(folder)} {file.stat().st_mode & 0o111} {file.stat().st_size}\n".encode() + file.read_bytes())
    return held.digest()


def _of(path: Path) -> Path:
    """What to read for ``path``: where Hugging Face's cache keeps a file it downloaded, or ``path`` itself. No other link
    is followed: one a dataset brings may lead to a key on this computer."""
    if path.is_symlink():
        kept = path.resolve()
        if kept.parent.name == "blobs" and kept.parent.parent / "snapshots" in path.parent.resolve().parents:
            return kept
    return path


def packed(paths: Dict[str, Any], bare: Iterable[str] = ()) -> bytes:
    """Creates a .tar.gz of files and folders. Each entry is a ``Path`` or the file's bytes. Folders in ``bare`` are
    added empty."""
    out = BytesIO()
    with tarfile.open(fileobj=out, mode="w:gz", compresslevel=1) as tar:
        for name, what in paths.items():
            if isinstance(what, bytes):
                entry = tarfile.TarInfo(name)
                entry.size, entry.mode = len(what), 0o644
                tar.addfile(entry, BytesIO(what))
            elif what.is_dir():
                root = what.resolve()
                for path in [root, *sorted(root.rglob("*"))]:
                    under = path.relative_to(root)
                    if not any(under.is_relative_to(empty) and under != Path(empty) for empty in bare):
                        tar.add(_of(path), arcname=f"{name}/{under.as_posix()}" if under.name else name, recursive=False)
            else:
                tar.add(_of(what), arcname=name)
    return out.getvalue()


def unpacked(archive: bytes, folder: Path) -> None:
    """Extracts a .tar.gz from a sandbox into ``folder``. Entries that would write outside the folder are skipped."""
    folder.mkdir(parents=True, exist_ok=True)
    with tarfile.open(fileobj=BytesIO(archive), mode="r:gz") as tar:
        for member in tar:
            try:
                tar.extract(member, folder, filter="data")
            except tarfile.FilterError:
                pass


def built_from(folder: Path, dockerfile: Optional[Path] = None) -> Dict[str, Any]:
    """The source of a Dockerfile build for ``kept_image``: the folder's files in the request itself if they fit,
    otherwise the uploaded folder."""
    dockerfile = dockerfile or folder / "Dockerfile"
    held = sorted(folder.rglob("*"))
    files = [f for f in held if f.is_file() and f != folder / "Dockerfile"]
    whole = not any(_of(f).is_symlink() or f.name.endswith(".dockerignore") or f.is_dir() and not any(f.iterdir()) for f in held)
    if not whole or len(files) > INLINE_FILES or sum(f.stat().st_size for f in files) > INLINE_BYTES:
        given: Dict[str, Any] = {".": folder}
        if dockerfile != folder / "Dockerfile":
            given["./Dockerfile"] = dockerfile.read_bytes()
        return {"pack": lambda: packed(given)}
    inline = [
        ImageFile(path=f.relative_to(folder).as_posix(), content=base64.b64encode(f.read_bytes()).decode(), encoding="base64", mode=f.stat().st_mode & 0o777)
        for f in files
    ]
    return {"dockerfile": dockerfile.read_text(encoding="utf-8"), **({"files": inline} if inline else {})}


async def once(name: str, make: Callable[[], Awaitable[str]]) -> str:
    """Creates the image ``name`` once, even when many tasks start at the same time and need it."""
    making = _making.get(name)
    lost = making is not None and not making.done() and making.get_loop() is not asyncio.get_running_loop()
    if making is None or lost or making.done() and (making.cancelled() or making.exception()):
        making = _making[name] = asyncio.ensure_future(make())
    return await asyncio.shield(making)


async def kept_disk(
    runtime: Any, name: str, created_by: str, build: Callable[[Any], Awaitable[None]], again: bool = False, pull_secret: Optional[str] = None
) -> str:
    """Returns the ID of the image called ``name``. If there is none, creates it from a sandbox in which Docker built
    and pulled what a task's services need, and keeps it for a week. Each task's sandbox starts from it. A registry
    login limited to the label ``<created_by>-builder`` is only available in that sandbox, not in the ones that run
    tasks."""
    if not again:
        try:
            return (await runtime.images.get(name)).id
        except NotFoundError:
            pass
    login = {"secrets": [pull_secret]} if pull_secret else {}
    fields, _ = create_fields({"user": "root", **BUILDER, **login}, f"{created_by}-builder")
    sandbox = await acreate(runtime, **fields)
    lease = AsyncLease(sandbox)
    try:
        await must(sandbox, f"{UNPACKED}\nsudo enable-docker")
        await build(sandbox)
        await must(sandbox, "docker builder prune -af && systemctl stop docker.socket docker containerd && sync")
        return (await sandbox.snapshot(image=name, delete_after_seconds=IMAGE_SECONDS, labels={"created_by": created_by})).id
    finally:
        lease.end()
        await adelete(sandbox)


async def must(sandbox: Any, command: str, seconds: Optional[float] = 600, env: Optional[Dict[str, str]] = None) -> str:
    """Runs ``command`` as root in ``sandbox`` and returns its output. Raises an error with the end of the output if it
    fails. The error includes the command but not ``env``, so pass secrets in ``env``."""
    ran = await sandbox.exec(["bash", "-c", command], user="root", timeout_seconds=seconds, env=env)
    del env
    if ran.exit_code:
        raise RuntimeError(f"{command[:200]} ended {ran.exit_code}: {(ran.stderr or ran.stdout or '')[-4000:]}")
    return ran.stdout or ""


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
    """Returns the tools ``runtime_exec``, ``runtime_read_file``, ``runtime_write_file`` and ``runtime_list_files`` as
    coroutines for an ``AsyncSandbox``. Relative paths start at ``root``. Output longer than ``max_output_chars`` is
    cut from the start."""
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
