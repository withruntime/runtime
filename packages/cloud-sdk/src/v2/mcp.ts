/* `runtime mcp`: Runtime's MCP tools over stdio, for a client that starts a
   process rather than calling a URL. Each JSON-RPC line read is sent as is
   to the API's own MCP endpoint (POST /mcp, which serves every verb and
   shortcut the spec names) under RUNTIME_API_KEY, and its answer written
   back as one line: the tools are always the server's, never this
   package's, so a verb is a tool the moment it is live.

   With no key (none set, none saved by `runtime login`), the bridge answers
   itself with one tool, runtime_connect, which signs this computer in as
   `runtime login` does, from inside the agent; once approved, the server's
   tools are listed. 24 Nov 2026: without a key every message was refused,
   `initialize` too, so a client added before `npx withruntime login` showed
   the server as failed and nothing said what to do. */

import { createInterface } from "node:readline";
import { type Fetch, RuntimeApiError, SILENT_MS, Transport } from "../generated/runtime.js";
import { type LoginOptions, NOT_YET, UNSAVED, begun, keyFile, keySafe, login, savedKey } from "./login.js";

const CONNECT = "runtime_connect";

/** The server's tool that calls another by its name (`params.arguments.name`), with that tool's own arguments. */
const CALL_TOOL = "runtime_call_tool";

const NOT_CONNECTED =
  "Runtime Cloud is not connected on this computer. Call runtime_connect to sign in: it returns a link and a code for the person you work for to approve in a browser, and Runtime's tools are listed once they have. With RUNTIME_API_KEY set, or after `npx withruntime login`, the server starts connected.";

const connectTool = {
  name: CONNECT,
  title: "Connect this computer to Runtime Cloud",
  description:
    "Signs this computer in to Runtime Cloud with a browser approval, with no key to copy. The first call returns a link and a code: show both to the person you work for and ask them to approve. Call it again after they have; it waits up to 45 seconds for the approval, then Runtime's tools are listed.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
};

/** How long a call of runtime_connect after the first waits for the approval. */
const WAIT_MS = 45_000;

type Message = { id?: unknown; method?: unknown; params?: { name?: unknown; protocolVersion?: unknown; arguments?: unknown } };

type Args = { name?: unknown; arguments?: unknown; idempotencyKey?: unknown } | undefined;

/** The bridge: `handle` takes one line a client sent, and each answer goes to `write`. Each line is sent by the SDK's
 * own transport, as every client's call is: its key and the project (RUNTIME_PROJECT) go with it, and a
 * retryable answer is retried. Each waits at most `silentMs` for each byte of its answer: a connection silent longer
 * is dropped, and the request sent again on a new one when sending it again is safe ([`resendable`]); else its error
 * names the wait. Before (10 Dec), the bridge had its own HTTP, and
 * the project was never sent, so an agent kept to one project acted in every project of its org. */
