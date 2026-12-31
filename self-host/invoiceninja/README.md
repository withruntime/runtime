# Self-host Invoice Ninja with Docker Compose

Invoice Ninja: invoices, quotes, payments and time sheets on your own server, in place of FreshBooks. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up invoiceninja
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/invoiceninja).

Invoice Ninja 5 in three services: the app with its own web server, MariaDB, and Redis for what it does in the background.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in APP_KEY; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:8000 >> .env
echo REQUIRE_HTTPS=false >> .env
docker compose up -d
```

It answers at `http://localhost:8000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
