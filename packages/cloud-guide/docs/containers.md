# Containers

Run one OCI image from any registry, reached at an HTTPS address.

A machine that runs one OCI image from any registry under Docker on its own network (`start` `runtime-container <image>`), the port it listens on reached at its preview, as Cloud Run and Fly Machines run one.

| Default | Value |
| --- | --- |
| vCPUs | 2 |
| Memory | 4 GiB |
| Disk | 4 GiB, or its image's size when larger |
| Image | `runtime/standard` |
| Pauses when idle | After 300 seconds |

Name the image in the `RUNTIME_CONTAINER_IMAGE` environment variable ([`env`](./reference/sandboxes#sandboxcreate)). With none, it runs `nginx:stable`. Every other field of [SandboxCreate](./reference/sandboxes#sandboxcreate) overrides a default above.

## Run an image

```ts
import { Runtime } from "withruntime";

const runtime = new Runtime();
const container = await runtime.containers.create({ env: { RUNTIME_CONTAINER_IMAGE: "traefik/whoami" } });
try {
  const preview = (await runtime.previews.create(container.id, { port: 80 })).info;
  const open = () => fetch(preview.url, { headers: { "x-runtime-preview-token": preview.token! } });
  let page = await open();
  for (let i = 0; i < 120 && page.status !== 200; i++) {
    await new Promise((r) => setTimeout(r, 250)); // the image is still being pulled
    page = await open();
  }
  console.log(page.status, (await page.text()).split("\n")[0]); // 200 Hostname: ...
  if (page.status !== 200) throw new Error(`the container answered ${page.status}`);
} finally {
  await container.delete();
}
```

## Next steps

- Every call on a container: [Container](./reference/containers).
- Boot your own image as the whole machine instead: [images](./images).

## Over MCP

An agent with [Runtime's MCP server](./mcp) makes one with `runtime_machines_create` and `"product": "containers"`, runs a command in it with `runtime_machines_exec` (`cmd`: text, run by `bash -lc`, or `sh -lc` in an image without bash), and puts a file in it with `runtime_machines_write` (`path`, and `text`, or `data` in base64). It serves the port its image listens on (80 for the default, nginx), and its create and get answer `url`, a link that opens it for 10 minutes. Another port is shared with `runtime_call_tool`, `"name": "runtime_previews_create"`, `"arguments": {"id": "<its id>", "port": <port>}`. `runtime_machines_delete` deletes it.

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/containers.md. Run this project's container image on Runtime: create a container with RUNTIME_CONTAINER_IMAGE set to the image, share the port it listens on with a preview and print its url.
>
> This page as Markdown: https://withruntime.com/docs/containers.md
