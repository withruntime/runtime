# Self-host Vaultwarden with Docker Compose

Vaultwarden: a Bitwarden server for your family or team. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up vaultwarden
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/vaultwarden).

One small service. `SIGNUPS_ALLOWED` is `false` in the file, so only people you invite can create an account; our attempt without an invitation was refused.

## Run it on your own machine

```bash
for k in ADMIN_TOKEN; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
