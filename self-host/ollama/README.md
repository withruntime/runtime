# Self-host Ollama with Docker Compose

Ollama: open models such as Llama and Qwen behind your own OpenAI-compatible API. This Compose file was tested on a live server: after all containers
were removed and recreated, no data was lost.

## Deploy with one command

```bash
npx withruntime up ollama
```

It generates the passwords and prints the HTTPS URL. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.
[Monthly cost, first sign-in and updates](https://withruntime.com/deploy/ollama).

One service. Models are stored in the `models` volume, and a loaded model stays in memory for a day after its last use.

## Run it on your own machine

```bash
docker compose up -d
```

Open `http://localhost:11434`. To make it public, put an HTTPS reverse proxy in front of it.
The `x-runtime` field sets the size of the machine on Runtime Cloud. Docker ignores it.

[All apps](../../README.md#open-source-apps)
