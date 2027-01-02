# Self-host Kokoro with Docker Compose

Kokoro: text to speech behind an API key, at the same address and with the same fields as OpenAI's. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up kokoro
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/kokoro).

Two services: [Kokoro-FastAPI](https://github.com/remsky/Kokoro-FastAPI) with the model inside its image, and Caddy in front, which checks the key. Kokoro itself has none.

## Run it on your own machine

```bash
for k in API_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
