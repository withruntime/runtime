# Self-host Rocket.Chat with Docker Compose

Rocket.Chat: team chat on your own server in place of Slack or Teams, with its MongoDB replica set made for you. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up rocketchat
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/rocketchat).

Rocket.Chat 9 and MongoDB 8. Rocket.Chat starts only on a MongoDB replica set. The database's health check makes that set at the first start, so there is no command for you to run.

## On a machine of your own

```bash
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
