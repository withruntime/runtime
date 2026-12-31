# Self-host Karakeep with Docker Compose

Karakeep: every link, note and picture you save, searchable and kept, in place of Pocket. Online. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up karakeep
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/karakeep).

Karakeep, a Chromium that reads each page you save, and Meilisearch. If you came here as Karakeep's own Compose file stopped with "This API method requires billing to be enabled": its browser image left Google's registry, and this file takes the same one from Docker Hub.

## On a machine of your own

```bash
for k in NEXTAUTH_SECRET SEARCH_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
