# Self-host Cal.com with Docker Compose

Cal.com: booking pages for you and your team on your own server, in place of Calendly, from the last open release. Online. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up calcom
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/calcom).

Cal.com 6.2.0 and Postgres. It is the newest image Cal.com has published to Docker Hub, on 2 March 2026. Two settings here are not in the usual files: `NEXTAUTH_URL_INTERNAL`, so it can sign people in while its address is still private, and no `ALLOWED_HOSTNAMES`, which made it take our address for an organisation's and answer 404 to every booking page.

## On a machine of your own

```bash
for k in DB_PASSWORD NEXTAUTH_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env
for k in ENCRYPTION_KEY; do echo "$k=$(openssl rand -hex 16)"; done >> .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
