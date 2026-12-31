# Self-host Dify with Docker Compose

Dify: build AI apps, agents and workflows on your own server, with every service it needs. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up dify
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/dify).

Dify 1.21.1 in ten services: its web app and API, two workers, the plugin daemon, the sandbox that runs your code steps, a proxy that keeps workflows out of your private network, Redis, Postgres with pgvector for your documents, and a gateway in front. Dify's own Compose file has more services, all disabled or optional: a second vector store, certificates, and the services of its newest agent mode.

## Run it on your own machine

```bash
for k in DB_PASSWORD PLUGIN_INNER_KEY PLUGIN_KEY REDIS_PASSWORD SANDBOX_KEY SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:80 >> .env
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
