# Changelog

## 0.2.0

- Built on the Runtime SDK `withruntime` 1.x (it needed 0.x before).
- `RuntimeToolset` and `RuntimeCodeExecutor` delete the sandbox they created
  when they are closed (`Runner.close()` closes toolsets; `executor.close()`,
  a `with` block, garbage collection and the interpreter's exit close the
  executor). Previously the sandbox was only stopped. On Runtime a stopped
  sandbox is paused, and its disk is billed until you delete it.
- If the process crashes, the sandbox is deleted ten minutes later. To set a
  fixed lifetime instead, use `delete_after_seconds` in `create`.
- `RuntimeCodeExecutor` works as a context manager, like ADK's
  `ContainerCodeExecutor`.
- A sandbox you pass in (`sandbox=`, `sandbox_id=`) is never deleted.
  `create`'s 0.x names still work: `timeout_seconds` is read as
  `delete_after_seconds` and `memory_mib` as `memory_gb`.

## 0.1.0

- First release: `RuntimeCodeExecutor` and `RuntimeToolset`.
