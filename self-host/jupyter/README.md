# Self-host Jupyter with Docker Compose

Jupyter: JupyterLab with NumPy, pandas, SciPy and scikit-learn, protected by a token. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up jupyter
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/jupyter).

The file runs Jupyter's official SciPy image with a random token. Notebooks in the `work` folder are kept when you update it.

## Run it on your own machine

```bash
for k in TOKEN; do echo "$k=$(openssl rand -hex 32)"; done > .env
docker compose up -d
```

Open `http://localhost:8888`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
