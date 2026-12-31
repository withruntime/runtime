# Runtime: instructions for coding agents

This repository holds Runtime's SDKs, the `runtime` CLI, its MCP server and the
agent integrations. [Runtime](https://withruntime.com) runs Linux sandboxes for
AI agents: each is isolated, with its own kernel, memory and disk.

## Use Runtime from a project

- Install: `npm install withruntime` (TypeScript SDK, CLI and MCP server) or
  `pip install withruntime` (Python SDK). Go, Java and Ruby SDKs are in `sdks/`.
- Connect once: `npx withruntime login` opens a browser approval; without a
  browser, `npx withruntime login --no-browser` prints a link and a code for
  the person to approve. Until they do, a command exits with
  `connection_pending`; run it again once approved.
- The SDKs read `RUNTIME_API_KEY` when it is set, and the saved connection
  otherwise. Never put a key in a URL, a command line, a browser bundle or a
  committed file.
- MCP: the server is `https://api.withruntime.com/mcp` (Streamable HTTP,
  OAuth sign-in, or `Authorization: Bearer $RUNTIME_API_KEY`).
- A project on E2B, Daytona, Vercel Sandbox, Blaxel, Modal, Morph or
  Cloudflare's Sandbox SDK can switch by changing the import to Runtime's drop-in
  (`withruntime/e2b` in TypeScript, `withruntime.e2b` in Python, and so on);
  code that calls Fly's Machines API can use `npx withruntime fly-api`. For the
  steps, read the switch guide for that provider, such as
  https://withruntime.com/docs/switch-from-e2b. All of them are listed in
  https://withruntime.com/docs/llms.txt.

## Read before writing code

- Quickstart for agents: https://withruntime.com/llms.txt
- Every guide as Markdown: https://withruntime.com/docs/llms.txt
- HTTP API: https://api.withruntime.com/v2/openapi.json
- How an agent gets credentials: https://withruntime.com/auth.md

## Work in this repository

- `packages/cloud-sdk` is the TypeScript SDK, CLI and MCP server; `bun test`
  there runs its tests.
- `sdks/python` is the Python SDK; `python3 -m unittest discover -s tests`
  there runs its tests.
- `integrations/` holds the skills, rules and MCP settings for Claude Code,
  Codex, Cursor, Gemini CLI, VS Code and Windsurf, and the Pydantic AI and
  Google ADK integrations.
- `packages/cloud-guide/docs` are the guides served at
  https://withruntime.com/docs; the SDK tests check samples against them.
- Each release copies this tree from Runtime's main repository. A pull request
  here is reviewed and carried into the next release.

## Agent plugin

The root of this repository is an [Agent Plugin](https://agent-plugins.org):
`plugin.json`, the remote MCP server in `mcp.json`, and the skills in `skills/`
(the same as `integrations/claude-code/skills`).
