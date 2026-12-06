# Changelog

## 0.2.0

- Built on the Runtime SDK `withruntime` 1.x (it needed 0.x before).
- The sandbox `RuntimeToolset` or `RuntimeCodeExecutor` made is deleted when
  it is closed (`Runner.close()` closes toolsets; `executor.close()`, a `with`
  block, garbage collection or the interpreter's exit close the executor).
  Before, it was stopped, and on Runtime a stopped sandbox is paused and keeps
  its disk, billed, until it is deleted: every run left one behind.
- A sandbox either made is also deleted ten minutes after its process stops
  renewing it, so a crashed process leaves nothing behind. Set
  `delete_after_seconds` in `create` to give it a fixed life instead.
- `RuntimeCodeExecutor` works as a context manager, as ADK's
  `ContainerCodeExecutor` does.
- A sandbox you pass in (`sandbox=`, `sandbox_id=`) is never deleted.
  `create`'s 0.x names still work: `timeout_seconds` is read as
  `delete_after_seconds` and `memory_mib` as `memory_gb`.

## 0.1.0

- First release: `RuntimeCodeExecutor` and `RuntimeToolset`.
