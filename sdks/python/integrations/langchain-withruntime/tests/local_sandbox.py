"""A stand-in for a Runtime sandbox that runs on this machine, for offline tests.

It keeps the two surfaces ``RuntimeSandbox`` uses, in withruntime 1.x's shapes:

- ``exec``: a string runs under ``bash -c`` and a list runs without a shell, as
  the API does. A command past its timeout comes back in state ``timed_out``
  with no exit code, as the API returns it.
- ``files``: read and write any path, as the Files API does. ``/workspace``
  is kept in a temporary directory, so an argument of a list command that
  names a path under it is mapped to the same directory; any other path is
  this machine's own.

Commands run on the host, not in a sandbox, so the tests prove the backend's
protocol and the shell and Python it sends, not the sandbox image.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from types import SimpleNamespace
from typing import Any

from withruntime import ForbiddenError, InvalidRequestError, NotFoundError

WORKSPACE = "/workspace"


def _refused(kind: type, status: int, reason: str, message: str) -> Exception:
    return kind(status, "refused", message, "req_local", None, details={"reason": reason})


class LocalFiles:
    def __init__(self, root: Path) -> None:
        self.root = root

    def host(self, path: str) -> Path:
        if path == WORKSPACE or path.startswith(WORKSPACE + "/"):
            return self.root / path[len(WORKSPACE) + 1 :]
        return Path(path)

    def read(self, path: str) -> bytes:
        target = self.host(path)
        if any(p.is_file() for p in target.parents):
            raise _refused(InvalidRequestError, 400, "not_a_directory", f"a part of {path} is not a directory")
        if target.is_dir():
            raise _refused(InvalidRequestError, 400, "is_a_directory", f"{path} is a directory")
        if not target.exists():
            raise _refused(NotFoundError, 404, "file_not_found", f"no such file: {path}")
        try:
            return target.read_bytes()
        except PermissionError:
            raise _refused(ForbiddenError, 403, "permission_denied", f"{path}: permission denied") from None

    def write(self, path: str, data: str | bytes, **_: Any) -> dict[str, Any]:
        target = self.host(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        payload = data.encode() if isinstance(data, str) else bytes(data)
        target.write_bytes(payload)
        return {"path": path, "size": len(payload)}


class LocalSandbox:
    """What ``RuntimeSandbox`` needs of a ``withruntime.Sandbox``, on this machine."""

    def __init__(self, sandbox_id: str = "sbx-local") -> None:
        self.id = sandbox_id
        self._dir = tempfile.mkdtemp(prefix="runtime-local-sandbox-")
        self.files = LocalFiles(Path(self._dir) / "workspace")
        self.files.root.mkdir()
        self.commands: list[Any] = []

    def exec(self, command: str | list[str], *, timeout_seconds: float | None = None, **_: Any) -> SimpleNamespace:
        self.commands.append(command)
        if isinstance(command, str):
            argv = ["bash", "-c", command]
        else:
            argv = [str(self.files.host(a)) if a.startswith(WORKSPACE + "/") else a for a in command]
        try:
            done = subprocess.run(argv, capture_output=True, timeout=timeout_seconds, check=False)  # noqa: S603
        except subprocess.TimeoutExpired as expired:
            return SimpleNamespace(
                state="timed_out",
                exit_code=None,
                stdout=(expired.stdout or b"").decode(errors="replace"),
                stderr=(expired.stderr or b"").decode(errors="replace"),
                stdout_truncated=False,
                stderr_truncated=False,
            )
        return SimpleNamespace(
            state="exited",
            exit_code=done.returncode,
            stdout=done.stdout.decode(errors="replace"),
            stderr=done.stderr.decode(errors="replace"),
            stdout_truncated=False,
            stderr_truncated=False,
        )

    def close(self) -> None:
        shutil.rmtree(self._dir, ignore_errors=True)


def scratch_root() -> str:
    """A directory outside ``/workspace`` for tests, made fresh."""
    return tempfile.mkdtemp(prefix="runtime-sandbox-ops-") + os.sep
