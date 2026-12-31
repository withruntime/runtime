# Self-host Redmine with Docker Compose

Redmine: projects, issues, a Gantt chart, wiki and time tracking with no per-user pricing. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up redmine
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/redmine).

The file runs Redmine 6 from its official image, and Postgres. Attachments, plugins and themes each have a volume.

## Run it on your own machine

```bash
for k in DB_PASSWORD SECRET_KEY_BASE; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
