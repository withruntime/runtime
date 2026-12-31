# Self-host Postiz with Docker Compose

Postiz: plan and post to X, LinkedIn, Instagram, TikTok, YouTube and more from your own server, in place of Hootsuite or Buffer.. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up postiz
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/postiz).

Postiz, the Temporal server its posts are scheduled by, Postgres and Redis. If you came here as Postiz stopped with "cannot have more than 3 search attribute of type Text": Temporal's image takes one of the three by itself, and `SKIP_ADD_CUSTOM_SEARCH_ATTRIBUTES` in this file gives it back.

## On a machine of your own

```bash
for k in DB_PASSWORD JWT_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:5000 >> .env
docker compose up -d
```

It answers at `http://localhost:5000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
