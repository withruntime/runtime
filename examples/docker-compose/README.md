# Deploy a Docker Compose app with one command

Run `npx withruntime up` in the folder that holds your `compose.yaml`. Runtime Cloud builds and starts every service in it, including Postgres and its volume, without changes to the file.

```bash
npx withruntime up
```

These are the files from the guide, tested on the live cloud. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.

[Full guide: settings, custom domain, updates and cost](https://withruntime.com/how-to/deploy-docker-compose)
