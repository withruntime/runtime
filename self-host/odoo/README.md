# Self-host Odoo with Docker Compose

Odoo: the open-source ERP with its own Postgres. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up odoo
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/odoo).

The file runs Odoo 19 Community and Postgres 17. The first start creates the database and gives the `admin` account a random password instead of the default one. Your files are in the `files` volume, and custom modules go in `addons`.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:8069`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
