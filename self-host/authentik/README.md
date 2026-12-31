# Self-host authentik with Docker Compose

authentik: one sign-in for all your apps, by OpenID Connect, SAML or LDAP, in place of Okta or Auth0, online in under 2 minutes.. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up authentik
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/authentik).

authentik 2026.8 in three services: its server, its worker and Postgres. It no longer needs Redis. The file leaves out the Docker socket that authentik's own offers its worker, so a fault in it does not reach the machine.

## On a machine of your own

```bash
for k in ADMIN_PASSWORD DB_PASSWORD SECRET_KEY; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

It answers at `http://localhost:9000`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
