# Self-host DocuSeal with Docker Compose

DocuSeal: document signing in place of DocuSign. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up docuseal
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/docuseal).

One service. DocuSeal keeps its accounts, templates and signed files in one folder, `data`, with SQLite.

## Run it on your own machine

```bash
for k in SECRET_KEY_BASE; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:3000`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
