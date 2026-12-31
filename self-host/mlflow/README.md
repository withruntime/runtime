# Self-host MLflow with Docker Compose

MLflow: a tracking server for your experiments, models and LLM traces. One Compose file, run as it is on a live server before it was put here: used, every
container removed and started again, and nothing lost.

## Online with one command

```bash
npx withruntime up mlflow
```

It prints an HTTPS address, with every password made for you. You need Node and a [Runtime Cloud](https://withruntime.com) account, and no
server. [What it costs a month, the first sign-in, and what to know before an update](https://withruntime.com/deploy/mlflow).

One service. Runs, parameters and metrics go to a SQLite database, models and other files to a folder, both in `data`. The two `MLFLOW_SERVER` lines are needed since MLflow 3.5, which otherwise refuses every address that is not `localhost`.

## On a machine of your own

```bash
echo PUBLIC_URL=http://localhost:5000 >> .env
docker compose up -d
```

It answers at `http://localhost:5000`. For anyone else to reach it, put a proxy with HTTPS in front and set `PUBLIC_URL` to its address.
`x-runtime` in the file is the size of machine it was run on, which Docker skips.

[Every app here](../../README.md#open-source-apps)
