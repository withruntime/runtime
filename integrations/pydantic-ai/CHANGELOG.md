# Changelog

## 0.2.0

- Built on the Runtime SDK `withruntime` 1.x (it needed 0.x before).
- Each run's sandbox is deleted when the run ends, whether it finished, failed
  or was cancelled. Previously it was only stopped. On Runtime a stopped
  sandbox is paused, and its disk is billed until you delete it.
- If the process crashes, the sandbox is deleted ten minutes later. To set a
  fixed lifetime instead, use `delete_after_seconds` in `create`.
- `async with agent:` no longer creates an unused sandbox. Each run creates its
  own when it first lists its tools.
- A sandbox you pass in is never deleted. `create`'s 0.x names still work:
  `timeout_seconds` is read as `delete_after_seconds` and `memory_mib` as
  `memory_gb`.

## 0.1.0

- First release: `RuntimeToolset`, one sandbox per agent run.
