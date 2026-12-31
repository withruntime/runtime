# Self-host Audiobookshelf with Docker Compose

Audiobookshelf: your audiobooks and podcasts on every device, with synced progress. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up audiobookshelf
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/audiobookshelf).

One service. Books are in `audiobooks`, podcasts in `podcasts`, and your accounts and progress in `config`.

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:80`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
