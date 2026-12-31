# Self-host Mealie with Docker Compose

Mealie: your recipes, meal plans and shopping lists on your own server, taken from any recipe page by its address. Online. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up mealie
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/mealie).

One service, with SQLite and your pictures in `data`. Sign-up is off in this file: you add people from the administrator's page.

## On a machine of your own

```bash
echo PUBLIC_URL=http://localhost:9000 >> .env
docker compose up -d
```

It answers at `http://localhost:9000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
