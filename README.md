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

## Deploy an app

Run one command in your project's folder, with nothing to install:

```bash
npx withruntime up
```

It runs a Next.js, SvelteKit, Express, NestJS, FastAPI, Django, Flask, Rails, Laravel, Symfony, Spring Boot or Go app, a bot or a queue worker, a static site, a Dockerfile or a whole Docker
Compose file, creates the Postgres database the app needs, and prints its HTTPS URL. A coding agent can run it too: no config file, no dashboard. [How it works](https://withruntime.com/docs/up).

Every guide has been tested on the live cloud:

| Guide | Example |
| --- | --- |
| [Deploy an AdonisJS app, with SQLite or Postgres](https://withruntime.com/how-to/deploy-adonisjs) | — |
| [Deploy an Agno agent with AgentOS and Postgres](https://withruntime.com/how-to/deploy-agno-agent) | — |
| [Deploy an AI SDK chat app without Vercel](https://withruntime.com/how-to/deploy-ai-sdk-chat-app) | — |
| [Deploy an Angular app, with or without SSR](https://withruntime.com/how-to/deploy-angular) | — |
| [Move an Anything (Create.xyz) app before the shutdown on 4 January 2027](https://withruntime.com/how-to/deploy-anything-app) | — |
| [Deploy an ASP.NET Core app with Postgres](https://withruntime.com/how-to/deploy-aspnet-core) | — |
| [Deploy an Astro site or server](https://withruntime.com/how-to/deploy-astro) | — |
| [Deploy a Bolt app on your own hosting](https://withruntime.com/how-to/deploy-bolt-app) | — |
| [Deploy a BullMQ worker with Redis](https://withruntime.com/how-to/deploy-bullmq-worker) | [examples/bullmq-worker](examples/bullmq-worker) |
| [Deploy a Bun or Elysia app with Postgres](https://withruntime.com/how-to/deploy-bun) | — |
| [Deploy a Celery worker with Redis](https://withruntime.com/how-to/deploy-celery-worker) | [examples/celery-worker](examples/celery-worker) |
| [Deploy a Chainlit app](https://withruntime.com/how-to/deploy-chainlit-app) | — |
| [Deploy an agent built with the Claude Agent SDK](https://withruntime.com/how-to/deploy-claude-agent-sdk) | — |
| [Deploy an app you built with Claude Code](https://withruntime.com/how-to/deploy-claude-code-app) | — |
| [Deploy a CrewAI crew as an API](https://withruntime.com/how-to/deploy-crewai) | — |
| [Deploy a Dash app](https://withruntime.com/how-to/deploy-dash-app) | — |
| [Move a Deno Deploy app before the shutdown in April 2027](https://withruntime.com/how-to/deploy-deno-app) | — |
| [Host a Discord bot 24/7](https://withruntime.com/how-to/deploy-discord-bot) | [examples/discord-bot](examples/discord-bot) |
| [Deploy a Django app with Postgres](https://withruntime.com/how-to/deploy-django-postgres) | — |
| [Deploy a Docker Compose app with one command](https://withruntime.com/how-to/deploy-docker-compose) | [examples/docker-compose](examples/docker-compose) |
| [Deploy an Emergent app on your own hosting](https://withruntime.com/how-to/deploy-emergent-app) | — |
| [Deploy an eve agent without Vercel](https://withruntime.com/how-to/deploy-eve-agent) | — |
| [Deploy a Node.js and Express app with Postgres](https://withruntime.com/how-to/deploy-express-postgres) | [examples/express-postgres](examples/express-postgres) |
| [Deploy a FastAPI app with Postgres](https://withruntime.com/how-to/deploy-fastapi-postgres) | [examples/fastapi-postgres](examples/fastapi-postgres) |
| [Move a Firebase Studio app to your own hosting](https://withruntime.com/how-to/deploy-firebase-studio-app) | — |
| [Deploy a Flask app with a Postgres database](https://withruntime.com/how-to/deploy-flask-postgres) | [examples/flask-postgres](examples/flask-postgres) |
| [Deploy a Go app with Postgres](https://withruntime.com/how-to/deploy-go-postgres) | — |
| [Deploy a Google ADK agent outside Google Cloud](https://withruntime.com/how-to/deploy-google-adk-agent) | — |
| [Deploy a Google AI Studio app on your own hosting](https://withruntime.com/how-to/deploy-google-ai-studio-app) | — |
| [Deploy a Gradio app](https://withruntime.com/how-to/deploy-gradio-app) | — |
| [Deploy a Haystack agent or pipeline](https://withruntime.com/how-to/deploy-haystack) | — |
| [Deploy a Hono API with Postgres](https://withruntime.com/how-to/deploy-hono) | — |
| [Deploy a LangGraph agent without a LangSmith license](https://withruntime.com/how-to/deploy-langgraph-agent) | — |
| [Deploy a Laravel app with Postgres, MySQL or SQLite](https://withruntime.com/how-to/deploy-laravel) | — |
| [Deploy a LiveKit voice agent on your own server](https://withruntime.com/how-to/deploy-livekit-agent) | — |
| [Deploy a LlamaIndex agent or workflow](https://withruntime.com/how-to/deploy-llamaindex-agent) | — |
| [Deploy a Lovable app on your own hosting](https://withruntime.com/how-to/deploy-lovable-app) | — |
| [Deploy a marimo notebook as an app](https://withruntime.com/how-to/deploy-marimo-notebook) | — |
| [Deploy a Mastra agent on your own server](https://withruntime.com/how-to/deploy-mastra-agent) | — |
| [Host an MCP server](https://withruntime.com/how-to/deploy-mcp-server) | [examples/mcp-server](examples/mcp-server) |
| [Deploy Medusa with Postgres](https://withruntime.com/how-to/deploy-medusa) | — |
| [Deploy a Microsoft Agent Framework agent without Azure](https://withruntime.com/how-to/deploy-microsoft-agent-framework) | — |
| [Deploy a NestJS app with Postgres](https://withruntime.com/how-to/deploy-nestjs) | — |
| [Deploy a Next.js app without a Dockerfile](https://withruntime.com/how-to/deploy-nextjs) | — |
| [Deploy a NiceGUI app](https://withruntime.com/how-to/deploy-nicegui-app) | — |
| [Deploy a Nuxt app with Postgres](https://withruntime.com/how-to/deploy-nuxt) | — |
| [Deploy an OpenAI Agents SDK agent, with streaming and memory](https://withruntime.com/how-to/deploy-openai-agents-sdk) | — |
| [Deploy Payload CMS with Postgres](https://withruntime.com/how-to/deploy-payload-cms) | — |
| [Deploy a Phoenix app with Postgres and LiveView](https://withruntime.com/how-to/deploy-phoenix) | — |
| [Self-host a Pipecat voice bot](https://withruntime.com/how-to/deploy-pipecat-bot) | — |
| [Deploy a web scraper or PDF service with Playwright, Puppeteer or Selenium](https://withruntime.com/how-to/deploy-playwright-app) | — |
| [Deploy a Pydantic AI agent: a chat page or an API, at one URL](https://withruntime.com/how-to/deploy-pydantic-ai-agent) | — |
| [Deploy a Rails app with Postgres](https://withruntime.com/how-to/deploy-rails) | — |
| [Deploy a React app with a Node.js API and Postgres](https://withruntime.com/how-to/deploy-react-node-postgres) | — |
| [Deploy a React Router app](https://withruntime.com/how-to/deploy-react-router) | — |
| [Deploy a React app](https://withruntime.com/how-to/deploy-react) | — |
| [Deploy a Reflex app on your own host](https://withruntime.com/how-to/deploy-reflex-app) | — |
| [Deploy a Replit app on your own hosting](https://withruntime.com/how-to/deploy-replit-app) | — |
| [Put a Rocket.new app back online after the shutdown](https://withruntime.com/how-to/deploy-rocket-app) | — |
| [Deploy a Rust app with Axum and Postgres](https://withruntime.com/how-to/deploy-rust-axum) | — |
| [Deploy a Shiny app, in R or Python](https://withruntime.com/how-to/deploy-shiny-app) | — |
| [Deploy a Socket.IO or WebSocket server](https://withruntime.com/how-to/deploy-socket-io-websockets) | [examples/socket-io-websockets](examples/socket-io-websockets) |
| [Deploy a Spring Boot app with Postgres](https://withruntime.com/how-to/deploy-spring-boot) | — |
| [Deploy a Strands agent without AgentCore or Fargate](https://withruntime.com/how-to/deploy-strands-agent) | — |
| [Deploy Strapi, with SQLite or Postgres](https://withruntime.com/how-to/deploy-strapi) | — |
| [Deploy a Streamlit app, private or public](https://withruntime.com/how-to/deploy-streamlit-app) | [examples/streamlit-app](examples/streamlit-app) |
| [Deploy a SvelteKit app outside Vercel](https://withruntime.com/how-to/deploy-sveltekit) | — |
| [Deploy a Symfony app with Postgres](https://withruntime.com/how-to/deploy-symfony) | — |
| [Deploy a TanStack Start app with Postgres](https://withruntime.com/how-to/deploy-tanstack-start) | — |
| [Host a Telegram bot](https://withruntime.com/how-to/deploy-telegram-bot) | [examples/telegram-bot](examples/telegram-bot) |
| [Deploy a Temporal worker](https://withruntime.com/how-to/deploy-temporal-worker) | — |
| [Deploy a v0 app on your own hosting](https://withruntime.com/how-to/deploy-v0-app) | — |
| [Move a Val Town app before the shutdown on 10 January 2027](https://withruntime.com/how-to/deploy-val-town-app) | — |
| [Deploy a Vue app](https://withruntime.com/how-to/deploy-vue) | — |

## Open-source apps

Deploy any of these by name, with the database it needs, generated passwords and data that persists across updates. Each folder contains a single Compose file, which also runs on any machine with Docker.

| App | Description | Deploy command |
| --- | --- | --- |
| [Activepieces](self-host/activepieces) | an open-source Zapier alternative with its own Postgres | `npx withruntime up activepieces` |
| [Actual Budget](self-host/actual) | envelope budgeting on your own server, synced to every device you have | `npx withruntime up actual` |
| [AFFiNE](self-host/affine) | documents, whiteboards and databases in one workspace on your own server, for the web, desktop and mobile apps | `npx withruntime up affine` |
| [Apache Airflow](self-host/airflow) | Airflow 3 with Postgres and a generated password | `npx withruntime up airflow` |
| [AnythingLLM](self-host/anythingllm) | chat with your own documents | `npx withruntime up anythingllm` |
| [Appsmith](self-host/appsmith) | internal tools and admin panels in place of Retool | `npx withruntime up appsmith` |
| [Audiobookshelf](self-host/audiobookshelf) | your audiobooks and podcasts on every device, with synced progress | `npx withruntime up audiobookshelf` |
| [authentik](self-host/authentik) | single sign-on for all your apps with OpenID Connect, SAML or LDAP, in place of Okta or Auth0 | `npx withruntime up authentik` |
| [Baserow](self-host/baserow) | an open-source Airtable alternative with no row limit, on your own machine | `npx withruntime up baserow` |
| [BookStack](self-host/bookstack) | a searchable wiki for your team's documentation | `npx withruntime up bookstack` |
| [Browserless](self-host/browserless) | headless Chromium behind one URL for screenshots, PDFs, Puppeteer and Playwright | `npx withruntime up browserless` |
| [Budibase](self-host/budibase) | build internal tools, forms and automations on your own server, in place of Retool or Airtable's interfaces | `npx withruntime up budibase` |
| [Cal.com](self-host/calcom) | booking pages for you and your team on your own server, in place of Calendly, from the last open-source release | `npx withruntime up calcom` |
| [changedetection.io](self-host/changedetection) | get notified when a page, a price or a stock level changes | `npx withruntime up changedetection` |
| [Chatwoot](self-host/chatwoot) | a shared inbox and live chat, like Intercom | `npx withruntime up chatwoot` |
| [Chroma](self-host/chroma) | a vector database for your AI app | `npx withruntime up chroma` |
| [code-server](self-host/code-server) | VS Code in any browser, on a machine that keeps your work | `npx withruntime up code-server` |
| [Crawl4AI](self-host/crawl4ai) | turn web pages into clean Markdown for your AI agents with a real browser | `npx withruntime up crawl4ai` |
| [Dify](self-host/dify) | build AI apps, agents and workflows on your own server, with every service it needs | `npx withruntime up dify` |
| [Directus](self-host/directus) | a headless CMS with its own Postgres | `npx withruntime up directus` |
| [Docmost](self-host/docmost) | a team wiki like Notion or Confluence | `npx withruntime up docmost` |
| [Documenso](self-host/documenso) | send and sign documents from your own server, in place of DocuSign, with a signing certificate generated on the first start | `npx withruntime up documenso` |
| [DocuSeal](self-host/docuseal) | document signing in place of DocuSign | `npx withruntime up docuseal` |
| [Dograh, the open-source alternative to Vapi and Retell AI,](self-host/dograh) | build voice agents in a visual editor and connect a phone number | `npx withruntime up dograh` |
| [draw.io](self-host/drawio) | the full diagram editor at your own URL | `npx withruntime up drawio` |
| [Drupal](self-host/drupal) | Drupal 11 with Composer and its own database | `npx withruntime up drupal` |
| [ERPNext](self-host/erpnext) | accounting, stock, sales, purchasing and HR with no per-user pricing | `npx withruntime up erpnext` |
| [Excalidraw](self-host/excalidraw) | the hand-drawn-style whiteboard at your own URL | `npx withruntime up excalidraw` |
| [Firecrawl](self-host/firecrawl) | scrape, crawl, map and search with no credits to count, behind an API key | `npx withruntime up firecrawl` |
| [Firefly III](self-host/firefly) | personal finance with your accounts, budgets and bills on your own server, with Postgres and its daily cron job already set up | `npx withruntime up firefly` |
| [Flowise](self-host/flowise) | a visual builder for AI agents, Postgres included | `npx withruntime up flowise` |
| [FreshRSS](self-host/freshrss) | a self-hosted RSS reader in place of Feedly, refreshed twice an hour | `npx withruntime up freshrss` |
| [Ghost](self-host/ghost) | a blog and newsletter with its own MySQL 8 | `npx withruntime up ghost` |
| [Gitea](self-host/gitea) | your own Git server with pull requests | `npx withruntime up gitea` |
| [GlitchTip](self-host/glitchtip) | error tracking that works with Sentry's SDKs | `npx withruntime up glitchtip` |
| [Grafana](self-host/grafana) | dashboards and alerts for everything you run | `npx withruntime up grafana` |
| [Hermes Agent](self-host/hermes) | Nous Research's agent that learns how you work, running 24/7 | `npx withruntime up hermes` |
| [Home Assistant](self-host/home-assistant) | automations, history and a dashboard you can open from anywhere | `npx withruntime up home-assistant` |
| [Immich](self-host/immich) | your own photo library in place of Google Photos or iCloud, with search by what is in a photo | `npx withruntime up immich` |
| [Infisical](self-host/infisical) | every API key, password and certificate your team uses, in one encrypted place, with any number of people and machines | `npx withruntime up infisical` |
| [Instant](self-host/instant) | the server, its dashboard, Postgres and file storage on a machine of your own | `npx withruntime up instant` |
| [Invoice Ninja](self-host/invoiceninja) | invoices, quotes, payments and time tracking on your own server, in place of FreshBooks | `npx withruntime up invoiceninja` |
| [Jellyfin](self-host/jellyfin) | stream your own films, series and music to every device | `npx withruntime up jellyfin` |
| [Jenkins](self-host/jenkins) | your own build server | `npx withruntime up jenkins` |
| [Joomla](self-host/joomla) | Joomla 6 preinstalled, with its database and an admin account | `npx withruntime up joomla` |
| [Jupyter](self-host/jupyter) | JupyterLab with NumPy, pandas, SciPy and scikit-learn, protected by a token | `npx withruntime up jupyter` |
| [Karakeep](self-host/karakeep) | save and search links, notes and images, in place of Pocket | `npx withruntime up karakeep` |
| [Kestra](self-host/kestra) | data pipelines and jobs written in YAML | `npx withruntime up kestra` |
| [Keycloak](self-host/keycloak) | single sign-on for everything you run | `npx withruntime up keycloak` |
| [Kokoro](self-host/kokoro) | text to speech behind an API key, at the same address and with the same fields as OpenAI's | `npx withruntime up kokoro` |
| [Label Studio](self-host/label-studio) | label data for training and evals | `npx withruntime up label-studio` |
| [Langflow](self-host/langflow) | the visual builder for AI agents and RAG, with its flows in Postgres and sign-in on | `npx withruntime up langflow` |
| [Langfuse](self-host/langfuse) | traces, evals and prompts for your LLM app | `npx withruntime up langfuse` |
| [LibreChat](self-host/librechat) | one chat interface for every model your team uses | `npx withruntime up librechat` |
| [Linkwarden](self-host/linkwarden) | bookmarks for you and your team, with an archived copy of every page and full-text search | `npx withruntime up linkwarden` |
| [listmonk](self-host/listmonk) | newsletters and mailing lists with unlimited subscribers | `npx withruntime up listmonk` |
| [LiteLLM](self-host/litellm) | one OpenAI-compatible endpoint for every model | `npx withruntime up litellm` |
| [Matomo](self-host/matomo) | web analytics in place of Google Analytics, with every visit in your own database | `npx withruntime up matomo` |
| [Mattermost](self-host/mattermost) | team chat with your whole history | `npx withruntime up mattermost` |
| [Mautic](self-host/mautic) | email campaigns, landing pages, forms and lead scoring with no per-contact pricing | `npx withruntime up mautic` |
| [Mealie](self-host/mealie) | recipes, meal plans and shopping lists on your own server, with recipe import from any URL | `npx withruntime up mealie` |
| [Meilisearch](self-host/meilisearch) | search-as-you-type for your app | `npx withruntime up meilisearch` |
| [Memos](self-host/memos) | quick notes in Markdown | `npx withruntime up memos` |
| [Metabase](self-host/metabase) | dashboards for your databases | `npx withruntime up metabase` |
| [Milvus](self-host/milvus) | the vector database in one container, with a password and HTTPS | `npx withruntime up milvus` |
| [Miniflux](self-host/miniflux) | a fast, quiet RSS reader | `npx withruntime up miniflux` |
| [MLflow](self-host/mlflow) | a tracking server for your experiments, models and LLM traces | `npx withruntime up mlflow` |
| [n8n](self-host/n8n) | workflow automation with its own Postgres | `npx withruntime up n8n` |
| [Navidrome](self-host/navidrome) | stream your own music to any phone or browser | `npx withruntime up navidrome` |
| [Nextcloud](self-host/nextcloud) | files, calendars and contacts for a team | `npx withruntime up nextcloud` |
| [NocoDB](self-host/nocodb) | a self-hosted Airtable alternative on Postgres | `npx withruntime up nocodb` |
| [ntfy](self-host/ntfy) | push notifications to your phone from any script, on your own server and private by default | `npx withruntime up ntfy` |
| [Odoo](self-host/odoo) | the open-source ERP with its own Postgres | `npx withruntime up odoo` |
| [Ollama](self-host/ollama) | open models such as Llama and Qwen behind your own OpenAI-compatible API | `npx withruntime up ollama` |
| [Open WebUI](self-host/open-webui) | a private AI chat for your team | `npx withruntime up open-webui` |
| [OpenClaw](self-host/openclaw) | your own AI assistant, running 24/7 | `npx withruntime up openclaw` |
| [Paperless-ngx](self-host/paperless) | searchable scans of your documents | `npx withruntime up paperless` |
| [Penpot](self-host/penpot) | the open-source design tool for teams, in place of Figma, with your files on your own disk | `npx withruntime up penpot` |
| [Planka](self-host/planka) | boards, lists and cards for your team in place of Trello, with real-time updates | `npx withruntime up planka` |
| [Plausible](self-host/plausible) | lightweight, cookie-free web analytics | `npx withruntime up plausible` |
| [PocketBase](self-host/pocketbase) | a database, authentication, file storage and an admin dashboard in one small binary | `npx withruntime up pocketbase` |
| [Postiz](self-host/postiz) | schedule posts to X, LinkedIn, Instagram, TikTok, YouTube and more from your own server, in place of Hootsuite or Buffer | `npx withruntime up postiz` |
| [Qdrant](self-host/qdrant) | a vector database with an API key | `npx withruntime up qdrant` |
| [Redmine](self-host/redmine) | projects, issues, a Gantt chart, wiki and time tracking with no per-user pricing | `npx withruntime up redmine` |
| [Rocket.Chat](self-host/rocketchat) | team chat on your own server in place of Slack or Teams, with its MongoDB replica set already configured | `npx withruntime up rocketchat` |
| [SearXNG](self-host/searxng) | a private metasearch engine for people and a JSON search API for your AI agents | `npx withruntime up searxng` |
| [SonarQube](self-host/sonarqube) | code quality checks for every pull request, with Postgres | `npx withruntime up sonarqube` |
| [Stirling PDF](self-host/stirling-pdf) | merge, split, sign, convert and OCR PDFs in the browser, on your own server | `npx withruntime up stirling-pdf` |
| [Supabase](self-host/supabase) | Postgres, sign-in, the REST and GraphQL APIs, Realtime, file storage, Edge Functions and Studio on one HTTPS address | `npx withruntime up supabase` |
| [Apache Superset](self-host/superset) | open-source dashboards in place of Tableau or Looker | `npx withruntime up superset` |
| [SurrealDB](self-host/surrealdb) | documents, graphs, vectors and live queries in one database, over HTTPS and WebSocket | `npx withruntime up surrealdb` |
| [Trilium Notes](self-host/trilium) | a knowledge base of linked notes on your own server, in sync with the desktop app | `npx withruntime up trilium` |
| [Twenty](self-host/twenty) | a modern CRM with a full API | `npx withruntime up twenty` |
| [Typesense](self-host/typesense) | typo-tolerant search as you type, in place of Algolia | `npx withruntime up typesense` |
| [Umami](self-host/umami) | cookie-free web analytics, Postgres included | `npx withruntime up umami` |
| [Uptime Kuma](self-host/uptime-kuma) | uptime monitoring from outside your own servers | `npx withruntime up uptime-kuma` |
| [Vaultwarden](self-host/vaultwarden) | a Bitwarden server for your family or team | `npx withruntime up vaultwarden` |
| [Vikunja](self-host/vikunja) | shared to-do lists, boards and timelines | `npx withruntime up vikunja` |
| [Weaviate](self-host/weaviate) | vector and keyword search in one database, with an API key and HTTPS for both of its ports | `npx withruntime up weaviate` |
| [Whisper](self-host/whisper) | an API that takes the same calls as OpenAI's `whisper-1`, with subtitles, word times and the name of each speaker | `npx withruntime up whisper` |
| [Wiki.js](self-host/wikijs) | a Markdown wiki with Postgres | `npx withruntime up wikijs` |
| [Windmill](self-host/windmill) | turn scripts into jobs, flows and internal apps | `npx withruntime up windmill` |
| [WordPress](self-host/wordpress) | your site, its editor and its database | `npx withruntime up wordpress` |

## Sign in

The client uses `RUNTIME_API_KEY`, or the key saved by `npx withruntime login`. Running anything needs a card. In countries where the trial is offered, adding one costs $0 that day; elsewhere, it starts a plan, charged that day. Next, follow the [quickstart](https://withruntime.com/docs/start).

## Run AI benchmarks

The Python package runs agent benchmarks with each trial in its own cloud sandbox.
[Harbor](https://withruntime.com/integrations/harbor), the harness of Terminal-Bench 2.0, uses it with one flag:

```bash
pip install -U harbor withruntime
harbor run -d terminal-bench@2.0 -a oracle \
  --env withruntime.harbor:RuntimeEnvironment --n-tasks 5 -n 5
```

[SWE-bench with mini-swe-agent](https://withruntime.com/integrations/mini-swe-agent) runs through `runtime-docker`, and [Inspect AI](https://withruntime.com/integrations/inspect-ai) evals run with `--sandbox runtime`.

## MCP server

The MCP server gives an agent every Runtime product as tools, at
`https://api.withruntime.com/mcp` (MCP Streamable HTTP). Claude Code:

```bash
claude mcp add --transport http runtime https://api.withruntime.com/mcp
```

Cursor, VS Code and other clients use the same URL. The client signs in
through the browser; in CI, send `Authorization: Bearer $RUNTIME_API_KEY`
instead. The server is in the official MCP Registry as
`com.withruntime/runtime`. Details:
[withruntime.com/docs/mcp](https://withruntime.com/docs/mcp).

## What's in this repository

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

Comparisons to help you choose a cloud, each with the providers' published rates and the date they were checked:

- [Where should your coding agent deploy an app?](https://withruntime.com/compare/best-host-for-coding-agents)
- Alternatives to [Railway](https://withruntime.com/compare/railway-alternatives),
  [Render](https://withruntime.com/compare/render-alternatives),
  [Heroku](https://withruntime.com/compare/heroku-alternatives) and
  [Vercel](https://withruntime.com/compare/vercel-alternatives)
- How to deploy [a Docker Compose app](https://withruntime.com/how-to/deploy-docker-compose),
  [Next.js](https://withruntime.com/how-to/deploy-nextjs),
  [FastAPI with Postgres](https://withruntime.com/how-to/deploy-fastapi-postgres) and
  [Express with Postgres](https://withruntime.com/how-to/deploy-express-postgres)
- [A Postgres database that pauses when idle](https://withruntime.com/how-to/run-a-postgres-that-sleeps), and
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
in `sdks/python` run in this repository. The suites that start Runtime's API
server in-process, including all Go, Java and Ruby tests, run in Runtime's main
repository before each release.

## Contributing

Each release copies the SDKs here from Runtime's main repository, so each commit here is one release, named after its versions. If those versions aren't on npm and PyPI yet, the commit says so. Issues are welcome. A pull request is
reviewed here and included in the next release, with credit to its author.

## License

Apache-2.0. See `LICENSE`.
