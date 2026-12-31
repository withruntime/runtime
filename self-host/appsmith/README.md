# Self-host Appsmith with Docker Compose

Appsmith: internal tools and admin panels in place of Retool. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up appsmith
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/appsmith).

One container runs Appsmith's frontend, server, MongoDB, Redis and Postgres. All data is in the `data` volume, including the encryption key for your saved connections.

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
