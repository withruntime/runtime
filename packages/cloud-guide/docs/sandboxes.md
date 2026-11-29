# Sandboxes

A sandbox is a Linux machine of your own: a Firecracker microVM with its own kernel, memory, disk and network address. Code in one sandbox can't see another sandbox or the server it runs on. A sandbox is the right place for code you don't fully trust, such as code an AI model wrote or a customer uploaded.

## What you choose at create

[`POST /v2/sandboxes`](./reference/sandboxes#create-a-sandbox) takes a [SandboxCreate](./reference/sandboxes#sandboxcreate). Every field is optional:

| Field | What it sets |
| --- | --- |
| [`vcpu`](./reference/sandboxes#sandboxcreate) | Its vCPUs, at least every plan's least (a smaller number is taken as it); its product's default when omitted. |
| [`memoryGB`](./reference/sandboxes#sandboxcreate) | Its memory in GB (1 GB is 1,024 MiB); a fraction is taken to the MiB (`1.5`). Its product's default when omitted. |
| [`diskGB`](./reference/sandboxes#sandboxcreate) | Its disk in GB (1 GB is 1,024 MiB), to the MiB. When omitted, its product's default or its image's size, whichever is larger. |
| [`image`](./reference/sandboxes#sandboxcreate) | The image it boots, by name (its newest version), `name:version` or ID; Runtime's default image when omitted. |
| [`from`](./reference/sandboxes#sandboxcreate) | What it starts as, by ID or name: a snapshot (a copy of it running, at its sizes, in its project, with its secrets) or an image (as `image` takes it). A name is a snapshot's when the project has one of that name, else an image's. Not with `image`. Running copies of a sandbox are `fork`'s. |
| [`name`](./reference/sandboxes#sandboxcreate) | Its name, unique in its project. |
| [`labels`](./reference/sandboxes#sandboxcreate) | Labels to find it by. |
| [`secrets`](./reference/sandboxes#sandboxcreate) | The secrets it may get, by name, at most 64: only those of them whose scope admits it; [] none; every one whose scope admits it when omitted. A name with no secret yet takes effect once that secret is created. An update changes it; a fork or a copy of a snapshot keeps it. |
| [`maxCost`](./reference/sandboxes#sandboxcreate) | The most it may cost in all, in US dollars (`"5.00"`): once it has cost that it pauses, and starts again only once its maxCost is raised (`update`); what a key's per-request and spend caps count. When omitted under a key with a per-request or spend cap, the most that key's caps leave. |

On the Pro plan, one sandbox has at most 8 vCPUs and 32 GiB of memory, and the account runs at most 100 vCPUs at once. See [limits](./limits).

## What runs in it

The default image is a Linux system with Python and Node.js. Commands run as the user `runtime` in `/workspace`, with `sudo` and no password. Install anything with the system's package manager, or start from your own [image or snapshot](./snapshots).

- Run commands with [`POST /v2/sandboxes/{id}:exec`](./reference/sandboxes#exec), and long-running programs with it too, with [`wait`](./reference/sandboxes#execrequest) false. See [commands and processes](./commands).
- Read and write files with [`GET /v2/sandboxes/{id}/files`](./reference/sandboxes#read) and [`PUT /v2/sandboxes/{id}/files`](./reference/sandboxes#write). See [files](./files).
- Share a port at an HTTPS address with [`POST /v2/sandboxes/{id}/previews`](./reference/previews#create-a-preview). See [previews](./web-app).

## What it costs

A running sandbox is billed for the CPU it uses, $0.03 per active vCPU-hour, at least 0.1 vCPU while it runs, and for the memory it holds, $0.008 per GiB-hour. Its disk is $0.10 per GiB-month while it runs. A paused sandbox is billed only for what it stores, $0.18 per GiB-month. See [pricing](./pricing).

## Find your sandboxes

[`GET /v2/sandboxes`](./reference/sandboxes#list-sandboxes) returns the project's sandboxes, newest first. Filter it by state or by label. [`GET /v2/sandboxes/{id}`](./reference/sandboxes#get-a-sandbox) returns one, by ID. A sandbox's [`state`](./reference/sandboxes#sandbox) is one of `starting`, `running`, `paused`, `deleted`, `error`; see [lifecycle](./lifecycle).

## Over MCP

An agent with [Runtime's MCP server](./mcp) makes one with `runtime_machines_create` and `"product": "sandboxes"`, runs a command in it with `runtime_machines_exec` (`cmd`: text, run by `bash -lc`, or `sh -lc` in an image without bash), and puts a file in it with `runtime_machines_write` (`path`, and `text`, or `data` in base64). `runtime_machines_delete` deletes it.

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/sandboxes.md and https://withruntime.com/docs/lifecycle.md, then explain to me how this project should use Runtime sandboxes: one per task or per user, what size, and when each is deleted.
>
> This page as Markdown: https://withruntime.com/docs/sandboxes.md
