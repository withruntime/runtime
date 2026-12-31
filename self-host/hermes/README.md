# Self-host Hermes Agent with Docker Compose

Hermes Agent: Nous Research's agent that learns how you work, running 24/7. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up hermes
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/hermes).

The command writes this file to `compose.yaml` and runs it. It generates `WEB_PASSWORD`, the password for the web app, so there is nothing to fill in.

## Run it on your own machine

```bash
for k in WEB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:9120 >> .env
docker compose up -d
```

Open `http://localhost:9120`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
