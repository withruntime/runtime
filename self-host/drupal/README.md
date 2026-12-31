# Self-host Drupal with Docker Compose

Drupal: Drupal 11 with Composer and a database of its own. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up drupal
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/drupal).

Drupal's official image and MariaDB. The whole project is in one volume, `vendor` and `composer.json` with it, so a module you add by Composer is still there after a restart. The file also tells Drupal its database, its proxy and the one address it may answer at, so its status report has nothing to say about those.

## On a machine of your own

```bash
for k in DB_PASSWORD HASH_SALT; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

It answers at `http://localhost:8080`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
