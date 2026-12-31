# Self-host Mealie with Docker Compose

Mealie: recipes, meal plans and shopping lists on your own server, with recipe import from any URL. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up mealie
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/mealie).

One service, with its SQLite database and your images in the `data` volume. Sign-up is off in this file: add people from the admin page.

## Run it on your own machine

```bash
echo PUBLIC_URL=http://localhost:9000 >> .env
docker compose up -d
```

Open `http://localhost:9000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
