# Self-host Whisper with Docker Compose

Whisper: an API that takes the same calls as OpenAI's `whisper-1`, with subtitles, word times and the name of each speaker. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up whisper
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/whisper).

One service, [ScribeCrate](https://github.com/hwdsl2/scribecrate), with an API key. It fetches Whisper large-v3-turbo when it starts for the first time, and keeps it in a volume.

## Run it on your own machine

```bash
for k in API_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:9000`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
