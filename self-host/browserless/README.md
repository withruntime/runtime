# Self-host Browserless with Docker Compose

Browserless: a Chromium behind one address for screenshots, PDFs, Puppeteer and Playwright. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up browserless
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/browserless).

One service. `CONCURRENT` is how many browsers run at once; more wait in a line. Its licence is free for open source and for trying it: a closed commercial product needs one from Browserless.

## On a machine of your own

```bash
for k in BROWSER_TOKEN; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
