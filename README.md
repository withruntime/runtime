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
| [Deploy an Angular app, with or without SSR](https://withruntime.com/how-to/deploy-angular) | — |
| [Move an Anything app before it goes offline](https://withruntime.com/how-to/deploy-anything-app) | — |
| [Deploy an ASP.NET Core app with Postgres](https://withruntime.com/how-to/deploy-aspnet-core) | — |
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
| [Deploy a Gradio app](https://withruntime.com/how-to/deploy-gradio-app) | — |
| [Deploy a Hono API with Postgres](https://withruntime.com/how-to/deploy-hono) | — |
| [Deploy a Laravel app with Postgres, MySQL or SQLite](https://withruntime.com/how-to/deploy-laravel) | — |
| [Deploy a Lovable app on your own hosting](https://withruntime.com/how-to/deploy-lovable-app) | — |
| [Host an MCP server](https://withruntime.com/how-to/deploy-mcp-server) | [examples/mcp-server](examples/mcp-server) |
| [Deploy a NestJS app with Postgres](https://withruntime.com/how-to/deploy-nestjs) | — |
| [Deploy a Next.js app without a Dockerfile](https://withruntime.com/how-to/deploy-nextjs) | — |
| [Deploy a Nuxt app with Postgres](https://withruntime.com/how-to/deploy-nuxt) | — |
| [Deploy Payload CMS with Postgres](https://withruntime.com/how-to/deploy-payload-cms) | — |
| [Deploy a Phoenix app with Postgres and LiveView](https://withruntime.com/how-to/deploy-phoenix) | — |
| [Deploy a Rails app with Postgres](https://withruntime.com/how-to/deploy-rails) | — |
| [Deploy a React app with a Node.js API and Postgres](https://withruntime.com/how-to/deploy-react-node-postgres) | — |
| [Deploy a React app](https://withruntime.com/how-to/deploy-react) | — |
| [Deploy a Replit app on your own hosting](https://withruntime.com/how-to/deploy-replit-app) | — |
| [Move a Rocket.new app before it goes offline](https://withruntime.com/how-to/deploy-rocket-app) | — |
| [Deploy a Rust app with Axum and Postgres](https://withruntime.com/how-to/deploy-rust-axum) | — |
| [Deploy a Socket.IO or WebSocket server](https://withruntime.com/how-to/deploy-socket-io-websockets) | [examples/socket-io-websockets](examples/socket-io-websockets) |
| [Deploy a Spring Boot app with Postgres](https://withruntime.com/how-to/deploy-spring-boot) | — |
| [Deploy Strapi, with SQLite or Postgres](https://withruntime.com/how-to/deploy-strapi) | — |
| [Deploy a Streamlit app, private or public](https://withruntime.com/how-to/deploy-streamlit-app) | [examples/streamlit-app](examples/streamlit-app) |
| [Deploy a SvelteKit app outside Vercel](https://withruntime.com/how-to/deploy-sveltekit) | — |
| [Deploy a Symfony app with Postgres](https://withruntime.com/how-to/deploy-symfony) | — |
| [Host a Telegram bot](https://withruntime.com/how-to/deploy-telegram-bot) | [examples/telegram-bot](examples/telegram-bot) |
| [Deploy a v0 app on your own hosting](https://withruntime.com/how-to/deploy-v0-app) | — |
| [Move a Val Town app before it stops](https://withruntime.com/how-to/deploy-val-town-app) | — |
| [Deploy a Vue app](https://withruntime.com/how-to/deploy-vue) | — |

## Open-source apps

Each of these goes online by its name, with the database it needs, its passwords made and its data kept through every
update. Each folder holds the one Compose file it takes, which runs on any machine with Docker too.

| App | What it is | Online with |
| --- | --- | --- |
| [Activepieces](self-host/activepieces) | an open Zapier with its own Postgres | `npx withruntime up activepieces` |
| [Actual Budget](self-host/actual) | envelope budgeting on your own server, on every device you have | `npx withruntime up actual` |
| [Apache Airflow](self-host/airflow) | Airflow 3 with Postgres and a password of its own | `npx withruntime up airflow` |
| [AnythingLLM](self-host/anythingllm) | chat with your own documents | `npx withruntime up anythingllm` |
| [Appsmith](self-host/appsmith) | internal tools and admin panels in place of Retool | `npx withruntime up appsmith` |
| [Audiobookshelf](self-host/audiobookshelf) | your audiobooks and podcasts on every device, each at the minute you left it | `npx withruntime up audiobookshelf` |
| [authentik](self-host/authentik) | one sign-in for all your apps, by OpenID Connect, SAML or LDAP, in place of Okta or Auth0 | `npx withruntime up authentik` |
| [Baserow](self-host/baserow) | an open source Airtable with no row limit, on a machine of your own. | `npx withruntime up baserow` |
| [BookStack](self-host/bookstack) | a manual your team can find things in | `npx withruntime up bookstack` |
| [Browserless](self-host/browserless) | a Chromium behind one address for screenshots, PDFs, Puppeteer and Playwright | `npx withruntime up browserless` |
| [Budibase](self-host/budibase) | build internal tools, forms and automations on your own server, in place of Retool or Airtable's interfaces | `npx withruntime up budibase` |
| [Cal.com](self-host/calcom) | booking pages for you and your team on your own server, in place of Calendly, from the last open release. Online | `npx withruntime up calcom` |
| [changedetection.io](self-host/changedetection) | be told when a page, a price or a stock level changes | `npx withruntime up changedetection` |
| [Chatwoot](self-host/chatwoot) | a shared inbox and live chat, like Intercom | `npx withruntime up chatwoot` |
| [Chroma](self-host/chroma) | the vector database for your AI app's memory | `npx withruntime up chroma` |
| [code-server](self-host/code-server) | VS Code in any browser, on a machine that keeps your work | `npx withruntime up code-server` |
| [Crawl4AI](self-host/crawl4ai) | web pages as clean Markdown for your AI agents, from a real browser | `npx withruntime up crawl4ai` |
| [Dify](self-host/dify) | build AI apps, agents and workflows on your own server, with every service it needs | `npx withruntime up dify` |
| [Directus](self-host/directus) | a headless CMS with its own Postgres | `npx withruntime up directus` |
| [Docmost](self-host/docmost) | a team wiki like Notion or Confluence | `npx withruntime up docmost` |
| [Documenso](self-host/documenso) | send and sign documents from your own server, in place of DocuSign, with a signing certificate made at the first start. Online | `npx withruntime up documenso` |
| [DocuSeal](self-host/docuseal) | document signing in place of DocuSign | `npx withruntime up docuseal` |
| [draw.io](self-host/drawio) | the whole diagram editor at an address of your own | `npx withruntime up drawio` |
| [Drupal](self-host/drupal) | Drupal 11 with Composer and a database of its own | `npx withruntime up drupal` |
| [ERPNext](self-host/erpnext) | accounting, stock, sales, purchasing and HR with no price per person | `npx withruntime up erpnext` |
| [Excalidraw](self-host/excalidraw) | the hand-drawn whiteboard at an address of your own | `npx withruntime up excalidraw` |
| [Firefly III](self-host/firefly) | every account, budget and bill of yours on your own server, with its Postgres and its daily job already running. | `npx withruntime up firefly` |
| [Flowise](self-host/flowise) | AI agents you draw, Postgres included | `npx withruntime up flowise` |
| [FreshRSS](self-host/freshrss) | your own feed reader in place of Feedly, with new articles twice an hour | `npx withruntime up freshrss` |
| [Ghost](self-host/ghost) | a blog and newsletter with its own MySQL 8 | `npx withruntime up ghost` |
| [Gitea](self-host/gitea) | your own Git server with pull requests | `npx withruntime up gitea` |
| [GlitchTip](self-host/glitchtip) | error tracking that Sentry's SDKs talk to | `npx withruntime up glitchtip` |
| [Grafana](self-host/grafana) | dashboards and alerts for everything you run | `npx withruntime up grafana` |
| [Hermes Agent](self-host/hermes) | Nous Research's agent that learns how you work, awake day and night and online in a minute. It has a machine and an HTTPS address of its own, with its web app behind a password. | `npx withruntime up hermes` |
| [Home Assistant](self-host/home-assistant) | automations, history and a dashboard you reach from anywhere | `npx withruntime up home-assistant` |
| [Immich](self-host/immich) | your own photo library in place of Google Photos or iCloud, search by what is in the picture included | `npx withruntime up immich` |
| [Invoice Ninja](self-host/invoiceninja) | invoices, quotes, payments and time sheets on your own server, in place of FreshBooks | `npx withruntime up invoiceninja` |
| [Jellyfin](self-host/jellyfin) | your own films, series and music on every screen | `npx withruntime up jellyfin` |
| [Jenkins](self-host/jenkins) | your own build server | `npx withruntime up jenkins` |
| [Joomla](self-host/joomla) | Joomla 6 already installed, with its database and an administrator | `npx withruntime up joomla` |
| [Jupyter](self-host/jupyter) | JupyterLab with NumPy, pandas, SciPy and scikit-learn, behind its own token | `npx withruntime up jupyter` |
| [Karakeep](self-host/karakeep) | every link, note and picture you save, searchable and kept, in place of Pocket. Online | `npx withruntime up karakeep` |
| [Kestra](self-host/kestra) | data pipelines and jobs written in YAML | `npx withruntime up kestra` |
| [Keycloak](self-host/keycloak) | single sign-on for everything you run | `npx withruntime up keycloak` |
| [Label Studio](self-host/label-studio) | label data for training and evals | `npx withruntime up label-studio` |
| [Langfuse](self-host/langfuse) | traces, evals and prompts for your LLM app | `npx withruntime up langfuse` |
| [LibreChat](self-host/librechat) | one chat for every model your team uses | `npx withruntime up librechat` |
| [Linkwarden](self-host/linkwarden) | bookmarks for you and your team that keep a copy of every page, with full search | `npx withruntime up linkwarden` |
| [listmonk](self-host/listmonk) | newsletters to as many people as you like | `npx withruntime up listmonk` |
| [LiteLLM](self-host/litellm) | one OpenAI-style address for every model | `npx withruntime up litellm` |
| [Matomo](self-host/matomo) | web analytics in place of Google Analytics, with every visit in your own database | `npx withruntime up matomo` |
| [Mattermost](self-host/mattermost) | team chat with your whole history | `npx withruntime up mattermost` |
| [Mautic](self-host/mautic) | email campaigns, landing pages, forms and lead scoring with no price per contact | `npx withruntime up mautic` |
| [Mealie](self-host/mealie) | your recipes, meal plans and shopping lists on your own server, taken from any recipe page by its address. Online | `npx withruntime up mealie` |
| [Meilisearch](self-host/meilisearch) | search that answers as people type | `npx withruntime up meilisearch` |
| [Memos](self-host/memos) | quick notes in Markdown, as easy as posting to yourself | `npx withruntime up memos` |
| [Metabase](self-host/metabase) | dashboards over your databases | `npx withruntime up metabase` |
| [Miniflux](self-host/miniflux) | a fast, quiet RSS reader | `npx withruntime up miniflux` |
| [MLflow](self-host/mlflow) | a tracking server for your experiments, models and LLM traces | `npx withruntime up mlflow` |
| [n8n](self-host/n8n) | workflow automation with its own Postgres | `npx withruntime up n8n` |
| [Navidrome](self-host/navidrome) | your own music, streamed to any phone or browser | `npx withruntime up navidrome` |
| [Nextcloud](self-host/nextcloud) | files, calendars and contacts for a team | `npx withruntime up nextcloud` |
| [NocoDB](self-host/nocodb) | your own Airtable over real Postgres | `npx withruntime up nocodb` |
| [ntfy](self-host/ntfy) | push notifications to your phone from any script, on your own server and closed to strangers | `npx withruntime up ntfy` |
| [Odoo](self-host/odoo) | the open source ERP with its own Postgres | `npx withruntime up odoo` |
| [Ollama](self-host/ollama) | open models such as Llama and Qwen behind an API of your own that speaks OpenAI's format | `npx withruntime up ollama` |
| [Open WebUI](self-host/open-webui) | a private AI chat for your team | `npx withruntime up open-webui` |
| [OpenClaw](self-host/openclaw) | your own AI assistant, awake day and night | `npx withruntime up openclaw` |
| [Paperless-ngx](self-host/paperless) | scans you can search | `npx withruntime up paperless` |
| [Penpot](self-host/penpot) | the open-source design tool for teams, in place of Figma, with your files on your own disk. Online | `npx withruntime up penpot` |
| [Planka](self-host/planka) | boards, lists and cards for your team in place of Trello, live for everyone who looks at them. Online | `npx withruntime up planka` |
| [Plausible](self-host/plausible) | light, cookie-free web analytics | `npx withruntime up plausible` |
| [PocketBase](self-host/pocketbase) | a database, sign-in, file storage and an admin page in one small program | `npx withruntime up pocketbase` |
| [Postiz](self-host/postiz) | plan and post to X, LinkedIn, Instagram, TikTok, YouTube and more from your own server, in place of Hootsuite or Buffer. | `npx withruntime up postiz` |
| [Qdrant](self-host/qdrant) | a vector database behind a key | `npx withruntime up qdrant` |
| [Redmine](self-host/redmine) | projects, issues, a Gantt chart, wiki and time sheets with no price per person | `npx withruntime up redmine` |
| [Rocket.Chat](self-host/rocketchat) | team chat on your own server in place of Slack or Teams, with its MongoDB replica set made for you | `npx withruntime up rocketchat` |
| [SearXNG](self-host/searxng) | a private search page for people and a JSON search for your AI agents | `npx withruntime up searxng` |
| [SonarQube](self-host/sonarqube) | code quality checks for every pull request, with Postgres, ready in about a minute. | `npx withruntime up sonarqube` |
| [Stirling PDF](self-host/stirling-pdf) | merge, split, sign, convert and read PDFs in the browser, on a server of yours | `npx withruntime up stirling-pdf` |
| [Apache Superset](self-host/superset) | open source dashboards in place of Tableau or Looker | `npx withruntime up superset` |
| [Trilium Notes](self-host/trilium) | a knowledge base of linked notes on your own server, in sync with the desktop app. Online | `npx withruntime up trilium` |
| [Twenty](self-host/twenty) | a modern CRM with an API for all of it | `npx withruntime up twenty` |
| [Typesense](self-host/typesense) | search as you type that forgives misspellings, in place of Algolia | `npx withruntime up typesense` |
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
