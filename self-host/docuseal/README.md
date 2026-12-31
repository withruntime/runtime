# Self-host DocuSeal with Docker Compose

DocuSeal: document signing in place of DocuSign. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up docuseal
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/docuseal).

One service. DocuSeal keeps its accounts, templates and signed files in one folder, `data`, with SQLite.

## On a machine of your own

```bash
for k in SECRET_KEY_BASE; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

It answers at `http://localhost:3000`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
