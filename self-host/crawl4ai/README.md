# Self-host Crawl4AI with Docker Compose

Crawl4AI: web pages as clean Markdown for your AI agents, from a real browser. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up crawl4ai
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/crawl4ai).

One service with its own Chromium. Without `CRAWL4AI_API_TOKEN` it listens to its own container alone and nobody reaches it, which is why it looks broken on many servers. The file makes the token.

## On a machine of your own

```bash
for k in CRAWL4AI_API_TOKEN; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

It answers at `http://localhost:11235`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
