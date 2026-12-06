# smolagents-withruntime

Run the Python a [smolagents](https://github.com/huggingface/smolagents)
`CodeAgent` writes in a [Runtime Cloud](https://withruntime.com) sandbox, a
Firecracker microVM with its own Linux kernel, instead of in your own process.
It is a smolagents remote executor, like the E2B, Modal and Blaxel ones:
variables, imports and files persist between the agent's steps.

```bash
pip install smolagents-withruntime
```

Set `RUNTIME_API_KEY` to a key from
[withruntime.com/account/keys](https://withruntime.com/account/keys), or run
`npx withruntime login` once on the machine.

```python
from smolagents import CodeAgent, InferenceClientModel
from smolagents_withruntime import RuntimeExecutor

agent = CodeAgent(
    tools=[],
    model=InferenceClientModel(),
    executor=RuntimeExecutor(["pandas"]),  # packages to install first
)
try:
    agent.run("Load https://example.com/data.csv and give me the mean of the second column.")
finally:
    agent.cleanup()  # deletes the sandbox
```

`RuntimeExecutor(additional_imports, logger=None, allow_pickle=False, *, sandbox=None, timeout_seconds=50, **create)`:

- `**create` takes sandbox fields for a new sandbox, such as `image`, `vcpu`,
  `memory_gb`, `network` or `labels`. The executor owns that sandbox:
  `cleanup()` deletes it (smolagents calls it from `agent.cleanup()` and at
  the end of `with CodeAgent(...) as agent:`), and so do garbage collection
  and the interpreter's exit. Unless you set `delete_after_seconds`, it is
  also deleted ten minutes after its process stops renewing it, so a crashed
  process leaves nothing behind.
- `sandbox=` runs in a `withruntime.Sandbox` you already have; `cleanup()`
  leaves it as it is.
- `timeout_seconds` bounds each code step, at most 50 seconds (the sandbox
  interpreter's limit; a longer value is read as 50).
- A cell's main result comes back as its value; a figure a cell shows, such as
  a matplotlib plot, comes back as a PIL image.

The package registers `runtime` in the `smolagents.executors` entry point
group, so once smolagents loads executors from it
([huggingface/smolagents#2722](https://github.com/huggingface/smolagents/issues/2722)),
`CodeAgent(..., executor_type="runtime")` works too.

## Tests

```bash
pip install -e . pytest
python -m pytest tests                     # no account needed
RUNTIME_API_KEY=... python scripts/e2e.py  # a real sandbox, no model calls
```
