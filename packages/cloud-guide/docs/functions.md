# Functions

Answer HTTP requests with one TypeScript handler that pauses when idle and resumes on the next request.

A machine that answers HTTP with a handler in /app/index.ts (`export default { fetch(request) }`, as Cloudflare Workers and Vercel take one) on port 8080, reached at its preview. It pauses after 60 seconds with nothing happening, its memory kept, and a request resumes it.

| Default | Value |
| --- | --- |
| vCPUs | 2 |
| Memory | 4 GiB |
| Disk | 4 GiB, or its image's size when larger |
| Image | `runtime/standard` |
| Pauses when idle | After 60 seconds |

A function is a machine like a [sandbox](./sandboxes): [`POST /v2/functions`](./reference/functions#create-a-function) takes the same [SandboxCreate](./reference/sandboxes#sandboxcreate), and every field overrides a default above. You pay for the CPU it uses while it answers, $0.03 per active vCPU-hour, and nothing for CPU while it is paused.

## Deploy a handler

Create the function with its handler as `index.ts`. The create answers once Bun serves it, with `url`: a link that opens it for 10 minutes. An update with new `files` writes them, starts Bun again once, and answers once it serves them.

```ts
import { Runtime } from "withruntime";

const runtime = new Runtime();
const fn = await runtime.functions.create({
  files: {
    "index.ts": `export default {
  fetch(request: Request) {
    return Response.json({ path: new URL(request.url).pathname });
  },
};
`,
  },
});
try {
  const url = new URL(fn.info.url!);
  url.pathname = "/hello";
  const answer = await fetch(url);
  const text = await answer.text();
  console.log(answer.status, text); // 200 {"path":"/hello"}
  if (text !== '{"path":"/hello"}') throw new Error(`the function answered ${answer.status} ${text}`);
} finally {
  await fn.delete();
}
```

To serve anyone without a token, share port 8080 with a public preview ([`visibility`](./reference/previews#previewcreate)). See [previews](./web-app).

## Next steps

- Every call on a function: [Function](./reference/functions).
- Keep secrets out of the handler's code with [secrets](./secrets).

## Over MCP

An agent with [Runtime's MCP server](./mcp) makes one with `runtime_machines_create` and `"product": "functions"`, runs a command in it with `runtime_machines_exec` (`cmd`: text, run by `bash -lc`, or `sh -lc` in an image without bash), and puts a file in it with `runtime_machines_write` (`path`, and `text`, or `data` in base64). It serves port 8080, and its create and get answer `url`, a link that opens it for 10 minutes. Its code is deployed by `files` (each path to its text, under `/app`) on its create, or on an update (`runtime_call_tool`, name `runtime_machines_update`), which answers once its server serves the new files. Another port is shared with `runtime_call_tool`, `"name": "runtime_previews_create"`, `"arguments": {"id": "<its id>", "port": <port>}`. `runtime_machines_delete` deletes it.

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/functions.md. Deploy this project's HTTP handler as a Runtime function: create a Runtime function with it as `index.ts` (`files`), call its `url` once and print the answer and the url.
>
> This page as Markdown: https://withruntime.com/docs/functions.md
