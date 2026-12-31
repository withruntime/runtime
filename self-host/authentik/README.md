# Self-host authentik with Docker Compose

authentik: single sign-on for all your apps with OpenID Connect, SAML or LDAP, in place of Okta or Auth0. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up authentik
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/authentik).

authentik 2026.8 in three services: its server, its worker and Postgres. It no longer needs Redis. authentik's own Compose file gives the worker access to the Docker socket. This one leaves it out, so a vulnerability in authentik does not give access to the machine.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD DB_PASSWORD SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:9000`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
