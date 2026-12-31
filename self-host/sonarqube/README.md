# Self-host SonarQube with Docker Compose

SonarQube: code quality checks for every pull request, with Postgres. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up sonarqube
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/sonarqube).

SonarQube Community Build and Postgres 17. Its embedded Elasticsearch checks for a kernel setting that most small servers don't have. `SONAR_ES_BOOTSTRAP_CHECKS_DISABLE` in the file skips that check.

## Run it on your own machine

```bash
for k in DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:9000`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
