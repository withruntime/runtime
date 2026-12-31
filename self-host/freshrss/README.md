# Self-host FreshRSS with Docker Compose

FreshRSS: a self-hosted RSS reader in place of Feedly, refreshed twice an hour. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up freshrss
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/freshrss).

One service with SQLite in `data`. `CRON_MIN` fetches your feeds at 4 and 34 minutes past each hour.

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
