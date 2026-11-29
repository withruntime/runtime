/* `runtime`: every verb and shortcut the API serves, as commands read from
   its own description (./table.ts). Nothing here names a product: parsing
   argv into a verb's arguments, printing its answer, and the primitives a
   composition of verbs cannot be (standard input and output, a key from
   the environment or from `runtime login`, the stdio MCP bridge) are all
   it does. Three rules hold for every command: one run with no key logs
   this computer in first; a `repository` it needs and is not given is
   this folder's GitHub repository (its `origin`); and an answer with a
   `next` (a page a person opens) is followed: the page opened, the same
   call made again until no person is waited on; one with a `push` (a
   change to a repository) is committed and pushed with this computer's
   own git, then the call is made again. */

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Runtime } from "../generated/index.js";
import { Transport, callRoute, routesOf, type Route } from "../generated/runtime.js";
import { type Command, type Flag, commandsOf, document, kebab } from "./table.js";
import { obj, str } from "./json.js";
import { serveMcp } from "./mcp.js";
import { login, logout, openBrowser, savedKey, sitePage } from "./login.js";
import { serveMachinesApi } from "./shims/fly.js";

/** This package's version, from its package.json. */
function version(): string {
  for (const p of ["../package.json", "../../package.json"]) {
    try {
      const v = str(obj(JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8")))["version"]);
      if (v !== undefined) return v;
    } catch {
      // the next place
    }
  }
  return "unknown";
}

function usage(commands: Command[], from: string): string {
  const products = new Map<string, Command[]>();
  for (const c of commands) products.set(c.product, [...(products.get(c.product) ?? []), c]);
  const lines = [
    "Usage: runtime <product> <verb> [arguments] [--flags]",
    "       runtime <shortcut> [--flags] [-- command...]",
    "",
  ];
  const shortcuts = commands.filter((c) => c.shortcut);
  if (shortcuts.length) {
    lines.push("Shortcuts:");
    for (const c of shortcuts) lines.push(`  ${c.name.padEnd(28)} ${c.doc}`);
    lines.push("");
  }
  lines.push("Commands:");
  for (const [p, cs] of products) {
    if (cs[0]?.shortcut) continue;
    for (const c of cs) lines.push(`  ${`${p} ${c.verb}`.padEnd(28)} ${c.doc}`);
  }
  lines.push(
    "",
    "  login                        Logs this computer in through the browser and saves its key.",
  );
  lines.push("  logout                       Deletes the key runtime login saved.");
  lines.push("  mcp                          Serves Runtime's MCP tools over stdio.");
  lines.push("  ssh <id>                     Opens a shell in a sandbox in this terminal.");
  lines.push(
    "  fly-api [--port 4280]        Serves Fly's Machines API on localhost, over Runtime.",
  );
  lines.push(
    "",
    `Commands are read from the API (${from}). RUNTIME_API_KEY holds the key (runtime login's when unset); RUNTIME_API_URL the API.`,
  );
  return lines.join("\n");
}

function help(c: Command): string {
  const head = c.shortcut
    ? `runtime ${c.name}`
    : `runtime ${c.product} ${c.verb}${c.args.map((a) => ` <${a}>`).join("")}`;
  const lines = [`Usage: ${head} [--flags]`, "", c.doc, ""];
  for (const f of c.flags) {
    if (f.secret)
      lines.push(
        `  ${"--from-file <path>".padEnd(26)} Its ${f.field}, read from this file, or else from standard input; never a flag. ${f.doc}`,
      );
    else
      lines.push(
        `  --${f.flag.padEnd(24)} ${f.type}${f.list ? "[]" : ""}${f.choices ? ` (${f.choices.join(", ")})` : ""}${f.required ? ", required" : ""}. ${f.doc}`,
      );
  }
  if (c.stdin) lines.push("", "Its body is read from standard input.");
  return lines.join("\n");
}

/** One flag's text as its field's type in the API's description, refused here, before anything is sent, when it is
 * not one. 18 Nov 2026: a number went as its text (`--memory-gb 4` as "4"), and the API refused it. */
export function value(f: Flag, raw: string): unknown {
  switch (f.type) {
    case "integer":
      if (!/^-?\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)))
        throw new Error(`--${f.flag} takes a whole number, not ${JSON.stringify(raw)}.`);
      return Number(raw);
    case "number":
      if (!/^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(raw) || !Number.isFinite(Number(raw)))
        throw new Error(`--${f.flag} takes a number, not ${JSON.stringify(raw)}.`);
      return Number(raw);
    case "boolean":
      if (raw !== "true" && raw !== "false")
        throw new Error(`--${f.flag} takes true or false, not ${JSON.stringify(raw)}.`);
      return raw === "true";
    case "object":
      try {
        return JSON.parse(raw);
      } catch {
        throw new Error(`--${f.flag} takes JSON, as '{"key": "value"}'.`);
      }
    case "string":
      if (f.choices && !f.choices.includes(raw))
        throw new Error(
          `--${f.flag} takes one of ${f.choices.join(", ")}, not ${JSON.stringify(raw)}.`,
        );
      return raw;
    default:
      throw new Error(`--${f.flag} is of type ${f.type}, which this CLI does not read.`);
  }
}

