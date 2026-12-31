# Self-host Stirling PDF with Docker Compose

Stirling PDF: merge, split, sign, convert and read PDFs in the browser, on a server of yours. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up stirling-pdf
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/stirling-pdf).

One service. The settings and accounts are in `configs`. Files are worked on here and not kept.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

It answers at `http://localhost:8080`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
