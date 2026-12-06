# Changelog

## 0.2.0

- Built on the Runtime SDK `withruntime` 1.x (it needed 0.x before).
  `RuntimeSandbox` now lives in this package, since 1.x has no
  `withruntime.deepagents`; `from langchain_withruntime import RuntimeSandbox`
  is unchanged.
- `RuntimeProvider.delete`, which Deep Agents Code calls when a session it
  made a sandbox for ends, finished or failed, deletes the sandbox. Before, it
  stopped it, and on Runtime a stopped sandbox is paused and keeps its disk,
  billed, until it is deleted: every session left one behind.
- A sandbox the provider made is also deleted ten minutes after its process
  stops renewing it, so a crashed session leaves nothing behind;
  `get_or_create(timeout=N)` gives it a fixed life of N seconds instead.
- A sandbox you pass to `RuntimeSandbox`, or attach to with `sandbox_id`, is
  never deleted by the backend.

## 0.1.1

- Needs `withruntime` below 1.0.

## 0.1.0

- First release: `RuntimeSandbox` and the `runtime` provider for Deep Agents
  Code.
