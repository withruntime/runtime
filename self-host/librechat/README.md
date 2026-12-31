# Self-host LibreChat with Docker Compose

LibreChat: one chat interface for every model your team uses. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up librechat
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/librechat).

The file runs LibreChat and MongoDB. `CREDS_KEY` and `CREDS_IV` encrypt the API keys users save. `CREDS_IV` must be 32 characters, so `up` generates one of that length.

## Run it on your own machine

```bash
for k in CREDS_KEY JWT_REFRESH_SECRET JWT_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in CREDS_IV; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:3080 >> .env
docker compose up -d
```

Open `http://localhost:3080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
