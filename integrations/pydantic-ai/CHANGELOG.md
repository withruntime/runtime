# Changelog

## 0.2.0

- Built on the Runtime SDK `withruntime` 1.x (it needed 0.x before).
- Each run's sandbox is deleted when the run ends, whether it finished, failed
  or was cancelled. Before, it was stopped, and on Runtime a stopped sandbox
  is paused and keeps its disk, billed, until it is deleted: every run left one
  behind.
- A sandbox the toolset made is also deleted ten minutes after its process
  stops renewing it, so a crashed process leaves nothing behind. Set
  `delete_after_seconds` in `create` to give it a fixed life instead.
- `async with agent:` no longer makes a sandbox no run uses: each run makes
  its own when it first lists its tools.
- A sandbox you pass in is never deleted. `create`'s 0.x names still work:
  `timeout_seconds` is read as `delete_after_seconds` and `memory_mib` as
  `memory_gb`.

## 0.1.0

- First release: `RuntimeToolset`, one sandbox per agent run.