/** Where parse keeps --from-file's path until the secret is read. */
const FROM_FILE = "\u0000fromFile";

/** A command's secret field, from --from-file's file, or else standard input when it is piped in: one trailing
 * newline dropped (what `echo` and editors add). Left out when neither gives one, as a set that keeps the value. */
export function readSecret(
  c: Command,
  args: Record<string, unknown>,
  stdin: () => string | undefined,
): void {
  const f = c.flags.find((x) => x.secret);
  const path = args[FROM_FILE] as string | undefined;
  delete args[FROM_FILE];
  if (!f) return;
  const text = path !== undefined ? readFileSync(path, "utf8") : stdin();
  const value = text?.replace(/\r?\n$/, "");
  if (path !== undefined && !value) throw new Error(`--from-file ${path} is empty.`);
  if (value) args[f.field] = value;
  else if (f.required)
    throw new Error(`${c.name} needs its ${f.field}: pipe it in, or name a file with --from-file.`);
}

/** argv after the command as its arguments by wire name: positionals its
 * path's parts, flags its fields, and after `--`, its command (`cmd`) when
 * it takes one. */
export function parse(c: Command, argv: string[]): Record<string, unknown> {
  const args: Record<string, unknown> = {};
  const positional: string[] = [];
  // A command given by its flag (`--cmd 'npm test && npm run lint'`) is the API's text form, a shell command line
  // (bash -lc); given more than once, a program and its arguments. After `--` it is always the program and its
  // arguments. 18 Nov 2026: one --cmd went as a one-item list, so the text was looked for as a program
  // (program_not_found).
  const flagged = new Set<string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--") {
      const rest = argv.slice(i + 1);
      const command = c.flags.find((f) => f.command);
      if (!command) throw new Error(`${c.name} takes nothing after --.`);
      args[command.field] = rest;
      break;
    }
    if (!a.startsWith("--")) {
      positional.push(a);
      continue;
    }
    const [name, inline] = a.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
    const secret = c.flags.find((x) => x.secret);
    if (secret && name === "from-file") {
      const path = inline ?? argv[++i];
      if (path === undefined) throw new Error("--from-file needs a path.");
      args[FROM_FILE] = path;
      continue;
    }
    const f = c.flags.find((x) => x.flag === name || x.flag === kebab(name));
    if (f?.secret) {
      throw new Error(
        `--${f.flag} would leave the ${f.field} in shell history and ps. Pipe it in (printf %s "$VALUE" | runtime ${c.product} ${c.verb} ...) or name a file with --from-file.`,
      );
    }
    if (!f)
      throw new Error(
        `${c.name} has no flag --${name}. runtime ${c.shortcut ? c.name : `${c.product} ${c.verb}`} --help lists them.`,
      );
    // A boolean flag alone is true; it takes the next argument only when that is true or false.
    const raw =
      inline ??
      (f.type === "boolean" && argv[i + 1] !== "true" && argv[i + 1] !== "false"
        ? "true"
        : argv[++i]);
    if (raw === undefined) throw new Error(`--${f.flag} needs a value.`);
    if (f.type === "map") {
      const [k, v] = raw.split(/=(.*)/s, 2) as [string, string | undefined];
      args[f.field] = { ...(args[f.field] as object | undefined), [k]: v ?? "" };
    } else if (f.list) {
      if (f.command) flagged.add(f.field);
      args[f.field] = [...((args[f.field] as unknown[] | undefined) ?? []), value(f, raw)];
    } else {
      args[f.field] = value(f, raw);
    }
  }
  for (const field of flagged) {
    const given = args[field] as unknown[];
    if (given.length === 1) args[field] = given[0];
  }
  // A command whose path names nothing takes its one required field bare (`runtime ci connect acme/api`).
  const sole = c.flags.filter((f) => f.required && !f.secret && !f.command);
  if (c.args.length === 0 && positional.length === 1 && sole.length === 1 && args[sole[0]!.field] === undefined) {
    args[sole[0]!.field] = value(sole[0]!, positional.pop()!);
  }
  if (positional.length > c.args.length) {
    // A shortcut's command after its flags, without `--`.
    const command = c.flags.find((f) => f.command);
    if (c.args.length === 0 && command && args[command.field] === undefined) {
      args[command.field] = positional;
    } else {
      throw new Error(
        `${c.name} takes ${c.args.length} argument(s): ${c.args.join(", ") || "none"}.`,
      );
    }
  } else {
    c.args.forEach((n, i) => {
      if (positional[i] !== undefined) args[n] = positional[i];
    });
  }
  for (const n of c.args) if (args[n] === undefined) throw new Error(`${c.name} needs <${n}>.`);
  if (args["repository"] === undefined && c.flags.some((f) => f.field === "repository" && f.type === "string")) {
    const here = gitHubRepository();
    if (here) args["repository"] = here;
  }
  for (const f of c.flags)
    if (f.required && !f.secret && args[f.field] === undefined)
      throw new Error(`${c.name} needs --${f.flag}.`);
  return args;
}

