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
go get withruntime.com/go/v2
```

Go 1.25.0 or later. The module has no dependencies outside the standard library.

## Authentication

The client reads your API key from `RUNTIME_API_KEY`, or else the key `npx withruntime login` saved on this computer
(it prints a link to approve in your browser, and no key is copied). On a server or in CI, create a key at
https://withruntime.com/account/keys and keep it in a secret manager, never in source code or a URL.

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
| `Sandbox` | `rt.Sandboxes.Create(ctx, …, nil)` | A Linux sandbox with its own kernel, memory and disk, nothing of yours shared with another customer; idle, it is paused with its memory kept and resumed where it was. |
| `FunctionMachine` | `rt.Functions.Create(ctx, …, nil)` | A function that answers HTTP with a handler in /app/index.ts (`export default { fetch(request) }`, as Cloudflare Workers and Vercel take one) on port 8080, reached at its preview. |
| `WebService` | `rt.WebServices.Create(ctx, …, nil)` | A web service that keeps a web app in /app running on port 8080 (its Procfile's `web:`, else `npm start`, else `python3 app.py`, as Render and Heroku start one), reached at its preview. |
| `Worker` | `rt.Workers.Create(ctx, …, nil)` | A background worker that keeps code in /app running with no public address, such as a queue consumer or a bot (its Procfile's `worker:`, else `npm start`, else `python3 worker.py`, as Render and Heroku start one). |
| `Site` | `rt.Sites.Create(ctx, …, nil)` | A site that serves the static files in /site on port 8080 (as Netlify and Vercel serve a build's output), reached at its preview. |
| `CiRunner` | `rt.CiRunners.Create(ctx, …, nil)` | A CI runner that runs a repository's checks to their end (its `run`) with git, Docker, Node, Bun, Python and a compiler, and stops billing its CPU and memory then. |
| `Browser` | `rt.Browsers.Create(ctx, …, nil)` | A headless Chromium browser to open web pages with, driven over the Chrome DevTools Protocol at its preview on port 9222: one WebSocket address for Playwright's `connectOverCDP` and Puppeteer's `connect`, as Browserbase gives one. |
| `Desktop` | `rt.Desktops.Create(ctx, …, nil)` | A remote Linux desktop with Chromium, for agents that use a computer: screenshot returns what its screen shows and act moves and clicks its mouse and types on its keyboard. |
| `Container` | `rt.Containers.Create(ctx, …, nil)` | A container that runs one OCI image from any public registry, as Docker runs it (its entrypoint and command, working directory, user and environment), every write kept on its own disk through crashes, idle stops and fresh starts: its create's `image` names it (`nginx:stable` when omitted), imported on its first use and kept a day for the next; its create's `url` opens the port of the image that answers HTTP. |
| `Build` | `rt.Builds.Create(ctx, …, nil)` | An image's build: Docker's own builder (BuildKit), its run `runtime-image-build`, deleted once its image is made. |
| `Job` | `rt.Jobs.Create(ctx, …, nil)` | Deprecated: jobs are now cron jobs, at /v2/cron-jobs. |
| `PostgresMachine` | `rt.Postgres.Create(ctx, …, nil)` | A PostgreSQL 18 database (runtime/postgres, with pgvector, PostGIS and pg_cron) on port 5432, its data on its own disk. |
| `MySQL` | `rt.Mysql.Create(ctx, …, nil)` | A MySQL 8.4 LTS database (runtime/mysql) on port 3306, its data on its own disk and every commit on it before it is acknowledged. |
| `KeyValueStore` | `rt.KeyValueStores.Create(ctx, …, nil)` | A Redis-compatible key-value store (KV), fast enough to be your cache. |
| `DocumentDatabase` | `rt.DocumentDatabases.Create(ctx, …, nil)` | A document database for apps written for MongoDB: its drivers and connection strings work unchanged on port 27017 (runtime/documentdb: PostgreSQL 18 with DocumentDB), every write on its disk before it is answered. |
| `SearchMachine` | `rt.Search.Create(ctx, …, nil)` | A search engine for full-text, vector and hybrid search, every write on disk before it is acknowledged. |
| `Queue` | `rt.Queues.Create(ctx, …, nil)` | A message queue on Redis streams, every message on disk before it is acknowledged. |
| `StreamMachine` | `rt.Streams.Create(ctx, …, nil)` | Apache Kafka, every message on disk before it is acknowledged. |
| `AnalyticsDatabase` | `rt.AnalyticsDatabases.Create(ctx, …, nil)` | A ClickHouse analytics database, every insert on disk before it is answered. |
| `WorkflowsMachine` | `rt.Workflows.Create(ctx, …, nil)` | A PostgreSQL 18 database (runtime/postgres) that keeps durable workflows. |
| `AuthMachine` | `rt.Auth.Create(ctx, …, nil)` | Sign-in for your app's own users, on Better Auth, its users kept in your own Postgres. |
| `Image` | `rt.Images.Create(ctx, …, nil)` | What anything you run boots: a root filesystem, its environment and its start. |
| `Volume` | `rt.Volumes.Create(ctx, …, nil)` | A disk that outlives what it is attached to. |
| `Project` | `rt.Projects.Create(ctx, …, nil)` | A project: where everything you run, its storage, addresses and keys sit, each in one. |
| `Domain` | `rt.Domains.Create(ctx, …, nil)` | Your own hostname serving a port of anything you run, with HTTPS. |
| `Network` | `rt.Networks.Create(ctx, …, nil)` | A private network: its members reach each other by name, over TCP. |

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

The client retries a rate-limited (429) or unavailable (503) answer, and a lost connection on a call that is safe to send again, up to `MaxRetries` times (default 3). Every write sends an `Idempotency-Key` header, generated when `RequestOptions.IdempotencyKey` is empty, so a retry never runs a write twice. The `context.Context` you pass cancels a call.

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
- How Runtime compares, each rate with the day it was read: https://withruntime.com/compare/best-sandbox-for-ai-agents
- Alternatives to E2B: https://withruntime.com/compare/e2b-alternatives
- Status: https://status.withruntime.com
- Support: support@withruntime.com

## License

Apache-2.0
