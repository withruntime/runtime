# Self-host Supabase with Docker Compose

Supabase: Postgres, sign-in, the REST and GraphQL APIs, Realtime, file storage, Edge Functions and Studio on one HTTPS address. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up supabase
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/supabase).

The command writes this file to `compose.yaml` and runs it. It generates every password and both API keys, so there is nothing to fill in.

## Run it on your own machine

```bash
for k in JWT_SECRET META_SECRET POSTGRES_PASSWORD REALTIME_SECRET STUDIO_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:80 >> .env
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
