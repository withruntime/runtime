# Limits

Your plan sets how much runs at once. [`GET /v2/usage`](./reference/usage#get-a-usage) returns your account's limits as they apply now, with its credit and charges.

| Limit | Pro | Growth | Scale |
| --- | --- | --- | --- |
| vCPUs in one machine | 8 | 16 | 32 |
| Memory in one machine (GiB) | 32 | 64 | 96 |
| vCPUs running at once | 100 | 250 | 500 |
| Memory running at once (GiB) | 200 | 500 | 1024 |
| New machines a second | 20 | 50 | 100 |
| Disk, all machines (GiB) | 500 | 2048 | 5120 |

During the trial, at most 5 new machines start each second. Enterprise sets its own limits. Every limit is in the [pricing reference](./reference/pricing).

## When a limit is reached

A create past the new machines a second is a rate: it is answered 429 `rate_limited` (`details.reason` `starts_per_second`) with `Retry-After`, and the same create sent again after that wait is made. The SDKs wait and send it again by themselves.

A create past any other limit is refused 403 `limit_exceeded` with an error that names the limit: waiting does not clear it. Pausing or deleting machines frees their vCPUs and memory. See [errors and retries](./errors).

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/limits.md. Check this project never asks for a machine larger than its plan allows or runs more at once than its limit, and that it handles a refusal by waiting or queueing rather than failing the user's task.
>
> This page as Markdown: https://withruntime.com/docs/limits.md
