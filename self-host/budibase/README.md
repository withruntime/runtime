# Self-host Budibase with Docker Compose

Budibase: build internal tools, forms and automations on your own server, in place of Retool or Airtable's interfaces. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up budibase
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/budibase).

Budibase's own all-in-one image: app and worker, CouchDB, Redis, file storage and AI gateway, with a random value for each secret. All data is in `data`.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD API_ENCRYPTION_KEY COUCHDB_PASSWORD INTERNAL_API_KEY JWT_SECRET MINIO_ACCESS_KEY MINIO_SECRET_KEY REDIS_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:80 >> .env
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
