# Self-host Jellyfin with Docker Compose

Jellyfin: stream your own films, series and music to every device. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up jellyfin
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/jellyfin).

One service. Your media is in the `media` volume, and Jellyfin's settings and metadata are in `config`.

## Run it on your own machine

```bash
echo PUBLIC_URL=http://localhost:8096 >> .env
docker compose up -d
```

Open `http://localhost:8096`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
