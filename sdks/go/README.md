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
go get withruntime.com/go/v2
```

Go 1.25.0 or later. The module has no dependencies outside the standard library.

## Authentication

The client reads your API key from `RUNTIME_API_KEY`, or else the key `npx withruntime login` saved on this computer
(it prints a link to approve in your browser, and no key is copied). On a server or in CI, create a key at
https://withruntime.com/account/keys and store it in a secret manager, never in source code or a URL.

## Quickstart

```go
package main

import (
	"context"
	"fmt"
	"log"

	runtime "withruntime.com/go/v2/generated"
)

func main() {
	ctx := context.Background()
	rt := runtime.New(runtime.Options{}) // reads RUNTIME_API_KEY

	sbx, err := rt.Sandboxes.Create(ctx, runtime.SandboxCreate{}, nil)
	if err != nil {
		log.Fatal(err)
	}
	defer sbx.Delete(ctx, nil)

	if _, err := sbx.Files.Write(ctx, "/workspace/invoice.py", []byte("print(sum([125, 250, 375]))\n"), nil, nil); err != nil {
		log.Fatal(err)
	}
	p, err := sbx.Exec(ctx, "python3 /workspace/invoice.py", nil, nil)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(*p.ExitCode, *p.Stdout) // 0 750
}
```

The client is the package `withruntime.com/go/v2/generated`.

## Configuration

```go
rt := runtime.New(runtime.Options{
	APIKey:     os.Getenv("RUNTIME_API_KEY"), // the default
	Project:    "prj_...",                    // default: RUNTIME_PROJECT
	BaseURL:    "https://api.withruntime.com", // default: RUNTIME_API_URL
	MaxRetries: 3,                            // 0 means 3, -1 none
})
```

## Products

| Class | Create one | What it is |
| --- | --- | --- |
| `Sandbox` | `rt.Sandboxes.Create(ctx, …, nil)` | A Linux sandbox with its own kernel, memory and disk, isolated from other customers. |
| `FunctionMachine` | `rt.Functions.Create(ctx, …, nil)` | A function that handles HTTP requests with the handler in /app/index.ts (`export default { fetch(request) }`, as on Cloudflare Workers and Vercel), on port 8080 at its URL. |
| `WebService` | `rt.WebServices.Create(ctx, …, nil)` | A web service that runs the web app in /app on port 8080, reachable at its URL. |
| `Worker` | `rt.Workers.Create(ctx, …, nil)` | A background worker that runs the code in /app without a public URL, such as a queue consumer or a bot. |
| `Site` | `rt.Sites.Create(ctx, …, nil)` | A site that serves the static files in /site on port 8080 at its URL, as Netlify and Vercel serve a build's output. |
| `CiRunner` | `rt.CiRunners.Create(ctx, …, nil)` | A CI runner that runs a repository's checks (its `run` command) with git, Docker, Node.js, Bun, Python and a compiler. |
| `Browser` | `rt.Browsers.Create(ctx, …, nil)` | A headless Chromium browser, controlled over the Chrome DevTools Protocol on port 9222: pass its WebSocket URL to Playwright's `connectOverCDP` or Puppeteer's `connect`. |
| `Desktop` | `rt.Desktops.Create(ctx, …, nil)` | A remote Linux desktop with Chromium, for computer-use agents: `screenshot` returns the screen, and `act` controls the mouse and keyboard. |
| `Container` | `rt.Containers.Create(ctx, …, nil)` | A container that runs an OCI image from any public registry, as Docker does (entrypoint and command, working directory, user and environment). |
| `Build` | `rt.Builds.Create(ctx, …, nil)` | An image build: a machine that runs Docker's BuildKit and is deleted once the image is built. |
| `Job` | `rt.Jobs.Create(ctx, …, nil)` | Deprecated: jobs are now cron jobs, at /v2/cron-jobs. |
| `PostgresMachine` | `rt.Postgres.Create(ctx, …, nil)` | A PostgreSQL 18 database (runtime/postgres, with pgvector, PostGIS and pg_cron) on port 5432, with its own disk. |
| `MySQL` | `rt.Mysql.Create(ctx, …, nil)` | A MySQL 8.4 LTS database (runtime/mysql) on port 3306, with its own disk and every commit on disk before it is acknowledged. |
| `KeyValueStore` | `rt.KeyValueStores.Create(ctx, …, nil)` | A Redis-compatible key-value store (KV), fast enough to be your cache. |
| `DocumentDatabase` | `rt.DocumentDatabases.Create(ctx, …, nil)` | A document database for apps written for MongoDB. |
| `SearchMachine` | `rt.Search.Create(ctx, …, nil)` | A search engine for full-text, vector and hybrid search, with every write on disk before it is acknowledged. |
| `Queue` | `rt.Queues.Create(ctx, …, nil)` | A message queue on Redis streams, with every message on disk before it is acknowledged. |
| `StreamMachine` | `rt.Streams.Create(ctx, …, nil)` | Apache Kafka, with every message on disk before it is acknowledged. |
| `AnalyticsDatabase` | `rt.AnalyticsDatabases.Create(ctx, …, nil)` | A ClickHouse analytics database, with every insert on disk before it is acknowledged. |
| `WorkflowsMachine` | `rt.Workflows.Create(ctx, …, nil)` | A PostgreSQL 18 database (runtime/postgres) that stores durable workflows. |
| `AuthMachine` | `rt.Auth.Create(ctx, …, nil)` | Sign-in for your app's users, on Better Auth, with users stored in your own Postgres. |
| `Image` | `rt.Images.Create(ctx, …, nil)` | An image that machines boot from: a root filesystem, environment and start command. |
| `Volume` | `rt.Volumes.Create(ctx, …, nil)` | A persistent disk that is independent of the machine it is attached to. |
| `Project` | `rt.Projects.Create(ctx, …, nil)` | A project contains machines, storage, addresses and keys. |
| `Domain` | `rt.Domains.Create(ctx, …, nil)` | Your own hostname for a port of one of your machines, with HTTPS. |
| `Network` | `rt.Networks.Create(ctx, …, nil)` | A private network, where members can reach each other by name over TCP. |

Every class above with `files` has `Refresh`, `Delete`, `Pause`, `Resume`, `Exec`, `WatchFiles`, `Metrics`, `Fork`, `Restore`, `Snapshot`, `Update`, `Screenshot`, `Act`, `RunCode`, `ExecStream`, `Run.Get`, `Files.Read`, `Files.Write`, `Files.Remove`, `Files.Stat`, `Files.List`, `Files.DownloadFolder`, `Files.UploadFolder`, `Files.BeginFolderUpload`, `Files.WriteFolderUpload`, `Files.CommitFolderUpload`, `Files.AbortFolderUpload`, `Files.Mkdir`, `Files.Rename`, `Files.Link`, `Files.RevokeLinks`, `Processes.Output`, `Processes.Write`, `Processes.Signal`, `Processes.Resize`, `Processes.List`, `Processes.Follow`, `Network.Get`, `Network.Set`.

- `Sandbox` also has `Previews.Create`.
- `FunctionMachine` also has `Invocations.Create`, `Invocations.Get`.
- `Job` also has `Run`.
- `PostgresMachine` also has `Query`, `Transaction`, `Dump`, `Load`, `Connection`.
- `MySQL` also has `Query`, `Transaction`, `Dump`, `Connection`.
- `KeyValueStore` also has `Connection`.
- `DocumentDatabase` also has `Query`, `Connection`.
- `SearchMachine` also has `Connection`.
- `Queue` also has `Connection`.
- `StreamMachine` also has `Connection`.
- `AnalyticsDatabase` also has `Connection`.
- `WorkflowsMachine` also has `Connection`.
- `Image` also has `Logs`.
- `Project` also has `Limits`.
- `Domain` also has `Verify`.

The API's other resources (keys, projects, roles, secrets, snapshots, webhooks, usage and more) are clients on the
runtime object. The [docs](https://withruntime.com/docs) give each product its API reference.

## Errors

Every error the API returns is a `*runtime.Error` with `Code`, `Message`, `Status`, `RequestID`, `Hint`, `Param`
and `Retryable`. Match an error family with `errors.Is`:

```go
_, err := rt.Sandboxes.Get(ctx, "sbx_missing", runtime.SandboxGetQuery{}, nil)
if errors.Is(err, runtime.ErrNotFound) {
	var e *runtime.Error
	errors.As(err, &e)
	fmt.Println(e.Code, e.RequestID)
}
```

## Retries and idempotency

The client retries a rate-limited (429) or unavailable (503) response, and a lost connection on a call that is safe to retry, up to `MaxRetries` times (default 3). Every write sends an `Idempotency-Key` header, generated when `RequestOptions.IdempotencyKey` is empty, so a retry never runs a write twice. The `context.Context` you pass cancels a call.

## Lists

`List` returns one page; `ListAll` iterates every item across pages:

```go
for s, err := range rt.Sandboxes.ListAll(ctx, runtime.SandboxListQuery{State: runtime.Ptr("running")}, nil) {
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(s.ID)
}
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
