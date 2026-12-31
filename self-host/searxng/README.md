# Self-host SearXNG with Docker Compose

SearXNG: a private metasearch engine for people and a JSON search API for your AI agents. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up searxng
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/searxng).

One small service. The file enables JSON output, which is off by default in SearXNG.

## Run it on your own machine

```bash
for k in SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
