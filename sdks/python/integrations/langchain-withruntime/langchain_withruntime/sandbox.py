"""A Runtime sandbox as a LangChain Deep Agents backend.

``RuntimeSandbox`` implements Deep Agents' ``BaseSandbox``: the agent's ``execute``, ``ls``, ``read_file``,
``write_file``, ``edit_file``, ``glob`` and ``grep`` tools all run in one Runtime sandbox, a ``withruntime.Sandbox``
the application made. It never deletes that sandbox: whoever made it does (``with Sandbox.create() as sbx:`` deletes it
when the block ends; ``RuntimeProvider`` deletes the ones it made).
"""

from __future__ import annotations

import posixpath
from typing import Any

from deepagents.backends.protocol import ExecuteResponse, FileDownloadResponse, FileUploadResponse
from deepagents.backends.sandbox import BaseSandbox
from withruntime import ForbiddenError, RuntimeApiError

DEFAULT_TIMEOUT_SECONDS = 1800


class RuntimeSandbox(BaseSandbox):
    """Deep Agents' sandbox backend on a Runtime ``Sandbox`` the application created.

    ``timeout_seconds`` is the default for a command that names none. Output is
    returned whole by default: Deep Agents moves a long result out of the
    model's context itself, and ``read_file``, ``ls``, ``glob`` and ``grep``
    parse the output of the commands they run, so a cut would break them.
    ``max_output_chars`` keeps only the end of a longer output and flags it as
    truncated, for every command, those included.
    """

    def __init__(self, sandbox: Any, *, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS,
                 max_output_chars: int | None = None) -> None:
        self.sandbox = sandbox
        self.timeout_seconds = timeout_seconds
        self.max_output_chars = max_output_chars

    @property
    def id(self) -> str:
        return self.sandbox.id

    def execute(self, command: str, *, timeout: int | None = None) -> ExecuteResponse:
        seconds = self.timeout_seconds if timeout is None or timeout <= 0 else timeout
        result = self.sandbox.exec(command, timeout_seconds=seconds)
        output = (result.stdout or "") + (result.stderr or "")
        if result.state == "timed_out":
            output += f"\n[Runtime: the command ran past {seconds} seconds and was stopped]"
        limit = self.max_output_chars
        truncated = bool(result.stdout_truncated or result.stderr_truncated) or (limit is not None and len(output) > limit)
        if limit is not None and len(output) > limit:
            output = output[-limit:]
        return ExecuteResponse(output=output, exit_code=result.exit_code, truncated=truncated)

    def upload_files(self, files: list[tuple[str, bytes]]) -> list[FileUploadResponse]:
        return [self._upload(path, content) for path, content in files]

    def download_files(self, paths: list[str]) -> list[FileDownloadResponse]:
        return [self._download(path) for path in paths]

    def _upload(self, path: str, content: bytes) -> FileUploadResponse:
        if not path.startswith("/") or posixpath.normpath(path) != path:
            return FileUploadResponse(path=path, error="invalid_path")
        try:
            self.sandbox.files.write(path, content)
        except RuntimeApiError as error:
            return FileUploadResponse(path=path, error=_error(error))
        return FileUploadResponse(path=path)

    def _download(self, path: str) -> FileDownloadResponse:
        if not path.startswith("/") or posixpath.normpath(path) != path:
            return FileDownloadResponse(path=path, error="invalid_path")
        try:
            return FileDownloadResponse(path=path, content=self.sandbox.files.read(path))
        except RuntimeApiError as error:
            return FileDownloadResponse(path=path, error=_error(error))


def _error(error: RuntimeApiError) -> str:
    """Deep Agents' word for a Files API refusal, by the reason the API gives; with none for it, the API's own words."""
    reason = (error.details or {}).get("reason")
    if reason == "file_not_found":
        return "file_not_found"
    if reason == "is_a_directory":
        return "is_directory"
    if reason == "permission_denied" or isinstance(error, ForbiddenError):
        return "permission_denied"
    return str(error)


__all__ = ["RuntimeSandbox"]
