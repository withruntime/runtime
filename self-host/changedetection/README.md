# Self-host changedetection.io with Docker Compose

changedetection.io: get notified when a page, a price or a stock level changes. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up changedetection
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/changedetection).

The file runs changedetection.io and a real Chrome, for pages rendered with JavaScript.

## Run it on your own machine

```bash
echo PUBLIC_URL=http://localhost:5000 >> .env
docker compose up -d
```

Open `http://localhost:5000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
