# Self-host Browserless with Docker Compose

Browserless: headless Chromium behind one URL for screenshots, PDFs, Puppeteer and Playwright. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up browserless
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/browserless).

One service. `CONCURRENT` sets how many browsers run at once; further requests are queued. Browserless is free for open-source projects and for evaluation. A closed-source commercial product needs a licence from Browserless.

## Run it on your own machine

```bash
for k in BROWSER_TOKEN; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
