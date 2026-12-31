# Self-host Linkwarden with Docker Compose

Linkwarden: bookmarks for you and your team that keep a copy of every page, with full search. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up linkwarden
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/linkwarden).

Linkwarden, Postgres, and Meilisearch for the words inside each page. The copies are in `data`: a screenshot, a PDF and the page's readable text.

## On a machine of your own

```bash
for k in DB_PASSWORD NEXTAUTH_SECRET SEARCH_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
