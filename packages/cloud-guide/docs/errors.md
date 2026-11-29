# Errors and retries

## The shape of an error

Every error has the same fields: `code`, `message`, `requestId`, `hint`, `retryable`, `docUrl`, `param`, `details`. Branch on `code`, never on `message`; include `requestId` when you report a problem. `docUrl` links the code's section under [Error codes](#error-codes).

```json
{ "error": { "code": "not_found", "message": "No such sandbox.", "requestId": "req_1d0b14e4db018fed", "docUrl": "https://withruntime.com/docs/errors#not-found" } }
```

A command that fails inside a machine is not an error: [`POST /v2/sandboxes/{id}:exec`](./reference/sandboxes#exec) returns its result with a non-zero `exitCode`.

## What the SDKs retry

The SDKs send a call again, up to 3 times, on these answers:

| Status | Code | Retried |
| --- | --- | --- |
| 429 | `rate_limited` | When the answer names its wait (`Retry-After`) |
| 503 | `unavailable` | Always |
| 503 | `capacity_unavailable` | Always |

Every other error is returned to you. A call waits at most 60 seconds for its answer, and a retry waits at most 60 seconds.

A create past your organization's new machines a second is answered 429 `rate_limited` with `Retry-After`, so the SDKs send it again after that wait. A create past any other limit is 403 `limit_exceeded`, which waiting does not clear ([limits](./limits)).

## Make a retry safe

A create takes an `Idempotency-Key` header. Sent again with the same key, it returns what the first call made instead of making another. The SDKs send one with every change and reuse it when they retry; when you retry yourself, reuse your key.

A create that fails releases its key. If the create made a sandbox that could not start, Runtime deletes that sandbox and does not bill it; the error (for example, `503 unavailable`) names it in `details.sandboxId`, with `details.state` set to `deleted`. Send the create again with the same `Idempotency-Key` to make a new sandbox.

## Error codes

Each code, its status, whether the SDKs send the call again, and what to do. A code's cases are named in `details.reason`.

### invalid_request

400, not sent again. The call failed.

Fix the field named in param and send the request again. Its cases (`details.reason`): `invalid_code`, `invalid_network_rule`, `system_label`, `invalid_archive`, `archive_failed`, `not_a_directory`, `is_a_directory`, `exec_format_error`, `limit_above_org`, `unknown_event_type`, `length_required`.

### unauthorized

401, not sent again. The call failed.

Send Authorization: Bearer <key>; create a key at https://withruntime.com/account/keys.

### payment_required

402, not sent again. The call failed.

Add a card in the console; the work paused for payment resumes. Nothing was deleted. Its cases (`details.reason`): `card_declined`.

### card_required

402, not sent again. The call failed.

Add a card at https://withruntime.com/account/start to start the trial, then send the request again.

### forbidden

403, not sent again. The call failed.

Use a key whose grants include this action, or ask an owner of the organization. Its cases (`details.reason`): `permission_denied`, `org_closing`, `limit_not_set`.

### limit_exceeded

403, not sent again. The call failed.

Stay within the limit details names: delete what you no longer need, ask for less, or raise the limit. Its cases (`details.reason`): `quota_exceeded`, `process_limit`, `disk_full`.

### not_found

404, not sent again. No such resource.

Check the ID or path; list the resources to find it. Its cases (`details.reason`): `route_not_found`, `image_not_found`, `file_not_found`, `cwd_not_found`, `program_not_found`, `process_not_found`, `upload_not_found`.

### method_not_allowed

405, not sent again. The call failed.

Send it with a method the Allow header names.

### already_exists

409, not sent again. The call failed.

Use another name, or get the one that exists. Its cases (`details.reason`): `name_taken`.

### conflict

409, not sent again. It is not in a state this call takes.

Get it again and send the request once it is in a state the call takes. Its cases (`details.reason`): `image_in_use`, `not_supported`, `precondition_failed`, `sandbox_paused`, `delete_protected`, `confirmation_required`, `idempotency_key_reused`, `version_conflict`, `upload_running`, `upload_incomplete`, `checksum_mismatch`, `blobs_missing`, `file_changed`, `display_not_running`, `browser_not_running`, `kernel_not_installed`, `act_failed`, `start_failed`, `root_unavailable`, `image_lost`, `archive_unavailable`, `directory_not_empty`, `stdin_closed`, `stdin_busy`, `fork_unsafe`, `card_on_file`, `no_card`, `not_test_mode`.

### too_large

413, not sent again. The call failed.

Send less; a larger file goes as an upload in parts. Its cases (`details.reason`): `file_too_large`.

### rate_limited

429, the SDKs send it again. The call failed.

Send it again after Retry-After (RateLimit-Reset). Its cases (`details.reason`): `blob_store_full`, `starts_per_second`, `transfer_limit`.

### internal

500, not sent again. Something went wrong on our side.

Get it to see what was done, or send it again with the same Idempotency-Key; if it fails again, contact support with the requestId. Its cases (`details.reason`): `sandbox_failed`.

### not_implemented

501, not sent again. This call is not served yet.

This call is not served yet. Its cases (`details.reason`): `previews_unavailable`.

### unavailable

503, the SDKs send it again. The service could not do this just now; nothing was done.

Send it again after Retry-After; nothing was done. Its cases (`details.reason`): `image_not_ready`, `run_goes_on`, `machine_restarting`, `sign_in_unavailable`, `secrets_unavailable`, `billing_unavailable`.

### capacity_unavailable

503, the SDKs send it again. No server has room for this size just now; nothing was done.

Send it again after Retry-After, or ask for a smaller size.

### timeout

504, not sent again. The call did not finish in time.

It ran past its time: raise timeoutSeconds, or run it as a process.

## Versions

The SDKs send the `Runtime-Version` header with 2026-10-27, the version of the API they were generated from.

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/errors.md. Make this project's Runtime calls branch on the error's code, never its message, send an Idempotency-Key with every create so a retry never makes a second machine, and log the requestId of every error.
>
> This page as Markdown: https://withruntime.com/docs/errors.md
