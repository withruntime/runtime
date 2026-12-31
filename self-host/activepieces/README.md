# Self-host Activepieces with Docker Compose

Activepieces: an open-source Zapier alternative with its own Postgres. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up activepieces
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/activepieces).

The file runs Activepieces, Postgres and Redis. `AP_ENCRYPTION_KEY` must be exactly 32 characters, so `up` generates one of that length.

## Run it on your own machine

```bash
for k in AP_JWT_SECRET DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in AP_ENCRYPTION_KEY; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
