# Self-host Dify with Docker Compose

Dify: build AI apps, agents and workflows on your own server, with every service it needs. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up dify
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/dify).

Dify 1.21.1 in ten services: its web app and API, two workers, the plugin daemon, the sandbox your code steps run in, a proxy that keeps workflows away from your own network, Redis, Postgres with pgvector for your documents, and a gateway in front. Dify's own Compose file has more, each off or optional: a second vector store, certificates, and the services of its newest agent mode.

## On a machine of your own

```bash
for k in DB_PASSWORD PLUGIN_INNER_KEY PLUGIN_KEY REDIS_PASSWORD SANDBOX_KEY SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:80 >> .env
docker compose up -d
```

It answers at `http://localhost:80`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
