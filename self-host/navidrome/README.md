# Self-host Navidrome with Docker Compose

Navidrome: your own music, streamed to any phone or browser. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up navidrome
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/navidrome).

One service. Your music is in `music`, and accounts, playlists and play counts are in `data`.

## On a machine of your own

```bash
docker compose up -d
```

It answers at `http://localhost:4533`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
