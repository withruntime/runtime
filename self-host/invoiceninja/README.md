# Self-host Invoice Ninja with Docker Compose

Invoice Ninja: invoices, quotes, payments and time tracking on your own server, in place of FreshBooks. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up invoiceninja
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/invoiceninja).

Invoice Ninja 5 runs in three services: the app with its own web server, MariaDB, and Redis for background jobs.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in APP_KEY; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:8000 >> .env
echo REQUIRE_HTTPS=false >> .env
docker compose up -d
```

Open `http://localhost:8000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
