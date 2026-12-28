# Self-host Metabase with Docker Compose

Metabase: dashboards over your databases. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up metabase
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/metabase).

Metabase's own image keeps its questions in a file inside the container, which a new version throws away. This file, `compose.yaml`, gives it a Postgres for them instead, with a password made for you.

## On a machine of your own

```bash
for k in DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
