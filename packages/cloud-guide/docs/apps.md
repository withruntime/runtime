# Apps

Keep a web app running on port 8080, started the way Render and Heroku start one.

A machine that keeps a web app in /app running on port 8080 (its Procfile's `web:`, else `npm start`, else `python3 app.py`, as Render and Heroku start one), reached at its preview. It never pauses for being idle.

| Default | Value |
| --- | --- |
| vCPUs | 2 |
| Memory | 4 GiB |
| Disk | 4 GiB, or its image's size when larger |
| Image | `runtime/standard` |
| Pauses when idle | Never |

[`POST /v2/apps`](./reference/apps#create-a-app) takes the same [SandboxCreate](./reference/sandboxes#sandboxcreate) as a [sandbox](./sandboxes); every field overrides a default above. An app never pauses, so it is billed for its memory, $0.008 per GiB-hour, the whole time it runs.

## Deploy an app

Create the app with its files. The create answers once its server serves them, with `url`: a link that opens the app, in a browser too, for 10 minutes. An update with new `files` writes them, starts the server again once, and answers once it serves them. Upload a big or binary tree with [`PUT /v2/apps/{id}/files/archive`](./reference/apps#uploadfolder), then send an update with `files` to start the server again.

```ts
import { Runtime } from "withruntime";

const server = (words: string) => `from http.server import BaseHTTPRequestHandler, HTTPServer

class Hello(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"${words}")

HTTPServer(("", 8080), Hello).serve_forever()
`;

const runtime = new Runtime();
const app = await runtime.apps.create({ files: { "app.py": server("hello from a Runtime app") } });
try {
  let page = await fetch(app.info.url!);
  console.log(page.status, await page.text()); // 200 hello from a Runtime app
  await app.update({ files: { "app.py": server("hello again") } });
  page = await fetch(app.info.url!);
  console.log(page.status, await page.text()); // 200 hello again
  if (page.status !== 200) throw new Error(`the app answered ${page.status}`);
} finally {
  await app.delete();
}
```

## Next steps

- Every call on an app: [App](./reference/apps).
- Keep data across restarts on a volume: [`volumes`](./reference/sandboxes#sandboxcreate).
- A handler that pauses between requests costs less: [functions](./functions).

## Over MCP

An agent with [Runtime's MCP server](./mcp) makes one with `runtime_machines_create` and `"product": "apps"`, runs a command in it with `runtime_machines_exec` (`cmd`: text, run by `bash -lc`, or `sh -lc` in an image without bash), and puts a file in it with `runtime_machines_write` (`path`, and `text`, or `data` in base64). It serves port 8080, and its create and get answer `url`, a link that opens it for 10 minutes. Its code is deployed by `files` (each path to its text, under `/app`) on its create, or on an update (`runtime_call_tool`, name `runtime_machines_update`), which answers once its server serves the new files. Another port is shared with `runtime_call_tool`, `"name": "runtime_previews_create"`, `"arguments": {"id": "<its id>", "port": <port>}`. `runtime_machines_delete` deletes it.

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/apps.md. Deploy this project as a Runtime app: create a Runtime app with its files (`files`), make sure its Procfile's `web:` (or `npm start`) listens on port 8080, and print the app's `url`.
>
> This page as Markdown: https://withruntime.com/docs/apps.md
