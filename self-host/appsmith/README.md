# Self-host Appsmith with Docker Compose

Appsmith: internal tools and admin panels in place of Retool. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up appsmith
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/appsmith).

One service that holds Appsmith's page, server, MongoDB, Redis and Postgres. All it keeps is in the volume `data`, the encryption key of your saved connections included.

## On a machine of your own

```bash
docker compose up -d
```

It answers at `http://localhost:80`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
