"""End to end against the real API: a Deep Agent works in Runtime sandboxes.

    RUNTIME_API_KEY=... python scripts/e2e.py

`create_deep_agent` runs with a scripted model, so no model is paid for. The
model calls each of the agent's sandbox tools in turn: `write_file`,
`edit_file`, `read_file`, `execute`, `ls`, `glob` and `grep`. The script checks
what every tool returned and then reads the file back through the backend
itself. It does this twice in each sandbox: under /workspace and under /tmp, both
through the Files API.

Three sandboxes, one after the other: the first made by the application with
`Sandbox.create` and wrapped in `RuntimeSandbox`, which leaves it running until
the application's `with` block deletes it; the second and third made by
`RuntimeProvider` inside Deep Agents Code's own session (`create_sandbox`), one
run to its end and one that fails inside. Afterwards none is listed, running or
paused, and each reads as deleted. RUNTIME_API_URL points it at another deployment.

`drive(backend, root)` is the whole agent run; the offline tests call it on a
stand-in sandbox. Needs `pip install langchain-withruntime`.
"""

from __future__ import annotations

import json
import os
import sys
import uuid
from collections.abc import Sequence
from typing import Any

from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, BaseMessage, ToolMessage
from langchain_core.outputs import ChatGeneration, ChatResult
from pydantic import PrivateAttr

LEASE_SECONDS = 600
SOURCE = "def greet(name):\n    return 'Hello, ' + name + '!'\n"
EDITED = SOURCE.replace("Hello", "Hi")


class ScriptedModel(BaseChatModel):
    """A chat model that returns the messages it was given, in order."""

    script: list[AIMessage]
    _turn: int = PrivateAttr(default=0)

    @property
    def _llm_type(self) -> str:
        return "scripted"

    def bind_tools(self, tools: Sequence[Any], **kwargs: Any) -> ScriptedModel:  # noqa: ARG002
        return self

    def _generate(self, messages: list[BaseMessage], stop: Any = None, run_manager: Any = None,
                  **kwargs: Any) -> ChatResult:
        message = self.script[min(self._turn, len(self.script) - 1)]
        self._turn += 1
        return ChatResult(generations=[ChatGeneration(message=message)])


def steps(root: str) -> list[tuple[str, dict[str, Any], str]]:
    """Each tool call the model makes, and a string its result must contain."""
    app = f"{root}/app"
    return [
        ("write_file", {"file_path": f"{app}/greet.py", "content": SOURCE}, f"{app}/greet.py"),
        ("edit_file", {"file_path": f"{app}/greet.py", "old_string": "Hello", "new_string": "Hi"}, "greet.py"),
        ("read_file", {"file_path": f"{app}/greet.py"}, "return 'Hi, ' + name"),
        ("execute", {"command": f"cd {root} && python3 -c 'from app.greet import greet; print(greet(\"Runtime\"))'"},
         "Hi, Runtime!"),
        ("ls", {"path": app}, f"{app}/greet.py"),
        ("glob", {"pattern": "**/*.py", "path": root}, f"{app}/greet.py"),
        ("grep", {"pattern": "Hi, ", "path": root, "output_mode": "content"}, "return 'Hi, ' + name"),
    ]


def drive(backend: Any, root: str) -> list[str]:
    """Run a Deep Agent on `backend` under `root`. Returns the failures, none when it worked."""
    from deepagents import create_deep_agent  # noqa: PLC0415

    plan = steps(root)
    calls = [(f"call_{i}", tool, args) for i, (tool, args, _) in enumerate(plan)]
    script = [AIMessage(content="", tool_calls=[{"id": cid, "name": tool, "args": args, "type": "tool_call"}])
              for cid, tool, args in calls]
    script.append(AIMessage(content="Done."))
    agent = create_deep_agent(model=ScriptedModel(script=script), backend=backend,
                              system_prompt="Use the sandbox tools.")
    result = agent.invoke({"messages": [{"role": "user", "content": "Write, fix and run greet.py."}]},
                          config={"recursion_limit": 60})
    replies = {m.tool_call_id: m for m in result["messages"] if isinstance(m, ToolMessage)}
    failures = []
    for (cid, tool, _), (_, _, expected) in zip(calls, plan, strict=True):
        reply = replies.get(cid)
        text = "" if reply is None else str(reply.content)
        if reply is None or reply.status == "error" or expected not in text:
            failures.append(f"{tool} under {root}: expected {expected!r}, got {text[:300]!r}")
    downloaded = backend.download_files([f"{root}/app/greet.py"])[0]
    if downloaded.error or downloaded.content != EDITED.encode():
        failures.append(f"download under {root}: {downloaded.error or downloaded.content!r}")
    if result["messages"][-1].content != "Done.":
        failures.append(f"the agent did not finish: {result['messages'][-1]!r}")
    return failures


