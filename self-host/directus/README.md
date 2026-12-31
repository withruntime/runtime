# Self-host Directus with Docker Compose

Directus: a headless CMS with its own Postgres. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up directus
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/directus).

`up` generates three random values for `compose.yaml`: the token signing secret, the database password and the administrator's password.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8055 >> .env
docker compose up -d
```

Open `http://localhost:8055`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
