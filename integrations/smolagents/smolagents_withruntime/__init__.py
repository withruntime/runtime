"""Runtime Cloud sandboxes as a smolagents code executor.

``RuntimeExecutor`` runs the Python a ``CodeAgent`` writes in a Runtime Cloud
sandbox, isolated with its own kernel, memory and disk, through the sandbox's
stateful interpreter: variables, imports and files persist between steps, as
in E2B's or Modal's executor::

    from smolagents import CodeAgent, InferenceClientModel
    from smolagents_withruntime import RuntimeExecutor

    with CodeAgent(tools=[], model=InferenceClientModel(), executor=RuntimeExecutor()) as agent:
        agent.run("What is the 20th Fibonacci number?")
    # leaving the block (or agent.cleanup()) deletes the sandbox

The sandbox the executor made is deleted by ``cleanup()``, which smolagents
calls from ``agent.cleanup()`` and at the end of a ``with`` block; else when
the executor is garbage collected or the interpreter exits; else ten minutes
after its process stops renewing it, so one whose process dies leaves nothing
behind. The package also registers ``runtime`` in the ``smolagents.executors``
entry point group, so a smolagents release that loads executors from it
accepts ``executor_type="runtime"``. The key comes from RUNTIME_API_KEY or the
machine's ``npx withruntime login``.
"""
from __future__ import annotations

import base64
import json
import weakref
from io import BytesIO
from typing import Any

from smolagents.local_python_executor import CodeOutput
from smolagents.monitoring import AgentLogger, LogLevel
from smolagents.remote_executors import RemotePythonExecutor
from smolagents.utils import AgentError
from withruntime import Sandbox

from withruntime.adapters import Lease, create_fields, delete, logger

__all__ = ["RuntimeExecutor"]
__version__ = "0.2.5"

# The richest representation first, as smolagents' E2B executor reads a result.
_DATA_TYPES = ("json", "html", "markdown", "latex", "svg", "text")
_MOST_SECONDS = 50
"""The longest one code step may run: the API's ``run_code`` interrupts a cell past 50 seconds, its state kept."""


def _end(sandbox: Any, lease: Lease | None) -> None:
    """The executor's sandbox deleted: from ``cleanup()``, garbage collection or the interpreter's exit."""
    if lease is not None:
        lease.end()
    try:
        delete(sandbox)
    except Exception as error:  # noqa: BLE001 - a finalizer must not raise; the lease deletes it anyway
        logger.warning("Runtime: could not delete sandbox %s: %s", sandbox.id, error)


class RuntimeExecutor(RemotePythonExecutor):
    """Run a CodeAgent's code in a Runtime Cloud sandbox.

    Args:
        additional_imports: Python packages to install in the sandbox first.
        logger: The agent's logger; a default one is made when it is omitted.
        allow_pickle: As for every smolagents remote executor: whether values
            that JSON cannot carry may travel as pickles. Leave it False unless
            you trust the sandbox's output.
        sandbox: An existing ``withruntime.Sandbox`` to run in. The caller keeps
            it; ``cleanup()`` leaves it as it is.
        timeout_seconds: How long one code step may run, at most 50 (the
            sandbox interpreter's limit); 50 by default.
        **create: Sandbox fields for a new sandbox, such as ``image``,
            ``vcpu``, ``memory_gb``, ``network`` or ``labels``. The executor
            owns that sandbox and ``cleanup()`` deletes it.
    """

    def __init__(
        self,
        additional_imports: list[str] | None = None,
        logger: AgentLogger | None = None,
        allow_pickle: bool = False,
        *,
        sandbox: Sandbox | None = None,
        timeout_seconds: float = _MOST_SECONDS,
        **create: Any,
    ):
        super().__init__(list(additional_imports or []), logger or AgentLogger(level=LogLevel.INFO), allow_pickle)
        self.timeout_seconds = max(1, min(int(timeout_seconds), _MOST_SECONDS))
        self._owns_sandbox = sandbox is None
        self._finalizer: weakref.finalize | None = None
        if sandbox is None:
            fields, renew = create_fields(create, "smolagents")
            sandbox = Sandbox.create(**fields)
            self._finalizer = weakref.finalize(self, _end, sandbox, Lease(sandbox) if renew else None)
        self.sandbox = sandbox
        try:
            self.installed_packages = self.install_packages(self.additional_imports)
        except BaseException:
            self.cleanup()
            raise
        self.logger.log(f"Runtime sandbox {self.sandbox.id} is running", level=LogLevel.INFO)

    def run_code_raise_errors(self, code: str) -> CodeOutput:
        execution = self.sandbox.run_code(code, language="python", timeout_seconds=self.timeout_seconds)
        logs = (execution.stdout or "") + (execution.stderr or "")
        error = execution.error
        if error is not None:
            if error.name == self.FINAL_ANSWER_EXCEPTION:
                answer = self._deserialize_final_answer(error.value or "", self.allow_pickle)
                return CodeOutput(output=answer, logs=logs, is_final_answer=True)
            raise AgentError(
                f"{logs}\nExecuting code yielded an error:\n{error.name}\n{error.value}\n{error.traceback or ''}",
                self.logger,
            )
        if execution.status != "ok":
            raise AgentError(f"{logs}\nExecuting code did not finish: {execution.status}", self.logger)
        return CodeOutput(output=_output(execution.results or []), logs=logs, is_final_answer=False)

    def install_packages(self, additional_imports: list[str]) -> list[str]:
        """Installs into the interpreter's own Python, which a shell's
        ``pip`` may not be."""
        if additional_imports:
            code = (
                "import subprocess, sys\n"
                f"_r = subprocess.run([sys.executable, '-m', 'pip', 'install', '--quiet', *{list(additional_imports)!r}],"
                " capture_output=True, text=True)\n"
                "print(_r.stdout[-2000:], _r.stderr[-2000:])\n"
                "if _r.returncode: raise RuntimeError(f'pip install exited with {_r.returncode}')\n"
                # pip installs into the user site, which a running interpreter
                # leaves off sys.path when the folder did not exist at its start.
                "import importlib, site\n"
                "site.addsitedir(site.getusersitepackages())\n"
                "importlib.invalidate_caches()"
            )
            self.logger.log(self.run_code_raise_errors(code).logs)
        return list(additional_imports)

    def cleanup(self) -> None:
        """Deletes the sandbox this executor created; one passed in is left as it is."""
        self.__dict__.pop("sandbox", None)
        finalizer, self._finalizer = self._finalizer, None
        if finalizer is not None and finalizer.alive:
            self.logger.log("Deleting the Runtime sandbox...", level=LogLevel.INFO)
            finalizer()

    def delete(self) -> None:
        self.cleanup()


def _output(results: list[Any]) -> Any:
    """The main result, as E2B's executor returns it; else the last image a
    cell displayed, such as a matplotlib figure; else None."""
    main = next((r for r in results if r.main), None)
    images = [r for r in results if r.png or r.jpeg]
    chosen = main or (images[-1] if images else None)
    if chosen is None:
        return None
    for image in (chosen.png, chosen.jpeg):
        if image:
            import PIL.Image

            return PIL.Image.open(BytesIO(base64.b64decode(image)))
    for kind in _DATA_TYPES:
        value = getattr(chosen, kind)
        if value is not None:
            return json.loads(value) if kind == "json" else value
    return None
