# Self-host Directus with Docker Compose

Directus: a headless CMS with its own Postgres. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up directus
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/directus).

Three random values are made for `compose.yaml`: the secret that signs tokens, the database's password and the administrator's.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD DB_PASSWORD SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8055 >> .env
docker compose up -d
```

It answers at `http://localhost:8055`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
