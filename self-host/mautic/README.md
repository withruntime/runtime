# Self-host Mautic with Docker Compose

Mautic: email campaigns, landing pages, forms and lead scoring with no price per contact. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up mautic
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/mautic).

Mautic 7, a second copy of it that runs its clock, and MariaDB. `setup` installs it once and ends. The clock updates segments and sends campaigns every 15 minutes: without it nothing would ever leave, which is the usual fault of a Mautic at home.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

It answers at `http://localhost:8080`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
