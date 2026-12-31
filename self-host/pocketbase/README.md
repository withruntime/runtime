# Self-host PocketBase with Docker Compose

PocketBase: a database, sign-in, file storage and an admin page in one small program. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up pocketbase
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/pocketbase).

PocketBase has no image of its own, so the first run builds its newest release from its source. Later starts take seconds. Everything it keeps is in `data`.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

It answers at `http://localhost:8090`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
