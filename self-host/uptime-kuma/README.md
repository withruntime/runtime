# Self-host Uptime Kuma with Docker Compose

Uptime Kuma: uptime monitoring from outside your own servers. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up uptime-kuma
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/uptime-kuma).

The file, `compose.yaml`, has one service and no secrets. Its volume holds the monitors, their history and your account.

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:3001`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
