# Self-host AFFiNE with Docker Compose

AFFiNE: documents, whiteboards and databases in one workspace on your own server, for the web, desktop and mobile apps. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up affine
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/affine).

The command writes this file to `compose.yaml` and runs it. The database migrates itself before the app starts, on the first run and after each update.

## Run it on your own machine

```bash
for k in DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3010 >> .env
docker compose up -d
```

Open `http://localhost:3010`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
