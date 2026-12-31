# Self-host Instant with Docker Compose

Instant: the server, its dashboard, Postgres and file storage on a machine of your own. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up instant
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/instant).

The file runs five services behind one HTTPS URL: the dashboard at `/`, the server at `/server`, the files your users upload, Postgres and the web server in front. The passwords are random and made for you.

## Run it on your own machine

```bash
for k in DB_PASSWORD MINIO_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
