"""End to end, against the real API: RuntimeToolset in Pydantic AI's own agent
loop, driven by a scripted model (FunctionModel), so no model is called.

    RUNTIME_API_KEY=... python scripts/e2e.py

Four runs of one agent, each in its own sandbox: two that finish (write a file,
run it, read it back, list the folder), one whose model fails after a tool
call, and one cancelled while its model is thinking. During each run the model
reads which sandbox the run made; after them all, none of those sandboxes is
left, running or paused, and each reads as deleted. RUNTIME_API_URL points it
elsewhere. Not part of the tests."""

import asyncio
import os
import sys
import uuid

from pydantic_ai import Agent
from pydantic_ai.messages import ModelResponse, TextPart, ToolCallPart, ToolReturnPart
from pydantic_ai.models.function import FunctionModel
from withruntime import AsyncRuntime, NotFoundError

from pydantic_ai_withruntime import RuntimeToolset

STEPS = [
    ("runtime_write_file", {"path": "hello.py", "content": "import sys\nprint('hello from', sys.version_info[:2])\n"}),
    ("runtime_exec", {"command": "python3 hello.py"}),
    ("runtime_read_file", {"path": "hello.py"}),
    ("runtime_list_files", {"path": "."}),
]


async def main() -> int:
    if not os.environ.get("RUNTIME_API_KEY"):
        sys.exit("Set RUNTIME_API_KEY to a Runtime key (a test key).")
    run = uuid.uuid4().hex[:8]
    seen: list[set[str]] = []
    failures = []
    async with AsyncRuntime() as runtime:

        async def made_now() -> set[str]:
            page = await runtime.sandboxes.list(label=[f"e2e:{run}"])
            return {s.id for s in page.items}

        def model(mode: str) -> FunctionModel:
            async def respond(messages, info):
                step = sum(1 for m in messages if isinstance(m, ModelResponse))
                if step == 1:
                    seen.append(await made_now())
                    if mode == "fail":
                        raise ValueError("the model failed")
                    if mode == "cancel":
                        await asyncio.sleep(3600)
                steps = STEPS if mode == "finish" else STEPS[1:2]
                if step < len(steps):
                    name, args = steps[step]
                    return ModelResponse(parts=[ToolCallPart(name, args, tool_call_id=f"c{step}")])
                returns = [p.content for m in messages for p in getattr(m, "parts", []) if isinstance(p, ToolReturnPart)]
                return ModelResponse(parts=[TextPart(repr(returns))])

            return FunctionModel(respond)

        toolset = RuntimeToolset(create={"labels": {"e2e": run}})
        for attempt in (1, 2):
            text = (await Agent(model("finish"), toolsets=[toolset]).run("go")).output
            ok = "hello from (3," in text and "hello.py" in text and "'exit_code': 0" in text
            print(f"{'ok ' if ok else 'FAIL'} run {attempt}: write, exec, read, list", flush=True)
            if not ok:
                failures.append(text[:500])

        try:
            await Agent(model("fail"), toolsets=[toolset]).run("go")
            failures.append("the failing run did not fail")
        except ValueError:
            print("ok  run 3: the model failed after a tool call, and the run raised", flush=True)

        task = asyncio.create_task(Agent(model("cancel"), toolsets=[toolset]).run("go"))
        while len(seen) < 4:
            await asyncio.sleep(0.2)
        task.cancel()
        try:
            await task
            failures.append("the cancelled run finished")
        except asyncio.CancelledError:
            print("ok  run 4: cancelled while the model was thinking", flush=True)

        ids = [next(iter(s)) if len(s) == 1 else s for s in seen]
        ok = all(isinstance(i, str) for i in ids) and len(set(ids)) == 4
        print(f"{'ok ' if ok else 'FAIL'} each run had its own one sandbox while it ran: {ids}", flush=True)
        if not ok:
            failures.append("sandboxes during the runs")
        left = await made_now()
        print(f"{'ok ' if not left else 'FAIL'} after the runs, none is left running or paused: {sorted(left)}")
        if left:
            failures.append("sandboxes left")
        for i in ids:
            if isinstance(i, str):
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
