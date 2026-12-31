# Self-host Rocket.Chat with Docker Compose

Rocket.Chat: team chat on your own server in place of Slack or Teams, with its MongoDB replica set already configured. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up rocketchat
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/rocketchat).

The file runs Rocket.Chat 9 and MongoDB 8. Rocket.Chat requires a MongoDB replica set. The database's health check initializes it on the first start, so you don't have to run a command.

## Run it on your own machine

```bash
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
