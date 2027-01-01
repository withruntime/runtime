# Self-host Dograh, the open-source alternative to Vapi and Retell AI, with Docker Compose

Dograh, the open-source alternative to Vapi and Retell AI,: build voice agents in a visual editor and connect a phone number. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up dograh
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/dograh).

The command writes this file to `compose.yaml` and runs it: Dograh's editor and its API, Postgres with pgvector, Redis, storage for recordings, and a gateway that puts them on one HTTPS address. It generates every password and key, so there is nothing to fill in.

## Run it on your own machine

```bash
for k in CALL_SECRET DB_PASSWORD FILES_PASSWORD JWT_SECRET REDIS_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:80 >> .env
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
