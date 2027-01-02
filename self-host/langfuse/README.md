# Self-host Langfuse with Docker Compose

Langfuse: traces, evals and prompts for your LLM app. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up langfuse
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/langfuse).

Langfuse 4 needs six services, which makes it tedious to self-host. All of them are in `compose.yaml`, with nine generated secrets.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD CLICKHOUSE_PASSWORD DB_PASSWORD ENCRYPTION_KEY MINIO_PASSWORD NEXTAUTH_SECRET PROJECT_KEY REDIS_PASSWORD SALT; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
