# Self-host Cal.com with Docker Compose

Cal.com: booking pages for you and your team on your own server, in place of Calendly, from the last open-source release. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up calcom
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/calcom).

Cal.com 6.2.0 and Postgres. This is the newest image Cal.com has published to Docker Hub, from 2 March 2026. The file differs from the usual setup in two ways. It sets `NEXTAUTH_URL_INTERNAL`, so sign-in works while the URL is still private. It leaves out `ALLOWED_HOSTNAMES`, which made Cal.com treat our URL as an organisation's and return 404 for every booking page.

## Run it on your own machine

```bash
for k in DB_PASSWORD NEXTAUTH_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in ENCRYPTION_KEY; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
