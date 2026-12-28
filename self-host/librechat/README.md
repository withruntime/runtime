# Self-host LibreChat with Docker Compose

LibreChat: one chat for every model your team uses. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up librechat
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/librechat).

LibreChat and its MongoDB. `CREDS_KEY` and `CREDS_IV` lock the API keys people save, and `CREDS_IV` is made 32 characters long, as it must be.

## On a machine of your own

```bash
for k in CREDS_KEY JWT_REFRESH_SECRET JWT_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in CREDS_IV; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:3080 >> .env
docker compose up -d
```

It answers at `http://localhost:3080`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
