# Self-host Vikunja with Docker Compose

Vikunja: shared to-do lists, boards and timelines. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up vikunja
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/vikunja).

The file runs Vikunja and Postgres. `VIKUNJA_SERVICE_ENABLEREGISTRATION` is `false`, so only you can add users.

## Run it on your own machine

```bash
for k in DB_PASSWORD JWT_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3456 >> .env
docker compose up -d
```

Open `http://localhost:3456`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
