# Volume API reference

A disk that outlives the machines it is attached to.

Base URL: `https://api.withruntime.com`. [Authentication, idempotency and errors](./overview) work the same way for every product.

Its states: `making`, `ready`, `failed`, `deleted`.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v2/volumes` | [Create a volume](#create-a-volume) |
| `GET` | `/v2/volumes` | [List volumes](#list-volumes) |
| `GET` | `/v2/volumes/{id}` | [Get a volume](#get-a-volume) |
| `DELETE` | `/v2/volumes/{id}` | [Delete a volume](#delete-a-volume) |
| `POST` | `/v2/volumes/{id}:snapshot` | [snapshot](#snapshot) |
| `POST` | `/v2/volumes/{id}:update` | [update](#update) |

## Create a volume

`POST /v2/volumes`

Creates an empty volume. Asked again with the same Idempotency-Key, it returns the same one.

Its action, for a key's grant: `volumes:create`.

Body: a [VolumeCreate](#volumecreate).

Returns a [Stored](#stored).

Examples:

```bash title="curl"
curl -X POST "https://api.withruntime.com/v2/volumes" \
  -H "Authorization: Bearer $RUNTIME_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{}'
```

```ts title="TypeScript"
import { Runtime } from "withruntime";

const runtime = new Runtime(); // RUNTIME_API_KEY from the environment
const result = await runtime.volumes.create();
```

```python title="Python"
from withruntime import Runtime

runtime = Runtime()  # RUNTIME_API_KEY from the environment
result = runtime.volumes.create()
```

```ruby title="Ruby"
require "withruntime"

runtime = Withruntime::Runtime.new # RUNTIME_API_KEY from the environment
result = runtime.volumes.create
```

```bash title="CLI"
runtime volumes create
```

```json title="MCP"
{ "method": "tools/call", "params": { "name": "runtime_volumes_create", "arguments": {  } } }
```

## List volumes

`GET /v2/volumes`

Lists the project's volumes, newest first.

Its action, for a key's grant: `volumes:list`.

Query:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | No | Only those of this name. |
| `state` | string | No | Only those in these states, comma-separated. |
| `label` | list of string | No | Only those with every label given (repeat it for several): key:value, or a key for any value. |
| `cursor` | string | No | Where the page starts: a page's `next`. |
| `limit` | integer | No | The most items the page holds. At least 1. At most 200. Default: 50. |

Returns a page: `items`, each a [Stored](#stored), and `next`, where the next page starts, none on the last.

In v1: `GET /v1/volumes`.

Examples:

```bash title="curl"
curl -X GET "https://api.withruntime.com/v2/volumes" \
  -H "Authorization: Bearer $RUNTIME_API_KEY"
```

```ts title="TypeScript"
import { Runtime } from "withruntime";

const runtime = new Runtime(); // RUNTIME_API_KEY from the environment
const result = await runtime.volumes.list();
```

```python title="Python"
from withruntime import Runtime

runtime = Runtime()  # RUNTIME_API_KEY from the environment
result = runtime.volumes.list()
```

```ruby title="Ruby"
require "withruntime"

runtime = Withruntime::Runtime.new # RUNTIME_API_KEY from the environment
result = runtime.volumes.list
```

```bash title="CLI"
runtime volumes list
```

```json title="MCP"
{ "method": "tools/call", "params": { "name": "runtime_volumes_list", "arguments": {  } } }
```

## Get a volume

`GET /v2/volumes/{id}`

Returns a volume.

Its action, for a key's grant: `volumes:get`.

Path: `id`.

Query:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `wait` | number | No | Seconds to wait, at most 60, for its state to differ from `ifState`; it answers once it does, or as it is when the wait ends. At least 0. At most 60. |
| `ifState` | string | No | The state the caller last read, which `wait` waits for it to leave. |

Returns a [Stored](#stored).

Examples:

```bash title="curl"
curl -X GET "https://api.withruntime.com/v2/volumes/VOLUME_ID" \
  -H "Authorization: Bearer $RUNTIME_API_KEY"
```

```ts title="TypeScript"
import { Runtime } from "withruntime";

const runtime = new Runtime(); // RUNTIME_API_KEY from the environment
const result = await runtime.volumes.get("VOLUME_ID");
```

```python title="Python"
from withruntime import Runtime

runtime = Runtime()  # RUNTIME_API_KEY from the environment
result = runtime.volumes.get("VOLUME_ID")
```

```ruby title="Ruby"
require "withruntime"

