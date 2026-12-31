# Self-host Mautic with Docker Compose

Mautic: email campaigns, landing pages, forms and lead scoring with no per-contact pricing. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up mautic
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/mautic).

The file runs Mautic 7, a second Mautic container for its cron jobs, and MariaDB. `setup` installs it once and exits. The cron jobs update segments and send campaigns every 15 minutes. Without them no campaign is ever sent, which is the most common problem with self-hosted Mautic.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
