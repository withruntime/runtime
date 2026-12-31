# Self-host Penpot with Docker Compose

Penpot: the open-source design tool for teams, in place of Figma, with your files on your own disk. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up penpot
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/penpot).

The file runs Penpot's frontend, backend and exporter, with Postgres and Valkey. The frontend connects to the others by the service names `penpot-backend` and `penpot-exporter`, so don't rename them.

## Run it on your own machine

```bash
for k in DB_PASSWORD SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
