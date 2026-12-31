# Self-host Firefly III with Docker Compose

Firefly III: every account, budget and bill of yours on your own server, with its Postgres and its daily job already running.. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up firefly
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/firefly).

Firefly III, Postgres, and a small service that calls Firefly's daily job at 3 in the morning, so repeated payments and bills are entered by themselves.

## On a machine of your own

```bash
for k in DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in APP_KEY CRON_TOKEN; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

It answers at `http://localhost:8080`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
