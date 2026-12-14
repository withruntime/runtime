# withruntime

The official client for [Runtime Cloud](https://withruntime.com). Runtime is a better, cheaper and faster cloud for everything your code and your AI agents run: sandboxes, web services, cron jobs, functions, sites, containers, CI runners, browsers and desktops, all on one API, from every SDK and over MCP. You pay for the CPU your code uses, not the CPU you reserve, and an idle machine pauses with its memory kept and resumes where it was.

The client is generated from the API's OpenAPI description, so every product and every operation of
`https://api.withruntime.com/v2` is here, typed.

## Install

```bash
npm install withruntime
```

Node.js 22.12 or later, or Bun. The package has no runtime dependencies.

## Authentication

The client reads your API key from `RUNTIME_API_KEY`, or else the key `npx withruntime login` saved on this computer
(it prints a link to approve in your browser, and no key is copied). On a server or in CI, create a key at
https://withruntime.com/account/keys and keep it in a secret manager, never in source code or a URL.

## Quickstart

```ts
import { Sandbox } from "withruntime";

await using sbx = await Sandbox.create();
await sbx.files.write("/workspace/invoice.py", "print(sum([125, 250, 375]))\n");
const result = await sbx.exec("python3 /workspace/invoice.py");
console.log(result.exitCode, result.stdout); // 0 "750\n"
```

`await using` deletes the sandbox when the block ends (Node.js 24, Bun, or TypeScript 5.2 and later). Elsewhere,
call `await sbx.delete()` in a `finally` block.

## Configuration

```ts check
import { Runtime } from "withruntime";

const runtime = new Runtime({
  apiKey: process.env.RUNTIME_API_KEY, // the default
  project: "prj_...",                  // default: RUNTIME_PROJECT
  baseUrl: "https://api.withruntime.com", // default: RUNTIME_API_URL
  maxRetries: 3,
});
const sbx = await runtime.sandboxes.create({ vcpu: 4, memoryGB: 8 });
```

## Products

| Class | Create one | What it is |
| --- | --- | --- |
| `Sandbox` | `await Sandbox.create()` | A Linux machine with its own kernel, paused with its memory kept when idle and resumed where it was. |
| `FunctionMachine` | `await FunctionMachine.create()` | A machine that answers HTTP with a handler in /app/index.ts (`export default { fetch(request) }`, as Cloudflare Workers and Vercel take one) on port 8080, reached at its preview. |
| `WebService` | `await WebService.create()` | A machine that keeps a web app in /app running on port 8080 (its Procfile's `web:`, else `npm start`, else `python3 app.py`, as Render and Heroku start one), reached at its preview. |
| `Worker` | `await Worker.create()` | A machine that keeps code in /app running with no public address, such as a queue consumer or a bot (its Procfile's `worker:`, else `npm start`, else `python3 worker.py`, as Render and Heroku start one). |
| `Site` | `await Site.create()` | A machine that serves the static files in /site on port 8080 (as Netlify and Vercel serve a build's output), reached at its preview. |
| `CiRunner` | `await CiRunner.create()` | A machine that runs a repository's checks to their end (its `run`) with git, Docker, Node, Bun, Python and a compiler, and is paused then. |
| `Browser` | `await Browser.create()` | A machine running headless Chromium, driven over the Chrome DevTools Protocol at its preview on port 9222: one WebSocket address for Playwright's `connectOverCDP` and Puppeteer's `connect`, as Browserbase gives one. |
| `Desktop` | `await Desktop.create()` | A machine running a Linux desktop with Chromium, for agents that use a computer: screenshot returns what its screen shows and act moves and clicks its mouse and types on its keyboard. |
| `Container` | `await Container.create()` | A machine that boots one OCI image from any public registry as itself, as Docker runs it (its entrypoint and command, working directory, user and environment), every write kept on its own disk through crashes, pauses and fresh boots: its create's `image` names it (`nginx:stable` when omitted), imported on its first use and kept for the next; its create's `url` opens the port the image exposes. |
| `Build` | `await Build.create()` | The machine an image's build runs on: Docker's own builder (BuildKit), its run `runtime-image-build`, deleted once its image is made. |
| `Job` | `await Job.create()` | Deprecated: jobs are now cron jobs, at /v2/cron-jobs. |
| `PostgresMachine` | `await PostgresMachine.create()` | A machine running PostgreSQL 18 (runtime/postgres, with pgvector, PostGIS and pg_cron) on port 5432, its data on the machine's disk. |
| `MySQL` | `await MySQL.create()` | A machine running MySQL 8.4 LTS (runtime/mysql) on port 3306, its data on the machine's disk and every commit on it before it is acknowledged. |
| `KeyValueStore` | `await KeyValueStore.create()` | A Redis-compatible key-value store (KV), fast enough to be your cache. |
| `DocumentDatabase` | `await DocumentDatabase.create()` | A machine for apps written for MongoDB: its drivers and connection strings work unchanged on port 27017 (runtime/documentdb: PostgreSQL 18 with DocumentDB), every write on its disk before it is answered. |
| `SearchMachine` | `await SearchMachine.create()` | A search engine for full-text, vector and hybrid search, every write on disk before it is acknowledged. |
| `Queue` | `await Queue.create()` | A message queue on Redis streams, every message on disk before it is acknowledged. |
| `StreamMachine` | `await StreamMachine.create()` | Apache Kafka, every message on disk before it is acknowledged. |
| `AnalyticsDatabase` | `await AnalyticsDatabase.create()` | A ClickHouse analytics database, every insert on disk before it is answered. |
| `WorkflowsMachine` | `await WorkflowsMachine.create()` | A PostgreSQL 18 machine (runtime/postgres) that keeps durable workflows. |
| `AuthMachine` | `await AuthMachine.create()` | Sign-in for your app's own users, on Better Auth, its users kept in your own Postgres. |
| `Image` | `await Image.create()` | What a machine boots: a root filesystem, its environment and its start. |
| `Volume` | `await Volume.create()` | A disk that outlives the machines it is attached to. |
| `Project` | `await Project.create()` | A project: where machines, storage, addresses and keys sit, each in one. |
| `Domain` | `await Domain.create()` | Your own hostname serving a machine's port, with HTTPS. |

Every machine (each class above with `files`) has `refresh`, `delete`, `pause`, `resume`, `exec`, `metrics`, `fork`, `restore`, `snapshot`, `update`, `screenshot`, `act`, `runCode`, `spawn`, `run.get`, `files.read`, `files.write`, `files.remove`, `files.stat`, `files.list`, `files.downloadFolder`, `files.uploadFolder`, `files.beginFolderUpload`, `files.writeFolderUpload`, `files.commitFolderUpload`, `files.abortFolderUpload`, `files.mkdir`, `files.rename`, `files.link`, `files.revokeLinks`, `processes.output`, `processes.write`, `processes.signal`, `processes.resize`, `processes.list`, `network.get`, `network.set`.

- `Sandbox` also has `execStream`, `previews.create`.
- `Job` also has `run`.
- `Image` also has `logs`.
- `Project` also has `limits`.
- `Domain` also has `verify`.

The API's other resources (keys, projects, roles, secrets, snapshots, webhooks, usage and more) are clients on the
runtime object. The [docs](https://withruntime.com/docs) give each product its API reference.

## Errors

Every error the API returns is thrown as a `RuntimeApiError` with `code`, `message`, `status`, `requestId`,
`hint`, `param` and `retryable`. Each error family has its own subclass, such as `NotFoundError`,
`InvalidRequestError`, `RateLimitedError` and `CapacityUnavailableError`:

```ts
import { NotFoundError } from "withruntime";

try {
  await runtime.sandboxes.get("sbx_missing");
} catch (err) {
  if (err instanceof NotFoundError) console.log(err.code, err.requestId);
  else throw err;
}
```

## Retries and idempotency

The client retries a rate-limited (429) or unavailable (503) answer, and a lost connection on a call that is safe to send again, up to `maxRetries` times (default 3). Every write sends an `Idempotency-Key` header, generated when you do not pass `idempotencyKey`, so a retry never runs a write twice. Pass `signal` to cancel a call.

## Lists

A `list` call returns the first page when awaited, and every item across pages when iterated:

```ts
for await (const s of runtime.sandboxes.list({ state: "running" })) console.log(s.id);
```

## Command line and MCP

The package installs the `runtime` command. It reads `RUNTIME_API_KEY`, or the key that `runtime login` saves:

```bash
npx withruntime login
npx withruntime sandboxes list
npx withruntime --help
```

Every API verb is also an MCP tool at Runtime's MCP server, `https://api.withruntime.com/mcp`: add that address to
your agent as a remote MCP server ([MCP](https://withruntime.com/docs/mcp)).

Drop-in modules for code written against other sandbox SDKs are exported as `withruntime/e2b`, `withruntime/daytona`,
`withruntime/vercel`, `withruntime/blaxel`, `withruntime/morph`, `withruntime/modal`, `withruntime/cloudflare` and
`withruntime/fly`.

## Versioning

The package follows [Semantic Versioning](https://semver.org): a minor or patch release never breaks code written
for an earlier release of the same major version. Each request sends the API version the client was generated for in
the `Runtime-Version` header. Every release is listed in [CHANGELOG.md](CHANGELOG.md).

## Resources

- Guides: https://withruntime.com/docs
- API description (OpenAPI): https://api.withruntime.com/v2/openapi.json
- Pricing: https://withruntime.com/pricing
- How Runtime compares, each rate with the day it was read: https://withruntime.com/compare/best-sandbox-for-ai-agents
- Alternatives to E2B: https://withruntime.com/compare/e2b-alternatives
- Status: https://status.withruntime.com
- Support: support@withruntime.com

## License

Apache-2.0
