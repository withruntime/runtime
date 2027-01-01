# Self-host Firecrawl with Docker Compose

Firecrawl: scrape, crawl, map and search with no credits to count, behind an API key. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up firecrawl
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/firecrawl).

The command writes this file to `compose.yaml` and runs it. Firecrawl's own Compose file answers anyone who finds the address. This one puts a gateway in front that asks for an API key.

## Run it on your own machine

```bash
for k in BULL_AUTH_KEY DB_PASSWORD FIRECRAWL_API_KEY SEARCH_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
