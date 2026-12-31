# Self-host Immich with Docker Compose

Immich: your own photo library in place of Google Photos or iCloud, with search by what is in a photo. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up immich
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/immich).

The file runs Immich's server, its machine learning service, Postgres with vector search, and Valkey. Your photos are in the `photos` volume; their metadata is in the database.

## Run it on your own machine

```bash
for k in DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:2283`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
