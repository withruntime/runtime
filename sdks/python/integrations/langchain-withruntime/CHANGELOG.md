# Changelog

## 0.2.0

- Built on the Runtime SDK `withruntime` 1.x (it needed 0.x before).
  `RuntimeSandbox` now lives in this package, since 1.x has no
  `withruntime.deepagents`; `from langchain_withruntime import RuntimeSandbox`
  is unchanged.
- `RuntimeProvider.delete`, which Deep Agents Code calls at the end of each
  session, now deletes the sandbox. Previously it only stopped it. On Runtime
  a stopped sandbox is paused, and its disk is billed until you delete it.
- If a session crashes, its sandbox is deleted ten minutes later. To set a
  fixed lifetime of N seconds instead, use `get_or_create(timeout=N)`.
- A sandbox you pass to `RuntimeSandbox`, or attach to with `sandbox_id`, is
  never deleted by the backend.

## 0.1.1

- Requires `withruntime` below 1.0.

## 0.1.0

- First release: `RuntimeSandbox` and the `runtime` provider for Deep Agents
  Code.
