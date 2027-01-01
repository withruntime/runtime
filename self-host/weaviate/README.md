# Self-host Weaviate with Docker Compose

Weaviate: vector and keyword search in one database, with an API key and HTTPS for both of its ports. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up weaviate
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/weaviate).

The command writes this file to `compose.yaml` and runs it. Weaviate's own example lets anyone read and write. This file turns that off and generates a key.

## Run it on your own machine

```bash
for k in WEAVIATE_API_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
