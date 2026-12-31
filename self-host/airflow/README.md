# Self-host Apache Airflow with Docker Compose

Apache Airflow: Airflow 3 with Postgres and a generated password. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up airflow
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/airflow).

Airflow's `standalone` mode runs the web server, scheduler, triggerer and DAG processor in one service. Here it uses Postgres instead of SQLite, so tasks can run in parallel.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD JWT_SECRET SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
