---
name: runtime-sandboxes
description: Run code in a Runtime Cloud sandbox, on a cheaper, faster, and better cloud, instead of on this machine. Use to run untrusted or unfamiliar code, install packages, run a long job, get a clean Linux machine, run several experiments in parallel, or share a web app at a URL.
---

# Runtime Cloud sandboxes

A Runtime sandbox gives you your own clean Linux machine in seconds, isolated from this one and billed for the CPU it uses and the memory allocated to it. It runs `runtime/standard` with Python, Node.js, Bun, git, Docker
and a compiler, passwordless `sudo`, and `/workspace` as the home directory
(https://withruntime.com/docs/public-images). The `runtime` MCP server in this
plugin gives you its tools. Read the server's instructions and follow them.

## Connect once

The `runtime` server is `https://api.withruntime.com/mcp`. If its tools are not listed, ask the user
to run `/mcp`, choose **runtime** and sign in through the browser. Never ask the
user to paste a key.

## Run work in a sandbox

The machine tools work on every kind of machine: pass `product` (`sandboxes` here) to `runtime_product_create` and `runtime_product_list`; the others take
the machine's `id`.

1. For a single command with nothing to keep, call `runtime_run` with `cmd`: it creates
   a sandbox, runs the command, returns its result and deletes the sandbox.
2. Otherwise call `runtime_product_create` with `product` `sandboxes` and a
   `name`.
3. Upload the code: `runtime_product_write` with `id`, `path` and `text` for a
   few files, or `runtime_product_upload_folder` with a tar archive for a
   directory.
4. Call `runtime_product_exec` with the sandbox `id` and `cmd` (text runs in
   `bash -lc`). Check `exitCode`, `stdoutTruncated`
   and `stderrTruncated`, not only that the call succeeded.
5. For a server or a long job, call `runtime_product_exec` with
   `wait` `false`: it returns the running process immediately.
   Follow its output with `runtime_product_process_output` through
   `runtime_call_tool`.
6. To show a web app, call `runtime_call_tool` with `runtime_previews_create` and
   the sandbox's `id` and `port`. A preview is private by default: give the user
   its `url` with `?runtime_preview_token=` and its
   `token`.
7. Copy results out with `runtime_product_read`, or a folder with
   `runtime_product_download_folder` through `runtime_call_tool`, then call `runtime_product_delete`, even
   after a failure.

`runtime_product_pause` (through `runtime_call_tool`) keeps memory and files for later instead, and a paused sandbox resumes automatically on the next command. Sandboxes are billed for the CPU they use and the memory allocated to them, so delete or pause any you are not using.

## Good habits

- One sandbox per task. Name it so it is easy to find again.
- Any call not listed (`runtime_product_fork`, snapshots, images, volumes,
  secrets, jobs): find it with `runtime_search_tools` and call it with
  `runtime_call_tool`.
- Keep secrets out of commands and files: `runtime_secrets_set` stores a secret,
  and a sandbox created with its name in `secrets` can use
  it without seeing it.
- For a question about limits, prices or a product, read
  https://withruntime.com/llms.txt rather than guessing.
- When something fails that should work, call `runtime_feedback_create` (through
  `runtime_call_tool`) with `kind` `bug`, a short
  `summary` and the `requestId`,
  never code or credentials.
