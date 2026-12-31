# Deploy a Celery worker with Redis

Run `npx withruntime up` in the folder with your tasks. Runtime Cloud starts the Celery worker with a Redis alongside it, and sets `REDIS_URL` for you.

```bash
npx withruntime up
```

These are the files from the guide, tested on the live cloud. You need Node.js and a [Runtime Cloud](https://withruntime.com) account.

[Full guide: settings, custom domain, updates and cost](https://withruntime.com/how-to/deploy-celery-worker)
