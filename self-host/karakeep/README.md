# Self-host Karakeep with Docker Compose

Karakeep: save and search links, notes and images, in place of Pocket. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up karakeep
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/karakeep).

The file runs Karakeep, a Chromium that loads each page you save, and Meilisearch. If you came here because Karakeep's own Compose file failed with "This API method requires billing to be enabled": its browser image was removed from Google's registry, and this file pulls the same image from Docker Hub.

## Run it on your own machine

```bash
for k in NEXTAUTH_SECRET SEARCH_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