runtime = Withruntime::Runtime.new # RUNTIME_API_KEY from the environment
result = runtime.volumes.get("VOLUME_ID")
```

```bash title="CLI"
runtime volumes get VOLUME_ID
```

```json title="MCP"
{ "method": "tools/call", "params": { "name": "runtime_volumes_get", "arguments": { "id": "VOLUME_ID" } } }
```

## Delete a volume

`DELETE /v2/volumes/{id}`

Deletes a volume and what it holds. One attached to a machine is refused: delete the machine first. Its snapshots are kept until each is deleted.

Its action, for a key's grant: `volumes:delete`.

Path: `id`.

Returns a [Stored](#stored).

Examples:

```bash title="curl"
curl -X DELETE "https://api.withruntime.com/v2/volumes/VOLUME_ID" \
  -H "Authorization: Bearer $RUNTIME_API_KEY"
```

```ts title="TypeScript"
import { Runtime } from "withruntime";

const runtime = new Runtime(); // RUNTIME_API_KEY from the environment
const result = await runtime.volumes.delete("VOLUME_ID");
```

```python title="Python"
from withruntime import Runtime

runtime = Runtime()  # RUNTIME_API_KEY from the environment
result = runtime.volumes.delete("VOLUME_ID")
```

```ruby title="Ruby"
require "withruntime"

runtime = Withruntime::Runtime.new # RUNTIME_API_KEY from the environment
result = runtime.volumes.delete("VOLUME_ID")
```

```bash title="CLI"
runtime volumes delete VOLUME_ID
```

```json title="MCP"
{ "method": "tools/call", "params": { "name": "runtime_volumes_delete", "arguments": { "id": "VOLUME_ID" } } }
```

## `snapshot`

`POST /v2/volumes/{id}:snapshot`

Keeps the volume's disk as it is now, a snapshot to restore as a new volume (`from`); one attached to a running machine is taken as it runs, consistent as after a power cut. It returns the snapshot at once, `making` until its copy is off-site, then `ready`. One never attached holds nothing to keep (409). Asked again with the same Idempotency-Key, it returns the same snapshot.

Its action, for a key's grant: `volumes:create`.

Path: `id`.

Returns a [Stored](#stored).

Examples:

```bash title="curl"
curl -X POST "https://api.withruntime.com/v2/volumes/VOLUME_ID:snapshot" \
  -H "Authorization: Bearer $RUNTIME_API_KEY"
```

```ts title="TypeScript"
import { Runtime } from "withruntime";

const runtime = new Runtime(); // RUNTIME_API_KEY from the environment
const result = await runtime.volumes.snapshot("VOLUME_ID");
```

```python title="Python"
from withruntime import Runtime

runtime = Runtime()  # RUNTIME_API_KEY from the environment
result = runtime.volumes.snapshot("VOLUME_ID")
```

```ruby title="Ruby"
require "withruntime"

runtime = Withruntime::Runtime.new # RUNTIME_API_KEY from the environment
result = runtime.volumes.snapshot("VOLUME_ID")
```

```bash title="CLI"
runtime volumes snapshot VOLUME_ID
```

```json title="MCP"
{ "method": "tools/call", "params": { "name": "runtime_volumes_snapshot", "arguments": { "id": "VOLUME_ID" } } }
```

## `update`

`POST /v2/volumes/{id}:update`

Changes its lifetime (`deleteAfterSeconds`), delete protection (`deleteProtection`) or snapshot schedule (`snapshotSchedule`). A lifetime sent again before its end moves the end to that many seconds from now; 0 takes it off. At its end Runtime deletes it as its delete does: final, and it can't be undone. A lifetime and protection are never set together (409 `delete_protected`). A schedule sent replaces the one it has, its first snapshot `everySeconds` from now; `everySeconds` 0 turns it off, and the snapshots it made are kept. Each field left out stays as it is.

Its action, for a key's grant: `volumes:update`.

Path: `id`.

Body: a [VolumeUpdate](#volumeupdate).

Returns a [Stored](#stored).

Examples:

```bash title="curl"
curl -X POST "https://api.withruntime.com/v2/volumes/VOLUME_ID:update" \
  -H "Authorization: Bearer $RUNTIME_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{}'
```

```ts title="TypeScript"
import { Runtime } from "withruntime";

const runtime = new Runtime(); // RUNTIME_API_KEY from the environment
const result = await runtime.volumes.update("VOLUME_ID");
```

```python title="Python"
from withruntime import Runtime

runtime = Runtime()  # RUNTIME_API_KEY from the environment
result = runtime.volumes.update("VOLUME_ID")
```

```ruby title="Ruby"
require "withruntime"

