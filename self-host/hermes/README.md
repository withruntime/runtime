# Self-host Hermes Agent with Docker Compose

Hermes Agent: Nous Research's agent that learns how you work, awake day and night and online in a minute. It has a machine and an HTTPS address of its own, with its web app behind a password.. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up hermes
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/hermes).

The command writes this file to `compose.yaml` and runs it. It makes `WEB_PASSWORD`, which opens the web app; nothing is left to fill in.

## On a machine of your own

```bash
for k in WEB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:9120 >> .env
docker compose up -d
```

It answers at `http://localhost:9120`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
