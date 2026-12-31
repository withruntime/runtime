# Self-host Chatwoot with Docker Compose

Chatwoot: a shared inbox and live chat, like Intercom. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up chatwoot
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/chatwoot).

The file runs Chatwoot's Rails app and its Sidekiq worker, with Postgres and Redis. Database migrations run at each start.

## Run it on your own machine

```bash
for k in DB_PASSWORD SECRET_KEY_BASE; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
