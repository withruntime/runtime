# Self-host Paperless-ngx with Docker Compose

Paperless-ngx: searchable scans of your documents. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up paperless
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/paperless).

The file runs Paperless-ngx, Postgres and Redis. The admin account is created at startup. Originals and the searchable copies are both in the `media` volume.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8000 >> .env
docker compose up -d
```

Open `http://localhost:8000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
