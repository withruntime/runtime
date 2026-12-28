# Self-host LiteLLM with Docker Compose

LiteLLM: one OpenAI-style address for every model. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up litellm
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/litellm).

The gateway and a Postgres for its keys and spending. `LITELLM_MASTER_KEY` is yours alone; `LITELLM_SALT_KEY` locks the provider keys you save, so never change it later.

## On a machine of your own

```bash
for k in DB_PASSWORD MASTER_KEY SALT_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:4000 >> .env
docker compose up -d
```

It answers at `http://localhost:4000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
