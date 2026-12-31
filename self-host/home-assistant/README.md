# Self-host Home Assistant with Docker Compose

Home Assistant: automations, history and a dashboard you can open from anywhere. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up home-assistant
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/home-assistant).

One service, with its settings, users and history in `config`. The file configures it for a reverse proxy. Without that, it answers every request with "400: Bad Request".

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:8123`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
