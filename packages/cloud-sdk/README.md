# withruntime

The official client for [Runtime Cloud](https://withruntime.com). Runtime is a better, cheaper and faster cloud for everything your code and your AI agents run: sandboxes, functions, apps, sites, containers, CI/CD, scheduled jobs, browsers, desktops, notebooks and dev environments, all on one API, from every SDK and over MCP. You pay for the CPU your code uses, not the CPU you reserve, and an idle machine pauses with its memory kept and resumes where it was.

The client is generated from the API's OpenAPI description, so every product and every operation of
`https://api.withruntime.com/v2` is here, typed.

## Install

```bash
npm install withruntime
```

Node.js 22.12 or later, or Bun. The package has no runtime dependencies.

## Authentication

The client reads your API key from `RUNTIME_API_KEY`, or else the key `npx withruntime login` saved on this computer
(it prints a link to approve in your browser, and no key is copied). On a server or in CI, create a key at
https://withruntime.com/account/keys and keep it in a secret manager, never in source code or a URL.

## Quickstart

```ts
import { Sandbox } from "withruntime";

await using sbx = await Sandbox.create();
await sbx.files.write("/workspace/invoice.py", "print(sum([125, 250, 375]))\n");
const result = await sbx.exec("python3 /workspace/invoice.py");
console.log(result.exitCode, result.stdout); // 0 "750\n"
```

`await using` deletes the sandbox when the block ends (Node.js 24, Bun, or TypeScript 5.2 and later). Elsewhere,
call `await sbx.delete()` in a `finally` block.

## Configuration

```ts
import { Runtime } from "withruntime";

const runtime = new Runtime({
  apiKey: process.env.RUNTIME_API_KEY, // the default
  project: "prj_...",                  // default: RUNTIME_PROJECT
  baseUrl: "https://api.withruntime.com", // default: RUNTIME_API_URL
  maxRetries: 3,
});
const sbx = await runtime.sandboxes.create({ vcpu: 4, memoryGB: 8 });
```

## Products

| Class | Create one | What it is |
| --- | --- | --- |
| `Sandbox` | `await Sandbox.create()` | A Linux machine with its own kernel, paused with its memory kept when idle and resumed where it was. |
| `FunctionMachine` | `await FunctionMachine.create()` | A machine that answers HTTP with a handler in /app/index.ts (`export default { fetch(request) }`, as Cloudflare Workers and Vercel take one) on port 8080, reached at its preview. |
| `App` | `await App.create()` | A machine that keeps a web app in /app running on port 8080 (its Procfile's `web:`, else `npm start`, else `python3 app.py`, as Render and Heroku start one), reached at its preview. |
| `Site` | `await Site.create()` | A machine that serves the static files in /site on port 8080 (as Netlify and Vercel serve a build's output), reached at its preview. |
| `CiMachine` | `await CiMachine.create()` | A machine that runs a repository's checks to their end (its `run`) with git, Docker, Node, Bun, Python and a compiler, and is paused then. |
| `Browser` | `await Browser.create()` | A machine running headless Chromium, driven over the Chrome DevTools Protocol at its preview on port 9222: one WebSocket address for Playwright's `connectOverCDP` and Puppeteer's `connect`, as Browserbase gives one. |
| `Desktop` | `await Desktop.create()` | A machine running a Linux desktop with Chromium, for agents that use a computer: screenshot returns what its screen shows and act moves and clicks its mouse and types on its keyboard. |
| `Notebook` | `await Notebook.create()` | A machine running JupyterLab on port 8888 over /workspace, with NumPy, pandas and matplotlib, reached at its private preview. |
| `Workspace` | `await Workspace.create()` | A development environment: a machine running VS Code in the browser (code-server) on port 8080 over /workspace, reached at its private preview, as Codespaces and Gitpod give one. |
| `Container` | `await Container.create()` | A machine that runs one OCI image from any public registry under Docker on the machine's own network (`start` `runtime-container`, the image named in its `RUNTIME_CONTAINER_IMAGE`), as Cloud Run and Fly Machines run one: its create's `url` opens port 80, and a preview shares any other port it listens on. |
| `Build` | `await Build.create()` | The machine an image's build runs on: Docker's own builder (BuildKit), its run `runtime-image-build`, deleted once its image is made. |
| `Job` | `await Job.create()` | A command run in a fresh machine, once or on a cron schedule in a timezone. |
| `Image` | `await Image.create()` | What a machine boots: a root filesystem, its environment and its start. |
| `Volume` | `await Volume.create()` | A disk that outlives the machines it is attached to. |
| `Project` | `await Project.create()` | A project: where machines, storage, addresses and keys sit, each in one. |
| `Domain` | `await Domain.create()` | Your own hostname serving a machine's port, with HTTPS. |

Every machine (each class above with `files`) has `refresh`, `delete`, `pause`, `resume`, `exec`, `metrics`, `fork`, `snapshot`, `update`, `screenshot`, `act`, `runCode`, `spawn`, `files.read`, `files.write`, `files.remove`, `files.stat`, `files.list`, `files.downloadFolder`, `files.uploadFolder`, `files.beginFolderUpload`, `files.writeFolderUpload`, `files.commitFolderUpload`, `files.abortFolderUpload`, `files.mkdir`, `files.rename`, `files.link`, `files.revokeLinks`, `processes.output`, `processes.write`, `processes.signal`, `processes.resize`, `processes.list`, `network.get`, `network.set`.

- `Sandbox` also has `execStream`, `previews.create`.
- `Job` also has `run`.
- `Image` also has `logs`.
- `Project` also has `limits`.
- `Domain` also has `verify`.

The API's other resources (keys, projects, roles, secrets, snapshots, webhooks, usage and more) are clients on the
runtime object. The [docs](https://withruntime.com/docs) give each product its API reference.

## Errors

Every error the API returns is thrown as a `RuntimeApiError` with `code`, `message`, `status`, `requestId`,
`hint`, `param` and `retryable`. Each error family has its own subclass, such as `NotFoundError`,
`InvalidRequestError`, `RateLimitedError` and `CapacityUnavailableError`:

```ts
import { NotFoundError } from "withruntime";

try {
  await runtime.sandboxes.get("sbx_missing");
} catch (err) {
  if (err instanceof NotFoundError) console.log(err.code, err.requestId);
  else throw err;
}
```

## Retries and idempotency

The client retries a rate-limited (429) or unavailable (503) answer, and a lost connection on a call that is safe to send again, up to `maxRetries` times (default 3). Every write sends an `Idempotency-Key` header, generated when you do not pass `idempotencyKey`, so a retry never runs a write twice. Pass `signal` to cancel a call.

## Lists

A `list` call returns the first page when awaited, and every item across pages when iterated:

```ts
for await (const s of runtime.sandboxes.list({ state: "running" })) console.log(s.id);
```

## Command line and MCP

The package installs the `runtime` command. It reads `RUNTIME_API_KEY`, or the key that `runtime login` saves:

```bash
npx withruntime login
npx withruntime sandboxes list
npx withruntime --help
```

Every API verb is also an MCP tool at Runtime's MCP server, `https://api.withruntime.com/mcp`: add that address to
your agent as a remote MCP server ([MCP](https://withruntime.com/docs/mcp)).

Drop-in modules for code written against other sandbox SDKs are exported as `withruntime/e2b`, `withruntime/daytona`,
`withruntime/vercel`, `withruntime/blaxel`, `withruntime/morph`, `withruntime/modal`, `withruntime/cloudflare` and
`withruntime/fly`.

## Versioning

The package follows [Semantic Versioning](https://semver.org): a minor or patch release never breaks code written
for an earlier release of the same major version. Each request sends the API version the client was generated for in
the `Runtime-Version` header. Every release is listed in [CHANGELOG.md](CHANGELOG.md).

## Resources

- Guides: https://withruntime.com/docs
- API description (OpenAPI): https://api.withruntime.com/v2/openapi.json
- Pricing: https://withruntime.com/pricing
- How Runtime compares, each rate with the day it was read: https://withruntime.com/compare/best-sandbox-for-ai-agents
- Alternatives to E2B: https://withruntime.com/compare/e2b-alternatives
- Status: https://status.withruntime.com
- Support: support@withruntime.com

## License

Apache-2.0
