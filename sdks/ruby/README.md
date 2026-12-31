# withruntime

The official client for [Runtime Cloud](https://withruntime.com). Runtime Cloud is a cheaper, faster, and better cloud for everything your code and your AI agents run: web services, sites, functions, cron jobs, containers, CI runners, browsers, desktops and sandboxes, with the databases, search and queues they need, all on one API, from every SDK and over MCP. Each of those nine costs less than the cloud it replaces, because you pay for the CPU your code uses, not the CPU you reserve, and for a CI runner by the second, and its page names the rivals it beats and by how much.

The client is generated from the API's OpenAPI description, so every product and every operation of
`https://api.withruntime.com/v2` is here, typed.

## Deploy an app

Run one command in your project's folder. It needs Node.js, whatever language the app is written in, and nothing else to install:

```bash no-run
npx withruntime up
```

It runs a Next.js, Express, FastAPI, Django, Flask, Ruby, Go or PHP app, a static site, a Dockerfile or a whole Docker
Compose file, creates the Postgres database the app needs, and prints its HTTPS URL. A coding agent can run it too: no config file, no dashboard. See [how it works](https://withruntime.com/docs/up), and how the cost compares with [Railway](https://withruntime.com/compare/railway-alternatives),
[Render](https://withruntime.com/compare/render-alternatives),
[Heroku](https://withruntime.com/compare/heroku-alternatives) and
[Vercel](https://withruntime.com/compare/vercel-alternatives).

Deploy an open-source app by name, with the database it needs: `npx withruntime up n8n`, `umami`, `ghost`,
`open-webui` and [more](https://withruntime.com/deploy).

## Run code written for another cloud

A program that uses E2B, Daytona, Modal Sandboxes, Vercel Sandbox, Browserbase or Kernel runs on Runtime Cloud with its own SDK, once you set its API URL and key. To try one run first without setting anything, put this before the command that starts it:

```bash no-run
npx withruntime switch -- node agent.js
```

It signs you in, points that one run at Runtime Cloud and changes no files. To switch for good, set the few environment variables its guide lists:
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
https://withruntime.com/account/keys and store it in a secret manager, never in source code or a URL.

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
| `Sandbox` | `runtime.sandboxes.create` | A Linux sandbox with its own kernel, memory and disk, isolated from other customers. |
| `FunctionMachine` | `runtime.functions.create` | A function that handles HTTP requests with the handler in /app/index.ts (`export default { fetch(request) }`, as on Cloudflare Workers and Vercel), on port 8080 at its URL. |
| `WebService` | `runtime.web_services.create` | A web service that runs the web app in /app on port 8080, reachable at its URL. |
| `Worker` | `runtime.workers.create` | A background worker that runs the code in /app without a public URL, such as a queue consumer or a bot. |
| `Site` | `runtime.sites.create` | A site that serves the static files in /site on port 8080 at its URL, as Netlify and Vercel serve a build's output. |
| `CiRunner` | `runtime.ci_runners.create` | A CI runner that runs a repository's checks (its `run` command) with git, Docker, Node.js, Bun, Python and a compiler. |
| `Browser` | `runtime.browsers.create` | A headless Chromium browser, controlled over the Chrome DevTools Protocol on port 9222: pass its WebSocket URL to Playwright's `connectOverCDP` or Puppeteer's `connect`. |
| `Desktop` | `runtime.desktops.create` | A remote Linux desktop with Chromium, for computer-use agents: `screenshot` returns the screen, and `act` controls the mouse and keyboard. |
| `Container` | `runtime.containers.create` | A container that runs an OCI image from any public registry, as Docker does (entrypoint and command, working directory, user and environment). |
| `Build` | `runtime.builds.create` | An image build: a machine that runs Docker's BuildKit and is deleted once the image is built. |
| `Job` | `runtime.jobs.create` | Deprecated: jobs are now cron jobs, at /v2/cron-jobs. |
| `PostgresMachine` | `runtime.postgres.create` | A PostgreSQL 18 database (runtime/postgres, with pgvector, PostGIS and pg_cron) on port 5432, with its own disk. |
| `MySQL` | `runtime.mysql.create` | A MySQL 8.4 LTS database (runtime/mysql) on port 3306, with its own disk and every commit on disk before it is acknowledged. |
| `KeyValueStore` | `runtime.key_value_stores.create` | A Redis-compatible key-value store (KV), fast enough to be your cache. |
| `DocumentDatabase` | `runtime.document_databases.create` | A document database for apps written for MongoDB. |
| `SearchMachine` | `runtime.search.create` | A search engine for full-text, vector and hybrid search, with every write on disk before it is acknowledged. |
| `Queue` | `runtime.queues.create` | A message queue on Redis streams, with every message on disk before it is acknowledged. |
| `StreamMachine` | `runtime.streams.create` | Apache Kafka, with every message on disk before it is acknowledged. |
| `AnalyticsDatabase` | `runtime.analytics_databases.create` | A ClickHouse analytics database, with every insert on disk before it is acknowledged. |
| `WorkflowsMachine` | `runtime.workflows.create` | A PostgreSQL 18 database (runtime/postgres) that stores durable workflows. |
| `AuthMachine` | `runtime.auth.create` | Sign-in for your app's users, on Better Auth, with users stored in your own Postgres. |
| `Image` | `runtime.images.create` | An image that machines boot from: a root filesystem, environment and start command. |
| `Volume` | `runtime.volumes.create` | A persistent disk that is independent of the machine it is attached to. |
| `Project` | `runtime.projects.create` | A project contains machines, storage, addresses and keys. |
| `Domain` | `runtime.domains.create` | Your own hostname for a port of one of your machines, with HTTPS. |
| `Network` | `runtime.networks.create` | A private network, where members can reach each other by name over TCP. |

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

The client retries a rate-limited (429) or unavailable (503) response, and a lost connection on a call that is safe to retry, up to `max_retries` times (default 3). Every write sends an `Idempotency-Key` header, generated when you do not pass `idempotency_key:`, so a retry never runs a write twice.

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
- How Runtime compares, with the date each rate was checked: https://withruntime.com/compare/best-sandbox-for-ai-agents
- Alternatives to E2B: https://withruntime.com/compare/e2b-alternatives
- Status: https://status.withruntime.com
- Support: support@withruntime.com

## License

Apache-2.0
