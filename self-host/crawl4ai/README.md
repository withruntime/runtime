# Self-host Crawl4AI with Docker Compose

Crawl4AI: turn web pages into clean Markdown for your AI agents with a real browser. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up crawl4ai
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/crawl4ai).

One service with its own Chromium. Without `CRAWL4AI_API_TOKEN` it listens only on localhost inside its container and nobody can reach it, which is why it looks broken on many servers. `up` generates the token.

## Run it on your own machine

```bash
for k in CRAWL4AI_API_TOKEN; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:11235`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
