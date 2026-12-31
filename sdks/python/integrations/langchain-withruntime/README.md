# langchain-withruntime

[![PyPI - Version](https://img.shields.io/pypi/v/langchain-withruntime?label=%20)](https://pypi.org/project/langchain-withruntime/#history)
[![PyPI - License](https://img.shields.io/pypi/l/langchain-withruntime)](https://www.apache.org/licenses/LICENSE-2.0)
[![PyPI - Downloads](https://img.shields.io/pepy/dt/langchain-withruntime)](https://pypistats.org/packages/langchain-withruntime)

Runtime sandbox integration for [Deep Agents](https://docs.langchain.com/oss/python/deepagents/overview).

Each [Runtime](https://withruntime.com) sandbox is isolated, with its own kernel, memory and disk. `RuntimeSandbox` is a Deep Agents sandbox backend. The
agent's `execute`, `ls`, `read_file`, `write_file`, `edit_file`, `glob` and
`grep` tools all run in one sandbox.

## Quick install

```bash
pip install langchain-withruntime
```

This installs the Runtime SDK, [`withruntime`](https://pypi.org/project/withruntime/),
and Deep Agents. Set `RUNTIME_API_KEY` to a key from
https://withruntime.com/account/keys. You can also run `npx -y withruntime login`
once on this machine. Running a sandbox needs a card. In countries where the trial is offered, adding one costs $0 that day; elsewhere, it starts a plan, charged that day
([pricing](https://withruntime.com/docs/pricing)).

## Usage

```python
from deepagents import create_deep_agent
from withruntime import Sandbox

from langchain_withruntime import RuntimeSandbox

with Sandbox.create() as sbx:
    agent = create_deep_agent(
        model="anthropic:claude-sonnet-4-6",
        backend=RuntimeSandbox(sbx),
    )
    result = agent.invoke(
        {"messages": [{"role": "user", "content": "Write fib.py, run it, and show the first 10 numbers."}]}
    )
    print(result["messages"][-1].content)
```

Leaving the `with` block deletes the sandbox; `RuntimeSandbox` itself never deletes a sandbox you created. You can also use the backend directly:

```python
from withruntime import Sandbox

from langchain_withruntime import RuntimeSandbox

with Sandbox.create() as sbx:
    backend = RuntimeSandbox(sbx, timeout_seconds=300)
    print(backend.execute("python3 --version").output)
    backend.write("/workspace/notes.txt", "hello\n")
    print(backend.read("/workspace/notes.txt").file_data["content"])
```

- `timeout_seconds` (default 1800) is the timeout for commands that don't set their own. A command that runs past the limit is stopped, and its
  output says so.
- `max_output_chars` keeps only the end of a longer output and marks it as
  truncated. By default, the full output is returned.
- `Sandbox.create()` takes the sandbox settings: `image`, `vcpu`,
  `memory_gb`, `delete_after_seconds` (its lifetime), `network` and more. See the
  [Python SDK guide](https://withruntime.com/docs/python).

## Deep Agents Code

The package registers a `runtime` sandbox provider for Deep Agents Code:

```bash
dcode install langchain-withruntime --package
dcode --sandbox runtime
```

Each session gets a new sandbox. The sandbox is deleted when the session ends,
whether it finished or failed, or ten minutes after its process crashes.
`--sandbox-id <id>` attaches to a sandbox that is already running. That sandbox keeps running after the session. `RuntimeProvider` does the same in code:

```python
from langchain_withruntime import RuntimeProvider

provider = RuntimeProvider()
backend = provider.get_or_create()  # a new sandbox, deleted below
try:
    print(backend.execute("uname -r").output)
finally:
    provider.delete(sandbox_id=backend.id)
```

## Migrating from 0.x

`RuntimeSandbox` is in this package and uses the Runtime SDK, `withruntime` 1.x. In 0.x it was `withruntime.deepagents`, which 1.x removed. The package uses the
`langchain-<provider>` name that the other Deep Agents sandbox packages use.

## Tests

```bash
pip install -e . pytest pytest-asyncio langchain-tests
pytest tests/unit_tests                         # offline
RUNTIME_API_KEY=... pytest tests/integration_tests  # real sandboxes
RUNTIME_API_KEY=... python scripts/e2e.py           # a Deep Agent with a scripted model
```

The offline tests run LangChain's standard `SandboxIntegrationTests` against a fake sandbox that runs on the local machine (Linux).

## Documentation

- [LangChain, LangGraph and Deep Agents on Runtime](https://withruntime.com/docs/langchain)
- [Runtime documentation](https://withruntime.com/docs)

## License

Apache-2.0
