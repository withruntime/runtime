# Self-host Stirling PDF with Docker Compose

Stirling PDF: merge, split, sign, convert and OCR PDFs in the browser, on your own server. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up stirling-pdf
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/stirling-pdf).

One service. Settings and accounts are in the `configs` volume. Files are processed on the server and not stored.

## Run it on your own machine

```bash
for k in ADMIN_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:8080`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
