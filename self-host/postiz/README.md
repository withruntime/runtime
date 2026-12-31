# Self-host Postiz with Docker Compose

Postiz: schedule posts to X, LinkedIn, Instagram, TikTok, YouTube and more from your own server, in place of Hootsuite or Buffer. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up postiz
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/postiz).

The file runs Postiz, the Temporal server that schedules its posts, Postgres and Redis. If you came here because Postiz failed with "cannot have more than 3 search attribute of type Text": Temporal's image uses one of the three itself, and `SKIP_ADD_CUSTOM_SEARCH_ATTRIBUTES` in this file frees it.

## Run it on your own machine

```bash
for k in DB_PASSWORD JWT_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:5000 >> .env
docker compose up -d
```

Open `http://localhost:5000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
