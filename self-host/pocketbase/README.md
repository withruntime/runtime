# Self-host PocketBase with Docker Compose

PocketBase: a database, authentication, file storage and an admin dashboard in one small binary. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up pocketbase
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/pocketbase).

PocketBase has no official Docker image, so the first run builds the latest release from source. Later starts take seconds. All data is in the `data` volume.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:8090`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
