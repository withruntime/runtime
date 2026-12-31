# Self-host Linkwarden with Docker Compose

Linkwarden: bookmarks for you and your team, with an archived copy of every page and full-text search. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up linkwarden
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/linkwarden).

The file runs Linkwarden, Postgres, and Meilisearch for full-text search. Archived copies are in the `data` volume: a screenshot, a PDF and the page's readable text.

## Run it on your own machine

```bash
for k in DB_PASSWORD NEXTAUTH_SECRET SEARCH_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
