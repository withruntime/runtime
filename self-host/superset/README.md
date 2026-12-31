# Self-host Apache Superset with Docker Compose

Apache Superset: open source dashboards in place of Tableau or Looker. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up superset
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/superset).

Superset 6 and a Postgres for its own accounts, charts and dashboards. The official image has no Postgres driver, so the file adds it as it starts, for Superset's own database and for yours.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD DB_PASSWORD SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

It answers at `http://localhost:8088`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
