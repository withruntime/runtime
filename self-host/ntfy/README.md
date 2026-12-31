# Self-host ntfy with Docker Compose

ntfy: push notifications to your phone from any script, on your own server and closed to strangers. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up ntfy
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/ntfy).

One service. This file starts it closed: nobody reads or writes a topic until you give them an account. ntfy's own default lets anyone who knows a topic's name do both.

## On a machine of your own

```bash
echo PUBLIC_URL=http://localhost:80 >> .env
docker compose up -d
```

It answers at `http://localhost:80`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
