# Self-host Meilisearch with Docker Compose

Meilisearch: search-as-you-type for your app. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up meilisearch
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/meilisearch).

One service in production mode, which refuses to start without a master key, so `up` generates one.

## Run it on your own machine

```bash
for k in MASTER_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:7700`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
