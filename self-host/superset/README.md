# Self-host Apache Superset with Docker Compose

Apache Superset: open-source dashboards in place of Tableau or Looker. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up superset
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/superset).

The file runs Superset 6, with Postgres for its accounts, charts and dashboards. The official image has no Postgres driver, so the file installs one at startup, for Superset's own database and for yours.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:8088`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
