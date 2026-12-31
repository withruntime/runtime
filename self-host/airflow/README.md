# Self-host Apache Airflow with Docker Compose

Apache Airflow: Airflow 3 with Postgres and a password of its own. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up airflow
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/airflow).

Airflow's `standalone` way of starting runs its web page, scheduler, triggerer and DAG processor in one service, here with Postgres in place of SQLite so that tasks run side by side.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD DB_PASSWORD JWT_SECRET SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

It answers at `http://localhost:8080`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
