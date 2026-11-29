# Notebooks

JupyterLab with NumPy, pandas and matplotlib, its kernels kept in memory while it is paused.

A machine running JupyterLab on port 8888 over /workspace, with NumPy, pandas and matplotlib, reached at its private preview. It pauses after 300 seconds with nothing happening, its kernels kept in memory, and a visit resumes it where it was.

| Default | Value |
| --- | --- |
| vCPUs | 2 |
| Memory | 4 GiB |
| Disk | 4 GiB, or its image's size when larger |
| Image | `runtime/notebooks` |
| Pauses when idle | After 300 seconds |

[`POST /v2/notebooks`](./reference/notebooks#create-a-notebook) takes the same [SandboxCreate](./reference/sandboxes#sandboxcreate) as a [sandbox](./sandboxes); every field overrides a default above.

## Open JupyterLab and run code

```ts
import { Runtime } from "withruntime";

const runtime = new Runtime();
const notebook = await runtime.notebooks.create();
try {
  const sum = await notebook.exec(["python3", "-c", "import pandas as pd; print(pd.Series([125, 250, 375]).sum())"]);
  console.log(sum.stdout); // 750
  const preview = (await runtime.previews.create(notebook.id, { port: 8888 })).info;
  const open = () => fetch(`${preview.url}lab`, { headers: { "x-runtime-preview-token": preview.token! } });
  let page = await open();
  for (let i = 0; i < 60 && page.status !== 200; i++) {
    await new Promise((r) => setTimeout(r, 250));
    page = await open();
  }
  console.log(page.status); // open the address in a browser for JupyterLab
  if (sum.stdout.trim() !== "750" || page.status !== 200) throw new Error(`${sum.stderr} ${page.status}`);
} finally {
  await notebook.delete();
}
```

## Next steps

- Every call on a notebook: [Notebook](./reference/notebooks).
- Run code an AI model writes, one call at a time: [run an agent's code](./agent-loop).

## Over MCP

An agent with [Runtime's MCP server](./mcp) makes one with `runtime_machines_create` and `"product": "notebooks"`, runs a command in it with `runtime_machines_exec` (`cmd`: text, run by `bash -lc`, or `sh -lc` in an image without bash), and puts a file in it with `runtime_machines_write` (`path`, and `text`, or `data` in base64). `runtime_machines_run_code` runs Python (`code`) in its kernel. It serves port 8888, and its create and get answer `url`, a link that opens it for 10 minutes. Another port is shared with `runtime_call_tool`, `"name": "runtime_previews_create"`, `"arguments": {"id": "<its id>", "port": <port>}`. `runtime_machines_delete` deletes it.

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/notebooks.md. Create a Runtime notebook, upload this project's data to /workspace, share port 8888 with a private preview and print its url with `?runtime_preview_token=` so I can open JupyterLab.
>
> This page as Markdown: https://withruntime.com/docs/notebooks.md
