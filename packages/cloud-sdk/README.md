# withruntime

The official client for [Runtime Cloud](https://withruntime.com). Runtime Cloud is a cheaper, faster, and better cloud for everything your code and your AI agents run: web services, sites, functions, cron jobs, containers, CI runners, browsers, desktops and sandboxes, with the databases, search and queues they need, all on one API, from every SDK and over MCP. Each of those nine costs less than the cloud it replaces, because you pay for the CPU your code uses, not the CPU you reserve, and for a CI runner by the second, and its page names the rivals it beats and by how much.

The client is generated from the API's OpenAPI description, so every product and every operation of
`https://api.withruntime.com/v2` is here, typed.

## Put an app online

Run one command in your project's folder. It needs Node.js, whatever language the app is in, and nothing installed:

```bash no-run
npx withruntime up
```

It runs a Next.js, Express, FastAPI, Django, Flask, Ruby, Go or PHP app, a static site, a Dockerfile or a whole Docker
Compose file, makes the Postgres the app needs, and prints its HTTPS address. A coding agent can run it as it is: no
config file, no dashboard. [How it works](https://withruntime.com/docs/up), and what it costs beside
[Railway](https://withruntime.com/compare/railway-alternatives),
[Render](https://withruntime.com/compare/render-alternatives),
[Heroku](https://withruntime.com/compare/heroku-alternatives) and
[Vercel](https://withruntime.com/compare/vercel-alternatives).

An open-source app goes online by its name, with the database it needs: `npx withruntime up n8n`, `umami`, `ghost`,
`open-webui` and [more](https://withruntime.com/deploy).

## Run code written for another cloud

A program that uses E2B, Daytona, Modal Sandboxes, Vercel Sandbox, Browserbase or Kernel runs here with its own SDK, once its
address and key are set. Try one run first, with nothing set, by putting this before the command that starts it:

```bash no-run
npx withruntime switch -- node agent.js
```

It signs you in, points that one run at Runtime Cloud and changes no file. To keep it there, set the few variables its guide names:
[E2B](https://withruntime.com/docs/switch-from-e2b), [Daytona](https://withruntime.com/docs/switch-from-daytona),
[Modal](https://withruntime.com/docs/switch-from-modal), [Vercel Sandbox](https://withruntime.com/docs/switch-from-vercel),
[Browserbase](https://withruntime.com/docs/switch-from-browserbase) and [Kernel](https://withruntime.com/docs/switch-from-kernel).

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

const sbx = await Sandbox.create();
await sbx.files.write("/workspace/invoice.py", "print(sum([125, 250, 375]))\n");
const result = await sbx.exec("python3 /workspace/invoice.py");
console.log(result.exitCode, result.stdout); // 0 "750\n"
await sbx.delete();
```

On Node.js 24, Bun or TypeScript 5.2 and later, `await using sbx = await Sandbox.create()` deletes the sandbox by
itself when the block ends, even after an error.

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
| `Sandbox` | `await Sandbox.create()` | A Linux sandbox with its own kernel, memory and disk, nothing of yours shared with another customer; idle, it is paused with its memory kept and resumed where it was. |
| `FunctionMachine` | `await FunctionMachine.create()` | A function that answers HTTP with a handler in /app/index.ts (`export default { fetch(request) }`, as Cloudflare Workers and Vercel take one) on port 8080, reached at its preview. |
| `WebService` | `await WebService.create()` | A web service that keeps a web app in /app running on port 8080 (its Procfile's `web:`, else `npm start`, else `python3 app.py`, as Render and Heroku start one), reached at its preview. |
| `Worker` | `await Worker.create()` | A background worker that keeps code in /app running with no public address, such as a queue consumer or a bot (its Procfile's `worker:`, else `npm start`, else `python3 worker.py`, as Render and Heroku start one). |
| `Site` | `await Site.create()` | A site that serves the static files in /site on port 8080 (as Netlify and Vercel serve a build's output), reached at its preview. |
| `CiRunner` | `await CiRunner.create()` | A CI runner that runs a repository's checks to their end (its `run`) with git, Docker, Node, Bun, Python and a compiler, and stops billing its CPU and memory then. |
| `Browser` | `await Browser.create()` | A headless Chromium browser to open web pages with, driven over the Chrome DevTools Protocol at its preview on port 9222: one WebSocket address for Playwright's `connectOverCDP` and Puppeteer's `connect`, as Browserbase gives one. |
| `Desktop` | `await Desktop.create()` | A remote Linux desktop with Chromium, for agents that use a computer: screenshot returns what its screen shows and act moves and clicks its mouse and types on its keyboard. |
| `Container` | `await Container.create()` | A container that runs one OCI image from any public registry, as Docker runs it (its entrypoint and command, working directory, user and environment), every write kept on its own disk through crashes, idle stops and fresh starts: its create's `image` names it (`nginx:stable` when omitted), imported on its first use and kept a day for the next; its create's `url` opens the port of the image that answers HTTP. |
| `Build` | `await Build.create()` | An image's build: Docker's own builder (BuildKit), its run `runtime-image-build`, deleted once its image is made. |
| `Job` | `await Job.create()` | Deprecated: jobs are now cron jobs, at /v2/cron-jobs. |
| `PostgresMachine` | `await PostgresMachine.create()` | A PostgreSQL 18 database (runtime/postgres, with pgvector, PostGIS and pg_cron) on port 5432, its data on its own disk. |
| `MySQL` | `await MySQL.create()` | A MySQL 8.4 LTS database (runtime/mysql) on port 3306, its data on its own disk and every commit on it before it is acknowledged. |
| `KeyValueStore` | `await KeyValueStore.create()` | A Redis-compatible key-value store (KV), fast enough to be your cache. |
| `DocumentDatabase` | `await DocumentDatabase.create()` | A document database for apps written for MongoDB: its drivers and connection strings work unchanged on port 27017 (runtime/documentdb: PostgreSQL 18 with DocumentDB), every write on its disk before it is answered. |
| `SearchMachine` | `await SearchMachine.create()` | A search engine for full-text, vector and hybrid search, every write on disk before it is acknowledged. |
| `Queue` | `await Queue.create()` | A message queue on Redis streams, every message on disk before it is acknowledged. |
| `StreamMachine` | `await StreamMachine.create()` | Apache Kafka, every message on disk before it is acknowledged. |
| `AnalyticsDatabase` | `await AnalyticsDatabase.create()` | A ClickHouse analytics database, every insert on disk before it is answered. |
| `WorkflowsMachine` | `await WorkflowsMachine.create()` | A PostgreSQL 18 database (runtime/postgres) that keeps durable workflows. |
| `AuthMachine` | `await AuthMachine.create()` | Sign-in for your app's own users, on Better Auth, its users kept in your own Postgres. |
| `Image` | `await Image.create()` | What anything you run boots: a root filesystem, its environment and its start. |
| `Volume` | `await Volume.create()` | A disk that outlives what it is attached to. |
| `Project` | `await Project.create()` | A project: where everything you run, its storage, addresses and keys sit, each in one. |
| `Domain` | `await Domain.create()` | Your own hostname serving a port of anything you run, with HTTPS. |
| `Network` | `await Network.create()` | A private network: its members reach each other by name, over TCP. |

Every class above with `files` has `refresh`, `delete`, `pause`, `resume`, `exec`, `watchFiles`, `metrics`, `fork`, `restore`, `snapshot`, `update`, `screenshot`, `act`, `runCode`, `spawn`, `execStream`, `run.get`, `files.read`, `files.write`, `files.remove`, `files.stat`, `files.list`, `files.downloadFolder`, `files.uploadFolder`, `files.beginFolderUpload`, `files.writeFolderUpload`, `files.commitFolderUpload`, `files.abortFolderUpload`, `files.mkdir`, `files.rename`, `files.link`, `files.revokeLinks`, `processes.output`, `processes.write`, `processes.signal`, `processes.resize`, `processes.list`, `processes.follow`, `network.get`, `network.set`.

- `Sandbox` also has `previews.create`.
- `FunctionMachine` also has `invocations.create`, `invocations.get`.
- `Job` also has `run`.
- `PostgresMachine` also has `query`, `transaction`, `dump`, `load`, `connection`.
- `MySQL` also has `query`, `transaction`, `dump`, `connection`.
- `KeyValueStore` also has `connection`.
- `DocumentDatabase` also has `query`, `connection`.
- `SearchMachine` also has `connection`.
- `Queue` also has `connection`.
- `StreamMachine` also has `connection`.
- `AnalyticsDatabase` also has `connection`.
- `WorkflowsMachine` also has `connection`.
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

Put the project in this folder online, its database included, or run one command in a sandbox. Neither needs an install:

```bash no-run
npx withruntime up
npx withruntime run "echo hello"
```

`up` prints the app's address on standard output, private until you open it to everyone, and exits 0 once the app
answers ([Put a project online](https://withruntime.com/docs/up)). The first command prints a link to sign in, and a new
account adds a card. Every other verb is here too, with JSON as its answer:

```bash
npx withruntime login
npx withruntime sandboxes list
npx withruntime --help
```

The command reads `RUNTIME_API_KEY`, or the key that `login` saves.

Every API verb is also an MCP tool at Runtime's MCP server, `https://api.withruntime.com/mcp`: add that address to
your agent as a remote MCP server ([MCP](https://withruntime.com/docs/mcp)).

Code written for E2B, Daytona, Vercel Sandbox, Modal Sandboxes, Browserbase or Kernel runs on Runtime with that cloud's
own package and no code changed, by its settings: [SDKs](https://withruntime.com/docs/sdks). For Blaxel, Morph, Cloudflare
and Fly, change the import: `withruntime/blaxel`, `withruntime/morph`, `withruntime/cloudflare`, `withruntime/fly`. Code that
imports `withruntime/e2b`, `withruntime/daytona`, `withruntime/vercel` or `withruntime/modal` keeps working.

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
