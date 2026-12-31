# Self-host Memos with Docker Compose

Memos: quick notes in Markdown, as easy as posting to yourself. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up memos
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/memos).

One small service with SQLite. Notes and pictures are in `data`.

## On a machine of your own

```bash
echo PUBLIC_URL=http://localhost:5230 >> .env
docker compose up -d
```

It answers at `http://localhost:5230`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