export function bridge(
  baseUrl: string,
  write: (m: unknown) => void,
  fetcher?: Fetch,
  connect: LoginOptions = {},
  silentMs: number = SILENT_MS,
): (line: string) => Promise<void> {
  const env = connect.env ?? process.env;
  /** The tools the server says only read (`readOnlyHint`), from the lists and searches it answered. */
  const reads = new Set<string>();
  let key = env["RUNTIME_API_KEY"] || undefined;
  /** The client's transport for the key held, made again when a sign-in brings one. */
  let held: { key: string; transport: Transport } | undefined;
  const transport = (k: string): Transport => {
    if (held?.key !== k) {
      const project = env["RUNTIME_PROJECT"] || undefined;
      held = { key: k, transport: new Transport({ apiKey: k, baseUrl, project, ...(fetcher ? { fetch: fetcher } : {}), client: "mcp-bridge", silentMs }) };
    }
    return held.transport;
  };
  const text = (t: string, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError } : {}) });

  /** What this computer is told to do when no sign-in can be finished on it. */
  const BY_HAND = "Set RUNTIME_API_KEY to a key from https://withruntime.com/account/keys and start this server again.";

  /** runtime_connect: a login ([`login`]), which keeps what is begun, so a server started again, or the CLI, takes up the
   * link already shown. The first call answers it at once; a later one waits for the approval. */
  async function connectCall(): Promise<unknown> {
    if (key) return text("Connected. Runtime's tools are listed.");
    if (!keySafe(baseUrl)) return text(`${baseUrl} is not https: a key is never sent over plain http but to this computer. Set RUNTIME_API_URL to an https address, or leave it out, and start this server again.`, true);
    const said: string[] = [];
    let ask = "";
    const code = await login(baseUrl, {
      fetch: (fetcher ?? fetch) as typeof fetch,
      // The wait for an approval never holds the process: a client that closes the server's input ends it.
      sleep: (ms) => new Promise<void>((r) => setTimeout(r, ms).unref()),
      waitMs: begun(baseUrl, env, Date.now()) ? WAIT_MS : 0,
      ...connect,
      env,
      tty: () => false,
      say: (l) => void (said.push(l), process.stderr.write(`${l}\n`)),
      started: (link, code) =>
        void (ask = `Open ${link} and check that the page shows the code ${code}, then choose Connect. Show the link and code to the person you work for. When they have approved, call runtime_connect again.`),
    });
    // The call after the approval takes up the login this one kept: with none kept, it would begin another.
    if (code === NOT_YET && !begun(baseUrl, env, Date.now())) return text(`This computer keeps no file at ${keyFile(baseUrl, env)}, so a sign-in cannot be finished here. ${BY_HAND}`, true);
    if (code === NOT_YET) return text(`Not approved yet. ${ask}`);
    key = code === 0 ? savedKey(baseUrl, env) : undefined;
    if (!key) {
      const why = said.at(-1)?.replace(/^runtime login: /, "") ?? "";
      return text(`The sign-in ended: ${why} ${why.startsWith(UNSAVED) ? BY_HAND : "Call runtime_connect for a new link."}`, true);
    }
    write({ jsonrpc: "2.0", method: "notifications/tools/list_changed" });
    return text("Connected. Runtime's tools are listed.");
  }

  /** The answer to `m` while no key is held. */
  async function unconnected(m: Message): Promise<unknown> {
    switch (m.method) {
      case "initialize":
        return {
          protocolVersion: typeof m.params?.protocolVersion === "string" ? m.params.protocolVersion : "2025-06-18",
          capabilities: { tools: { listChanged: true } },
          serverInfo: { name: "runtime-cloud", version: "not connected" },
          instructions: NOT_CONNECTED,
        };
      case "ping":
        return {};
      case "tools/list":
        return { tools: [connectTool] };
      case "tools/call":
        return m.params?.name === CONNECT ? connectCall() : text(NOT_CONNECTED, true);
      default:
        throw new Error(NOT_CONNECTED);
    }
  }

  return async (line: string) => {
    if (!line.trim()) return;
    let m: Message;
    try {
      m = JSON.parse(line) as Message;
    } catch {
      write({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "The line is not JSON." } });
      return;
    }
    const id = m.id ?? null;
    if (!key || (m.method === "tools/call" && m.params?.name === CONNECT)) {
      if (m.id === undefined) return; // a notification
      try {
        write({ jsonrpc: "2.0", id, result: await (key ? connectCall() : unconnected(m)) });
      } catch (e) {
        write({ jsonrpc: "2.0", id, error: { code: -32001, message: (e as Error).message } });
      }
      return;
    }
    try {
      // An answer, or none for a notification (202); a call that may run twice is never sent again.
      const answer = await transport(key).request<unknown>("POST", "/mcp", { body: m, idempotent: resendable(m) });
      if (answer === undefined) return;
      learn(m, answer);
      write(answer);
    } catch (e) {
      // A refusal of the call itself (a bad key, a limit) is the API's error, not a JSON-RPC answer: the client is
      // told it as this request's error, or it waits for an answer that never comes.
      if (e instanceof RuntimeApiError) {
        const { status, code, message, hint, requestId, docUrl, details, retryable } = e;
        write({ jsonrpc: "2.0", id, error: { code: -32001, message: `${code}: ${message}${hint ? ` ${hint}` : ""}`, data: { status, code, message, hint, requestId, docUrl, details, retryable } } });
        return;
      }
      const why = (e as Error).message;
      const again = resendable(m) ? "" : " The call was not sent again, as it may have run: check its effect before calling it again, or call it with an idempotencyKey, which runs it at most once however often it is sent.";
      process.stderr.write(`runtime mcp: ${typeof m.method === "string" ? m.method : "a message"} failed: ${why}\n`);
      write({ jsonrpc: "2.0", id, error: { code: -32603, message: `The API did not answer: ${why}${again}` } });
    }
  };

  /** Whether `m` may be sent twice: a message that only reads (any but a tool's call), a call of a tool the server
   * said only reads, or one under an idempotencyKey, which the server runs at most once. */
  function resendable(m: Message): boolean {
    if (m.method !== "tools/call") return true;
    let name = m.params?.name;
    let args = m.params?.arguments as Args;
    if (name === CALL_TOOL) {
      name = args?.name;
      args = args?.arguments as Args;
    }
    return typeof args?.idempotencyKey === "string" || (typeof name === "string" && reads.has(name));
  }

  /** The read-only tools in `answer`, the server's to `m`: its list (`tools/list`), or a search's (`structuredContent`). */
  function learn(m: Message, answer: unknown) {
    const result = (answer as { result?: { tools?: unknown; structuredContent?: { tools?: unknown } } }).result;
    const tools = m.method === "tools/list" ? result?.tools : result?.structuredContent?.tools;
    if (!Array.isArray(tools)) return;
    for (const t of tools as { name?: unknown; annotations?: { readOnlyHint?: unknown } }[])
      if (typeof t?.name === "string" && t.annotations?.readOnlyHint === true) reads.add(t.name);
  }
}

export async function serveMcp(baseUrl: string, fetcher?: Fetch): Promise<number> {
  const handle = bridge(baseUrl, (m) => process.stdout.write(`${JSON.stringify(m)}\n`), fetcher);
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  // Each line at once: a runtime_connect that waits for an approval holds up no other call.
  const running = new Set<Promise<void>>();
  for await (const line of lines) {
    const p = handle(line).finally(() => running.delete(p));
    running.add(p);
  }
  await Promise.all(running);
  return 0;
}
