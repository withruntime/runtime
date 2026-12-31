# Changelog

## 0.2.0

- Built on the Runtime SDK `withruntime` 1.x (it needed 0.x before); code
  steps run through its `Sandbox.run_code`.
- `cleanup()` deletes the sandbox that the executor created. smolagents calls
  it from `agent.cleanup()` and at the end of `with CodeAgent(...) as agent:`.
  The sandbox is also deleted at garbage collection and when the interpreter
  exits. Previously it was only stopped. On Runtime a stopped sandbox is
  paused, and its disk is billed until you delete it.
- If the process crashes, the sandbox is deleted ten minutes later. To set a
  fixed lifetime instead, use `delete_after_seconds`.
- `timeout_seconds` is at most 50, the sandbox interpreter's limit, and 50 by
  default; larger values are capped at 50.
- A sandbox you pass in is never deleted. `memory_mib` from 0.x is
  still accepted and converted to `memory_gb`.

## 0.1.0

- First release: `RuntimeExecutor`.
