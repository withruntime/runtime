# Self-host AnythingLLM with Docker Compose

AnythingLLM: chat with your own documents. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up anythingllm
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/anythingllm).

One service and one volume: documents, vectors and chats are all in `storage`. The file sets `AUTH_TOKEN`, because without it AnythingLLM opens for anyone who has the address.

## On a machine of your own

```bash
for k in AUTH_TOKEN JWT_SECRET SIG_KEY SIG_SALT; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

It answers at `http://localhost:3001`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
