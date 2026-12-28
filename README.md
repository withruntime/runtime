# Runtime

[![withruntime/runtime MCP server](https://glama.ai/mcp/servers/withruntime/runtime/badges/score.svg)](https://glama.ai/mcp/servers/withruntime/runtime)

The SDKs, CLI, MCP server and agent integrations for [Runtime Cloud](https://withruntime.com),
a cheaper, faster, and better cloud for everything your code and your AI agents run: sandboxes, web services,
cron jobs, functions, sites, containers, CI runners, browsers and desktops, all on one API. You pay for the
CPU your code uses, not the CPU you reserve, and for a CI runner by the second.

```bash
npm install withruntime   # TypeScript SDK, the `runtime` CLI and the MCP server
pip install withruntime   # Python SDK, sync and async
```

```ts
import { Sandbox } from "withruntime";

await using sbx = await Sandbox.create();
const result = await sbx.exec("python3 -c 'print(6 * 7)'");
console.log(result.exitCode, result.stdout);
```

```python
from withruntime import Sandbox

with Sandbox.create() as sbx:
    result = sbx.exec("python3 -c 'print(6 * 7)'")
    print(result.exit_code, result.stdout)
```

## Put an app online

Run one command in your project's folder, with nothing installed:

```bash
npx withruntime up
```

It runs a Next.js, Express, FastAPI, Django, Flask, Ruby, Go or PHP app, a static site, a Dockerfile or a whole Docker
Compose file, makes the Postgres the app needs, and prints its HTTPS address. A coding agent can run it as it is: no
config file, no dashboard. [How it works](https://withruntime.com/docs/up).

An open-source app goes online by its name, with the database it needs: `npx withruntime up n8n`, `umami`, `ghost`,
`open-webui` and [more](https://withruntime.com/deploy).

## Sign in

The client reads `RUNTIME_API_KEY`, or the connection `npx withruntime login`
saved on this machine. Running anything needs a card:
where the trial is given it is $0 that day, and elsewhere it starts a plan, charged that day. The [quickstart](https://withruntime.com/docs/start) takes it from there.

## MCP server

The MCP server gives an agent every Runtime product as tools, at
`https://api.withruntime.com/mcp` (MCP Streamable HTTP). Claude Code:

```bash
claude mcp add --transport http runtime https://api.withruntime.com/mcp
```

Cursor, VS Code and other clients take the same address. The client signs in
through the browser; in CI, send `Authorization: Bearer $RUNTIME_API_KEY`
instead. The server is in the official MCP Registry as
`com.withruntime/runtime`. Details:
[withruntime.com/docs/mcp](https://withruntime.com/docs/mcp).

## What is here

| Path                                                                              | What it is                                                                                                                  |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `packages/cloud-sdk`                                                              | The TypeScript SDK, the `runtime` CLI and the MCP server: [`withruntime`](https://www.npmjs.com/package/withruntime) on npm |
| `sdks/python`                                                                     | The Python SDK: [`withruntime`](https://pypi.org/project/withruntime/) on PyPI                                              |
| `sdks/python/integrations/langchain-withruntime`                                  | LangChain and Deep Agents sandbox backend                                                                                   |
| `sdks/go`, `sdks/java`, `sdks/ruby`                                               | The Go, Java and Ruby SDKs                                                                                                  |
| `integrations/pydantic-ai`, `google-adk`, `smolagents`                            | Pydantic AI, Google ADK and smolagents integrations, each `<name>-withruntime` on PyPI                                      |
| `integrations/claude-code`, `codex`, `cursor`, `gemini-cli`, `vscode`, `windsurf` | Skills, rules and MCP settings for coding agents                                                                            |
| `packages/cloud-guide/docs`                                                       | The guides served at [withruntime.com/docs](https://withruntime.com/docs), which the SDK tests check samples against        |

## Documentation

- [Start](https://withruntime.com/docs/start)
- [TypeScript](https://withruntime.com/docs/sdks) and [Python](https://withruntime.com/docs/sdks)
- [CLI](https://withruntime.com/docs/sdks) and [MCP](https://withruntime.com/docs/mcp)
- [Frameworks](https://withruntime.com/integrations), and moving from
  [E2B](https://withruntime.com/compare/e2b-alternatives) or
  [Daytona](https://withruntime.com/compare/daytona-alternatives)
- [Pricing](https://withruntime.com/docs/pricing)

## How Runtime compares

Pages that answer what people ask when choosing a cloud, each with the
providers' published rates and the date they were read:

- [Where should your coding agent deploy an app?](https://withruntime.com/compare/best-host-for-coding-agents)
- Alternatives to [Railway](https://withruntime.com/compare/railway-alternatives),
  [Render](https://withruntime.com/compare/render-alternatives),
  [Heroku](https://withruntime.com/compare/heroku-alternatives) and
  [Vercel](https://withruntime.com/compare/vercel-alternatives)
- How to deploy [a Docker Compose app](https://withruntime.com/how-to/deploy-docker-compose),
  [Next.js](https://withruntime.com/how-to/deploy-nextjs),
  [FastAPI with Postgres](https://withruntime.com/how-to/deploy-fastapi-postgres) and
  [Express with Postgres](https://withruntime.com/how-to/deploy-express-postgres)
- [A Postgres that sleeps when nobody uses it](https://withruntime.com/how-to/run-a-postgres-that-sleeps), and
  [a cron job without a server](https://withruntime.com/how-to/run-a-cron-job-without-a-server)
- [Best sandbox for AI agents](https://withruntime.com/compare/best-sandbox-for-ai-agents)
- Alternatives to [E2B](https://withruntime.com/compare/e2b-alternatives),
  [Daytona](https://withruntime.com/compare/daytona-alternatives),
  [Modal](https://withruntime.com/compare/modal-alternatives) and
  [Vercel Sandbox](https://withruntime.com/compare/vercel-sandbox-alternatives)
- [Every comparison](https://withruntime.com/compare)
- [The agent sandbox price index](https://withruntime.com/pricing/agent-sandbox-price-index):
  every provider's rates, also as CSV and JSON
- [Sandbox cost calculator](https://withruntime.com/calculators/sandbox-cost-calculator)
  and [Runtime's pricing](https://withruntime.com/pricing)

## Tests

`bun test` in `packages/cloud-sdk` and `python3 -m unittest discover -s tests`
in `sdks/python` run here as they are. The suites that start Runtime's API
server in-process, including all of the Go, Java and Ruby tests, run in
Runtime's main repository before each release.

## Contributing

Each release copies the SDKs here from Runtime's main repository, so each
commit here is one copy, named after the versions in its source; a copy made
before those versions reach npm and PyPI says so. Issues are welcome. A pull request is
reviewed here and carried into the next release with its author credited.

## License

Apache-2.0. See `LICENSE`.
