# Sites

Serve a folder of static files at an HTTPS address, paused when nobody visits.

A machine that serves the static files in /site on port 8080 (as Netlify and Vercel serve a build's output), reached at its preview. It pauses after 60 seconds with nothing happening, its memory kept, and a visit resumes it.

| Default | Value |
| --- | --- |
| vCPUs | 2 |
| Memory | 4 GiB |
| Disk | 4 GiB, or its image's size when larger |
| Image | `runtime/sites` |
| Pauses when idle | After 60 seconds |

[`POST /v2/sites`](./reference/sites#create-a-site) takes the same [SandboxCreate](./reference/sandboxes#sandboxcreate) as a [sandbox](./sandboxes); every field overrides a default above.

## Publish a page

Create the site with its files: each path is under `/site`. The create answers with `url`, a link that opens the site for 10 minutes; an update with new `files` publishes them. Upload a big or binary build folder with [`PUT /v2/sites/{id}/files/archive`](./reference/sites#uploadfolder).

```ts
import { Runtime } from "withruntime";

const runtime = new Runtime();
const site = await runtime.sites.create({ files: { "index.html": "<h1>Hello from a Runtime site</h1>\n" } });
try {
  const page = await fetch(site.info.url!);
  console.log(page.status, await page.text());
  if (page.status !== 200) throw new Error(`the site answered ${page.status}`);
} finally {
  await site.delete();
}
```

To serve it to anyone, share port 8080 with a public preview ([`POST /v2/sandboxes/{id}/previews`](./reference/previews#create-a-preview), [`visibility`](./reference/previews#previewcreate) "public"): a public preview needs no token. Serve it at your own domain with [`POST /v2/domains`](./reference/domains#create-a-domain) ([networking](./networking)).

## Next steps

- Every call on a site: [Site](./reference/sites).
- A server that renders pages instead: [apps](./apps).

## Over MCP

An agent with [Runtime's MCP server](./mcp) makes one with `runtime_machines_create` and `"product": "sites"`, runs a command in it with `runtime_machines_exec` (`cmd`: text, run by `bash -lc`, or `sh -lc` in an image without bash), and puts a file in it with `runtime_machines_write` (`path`, and `text`, or `data` in base64). It serves port 8080, and its create and get answer `url`, a link that opens it for 10 minutes. Its code is deployed by `files` (each path to its text, under `/site`) on its create, or on an update (`runtime_call_tool`, name `runtime_machines_update`), served as written. Another port is shared with `runtime_call_tool`, `"name": "runtime_previews_create"`, `"arguments": {"id": "<its id>", "port": <port>}`. `runtime_machines_delete` deletes it.

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/sites.md. Build this project's static site, create a Runtime site with its output's files (`files`, or uploadFolder for a big or binary build), and print the site's `url` so I can open it.
>
> This page as Markdown: https://withruntime.com/docs/sites.md