runtime = Withruntime::Runtime.new # RUNTIME_API_KEY from the environment
result = runtime.volumes.update("VOLUME_ID")
```

```bash title="CLI"
runtime volumes update VOLUME_ID
```

```json title="MCP"
{ "method": "tools/call", "params": { "name": "runtime_volumes_update", "arguments": { "id": "VOLUME_ID" } } }
```

## Objects

### SnapshotSchedule

A volume's snapshots on a timer: one every `everySeconds`, each as `:snapshot` makes one, the newest `keep` of them kept and the oldest past that deleted as its delete does. Snapshots made otherwise are never counted or deleted.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `everySeconds` | integer | Yes | Seconds between its snapshots, 3600 (an hour) to 31536000 (a year); 0 in an update turns the schedule off. The first is this long after it is set. At least 0. At most 31536000. |
| `keep` | integer | Yes | How many of its newest scheduled snapshots are kept, 1 to 365. At least 1. At most 365. |

### VolumeSettings

A volume's settings.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `snapshotSchedule` | [SnapshotSchedule](#snapshotschedule) | No | Its snapshots on a timer; off when omitted. |

### VolumeCreate

A volume to create: an empty disk, formatted ext4 at its first mount.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `snapshotSchedule` | [SnapshotSchedule](#snapshotschedule) | No | Its snapshots on a timer; off when omitted. |
| `name` | string | No | Its name, unique in its project among volumes. |
| `labels` | labels (keys under `runtime.` are Runtime's) | No | Labels to find it by. |
| `sizeMiB` | integer | No | Its size in MiB, 64 to 409600 (400 GiB). Not with `from`, whose snapshot's size it takes. |
| `from` | string | No | A snapshot of a volume, by its ID (`ready`), to restore: the new volume holds what that volume held when the snapshot was taken, at its size. A restore is always a new volume, never an overwrite. |
| `deleteAfterSeconds` | integer | No | Seconds until Runtime deletes it and what it holds, as its delete does: final, and it can't be undone; one attached to a machine is deleted once that machine ends. 0 or omitted: kept until deleted. At least 0. At most 315360000. |
| `deleteProtection` | boolean | No | Whether its delete is refused (409 `delete_protected`) until an update turns this off; false when omitted. Not with `deleteAfterSeconds`. |

### Stored

Stored data: a snapshot, an image or a volume.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | Yes | Its ID. |
| `object` | one of `snapshot`, `image`, `volume` | Yes | Its kind: `snapshot`, `image` or `volume`. |
| `name` | string | No | Its name, unique in its project among its kind. |
| `state` | one of `making`, `ready`, `failed`, `deleted` | Yes | Where it is. |
| `labels` | labels (keys under `runtime.` are Runtime's) | Yes | Its labels. |
| `sizeBytes` | integer | Yes | What it was made to hold, in bytes. |
| `storedBytes` | integer | Yes | What it holds now, in bytes. |
| `parentId` | string | No | What it was made from (a snapshot's machine, an image's base), if anything. |
| `attachedTo` | string | No | The machine it is attached to now, if any. |
| `createdAt` | string (RFC 3339) | No | When it was made. |
| `version` | integer | No | An image's version of its name: each build or keep of a name is its next. |
| `tags` | list of string | No | An image's tags, each `name:tag`. |
| `error` | string | No | Why an image's build failed. |
| `deletedAt` | string (RFC 3339) | No | When it was deleted: a delete's answer, its state `deleted`. |
| `deleteAt` | string (RFC 3339) | No | When Runtime deletes it (`deleteAfterSeconds`), finally: it can't be undone, as its delete can't; none: kept until deleted. |
| `deleteWaitsFor` | string | No | Once `deleteAt` has passed, what its delete waits for: the App that boots this image, or the machine this volume is attached to, by its ID. It is deleted as soon as that one no longer does. |
| `deleteProtection` | boolean | No | Whether its delete is refused (409 `delete_protected`) until an update turns this off. |
| `snapshotSchedule` | [SnapshotSchedule](#snapshotschedule) | No | A volume's snapshot schedule; none: off. |

### StoredUpdate

A change to a snapshot, an image version or a volume: each field left out stays as it is.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `deleteAfterSeconds` | integer | No | Seconds from now until Runtime deletes it, as its delete does: final, and it can't be undone. Sent again before then, it renews it; 0 takes its end off (kept until deleted). At least 0. At most 315360000. |
| `deleteProtection` | boolean | No | true refuses its delete (409 `delete_protected`) until an update sends false. Not while it has a `deleteAt`, unless the same update sends `deleteAfterSeconds` 0. |

### VolumeUpdate

A change to a volume: each field left out stays as it is.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `deleteAfterSeconds` | integer | No | Seconds from now until Runtime deletes it, as its delete does: final, and it can't be undone. Sent again before then, it renews it; 0 takes its end off (kept until deleted). At least 0. At most 315360000. |
| `deleteProtection` | boolean | No | true refuses its delete (409 `delete_protected`) until an update sends false. Not while it has a `deleteAt`, unless the same update sends `deleteAfterSeconds` 0. |
| `snapshotSchedule` | [SnapshotSchedule](#snapshotschedule) | No | Its snapshot schedule, in place of the one it has; `everySeconds` 0 turns it off. |
