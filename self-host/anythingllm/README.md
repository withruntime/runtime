# Self-host AnythingLLM with Docker Compose

AnythingLLM: chat with your own documents. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up anythingllm
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/anythingllm).

One service and one volume: documents, vectors and chats are all in `storage`. The file sets `AUTH_TOKEN`, because without it anyone with the URL can use AnythingLLM.

## Run it on your own machine

```bash
for k in AUTH_TOKEN JWT_SECRET SIG_KEY SIG_SALT; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:3001`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
