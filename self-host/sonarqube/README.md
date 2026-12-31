# Self-host SonarQube with Docker Compose

SonarQube: code quality checks for every pull request, with Postgres, ready in about a minute.. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up sonarqube
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/sonarqube).

SonarQube Community Build and Postgres 17. Its search engine asks for a kernel setting that most small servers lack: the file's `SONAR_ES_BOOTSTRAP_CHECKS_DISABLE` covers it.

## On a machine of your own

```bash
for k in DB_PASSWORD; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

It answers at `http://localhost:9000`. For anyone else to reach it, put a proxy with HTTPS in front.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
