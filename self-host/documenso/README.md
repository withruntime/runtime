# Self-host Documenso with Docker Compose

Documenso: send and sign documents from your own server, in place of DocuSign, with a signing certificate generated on the first start. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up documenso
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/documenso).

The file runs Documenso and Postgres. Documenso needs a signing certificate, and signing does not work without one. This file generates one on the first start and stores it in the `cert` volume.

## Run it on your own machine

```bash
for k in DB_PASSWORD ENCRYPTION_KEY ENCRYPTION_KEY_2 NEXTAUTH_SECRET SIGNING_PASSPHRASE; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
