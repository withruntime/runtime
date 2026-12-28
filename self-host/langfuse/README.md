# Self-host Langfuse with Docker Compose

Langfuse: traces, evals and prompts for your LLM app. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up langfuse
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/langfuse).

Langfuse 3 is six services, which is why people put it off. All of them are in `compose.yaml`, with eight random secrets between them.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD CLICKHOUSE_PASSWORD DB_PASSWORD ENCRYPTION_KEY MINIO_PASSWORD NEXTAUTH_SECRET REDIS_PASSWORD SALT; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
