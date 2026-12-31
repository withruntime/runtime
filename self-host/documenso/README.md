# Self-host Documenso with Docker Compose

Documenso: send and sign documents from your own server, in place of DocuSign, with a signing certificate made at the first start. Online. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up documenso
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/documenso).

Documenso and Postgres. Documenso signs with a certificate you must bring, and does not start its signing without one. This file makes one for you at the first start and keeps it in `cert`.

## On a machine of your own

```bash
for k in DB_PASSWORD ENCRYPTION_KEY ENCRYPTION_KEY_2 NEXTAUTH_SECRET SIGNING_PASSPHRASE; do echo "$k=$(openssl rand -hex 32)"; done > .env
echo PUBLIC_URL=http://localhost:3000 >> .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
