# Self-host Trilium Notes with Docker Compose

Trilium Notes: a knowledge base of linked notes on your own server, in sync with the desktop app. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up trilium
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/trilium).

One service, running TriliumNext, the project that continues Trilium. All your notes are in one SQLite file in the `data` volume.

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
