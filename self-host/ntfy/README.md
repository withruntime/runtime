# Self-host ntfy with Docker Compose

ntfy: push notifications to your phone from any script, on your own server and private by default. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up ntfy
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/ntfy).

One service. This file denies access by default: nobody can publish or subscribe to a topic without an account. By default, ntfy lets anyone who knows a topic's name do both.

## Run it on your own machine

```bash
echo PUBLIC_URL=http://localhost:80 >> .env
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
