# Self-host Drupal with Docker Compose

Drupal: Drupal 11 with Composer and its own database. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up drupal
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/drupal).

The file runs Drupal's official image and MariaDB. The whole project is in one volume, including `vendor` and `composer.json`, so modules you add with Composer survive a restart. The file also configures Drupal's database, reverse proxy and trusted host, so the status report shows no warnings about them.

## Run it on your own machine

```bash
for k in DB_PASSWORD HASH_SALT; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:8080 >> .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