/** This folder's GitHub repository, `owner/name`, from its git remote `origin`; none outside one. */
export function gitHubRepository(
  remote: () => string = () =>
    execFileSync("git", ["remote", "get-url", "origin"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }),
): string | undefined {
  let url: string;
  try {
    url = remote().trim();
  } catch {
    return undefined;
  }
  const m =
    /^(?:https:\/\/(?:[^@/]+@)?github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(
      url,
    );
  return m ? `${m[1]}/${m[2]}` : undefined;
}

/** A change an answer asks this computer's git to commit and push, as its own: on `commit`, as `branch`. */
type Push = { branch: string; base: string; commit: string; message: string; patch: string };

function pushOf(answer: unknown): { repository: string; push: Push } | undefined {
  const a = answer as { repository?: unknown; push?: Partial<Push> } | null | undefined;
  const p = a?.push;
  return p && typeof a.repository === "string" && typeof p.branch === "string" && typeof p.commit === "string" && typeof p.patch === "string"
    ? { repository: a.repository, push: { branch: p.branch, base: p.base ?? "", commit: p.commit, message: p.message ?? "", patch: p.patch } }
    : undefined;
}

/** `push` committed and pushed to GitHub's `repository` with this computer's own git and its own credentials: in this
 * folder's clone when its `origin` is that repository, else in a bare copy made for it. The patch is applied to a
 * temporary index on `push.commit`, so the folder's working tree, index and branch are left as they are. */
export function pushChange(
  repository: string,
  push: Push,
  o: { git?: (args: string[], env?: Record<string, string>, input?: string) => string; here?: () => string | undefined; say?: (line: string) => void } = {},
): void {
  const say = o.say ?? ((line: string) => process.stderr.write(`${line}\n`));
  const tmp = mkdtempSync(join(tmpdir(), "runtime-push-"));
  const run =
    o.git ??
    ((args: string[], env?: Record<string, string>, input?: string) =>
      execFileSync("git", args, { encoding: "utf8", env: { ...process.env, ...env }, input, stdio: ["pipe", "pipe", "pipe"] }));
  try {
    const own = (o.here ?? gitHubRepository)()?.toLowerCase() === repository.toLowerCase();
    const at = own ? [] : ["-C", join(tmp, "repo.git")];
    const remote = own ? "origin" : `https://github.com/${repository}.git`;
    if (!own) run(["init", "-q", "--bare", join(tmp, "repo.git")]);
    say(`Pushing the runs-on change to ${repository} as the branch ${push.branch}, with this computer's git...`);
    run([...at, "fetch", "-q", "--no-tags", ...(own ? [] : ["--depth", "1", "--filter=blob:none"]), remote, push.commit]);
    const index = { GIT_INDEX_FILE: join(tmp, "index") };
    run([...at, "read-tree", push.commit], index);
    run([...at, "apply", "--cached", "-"], index, push.patch);
    const tree = run([...at, "write-tree"], index).trim();
    // A computer whose git names no one commits as Runtime's change.
    let who: string[] = [];
    try {
      run([...at, "config", "user.email"]);
    } catch {
      who = ["-c", "user.name=Runtime", "-c", "user.email=noreply@withruntime.com"];
    }
    const commit = run([...who, ...at, "commit-tree", tree, "-p", push.commit, "-m", push.message]).trim();
    run([...at, "push", "-q", remote, `+${commit}:refs/heads/${push.branch}`]);
  } catch (e) {
    const stderr = (e as { stderr?: unknown }).stderr;
    const why = (typeof stderr === "string" || stderr instanceof Uint8Array ? String(stderr) : (e as Error).message).trim();
    const scope = /workflow` scope|without `workflows?` permission/i.test(why)
      ? " This computer's GitHub credentials cannot change workflow files: run `gh auth refresh -s workflow`, or push over SSH, then run this again."
      : "";
    throw new Error(`git could not push the change to ${repository}: ${why.split("\n").slice(-3).join(" ")}${scope}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** An answer that waits on a person: the page they open, what it asks, and when to call again. */
type Next = { url: string; message: string; againSeconds: number };

function nextOf(answer: unknown): Next | undefined {
  const n = (answer as { next?: Partial<Next> } | null | undefined)?.next;
  return n && typeof n.url === "string" && typeof n.message === "string"
    ? { url: n.url, message: n.message, againSeconds: Math.max(1, Number(n.againSeconds) || 3) }
    : undefined;
}

/** `call` made again until its answer waits on no person ([`Next`]): each new step's page told once and opened in
 * this computer's browser when it is the API's own site's ([`sitePage`]), for at most `most` milliseconds. */
export async function follow(
  call: () => Promise<unknown>,
  baseUrl: string,
  o: {
    say?: (line: string) => void;
    open?: (url: string) => void;
    sleep?: (ms: number) => Promise<void>;
    now?: () => number;
    most?: number;
    push?: (repository: string, push: Push) => void;
  } = {},
): Promise<unknown> {
  const say = o.say ?? ((line: string) => process.stderr.write(`${line}\n`));
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = o.now ?? Date.now;
  const until = now() + (o.most ?? 30 * 60_000);
  let told: string | undefined;
  let answer = await call();
  let pushed = false;
  for (;;) {
    // A change to push is pushed once, then the call is made again; asked for twice, the API is not taking it.
    const asked = pushOf(answer);
    if (asked) {
      if (pushed) throw new Error(`the branch ${asked.push.branch} was pushed, and the API still asks for it.`);
      pushed = true;
      (o.push ?? ((r, p) => pushChange(r, p, { say })))(asked.repository, asked.push);
      answer = await call();
      continue;
    }
    const next = nextOf(answer);
    if (!next) return answer;
    if (next.message !== told) {
      told = next.message;
      say(`${next.message}\n  ${next.url}`);
      const page = sitePage(next.url, baseUrl);
      if (page) (o.open ?? openBrowser)(page);
      say("Waiting...");
    }
    if (now() >= until) throw new Error(`still waiting after 30 minutes: ${next.message} ${next.url}`);
    await sleep(next.againSeconds * 1000);
    answer = await call();
  }
}

/** A shortcut's steps in order, each verb by its route; a failed step ends
 * it, but for the steps that always run once what they read is in. */
async function shortcut(
  t: Transport,
  routes: Record<string, Route>,
  c: Command,
  args: Record<string, unknown>,
): Promise<unknown> {
  const s = c.shortcut!;
  const answers: unknown[] = [];
  let failure: Error | undefined;
  for (const step of s.steps) {
    const a: Record<string, unknown> = {};
    let ready = true;
    for (const [name, from] of Object.entries(step.args)) {
      const v =
        "arg" in from
          ? args[from.arg]
          : (answers[from.step] as Record<string, unknown> | undefined)?.[from.field];
      if ("step" in from && answers[from.step] === undefined) ready = false;
      if (v !== undefined && v !== null) a[name] = v;
    }
    if (!ready || (failure !== undefined && !step.always)) {
      answers.push(undefined);
      continue;
    }
    const route = routes[step.verb];
    if (!route) throw new Error(`${s.name}: the API serves no ${step.verb}.`);
    try {
      answers.push(await callRoute(t, route, a));
    } catch (e) {
      failure ??= e instanceof Error ? e : new Error(String(e));
      answers.push(undefined);
    }
  }
  if (failure !== undefined) throw failure;
  return answers[s.answer];
}

function print(answer: unknown): number {
  if (answer instanceof Uint8Array) {
    process.stdout.write(answer);
    return 0;
  }
  // A command's result (a process that ended, with its output): its own output and exit code, as a shell's. 18 Nov
  // 2026: this read 1.0's `timedOut`, which v2's process has not, so `runtime sandboxes exec` printed the process's
  // JSON instead.
  const r = answer as
    | {
        object?: unknown;
        state?: unknown;
        stdout?: unknown;
        stderr?: unknown;
        exitCode?: unknown;
        timedOut?: unknown;
      }
    | undefined;
  if (
    r &&
    typeof r.stdout === "string" &&
    typeof r.stderr === "string" &&
    ((r.object === "process" && r.state !== "running") || "timedOut" in r)
  ) {
    process.stdout.write(r.stdout);
    process.stderr.write(r.stderr);
    return typeof r.exitCode === "number" ? r.exitCode : 124;
  }
  // An object's sentence for a person goes to them; the object itself to standard output.
  const said = answer as { object?: unknown; message?: unknown } | null | undefined;
  if (said && typeof said.object === "string" && typeof said.message === "string")
    process.stderr.write(`${said.message}\n`);
  if (answer !== undefined) process.stdout.write(`${JSON.stringify(answer, null, 2)}\n`);
  return 0;
}

/** `runtime ssh <id>`: this terminal attached to a shell in the sandbox, a
 * process on a pty through the generated core (no SSH server or key in it):
 * its output streamed as it is written, each keystroke sent as its input. */
async function ssh(baseUrl: string, id: string | undefined): Promise<number> {
  if (!id) {
    process.stderr.write("Usage: runtime ssh <sandbox-id>\n");
    return 2;
  }
  const sbx = await new Runtime({ baseUrl }).sandboxes.get(id);
  const tty = process.stdin.isTTY;
  const run = sbx.execStream(["bash", "-l"], {
    pty: { cols: process.stdout.columns ?? 80, rows: process.stdout.rows ?? 24 },
    stdinOpen: true,
    outputEncoding: "base64",
  });
  const shell = await run.started();
  // Input in order: each write after the last, at the offset the shell has taken.
  let offset = 0;
  let sent: Promise<unknown> = Promise.resolve();
  const send = (d: Buffer) => {
    const at = offset;
    offset += d.length;
    sent = sent
      .then(() => sbx.processes.write(shell.id, { data: d.toString("base64"), offset: at }))
      .catch(() => undefined);
  };
  if (tty) process.stdin.setRawMode(true);
  process.stdin.on("data", send);
  try {
    for await (const chunk of run)
      process.stdout.write(chunk.base64 ? Buffer.from(chunk.base64, "base64") : chunk.text);
    return (await run.wait()).exitCode ?? 0;
  } finally {
    if (tty) process.stdin.setRawMode(false);
    process.stdin.pause();
  }
}

/** The commands this file serves itself, ahead of the API's: each by its name, given the API's URL and what follows. */
export const own: Record<string, (baseUrl: string, rest: string[]) => number | Promise<number>> = {
  login: (baseUrl) => login(baseUrl),
  logout: (baseUrl) => logout(baseUrl),
  mcp: (baseUrl) => serveMcp(baseUrl),
  ssh: (baseUrl, rest) => ssh(baseUrl, rest[0]),
  "fly-api": (baseUrl, rest) => {
    const i = rest.indexOf("--port");
    return serveMachinesApi(i >= 0 ? Number(rest[i + 1]) : 4280, { baseUrl });
  },
  version: () => {
    process.stdout.write(`runtime ${version()}\n`);
    return 0;
  },
};
own["--version"] = own["version"]!;

/** The API's command argv names (a shortcut by its name, a verb by its product and verb), and what follows it; an
 * argv that names none is refused, with the verbs its product has. */
export function find(commands: Command[], argv: string[]): { c: Command; rest: string[] } {
  const [first, second] = argv;
  const c =
    commands.find((x) => x.shortcut && x.name === first) ??
    commands.find((x) => !x.shortcut && x.product === first && x.verb === second);
  if (!c) {
    const verbs = commands.filter((x) => x.product === first && !x.shortcut).map((x) => x.verb);
    throw new Error(verbs.length ? `runtime ${first}: one of ${verbs.join(", ")}.` : `runtime: no command ${first}. runtime --help lists them.`);
  }
  return { c, rest: argv.slice(c.shortcut ? 1 : 2) };
}

export async function main(argv: string[]): Promise<number> {
  const baseUrl = (process.env["RUNTIME_API_URL"] ?? "https://api.withruntime.com").replace(/\/$/, "");
  // The key every command sends, the MCP bridge's and the shims' too: the environment's, else the one login saved.
  if (argv[0] !== "login" && argv[0] !== "logout" && !process.env["RUNTIME_API_KEY"]) {
    const key = savedKey(baseUrl);
    if (key) process.env["RUNTIME_API_KEY"] = key;
  }
  const mine = Object.hasOwn(own, argv[0] ?? "") ? own[argv[0]!] : undefined;
  if (mine) return mine(baseUrl, argv.slice(1));
  const { doc, from } = await document(baseUrl);
  const commands = commandsOf(doc);
  const first = argv[0];
  if (!first || first === "--help" || first === "-h" || first === "help") {
    process.stdout.write(`${usage(commands, from)}\n`);
    return first ? 0 : 2;
  }
  let found: { c: Command; rest: string[] };
  try {
    found = find(commands, argv);
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    return 2;
  }
  const { c, rest } = found;
  if (rest.includes("--help") || rest.includes("-h")) {
    process.stdout.write(`${help(c)}\n`);
    return 0;
  }
  const routes = routesOf(doc);
  const keyed = Boolean(process.env["RUNTIME_API_KEY"]);
  try {
    const args = parse(c, rest);
    if (c.stdin) args["data"] = new Uint8Array(readFileSync(0));
    readSecret(c, args, () => (process.stdin.isTTY ? undefined : readFileSync(0, "utf8")));
    const once = () => {
      const t = new Transport({ baseUrl });
      return c.shortcut ? shortcut(t, routes, c, args) : callRoute(t, routes[c.name]!, args);
    };
    let answer: unknown;
    try {
      answer = await follow(once, baseUrl);
    } catch (e) {
      // No key on this computer: it logs in as `runtime login` does, and the command goes on.
      if (keyed || (e as { status?: unknown }).status !== 401) throw e;
      if ((await login(baseUrl)) !== 0) return 1;
      const key = savedKey(baseUrl);
      if (!key) return 1;
      process.env["RUNTIME_API_KEY"] = key;
      answer = await follow(once, baseUrl);
    }
    return print(answer);
  } catch (e) {
    const err = e as { code?: string; message?: string; requestId?: string };
    process.stderr.write(
      `runtime: ${err.code ? `${err.code}: ` : ""}${err.message ?? String(e)}${err.requestId ? ` (${err.requestId})` : ""}\n`,
    );
    return 1;
  }
}
