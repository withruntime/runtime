# Self-host n8n with Docker Compose

n8n: workflow automation with its own Postgres. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up n8n
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/n8n).

The command writes this file to `compose.yaml` and runs it. It generates `N8N_ENCRYPTION_KEY`, which encrypts the credentials your workflows use, and the database password, so there is nothing to fill in.

## Run it on your own machine

```bash
for k in DB_PASSWORD N8N_ENCRYPTION_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:5678 >> .env
docker compose up -d
```

Open `http://localhost:5678`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
