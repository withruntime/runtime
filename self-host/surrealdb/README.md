# Self-host SurrealDB with Docker Compose

SurrealDB: documents, graphs, vectors and live queries in one database, over HTTPS and WebSocket. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up surrealdb
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/surrealdb).

The command writes this file to `compose.yaml` and runs it. SurrealDB's quick start keeps data in memory and uses `root` as the password. This file keeps it on a disk and generates a password.

## Run it on your own machine

```bash
for k in SURREAL_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:8000`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
