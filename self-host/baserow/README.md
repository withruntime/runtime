# Self-host Baserow with Docker Compose

Baserow: an open-source Airtable alternative with no row limit, on your own machine. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up baserow
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/baserow).

One container runs Baserow's frontend, server, Postgres and Redis. All data is in one volume.

## Run it on your own machine

```bash
for k in SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:80 >> .env
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
