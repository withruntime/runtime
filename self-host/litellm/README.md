# Self-host LiteLLM with Docker Compose

LiteLLM: one OpenAI-compatible endpoint for every model. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up litellm
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/litellm).

The file runs the LiteLLM gateway, with Postgres for its keys and spend tracking. Keep `LITELLM_MASTER_KEY` private. `LITELLM_SALT_KEY` encrypts the provider keys you save, so never change it later.

## Run it on your own machine

```bash
for k in DB_PASSWORD MASTER_KEY SALT_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:4000 >> .env
docker compose up -d
```

Open `http://localhost:4000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
