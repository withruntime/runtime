# Changelog

## 0.2.0

- Built on the Runtime SDK `withruntime` 1.x (it needed 0.x before); code
  steps run through its `Sandbox.run_code`.
- `cleanup()` deletes the sandbox the executor made, and smolagents calls it
  from `agent.cleanup()` and at the end of `with CodeAgent(...) as agent:`;
  garbage collection and the interpreter's exit delete it too. Before, it was
  stopped, and on Runtime a stopped sandbox is paused and keeps its disk,
  billed, until it is deleted: every agent left one behind.
- A sandbox the executor made is also deleted ten minutes after its process
  stops renewing it, so a crashed process leaves nothing behind. Set
  `delete_after_seconds` to give it a fixed life instead.
- `timeout_seconds` is at most 50, the sandbox interpreter's limit, and 50 by
  default; a longer value is read as 50.
- A sandbox you pass in is never deleted. 0.x's `memory_mib` is read as
  `memory_gb`.

## 0.1.0

- First release: `RuntimeExecutor`.
