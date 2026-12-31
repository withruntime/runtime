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
gem install withruntime
```

Ruby 3.2 or later. The gem has no runtime dependencies.

## Authentication

The client reads your API key from `RUNTIME_API_KEY`, or else the key `npx withruntime login` saved on this computer
(it prints a link to approve in your browser, and no key is copied). On a server or in CI, create a key at
https://withruntime.com/account/keys and keep it in a secret manager, never in source code or a URL.

## Quickstart

```ruby
require "withruntime"

runtime = Withruntime::Runtime.new
sandbox = runtime.sandboxes.create
begin
  sandbox.files.write("/workspace/invoice.py", "print(sum([125, 250, 375]))\n")
  result = sandbox.exec("python3 /workspace/invoice.py")
  puts result.exit_code, result.stdout # 0, 750
ensure
  sandbox.delete
end
```

## Configuration

```ruby
runtime = Withruntime::Runtime.new(
  api_key: ENV.fetch("RUNTIME_API_KEY"),   # the default
  project: "prj_...",                      # default: RUNTIME_PROJECT
  base_url: "https://api.withruntime.com", # default: RUNTIME_API_URL
  max_retries: 3
)
sandbox = runtime.sandboxes.create(vcpu: 4, memory_gb: 8)
```

## Products

| Class | Create one | What it is |
| --- | --- | --- |
| `Sandbox` | `runtime.sandboxes.create` | A Linux sandbox with its own kernel, memory and disk, nothing of yours shared with another customer; idle, it is paused with its memory kept and resumed where it was. |
| `FunctionMachine` | `runtime.functions.create` | A function that answers HTTP with a handler in /app/index.ts (`export default { fetch(request) }`, as Cloudflare Workers and Vercel take one) on port 8080, reached at its preview. |
| `WebService` | `runtime.web_services.create` | A web service that keeps a web app in /app running on port 8080 (its Procfile's `web:`, else `npm start`, else `python3 app.py`, as Render and Heroku start one), reached at its preview. |
| `Worker` | `runtime.workers.create` | A background worker that keeps code in /app running with no public address, such as a queue consumer or a bot (its Procfile's `worker:`, else `npm start`, else `python3 worker.py`, as Render and Heroku start one). |
| `Site` | `runtime.sites.create` | A site that serves the static files in /site on port 8080 (as Netlify and Vercel serve a build's output), reached at its preview. |
| `CiRunner` | `runtime.ci_runners.create` | A CI runner that runs a repository's checks to their end (its `run`) with git, Docker, Node, Bun, Python and a compiler, and stops billing its CPU and memory then. |
| `Browser` | `runtime.browsers.create` | A headless Chromium browser to open web pages with, driven over the Chrome DevTools Protocol at its preview on port 9222: one WebSocket address for Playwright's `connectOverCDP` and Puppeteer's `connect`, as Browserbase gives one. |
| `Desktop` | `runtime.desktops.create` | A remote Linux desktop with Chromium, for agents that use a computer: screenshot returns what its screen shows and act moves and clicks its mouse and types on its keyboard. |
| `Container` | `runtime.containers.create` | A container that runs one OCI image from any public registry, as Docker runs it (its entrypoint and command, working directory, user and environment), every write kept on its own disk through crashes, idle stops and fresh starts: its create's `image` names it (`nginx:stable` when omitted), imported on its first use and kept a day for the next; its create's `url` opens the port of the image that answers HTTP. |
| `Build` | `runtime.builds.create` | An image's build: Docker's own builder (BuildKit), its run `runtime-image-build`, deleted once its image is made. |
| `Job` | `runtime.jobs.create` | Deprecated: jobs are now cron jobs, at /v2/cron-jobs. |
| `PostgresMachine` | `runtime.postgres.create` | A PostgreSQL 18 database (runtime/postgres, with pgvector, PostGIS and pg_cron) on port 5432, its data on its own disk. |
| `MySQL` | `runtime.mysql.create` | A MySQL 8.4 LTS database (runtime/mysql) on port 3306, its data on its own disk and every commit on it before it is acknowledged. |
| `KeyValueStore` | `runtime.key_value_stores.create` | A Redis-compatible key-value store (KV), fast enough to be your cache. |
| `DocumentDatabase` | `runtime.document_databases.create` | A document database for apps written for MongoDB: its drivers and connection strings work unchanged on port 27017 (runtime/documentdb: PostgreSQL 18 with DocumentDB), every write on its disk before it is answered. |
| `SearchMachine` | `runtime.search.create` | A search engine for full-text, vector and hybrid search, every write on disk before it is acknowledged. |
| `Queue` | `runtime.queues.create` | A message queue on Redis streams, every message on disk before it is acknowledged. |
| `StreamMachine` | `runtime.streams.create` | Apache Kafka, every message on disk before it is acknowledged. |
| `AnalyticsDatabase` | `runtime.analytics_databases.create` | A ClickHouse analytics database, every insert on disk before it is answered. |
| `WorkflowsMachine` | `runtime.workflows.create` | A PostgreSQL 18 database (runtime/postgres) that keeps durable workflows. |
| `AuthMachine` | `runtime.auth.create` | Sign-in for your app's own users, on Better Auth, its users kept in your own Postgres. |
| `Image` | `runtime.images.create` | What anything you run boots: a root filesystem, its environment and its start. |
| `Volume` | `runtime.volumes.create` | A disk that outlives what it is attached to. |
| `Project` | `runtime.projects.create` | A project: where everything you run, its storage, addresses and keys sit, each in one. |
| `Domain` | `runtime.domains.create` | Your own hostname serving a port of anything you run, with HTTPS. |
| `Network` | `runtime.networks.create` | A private network: its members reach each other by name, over TCP. |

Every class above with `files` has `refresh`, `delete`, `pause`, `resume`, `exec`, `watch_files`, `metrics`, `fork`, `restore`, `snapshot`, `update`, `screenshot`, `act`, `run_code`, `exec_stream`, `run.get`, `files.read`, `files.write`, `files.remove`, `files.stat`, `files.list`, `files.download_folder`, `files.upload_folder`, `files.begin_folder_upload`, `files.write_folder_upload`, `files.commit_folder_upload`, `files.abort_folder_upload`, `files.mkdir`, `files.rename`, `files.link`, `files.revoke_links`, `processes.output`, `processes.write`, `processes.signal`, `processes.resize`, `processes.list`, `processes.follow`, `network.get`, `network.set`.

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

Every error the API returns is raised as a `Withruntime::ApiError` with `code`, `message`, `status`,
`request_id`, `hint` (what to do next), `param`, `details`, `retryable` and `retry_after_ms`:

```ruby
begin
  runtime.sandboxes.get("sbx_missing")
rescue Withruntime::ApiError => e
  raise unless e.status == 404
  puts e.code, e.hint, e.request_id
end
```

## Retries and idempotency

The client retries a rate-limited (429) or unavailable (503) answer, and a lost connection on a call that is safe to send again, up to `max_retries` times (default 3). Every write sends an `Idempotency-Key` header, generated when you do not pass `idempotency_key:`, so a retry never runs a write twice.

## Lists

A `list` call returns one page: its `items`, and `next`, the cursor of the next page or `nil`:

```ruby
cursor = nil
loop do
  page = runtime.sandboxes.list(state: "running", cursor: cursor)
  page.items.each { |s| puts s.id }
  break unless (cursor = page.next)
end
```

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
