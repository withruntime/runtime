# Self-host Navidrome with Docker Compose

Navidrome: stream your own music to any phone or browser. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up navidrome
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/navidrome).

One service. Your music is in the `music` volume, and accounts, playlists and play counts are in `data`.

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:4533`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
