# Self-host Actual Budget with Docker Compose

Actual Budget: envelope budgeting on your own server, on every device you have. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up actual
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/actual).

One service, one folder. Actual keeps each budget as a file in `data`, and every device works on a copy of its own that it syncs.

## On a machine of your own

```bash
docker compose up -d
```

It answers at `http://localhost:5006`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
