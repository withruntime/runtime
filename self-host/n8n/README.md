# Self-host n8n with Docker Compose

n8n: workflow automation with its own Postgres. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up n8n
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/n8n).

The command writes this file to `compose.yaml` and runs it. It makes `N8N_ENCRYPTION_KEY`, which locks the credentials your workflows use, and the database's password; nothing is left to fill in.

## On a machine of your own

```bash
for k in DB_PASSWORD N8N_ENCRYPTION_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:5678 >> .env
docker compose up -d
```

It answers at `http://localhost:5678`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
