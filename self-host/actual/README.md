# Self-host Actual Budget with Docker Compose

Actual Budget: envelope budgeting on your own server, synced to every device you have. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up actual
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/actual).

One service and one volume. Actual stores each budget as a file in `data`, and every device syncs its own local copy.

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:5006`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
