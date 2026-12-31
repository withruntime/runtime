# Self-host Firefly III with Docker Compose

Firefly III: personal finance with your accounts, budgets and bills on your own server, with Postgres and its daily cron job already set up. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up firefly
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/firefly).

The file runs Firefly III, Postgres and a small service that triggers Firefly's daily cron job at 3 in the morning, so recurring payments and bills are entered automatically.

## Run it on your own machine

```bash
for k in DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in APP_KEY CRON_TOKEN; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
