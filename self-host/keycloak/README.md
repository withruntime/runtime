# Self-host Keycloak with Docker Compose

Keycloak: single sign-on for everything you run. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up keycloak
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/keycloak).

The file runs Keycloak in production mode with Postgres. `KC_HOSTNAME` is this app's public URL. It is the issuer in every token, so set your domain before you connect the first app.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
