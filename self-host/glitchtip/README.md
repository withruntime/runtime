# Self-host GlitchTip with Docker Compose

GlitchTip: error tracking that Sentry's SDKs talk to. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up glitchtip
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/glitchtip).

One container that serves and works through its queue, and Postgres. `ENABLE_USER_REGISTRATION` is `false`, so nobody makes an account but through you.

## On a machine of your own

```bash
for k in DB_PASSWORD SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8000 >> .env
docker compose up -d
```

It answers at `http://localhost:8000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
