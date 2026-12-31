# Self-host Wiki.js with Docker Compose

Wiki.js: a Markdown wiki with Postgres. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up wikijs
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/wikijs).

The file runs Wiki.js 2 and Postgres. You create the administrator on the setup page, so there is no default password to change.

## Run it on your own machine

```bash
for k in DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
