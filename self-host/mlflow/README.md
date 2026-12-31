# Self-host MLflow with Docker Compose

MLflow: a tracking server for your experiments, models and LLM traces. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up mlflow
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/mlflow).

One service. Runs, parameters and metrics go to a SQLite database, and models and other artifacts to a folder, both in the `data` volume. The two `MLFLOW_SERVER` settings are required since MLflow 3.5, which otherwise rejects every hostname except `localhost`.

## Run it on your own machine

```bash
echo PUBLIC_URL=http://localhost:5000 >> .env
docker compose up -d
```

Open `http://localhost:5000`. To make it public, put an HTTPS reverse proxy in front of it and set `PUBLIC_URL` to its address.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