def _run(name: str, backend: Any) -> list[str]:
    failures: list[str] = []
    for root in (f"/workspace/e2e-{uuid.uuid4().hex[:8]}", f"/tmp/e2e-{uuid.uuid4().hex[:8]}"):  # noqa: S108
        found = drive(backend, root)
        print(f"{name}: {len(steps(root))} tools under {root}: {'ok' if not found else 'FAILED'}")
        failures += found
    return failures


def main() -> int:
    if not os.environ.get("RUNTIME_API_KEY"):
        print("Set RUNTIME_API_KEY to a Runtime key (a test key) to run this against the real API.")
        return 2
    from withruntime import NotFoundError, Runtime  # noqa: PLC0415

    from langchain_withruntime import RuntimeProvider, RuntimeSandbox  # noqa: PLC0415

    run = uuid.uuid4().hex[:8]
    labels = {"purpose": "langchain-withruntime-e2e", "run": run}
    client = Runtime()
    print(f"Running against {client.transport.base_url}, run {run}")
    failures: list[str] = []
    made: list[str] = []

    # 1. A sandbox the application made: the backend never deletes it; its `with` block does.
    with client.sandboxes.create(delete_after_seconds=LEASE_SECONDS, labels=labels) as sbx:
        made.append(sbx.id)
        failures += _run(f"RuntimeSandbox({sbx.id})", RuntimeSandbox(sbx))
        state = client.sandboxes.get(sbx.id).state
        print(f"{sbx.id} after the agent, before the block ends: {state}")
        if state != "running":
            failures.append(f"the backend left the application's sandbox {state}")

    # 2 and 3. Deep Agents Code's own session lifecycle (create_sandbox), as `dcode --sandbox runtime` runs it: once to
    # its end, once failing inside. Without Deep Agents Code, the provider's calls it makes, in the same order.
    try:
        from deepagents_code.integrations.sandbox_factory import create_sandbox  # noqa: PLC0415
    except ImportError:
        create_sandbox = None

    def session():  # noqa: ANN202
        if create_sandbox is not None:
            return create_sandbox("runtime", params={"labels": labels})
        from contextlib import contextmanager  # noqa: PLC0415

        @contextmanager
        def by_hand():  # noqa: ANN202
            provider = RuntimeProvider(client=client)
            backend = provider.get_or_create(labels=labels)
            try:
                yield backend
            finally:
                provider.delete(sandbox_id=backend.id)

        return by_hand()

    with session() as backend:
        made.append(backend.id)
        failures += _run(f"session {backend.id}", backend)
    try:
        with session() as backend:
            made.append(backend.id)
            backend.execute("echo working")
            raise ValueError("the session failed")
    except ValueError:
        print(f"session {backend.id}: failed inside, as planned")

    left = [s.id for s in client.sandboxes.list(label=[f"run:{run}"]).items]
    for sandbox_id in made:
        try:
            state = client.sandboxes.get(sandbox_id).state
        except NotFoundError:
            state = "deleted"
        print(f"{sandbox_id}: {state}")
        if state != "deleted":
            failures.append(f"{sandbox_id} is {state} after the run")
    if left:
        failures.append(f"still listed, running or paused, after the run: {left}")
    print(json.dumps({"run": run, "sandboxes": made, "left": left, "failures": failures}, indent=2))
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
