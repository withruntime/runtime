"""End to end, against the real API: RuntimeCodeExecutor and RuntimeToolset in
ADK's own Runner, driven by a scripted model (a BaseLlm), so no model is called.

    RUNTIME_API_KEY=... python scripts/e2e.py

1. An agent with code_executor=RuntimeCodeExecutor(): the model answers with a
   Python block, ADK runs it in the sandbox and feeds the output back.
2. An agent with tools=[RuntimeToolset()]: the model calls runtime_exec.
3. The same, but the model fails after its tool call: the run raises.
4. A child process runs an executor and exits without closing it.
Each makes its own sandbox; afterwards none of them is left, running or
paused, and each reads as deleted."""

import asyncio
import os
import subprocess
import sys
import uuid
from collections.abc import AsyncGenerator

from google.adk.agents import Agent
from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_request import LlmRequest
from google.adk.models.llm_response import LlmResponse
from google.adk.runners import InMemoryRunner
from google.genai import types
from withruntime import AsyncRuntime, NotFoundError

from google_adk_withruntime import RuntimeCodeExecutor, RuntimeToolset

CHILD = """
import sys
from google_adk_withruntime import RuntimeCodeExecutor
from google.adk.code_executors.code_execution_utils import CodeExecutionInput
executor = RuntimeCodeExecutor(create={"labels": {"e2e": sys.argv[1]}})
print(executor.sandbox.id, flush=True)
result = executor.execute_code(None, CodeExecutionInput(code="print(6 * 7)"))
assert result.stdout == "42\\n", result
"""


class Scripted(BaseLlm):
    """Replies with each part in `script` in turn, then echoes what came back; `fail` raises after the script."""

    script: list
    fail: bool = False

    async def generate_content_async(
        self, llm_request: LlmRequest, stream: bool = False
    ) -> AsyncGenerator[LlmResponse, None]:
        turns = sum(1 for c in llm_request.contents if c.role == "model")
        if turns < len(self.script):
            part = self.script[turns]
        elif self.fail:
            raise ValueError("the model failed")
        else:
            last = llm_request.contents[-1]
            part = types.Part(
                text="DONE "
                + " | ".join(str(p.text or p.function_response or p.code_execution_result) for p in last.parts)
            )
        yield LlmResponse(content=types.Content(role="model", parts=[part]))


async def ask(agent: Agent, made: list, owner) -> str:
    runner = InMemoryRunner(agent=agent, app_name="e2e")
    session = await runner.session_service.create_session(app_name="e2e", user_id="u")
    text = []
    try:
        async for event in runner.run_async(
            user_id="u", session_id=session.id, new_message=types.Content(role="user", parts=[types.Part(text="go")])
        ):
            for part in event.content.parts if event.content else []:
                text.append(str(part.text or part.code_execution_result or part.function_response or ""))
    finally:
        # The sandbox the run made, read before the close deletes it (`_sandbox`: the executor's `sandbox` makes one).
        if owner._sandbox is not None:
            made.append(owner._sandbox.id)
        await runner.close()
    return "\n".join(text)


async def main() -> int:
    if not os.environ.get("RUNTIME_API_KEY"):
        sys.exit("Set RUNTIME_API_KEY to a Runtime key (a test key).")
    run = uuid.uuid4().hex[:8]
    create = {"labels": {"e2e": run}}
    failures, made = [], []

    executor = RuntimeCodeExecutor(create=create, timeout_seconds=60)
    code = "import platform, sys\nprint('kernel', platform.release(), 'python', sys.version_info[:2])"
    analyst = Agent(
        name="analyst",
        model=Scripted(model="scripted", script=[types.Part(text=f"```python\n{code}\n```")]),
        code_executor=executor,
    )
    try:
        out = await ask(analyst, made, executor)
    finally:
        executor.close()
    ok = "kernel" in out and "python (3," in out
    print(f"{'ok ' if ok else 'FAIL'} code executor: ADK ran the model's block in the sandbox", flush=True)
    if not ok:
        failures.append(out[:500])

    call = types.Part(function_call=types.FunctionCall(name="runtime_exec", args={"command": "uname -sr && id -un"}))
    toolset = RuntimeToolset(create=create)
    coder = Agent(name="coder", model=Scripted(model="scripted", script=[call]), tools=[toolset])
    out = await ask(coder, made, toolset)
    ok = "Linux" in out and "exit_code" in out
    print(f"{'ok ' if ok else 'FAIL'} toolset: runtime_exec ran through ADK's function calling", flush=True)
    if not ok:
        failures.append(out[:500])

    toolset = RuntimeToolset(create=create)
    failing = Agent(name="failing", model=Scripted(model="scripted", script=[call], fail=True), tools=[toolset])
    try:
        await ask(failing, made, toolset)
        failures.append("the failing run did not fail")
    except ValueError:
        print("ok  toolset: the model failed after its tool call, and the run raised", flush=True)

    child = subprocess.run([sys.executable, "-c", CHILD, run], capture_output=True, text=True, timeout=120)
    if child.returncode == 0:
        made.append(child.stdout.split()[0])
        print("ok  a process that ran an executor exited without closing it", flush=True)
    else:
        failures.append(f"child: {child.stderr[-500:]}")

    async with AsyncRuntime() as runtime:
        left = [s.id for s in (await runtime.sandboxes.list(label=[f"e2e:{run}"])).items]
        print(f"{'ok ' if len(set(made)) == 4 else 'FAIL'} four sandboxes were made: {made}")
        print(f"{'ok ' if not left else 'FAIL'} none is left running or paused: {left}")
        if len(set(made)) != 4 or left:
            failures.append("sandboxes")
        for i in made:
            try:
                state = (await runtime.sandboxes.get(i)).state
            except NotFoundError:
                state = "deleted"
            print(f"{'ok ' if state == 'deleted' else 'FAIL'} {i}: {state}")
            if state != "deleted":
                failures.append(f"{i} {state}")
    print("All checks passed." if not failures else f"Failed: {failures}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
