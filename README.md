# Runtime

[![withruntime/runtime MCP server](https://glama.ai/mcp/servers/withruntime/runtime/badges/score.svg)](https://glama.ai/mcp/servers/withruntime/runtime)

The SDKs, CLI, MCP server and agent integrations for [Runtime Cloud](https://withruntime.com),
a cheaper, faster, and better cloud for everything your code and your AI agents run: sandboxes, web services,
cron jobs, functions, sites, containers, CI runners, browsers and desktops, all on one API. You pay for the
CPU your code uses, not the CPU you reserve, and for a CI runner by the second.

```bash
npm install withruntime   # TypeScript SDK, the `runtime` CLI and the MCP server
pip install withruntime   # Python SDK, sync and async
```

```ts
import { Sandbox } from "withruntime";

const sbx = await Sandbox.create();
const result = await sbx.exec("python3 -c 'print(6 * 7)'");
console.log(result.exitCode, result.stdout);
await sbx.delete();
```

```python
from withruntime import Sandbox

with Sandbox.create() as sbx:
    result = sbx.exec("python3 -c 'print(6 * 7)'")
    print(result.exit_code, result.stdout)
```

## Put an app online

Run one command in your project's folder, with nothing installed:

```bash
npx withruntime up
```

It runs a Next.js, SvelteKit, Express, NestJS, FastAPI, Django, Flask, Rails, Laravel, Symfony, Spring Boot or Go app, a bot or a queue's worker, a static site, a Dockerfile or a whole Docker
Compose file, makes the Postgres the app needs, and prints its HTTPS address. A coding agent can run it as it is: no
config file, no dashboard. [How it works](https://withruntime.com/docs/up).

Each guide was run on the live cloud before it was written:

| Guide | Its files |
| --- | --- |
| [Move an Anything app before it goes offline](https://withruntime.com/how-to/deploy-anything-app) | — |
| [Deploy a Bolt app on your own hosting](https://withruntime.com/how-to/deploy-bolt-app) | — |
| [Deploy a BullMQ worker with Redis](https://withruntime.com/how-to/deploy-bullmq-worker) | [examples/bullmq-worker](examples/bullmq-worker) |
| [Deploy a Celery worker with Redis](https://withruntime.com/how-to/deploy-celery-worker) | [examples/celery-worker](examples/celery-worker) |
| [Deploy an app you built with Claude Code](https://withruntime.com/how-to/deploy-claude-code-app) | — |
| [Move a Deno Deploy app, or deploy any Deno app](https://withruntime.com/how-to/deploy-deno-app) | — |
| [Host a Discord bot 24/7](https://withruntime.com/how-to/deploy-discord-bot) | [examples/discord-bot](examples/discord-bot) |
| [Deploy a Django app with Postgres](https://withruntime.com/how-to/deploy-django-postgres) | — |
| [Deploy a Docker Compose app with one command](https://withruntime.com/how-to/deploy-docker-compose) | [examples/docker-compose](examples/docker-compose) |
| [Deploy an Emergent app on your own hosting](https://withruntime.com/how-to/deploy-emergent-app) | — |
| [Deploy a Node.js and Express app with Postgres](https://withruntime.com/how-to/deploy-express-postgres) | [examples/express-postgres](examples/express-postgres) |
| [Deploy a FastAPI app with Postgres](https://withruntime.com/how-to/deploy-fastapi-postgres) | [examples/fastapi-postgres](examples/fastapi-postgres) |
| [Move a Firebase Studio app to your own hosting](https://withruntime.com/how-to/deploy-firebase-studio-app) | — |
| [Deploy a Flask app with a Postgres database](https://withruntime.com/how-to/deploy-flask-postgres) | [examples/flask-postgres](examples/flask-postgres) |
| [Deploy a Go app with Postgres](https://withruntime.com/how-to/deploy-go-postgres) | — |
| [Deploy a Google AI Studio app on your own hosting](https://withruntime.com/how-to/deploy-google-ai-studio-app) | — |
| [Deploy a Laravel app with Postgres, MySQL or SQLite](https://withruntime.com/how-to/deploy-laravel) | — |
| [Deploy a Lovable app on your own hosting](https://withruntime.com/how-to/deploy-lovable-app) | — |
| [Host an MCP server](https://withruntime.com/how-to/deploy-mcp-server) | [examples/mcp-server](examples/mcp-server) |
| [Deploy a NestJS app with Postgres](https://withruntime.com/how-to/deploy-nestjs) | — |
| [Deploy a Next.js app without a Dockerfile](https://withruntime.com/how-to/deploy-nextjs) | — |
| [Deploy a Rails app with Postgres](https://withruntime.com/how-to/deploy-rails) | — |
| [Deploy a Replit app on your own hosting](https://withruntime.com/how-to/deploy-replit-app) | — |
| [Move a Rocket.new app before it goes offline](https://withruntime.com/how-to/deploy-rocket-app) | — |
| [Deploy a Socket.IO or WebSocket server](https://withruntime.com/how-to/deploy-socket-io-websockets) | [examples/socket-io-websockets](examples/socket-io-websockets) |
| [Deploy a Spring Boot app with Postgres](https://withruntime.com/how-to/deploy-spring-boot) | — |
| [Deploy a Streamlit app, private or public](https://withruntime.com/how-to/deploy-streamlit-app) | [examples/streamlit-app](examples/streamlit-app) |
| [Deploy a SvelteKit app outside Vercel](https://withruntime.com/how-to/deploy-sveltekit) | — |
| [Deploy a Symfony app with Postgres](https://withruntime.com/how-to/deploy-symfony) | — |
| [Host a Telegram bot](https://withruntime.com/how-to/deploy-telegram-bot) | [examples/telegram-bot](examples/telegram-bot) |
| [Deploy a v0 app on your own hosting](https://withruntime.com/how-to/deploy-v0-app) | — |
| [Move a Val Town app before it stops](https://withruntime.com/how-to/deploy-val-town-app) | — |

## Open-source apps

Each of these goes online by its name, with the database it needs, its passwords made and its data kept through every
update. Each folder holds the one Compose file it takes, which runs on any machine with Docker too.

| App | What it is | Online with |
| --- | --- | --- |
| [Activepieces](self-host/activepieces) | an open Zapier with its own Postgres | `npx withruntime up activepieces` |
| [AnythingLLM](self-host/anythingllm) | chat with your own documents | `npx withruntime up anythingllm` |
| [BookStack](self-host/bookstack) | a manual your team can find things in | `npx withruntime up bookstack` |
| [Chatwoot](self-host/chatwoot) | a shared inbox and live chat, like Intercom | `npx withruntime up chatwoot` |
| [Directus](self-host/directus) | a headless CMS with its own Postgres | `npx withruntime up directus` |
| [Docmost](self-host/docmost) | a team wiki like Notion or Confluence | `npx withruntime up docmost` |
| [Flowise](self-host/flowise) | AI agents you draw, Postgres included | `npx withruntime up flowise` |
| [Ghost](self-host/ghost) | a blog and newsletter with its own MySQL 8 | `npx withruntime up ghost` |
| [Gitea](self-host/gitea) | your own Git server with pull requests | `npx withruntime up gitea` |
| [GlitchTip](self-host/glitchtip) | error tracking that Sentry's SDKs talk to | `npx withruntime up glitchtip` |
| [Grafana](self-host/grafana) | dashboards and alerts for everything you run | `npx withruntime up grafana` |
| [Hermes Agent](self-host/hermes) | Nous Research's agent that learns how you work, awake day and night and online in a minute. It has a machine and an HTTPS address of its own, with its web app behind a password. | `npx withruntime up hermes` |
| [Jenkins](self-host/jenkins) | your own build server | `npx withruntime up jenkins` |
| [Kestra](self-host/kestra) | data pipelines and jobs written in YAML | `npx withruntime up kestra` |
| [Keycloak](self-host/keycloak) | single sign-on for everything you run | `npx withruntime up keycloak` |
| [Label Studio](self-host/label-studio) | label data for training and evals | `npx withruntime up label-studio` |
| [Langfuse](self-host/langfuse) | traces, evals and prompts for your LLM app | `npx withruntime up langfuse` |
| [LibreChat](self-host/librechat) | one chat for every model your team uses | `npx withruntime up librechat` |
| [listmonk](self-host/listmonk) | newsletters to as many people as you like | `npx withruntime up listmonk` |
| [LiteLLM](self-host/litellm) | one OpenAI-style address for every model | `npx withruntime up litellm` |
| [Mattermost](self-host/mattermost) | team chat with your whole history | `npx withruntime up mattermost` |
| [Meilisearch](self-host/meilisearch) | search that answers as people type | `npx withruntime up meilisearch` |
| [Metabase](self-host/metabase) | dashboards over your databases | `npx withruntime up metabase` |
| [Miniflux](self-host/miniflux) | a fast, quiet RSS reader | `npx withruntime up miniflux` |
| [n8n](self-host/n8n) | workflow automation with its own Postgres | `npx withruntime up n8n` |
| [Nextcloud](self-host/nextcloud) | files, calendars and contacts for a team | `npx withruntime up nextcloud` |
| [NocoDB](self-host/nocodb) | your own Airtable over real Postgres | `npx withruntime up nocodb` |
| [Open WebUI](self-host/open-webui) | a private AI chat for your team | `npx withruntime up open-webui` |
| [OpenClaw](self-host/openclaw) | your own AI assistant, awake day and night | `npx withruntime up openclaw` |
| [Paperless-ngx](self-host/paperless) | scans you can search | `npx withruntime up paperless` |
| [Plausible](self-host/plausible) | light, cookie-free web analytics | `npx withruntime up plausible` |
| [Qdrant](self-host/qdrant) | a vector database behind a key | `npx withruntime up qdrant` |
| [Twenty](self-host/twenty) | a modern CRM with an API for all of it | `npx withruntime up twenty` |
| [Umami](self-host/umami) | cookie-free analytics, Postgres included | `npx withruntime up umami` |
| [Uptime Kuma](self-host/uptime-kuma) | monitoring from outside your servers | `npx withruntime up uptime-kuma` |
| [Vaultwarden](self-host/vaultwarden) | a Bitwarden server for your family or team | `npx withruntime up vaultwarden` |
| [Vikunja](self-host/vikunja) | shared to-do lists, boards and timelines | `npx withruntime up vikunja` |
| [Wiki.js](self-host/wikijs) | documentation in Markdown, with a Postgres | `npx withruntime up wikijs` |
| [Windmill](self-host/windmill) | scripts turned into jobs, flows and small apps | `npx withruntime up windmill` |
| [WordPress](self-host/wordpress) | your site, its editor and its database | `npx withruntime up wordpress` |

## Sign in

The client reads `RUNTIME_API_KEY`, or the connection `npx withruntime login`
saved on this machine. Running anything needs a card:
where the trial is given it is $0 that day, and elsewhere it starts a plan, charged that day. The [quickstart](https://withruntime.com/docs/start) takes it from there.

## Run AI benchmarks

The Python package runs agent benchmarks with every trial in a cloud sandbox of its own.
[Harbor](https://withruntime.com/integrations/harbor), the harness of Terminal-Bench 2.0, takes it by one flag:

```bash
pip install -U harbor withruntime
harbor run -d terminal-bench@2.0 -a oracle \
  --env withruntime.harbor:RuntimeEnvironment --n-tasks 5 -n 5
```

[SWE-bench by mini-swe-agent](https://withruntime.com/integrations/mini-swe-agent) runs through `runtime-docker`, and
[Inspect AI](https://withruntime.com/integrations/inspect-ai) evals by `--sandbox runtime`.

## MCP server

The MCP server gives an agent every Runtime product as tools, at
`https://api.withruntime.com/mcp` (MCP Streamable HTTP). Claude Code:

```bash
claude mcp add --transport http runtime https://api.withruntime.com/mcp
```

Cursor, VS Code and other clients take the same address. The client signs in
through the browser; in CI, send `Authorization: Bearer $RUNTIME_API_KEY`
instead. The server is in the official MCP Registry as
`com.withruntime/runtime`. Details:
[withruntime.com/docs/mcp](https://withruntime.com/docs/mcp).

## What is here

| Path                                                                              | What it is                                                                                                                  |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `packages/cloud-sdk`                                                              | The TypeScript SDK, the `runtime` CLI and the MCP server: [`withruntime`](https://www.npmjs.com/package/withruntime) on npm |
| `sdks/python`                                                                     | The Python SDK: [`withruntime`](https://pypi.org/project/withruntime/) on PyPI                                              |
| `sdks/python/integrations/langchain-withruntime`                                  | LangChain and Deep Agents sandbox backend                                                                                   |
| `sdks/go`, `sdks/java`, `sdks/ruby`                                               | The Go, Java and Ruby SDKs                                                                                                  |
| `integrations/pydantic-ai`, `google-adk`, `smolagents`                            | Pydantic AI, Google ADK and smolagents integrations, each `<name>-withruntime` on PyPI                                      |
| `integrations/claude-code`, `codex`, `cursor`, `gemini-cli`, `vscode`, `windsurf` | Skills, rules and MCP settings for coding agents                                                                            |
| `packages/cloud-guide/docs`                                                       | The guides served at [withruntime.com/docs](https://withruntime.com/docs), which the SDK tests check samples against        |

## Documentation

- [Start](https://withruntime.com/docs/start)
- [TypeScript](https://withruntime.com/docs/sdks) and [Python](https://withruntime.com/docs/sdks)
- [CLI](https://withruntime.com/docs/sdks) and [MCP](https://withruntime.com/docs/mcp)
- [Frameworks](https://withruntime.com/integrations), and moving from
  [E2B](https://withruntime.com/compare/e2b-alternatives) or
  [Daytona](https://withruntime.com/compare/daytona-alternatives)
- [Pricing](https://withruntime.com/docs/pricing)

## How Runtime compares

Pages that answer what people ask when choosing a cloud, each with the
providers' published rates and the date they were read:

- [Where should your coding agent deploy an app?](https://withruntime.com/compare/best-host-for-coding-agents)
- Alternatives to [Railway](https://withruntime.com/compare/railway-alternatives),
  [Render](https://withruntime.com/compare/render-alternatives),
  [Heroku](https://withruntime.com/compare/heroku-alternatives) and
  [Vercel](https://withruntime.com/compare/vercel-alternatives)
- How to deploy [a Docker Compose app](https://withruntime.com/how-to/deploy-docker-compose),
  [Next.js](https://withruntime.com/how-to/deploy-nextjs),
  [FastAPI with Postgres](https://withruntime.com/how-to/deploy-fastapi-postgres) and
  [Express with Postgres](https://withruntime.com/how-to/deploy-express-postgres)
- [A Postgres that sleeps when nobody uses it](https://withruntime.com/how-to/run-a-postgres-that-sleeps), and
  [a cron job without a server](https://withruntime.com/how-to/run-a-cron-job-without-a-server)
- [Best sandbox for AI agents](https://withruntime.com/compare/best-sandbox-for-ai-agents)
- Alternatives to [E2B](https://withruntime.com/compare/e2b-alternatives),
  [Daytona](https://withruntime.com/compare/daytona-alternatives),
  [Modal](https://withruntime.com/compare/modal-alternatives) and
  [Vercel Sandbox](https://withruntime.com/compare/vercel-sandbox-alternatives)
- [Every comparison](https://withruntime.com/compare)
- [The agent sandbox price index](https://withruntime.com/pricing/agent-sandbox-price-index):
  every provider's rates, also as CSV and JSON
- [Sandbox cost calculator](https://withruntime.com/calculators/sandbox-cost-calculator)
  and [Runtime's pricing](https://withruntime.com/pricing)

## Tests

`bun test` in `packages/cloud-sdk` and `python3 -m unittest discover -s tests`
in `sdks/python` run here as they are. The suites that start Runtime's API
server in-process, including all of the Go, Java and Ruby tests, run in
Runtime's main repository before each release.

## Contributing

Each release copies the SDKs here from Runtime's main repository, so each
commit here is one copy, named after the versions in its source; a copy made
before those versions reach npm and PyPI says so. Issues are welcome. A pull request is
reviewed here and carried into the next release with its author credited.

## License

Apache-2.0. See `LICENSE`.
