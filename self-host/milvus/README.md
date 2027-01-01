# Self-host Milvus with Docker Compose

Milvus: the vector database in one container, with a password and HTTPS. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up milvus
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/milvus).

The command writes this file to `compose.yaml` and runs it. Milvus accepts anyone until you turn its sign-in on, and then the password is `Milvus`. This file turns it on and generates a password.

## Run it on your own machine

```bash
for k in MILVUS_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:19530`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
