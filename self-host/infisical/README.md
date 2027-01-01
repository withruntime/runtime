# Self-host Infisical with Docker Compose

Infisical: every API key, password and certificate your team uses, in one encrypted place, with any number of people and machines. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up infisical
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/infisical).

The command writes this file to `compose.yaml` and runs it. It generates the encryption key, the signing key and the database password.

## Run it on your own machine

```bash
for k in AUTH_SECRET DB_PASSWORD ENCRYPTION_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
