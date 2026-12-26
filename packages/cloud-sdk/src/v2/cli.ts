/* `runtime`: every verb and shortcut the API serves, as commands read from
   its own description (./table.ts). Nothing here names a product: parsing
   argv into a verb's arguments, printing its answer, and the primitives a
   composition of verbs cannot be (standard input and output, a key from
   the environment or from `runtime login`, the stdio MCP bridge) are all
   it does. Three rules hold for every command: one run with no key logs
   this computer in first; a `repository` it needs and is not given is
   this folder's GitHub repository (its `origin`); and an answer with a
   `next` (a page a person opens) is followed: the page opened, the same
   call made again until no person is waited on. */

import { execFileSync } from "node:child_process";
import { fstatSync, readFileSync } from "node:fs";
import { STREAMS } from "../generated/routes.js";
import { ELSEWHERE, Stream, Transport, apiUrl, callRoute, routesOf, type Route } from "../generated/runtime.js";
import { type Command, type Flag, commandsOf, document, kebab, productsOf } from "./table.js";
import { obj, str } from "./json.js";
import { serveMcp } from "./mcp.js";
import { cp, folder, tarOf } from "./cp.js";
import { up } from "./up.js";
import { login, logout, openBrowser, savedKey, sitePage } from "./login.js";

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

/** What each command this file serves itself is, for its own `--help` and the list. */
const OWN: Record<string, [string, string]> = {
  cp: ["cp <from> <to>", "Copies a file or a folder to or from a sandbox: one of the two is <sandbox>:<path>. It lands at the path given, a folder's contents in it; a path that ends in / takes it in by its name."],
  login: ["login", "Logs this computer in through the browser and saves its key."],
  logout: ["logout", "Deletes the key runtime login saved."],
  mcp: ["mcp", "Serves Runtime Cloud's MCP tools over stdio."],
  ssh: ["ssh <id> [command]", "Opens a shell in a sandbox in this terminal, or runs a command in it."],
  up: ["up [folder]", "Runs the project in a folder (this one when none is named) and prints its address: a Compose file, a Dockerfile, an app or a site. Run again, it deploys what changed."],
};

/** An own command's `--help`; up's flags are those every product a folder runs on is made with. */
function ownHelp(name: string, commands: Command[]): string {
  const [how, doc] = OWN[name]!;
  if (name !== "up") return `Usage: runtime ${how}\n\n${doc}`;
  const [web, ...others] = ["webServices", "sites", "containers"].map((p) => commands.find((c) => c.name === `${p}.create`)!);
  const flags = web!.flags.filter((f) => !f.secret && others.every((c) => c.flags.some((o) => o.flag === f.flag)));
  return help({ ...web!, doc, flags, stdin: false }).replace(/^Usage: .*/, `Usage: runtime ${how} [--flags]`);
}

/** A text's first sentence. */
const brief = (text: string) => text.split(/(?<=[.:]) /)[0]!.replace(/:$/, ".");

/** Each command and what it does, a line each. */
const listed = (rows: [string, string][]) => rows.map(([name, doc]) => `  ${name.padEnd(28)} ${doc}`);

/** The top of the help: the shortcuts, this file's own commands and each product, in the API's own words. A product's
 * verbs are its own help's ([`verbs`]). Before (24 Dec 2026) it listed every verb of every product, 260 KB, more than
 * an agent reads at once. */
export function usage(commands: Command[], products: [string, string][]): string {
  return [
    "Usage: runtime <product> <verb> [arguments] [--flags]",
    "       runtime <product> --help          its verbs",
    "       runtime <product> <verb> --help   its arguments and flags",
    "",
    "Commands:",
    ...listed([
      ...commands.filter((c) => c.shortcut).map((c): [string, string] => [c.name, c.doc]),
      ...Object.values(OWN).map(([how, doc]): [string, string] => [how, brief(doc)]),
    ]),
    "",
    "Products:",
    ...listed(products.map(([name, doc]) => [name, brief(doc)])),
    "",
    "An answer is printed as JSON; a command's output as it comes, and a file's bytes as they are.",
    "RUNTIME_API_KEY holds the key (runtime login's when unset); RUNTIME_API_URL the API.",
  ].join("\n");
}

/** A product's verbs, a line each; none when `product` is none. */
function verbs(commands: Command[], product: string): string | undefined {
  const own = commands.filter((c) => !c.shortcut && kebab(c.product) === kebab(product));
  if (!own.length) return undefined;
  return [`Usage: runtime ${product} <verb> [arguments] [--flags]`, "", ...listed(own.map((c) => [[c.verb, ...c.args.map((a) => `<${a}>`)].join(" "), brief(c.doc)])), "", `runtime ${product} <verb> --help says a verb's arguments and flags.`].join("\n");
}

/** How a flag's value is written: a plain one's type; a map's, a list's and an object's form, by its fields. */
function form(f: Flag): string {
  if (f.command) return `'<command line>', or -- <program> <arguments>`;
  if (f.type === "map") return `KEY=value, once for each, or '{"KEY": "value"}'`;
  if (f.bytes) return "base64";
  const object = `JSON of ${f.fields?.join(", ") || "its fields"}`;
  if (f.list) return f.type === "object" ? `${object}; once for each, or a JSON list of them` : `<${f.type}>, once for each, or a JSON list`;
  return f.type !== "object" ? f.type : f.text ? `'<its text alone>', or ${object}` : object;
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
        `  --${f.flag.padEnd(24)} ${form(f)}${f.choices ? ` (${f.choices.join(", ")})` : ""}${f.required ? ", required" : ""}. ${f.doc}`,
      );
  }
  if (c.name === "images.create") lines.push("", "--context with a folder on this computer (`--context ./web`) sends all of it; its build leaves out what its .dockerignore names.");
  if (c.verb.startsWith("list")) lines.push(`  --table                    Prints it as a short table, not JSON.`);
  if (c.stdin) lines.push("", "Its body is read from standard input.");
  if (attaches(c)) lines.push(`  ${"-i, --interactive".padEnd(26)} Sends the command this one's standard input (\`-i ... < file\`).`, `  ${"-it, --tty".padEnd(26)} Gives it this terminal.`);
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
    {
      const o = json(raw);
      // Its text alone (`--run date`); what begins as JSON and is not is a mistake, never a command.
      if (f.text && o !== null && typeof o !== "object" && !/^\s*[{[]/.test(raw)) return raw;
      if (o === null || typeof o !== "object" || Array.isArray(o)) throw new Error(`--${f.flag} takes JSON, as '${f.list ? '[{"key": "value"}]' : '{"key": "value"}'}'.`);
      return o;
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

/** `raw` as JSON; undefined when it is not. */
function json(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Flag `f`'s text as its field takes it, beside what its flags before gave (`was`): a map's `KEY=value` and a list's
 * item each one more, and the whole field's JSON all of them, as an object flag takes it. A value of another type is
 * refused, never made one (`1.10` is not "1.1"). The one reader of a flag's text and of a field given bare. Before (24
 * Dec 2026), `--env '{"A":"1"}'` set a variable named `{"A":"1"}`, and `--files '{...}'` wrote a file by that name. */
function given(f: Flag, raw: string, was?: unknown): unknown {
  if (f.type === "map") {
    const all = /^\s*\{/.test(raw) ? json(raw) : undefined;
    const pair = all ? undefined : /^([^={][^=]*)=(.*)$/s.exec(raw);
    if (!pair && !all) throw new Error(`--${f.flag} takes KEY=value, once for each, or all of them as JSON: '{"KEY": "value"}'.`);
    const added = pair ? { [pair[1]!]: pair[2]! } : (all as Record<string, unknown>);
    for (const [k, v] of Object.entries(added)) if (typeof v !== "string") throw new Error(`--${f.flag}'s ${k} is text: '{"${k}": ${JSON.stringify(typeof v === "object" ? JSON.stringify(v) : String(v))}}'.`);
    return { ...(was as object | undefined), ...added };
  }
  if (!f.list) return value(f, raw);
  const all = json(raw);
  // A JSON list's text is an item's own text; any other item its JSON, read as the flag's text would be.
  const items = Array.isArray(all) ? all.map((v) => {
    if ((typeof v === "string") !== (f.type === "string")) throw new Error(`--${f.flag} takes a list of ${f.type}s, not one with ${JSON.stringify(v)}.`);
    return value(f, typeof v === "string" ? v : JSON.stringify(v));
  }) : [value(f, raw)];
  return [...((was as unknown[] | undefined) ?? []), ...items];
}

/** What to write for `word`, which is none of `known`, the words of ours in its place: another cloud's ([`ELSEWHERE`]). */
function elsewhere(word: string, known: (ours: string) => string | undefined): string | undefined {
  for (const [its, ours, also] of ELSEWHERE) {
    const here = kebab(its) === kebab(word) ? known(ours) : undefined;
    if (here) return `; did you mean ${here}${also.replace(/: (true|false)/, " $1").replace(/\b(?!connectionString)[a-z]+[A-Z]\w*/g, kebab)}`;
  }
  return undefined;
}

/** What to write for `name`, no flag of `c`, one of `commands`: another cloud's word's flag, the one flag that begins with
 * it (`--memory`, `--volume`), or the verb that does it. */
function meant(c: Command, name: string, commands: Command[]): string {
  const ours = elsewhere(name, (o) => c.flags.filter((x) => x.field === o).map((x) => `--${x.flag}`)[0]);
  const near = c.flags.filter((x) => x.flag.startsWith(kebab(name)));
  const verb = () => elsewhere(name, (o) => commands.find((x) => x.product === c.product && x.verb === kebab(o))?.verb);
  // `--sandbox ID`: what it is of is no flag.
  return ours ?? (near.length === 1 ? `; did you mean --${near[0]!.flag}` : verb()) ?? (c.args.includes("id") && /^(id|sandbox|machine|.*-id)$/.test(name) ? "; its id is given bare, first" : "");
}

/** What a command is given of this terminal: its standard input (`-i`), the terminal itself (`-t`), and what stops it,
 * which a build of `up`'s is not given: stopped half way, it would leave a service half replaced; whether a list is
 * printed there as a `table`; and `each` thing a delete of several names. */
type Here = { input?: boolean; tty?: boolean; table?: boolean; each?: string[]; stops?: boolean; halt?: Halt };
const HERE: Record<string, Here> = { "-i": { input: true }, "--interactive": { input: true }, "-t": { input: true, tty: true }, "--tty": { input: true, tty: true }, "-it": { input: true, tty: true }, "-ti": { input: true, tty: true } };

/** Whether `c` runs a command that can be given it: an exec, and the shortcut that is one. */
const attaches = (c: Command) => c.flags.some((f) => f.command) && c.flags.some((f) => f.field === "stdin");

/** Where parse keeps it. */
const GIVEN = "\u0000here";

/** Whether something is piped or redirected to this command. */
function piped(): boolean {
  try {
    const s = fstatSync(0);
    return s.isFIFO() || (s.isFile() && s.size > 0);
  } catch {
    return false;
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

/** `argv` with `--` before the command `c` runs, when that follows bare, as `ssh dev npm test` takes it, and each long flag
 * of `c`'s, or like one, that is so the command's (`given`). Its first word is the first past `c`'s ID; one that holds a
 * space is a shell line, and what is around it `c`'s. All from it on is the command's once one thing is: for an exec a
 * second word; a short letter, a `--` or `--help`; a flag that is not `c`'s; and for a run, whose words join, a flag of
 * its own whose value does not fit it. */
function split(c: Command, argv: string[], all: Command[]): { argv: string[]; given: string[] } {
  const given: string[] = [];
  let [ids, at, theirs] = [c.args.length, -1, false];
  for (let i = 0; attaches(c) && i < argv.length; i++) {
    const a = argv[i]!;
    const name = /^--([^=]+)/.exec(a)?.[1];
    const f = c.flags.find((x) => x.flag === name || (name && x.flag === kebab(name)) || (a === "-e" && at < 0 && x.flag === "env"));
    if (at < 0 && (a === "--" || f?.command || (!a.startsWith("-") && ids === 0 && /\s/.test(a)))) break;
    if (!a.startsWith("-") && ids-- > 0) continue;
    if (!a.startsWith("-") && at < 0) at = i;
    else if (at >= 0 && !f) {
      theirs ||= name !== undefined || a === "--" || a === "-h" || a === "-e" || Object.hasOwn(HERE, a) || c.args.length > 0;
      if (name && meant(c, name, all)) given.push(a);
    }
    if (!f) continue;
    const value = a.includes("=") ? a.slice(a.indexOf("=") + 1) : f.type !== "boolean" || /^(true|false)$/.test(argv[i + 1] ?? "") ? argv[++i] : "true";
    if (at >= 0) given.push(`--${f.flag}`);
    if (at >= 0 && c.args.length === 0) theirs ||= !fits(f, value);
  }
  return theirs && at >= 0 ? { argv: [...argv.slice(0, at), "--", ...argv.slice(at)], given } : { argv, given: [] };
}

/** What docker's and kubectl's short letters say, in words {@link meant} answers with ours. */
const SHORT: Record<string, string> = { w: "workdir", d: "background", n: "name", v: "volume", m: "memory", p: "port", u: "user", l: "label" };

/** Whether `raw` is a value of flag `f`'s. */
function fits(f: Flag, raw: string | undefined): boolean {
  try {
    return raw !== undefined && (given(f, raw), true);
  } catch {
    return false;
  }
}

/** argv after the command as its arguments by wire name: positionals its
 * path's parts, flags its fields, and after `--`, its command (`cmd`) when
 * it takes one. */
export function parse(c: Command, argv: string[], all: Command[] = []): Record<string, unknown> {
  const args: Record<string, unknown> = {};
  const positional: string[] = [];
  // A command given by its flag (`--cmd 'npm test && npm run lint'`) is the API's text form, a shell command line
  // (bash -lc), or, given as a JSON list, a program and its arguments; so is one given more than once, each text as
  // typed, and what follows `--`. 18 Nov 2026: one --cmd went as a one-item list, so the text was looked for as a program
  // (program_not_found).
  const command = c.flags.find((f) => f.command);
  const commands: string[] = [];
  argv = split(c, argv, all).argv;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] === "-e" && c.flags.some((f) => f.flag === "env") ? "--env" : argv[i]!;
    if (a === "--table" && c.verb.startsWith("list")) {
      args[GIVEN] = { table: true };
      continue;
    }
    if (attaches(c) && Object.hasOwn(HERE, a)) {
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), ...HERE[a] };
      continue;
    }
    if (a === "--") {
      const rest = argv.slice(i + 1);
      if (!command) throw new Error(`${c.name} takes nothing after --.`);
      args[command.field] = rest;
      break;
    }
    if (/^-[a-z]/i.test(a) && !(c.args.length === 0 && attaches(c) && positional.length)) {
      const word = SHORT[a[1]!];
      throw new Error(`${c.name} has no flag ${a}${word ? meant(c, word, all) : ""}. runtime ${c.shortcut ? c.name : `${c.product} ${c.verb}`} --help lists them.`);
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
    if (!f && name === "json") throw new Error(`${c.name} has no flag --json: its answer is JSON already (a command's output is printed as it comes, a file's bytes as they are).`);
    if (!f)
      throw new Error(
        `${c.name} has no flag --${name}${meant(c, name, all)}. runtime ${c.shortcut ? c.name : `${c.product} ${c.verb}`} --help lists them.`,
      );
    // A boolean flag alone is true; it takes the next argument only when that is true or false.
    const raw =
      inline ??
      (f.type === "boolean" && argv[i + 1] !== "true" && argv[i + 1] !== "false"
        ? "true"
        : argv[++i]);
    if (raw === undefined) throw new Error(`--${f.flag} needs a value.`);
    if (f.choices && !f.list && !f.choices.includes(raw)) {
      const ours = elsewhere(name, (o) => (c.flags.some((x) => x.field === o && x !== f) ? `--${kebab(o)} ${raw}` : undefined));
      throw new Error(`--${f.flag} takes one of ${f.choices.join(", ")}, not ${JSON.stringify(raw)}${ours ?? ""}.`);
    }
    if (f.command) commands.push(raw);
    else args[f.field] = given(f, raw, args[f.field]);
  }
  if (command && commands.length && args[command.field] === undefined) {
    const program = commands.length === 1 ? json(commands[0]!) : commands;
    args[command.field] = Array.isArray(program) && program.length && program.every((p) => typeof p === "string") ? program : commands[0];
  }
  // The one field its verb takes bare, after its path's (`runtime sandboxes read ID /etc/hosts`); a command's text a shell line.
  const bare = c.flags.find((f) => f.field === c.bare);
  const other = c.verb === "create" && c.bare === "name" && all.find((x) => !x.shortcut && kebab(x.product) === positional[0] && x.product !== c.product);
  if (other) throw new Error(`${c.name}: ${positional[0]} is a product: runtime ${kebab(other.product)} ${all.some((x) => x.product === other.product && x.verb === "create") ? "create" : "--help"}. For a name, --name ${positional[0]}.`);
  if (bare && positional.length === c.args.length + 1 && args[bare.field] === undefined) {
    const text = positional.pop()!;
    if (c.verb === "run" && !bare.command && json(text) === undefined)
      throw new Error(`${c.name} makes a new one, runs its steps on it and deletes it: ${text} is no step. For one you have: runtime ${kebab(c.product)} exec ${text} -- <command>${all.some((x) => x.product === c.product && x.verb === "trigger") ? `, or its run now: runtime ${kebab(c.product)} trigger ${text}` : ""}.`);
    args[bare.field] = bare.command ? text : given(bare, text);
  }
  // An empty word is an unset variable's: nothing of its line is deleted.
  if (c.deletes && positional.includes("")) throw new Error(`${c.name}: one of its names is empty.`);
  if (c.deletes && positional.length > 1 && c.args.length === 1) args[GIVEN] = { each: positional.splice(1) };
  if (positional.length > c.args.length) {
    // A shortcut's command after its flags, without `--`.
    if (c.args.length === 0 && command && args[command.field] === undefined) {
      args[command.field] = positional;
    } else {
      throw new Error(
        `${c.name} takes ${[...c.args, ...(bare ? [bare.field] : [])].join(", ") || "nothing"}, and no other argument${bare?.command ? ": put a command of several words after --" : ": every other field is a flag"}. runtime ${c.product} ${c.verb} --help lists them.`,
      );
    }
  } else {
    c.args.forEach((n, i) => {
      if (positional[i] !== undefined) args[n] = positional[i];
    });
  }
  for (const n of c.args) if (args[n] === undefined) throw new Error(`${c.name} needs <${n}>.`);
  if ((args[GIVEN] as Here | undefined)?.input && (args["stdin"] !== undefined || args["wait"] === false))
    throw new Error(`${c.name}: -i sends this command's standard input while it runs: not with ${args["stdin"] === undefined ? "--wait false" : "--stdin"}.`);
  if (args["repository"] === undefined && c.flags.some((f) => f.field === "repository" && f.type === "string")) {
    const here = gitHubRepository();
    if (here) args["repository"] = here;
  }
  for (const f of c.flags)
    if (f.required && !f.secret && args[f.field] === undefined)
      throw new Error(`${c.name} needs ${f.command && attaches(c) ? "a command: put it after --, or a script on standard input after -i -- sh -s" : `--${f.flag}`}.`);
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
  } = {},
): Promise<unknown> {
  const say = o.say ?? ((line: string) => process.stderr.write(`${line}\n`));
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = o.now ?? Date.now;
  const until = now() + (o.most ?? 30 * 60_000);
  let told: string | undefined;
  let answer = await call();
  for (;;) {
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

/** What stopped this command while something of its own runs there, whether its reader is gone, how that is told, and
 * whether it could not be: it is followed no more. */
type Halt = { by?: string; unread?: boolean; lost?: boolean; tell?: (signal: string) => void };

/** `work`, given what stops this command in place of this process ending at once: what runs there would run on without
 * it. The first signal is passed on as it is, and a second, a second or more after it, is SIGKILL. SIGHUP is a `tty`'s
 * window closing; without one it ends nothing, as `nohup` asks. A reader of its output that is gone is a stop too. */
async function halting<T>(tty: boolean, work: (halt: Halt) => Promise<T>): Promise<T> {
  const halt: Halt = {};
  let since = 0;
  const stop = (signal: string) => {
    if ((signal === "SIGHUP" && !tty) || (halt.by !== undefined && Date.now() - since < 1000)) return;
    const does = halt.by === undefined ? signal : "SIGKILL";
    [halt.by, since] = [signal, Date.now()];
    halt.tell?.(does);
  };
  const unread = () => {
    if (halt.unread) return;
    halt.unread = true;
    halt.by ??= "SIGHUP";
    halt.tell?.("SIGHUP");
  };
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
  const theirs = process.stdout.listeners("error") as ((e: Error) => void)[];
  for (const s of signals) process.on(s, stop);
  process.stdout.removeAllListeners("error").on("error", unread);
  try {
    return await work(halt);
  } finally {
    for (const s of signals) process.off(s, stop);
    process.stdout.off("error", unread);
    for (const f of theirs) process.stdout.on("error", f);
  }
}

/** A shortcut's steps in order, each verb by its route; a failed step ends
 * it, but for the steps that always run once what they read is in. */
const shortcut = (t: Transport, routes: Record<string, Route>, c: Command, args: Record<string, unknown>, here: Here) => halting(here.tty === true, (halt) => stepped(t, routes, c, args, { ...here, halt }));

async function stepped(
  t: Transport,
  routes: Record<string, Route>,
  c: Command,
  args: Record<string, unknown>,
  here: Here,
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
    if (here.halt?.by !== undefined && answers[s.answer] === undefined) failure ??= new Error("Stopped before it was done.");
    if (!ready || (failure !== undefined && !step.always)) {
      answers.push(undefined);
      continue;
    }
    const route = routes[step.verb];
    if (!route) throw new Error(`${s.name}: the API serves no ${step.verb}.`);
    try {
      answers.push(await called(t, routes, step.verb, a, here));
    } catch (e) {
      failure ??= e instanceof Error ? e : new Error(String(e));
      answers.push(undefined);
    }
  }
  if (failure !== undefined) throw failure;
  return answers[s.answer];
}

/** A thing a stream printed as it ran ([`streamOf`]): its answer is its exit code, its output already written. */
const printed = new WeakSet<object>();

/** A call of `name` (`product.verb`): run as its product's stream when it is one's start ([`STREAMS`]) and names none
 * of the fields the stream sets (`--wait false` answers the process at once), its output written as it comes; else the
 * verb's own call. 15 Dec: `runtime sandboxes exec` waited whole and printed nothing until its end, so an agent ran a
 * 10-minute build with wait false into a log and read the log's tail 44 times. What `here` gives it of this terminal
 * goes with it ([`fed`]). */
export async function called(t: Transport, routes: Record<string, Route>, name: string, args: Record<string, unknown>, here: Here = {}): Promise<unknown> {
  // It streams whenever it may: `--stream` asks for what it does.
  const { stream: _, ...rest } = args;
  const [product, verb] = name.split(".");
  if (!STREAMS.some((s) => s.start === verb)) return callRoute(t, routes[name]!, args);
  const tty = Boolean(here.input && here.tty && process.stdin.isTTY);
  if (here.stops && !here.halt) return halting(tty, (halt) => called(t, routes, name, args, { ...here, halt }));
  const pty = { cols: process.stdout.columns || 80, rows: process.stdout.rows || 24 };
  const run = streamOf(t, routes, name, { ...rest, ...(here.input ? { stdinOpen: true } : {}), ...(tty ? { pty } : {}) }, here.halt);
  if (!run) return callRoute(t, routes[name]!, rest);
  const ask = (does: string, input: Record<string, unknown>) => callRoute(t, routes[`${product}.${does}`]!, { id: args["id"], ...input });
  const follow = () => (here.input ? fed(run, tty, ask) : written(run, here.halt));
  return here.halt ? stoppable(run, here.halt, ask, follow) : follow();
}

/** `follow` of `run`, which is told what stops this command (`halt`), and killed when it still runs 10 seconds on. */
async function stoppable(run: Stream<Chunk, Thing>, halt: Halt, ask: (does: string, input: Record<string, unknown>) => Promise<unknown>, follow: () => Promise<Thing>): Promise<Thing> {
  let late: ReturnType<typeof setTimeout> | undefined;
  const { id: child } = await run.started();
  const untold = new Promise<never>((_, no) => {
    halt.tell = (signal) => {
      late ??= setTimeout(() => halt.tell?.("SIGKILL"), 10_000);
      void ask("signalProcess", { process: child, signal }).catch((e: unknown) => {
        process.stderr.write(`Its process ${String(child)} could not be stopped, and may still be running.\n`);
        halt.lost = true;
        no(e as Error);
      });
    };
    if (halt.by !== undefined) halt.tell(halt.by);
  });
  try {
    const thing = await Promise.race([follow(), untold]);
    // A reader that closed its end (`runtime ... | head`) has all it wanted.
    if (halt.unread) thing["exitCode"] = 0;
    return thing;
  } finally {
    clearTimeout(late);
    delete halt.tell;
  }
}

/** Why the API refused a write to a process's input (`stdin_closed`, `stdin_busy`), when it says. */
const reason = (e: unknown) => obj((e as { details?: unknown }).details)["reason"];

/** The most of its input held to be sent at once. */
const PIECE = 1 << 20;

/** `run`, given this command's standard input as it comes, each piece once the one before was taken and then its end;
 * `tty` when that is this terminal. It ends when the command does, whatever is left of its input. */
async function fed(run: Stream<Chunk, Thing>, tty: boolean, ask: (does: string, input: Record<string, unknown>) => Promise<unknown>): Promise<Thing> {
  const { id: child } = await run.started();
  const from = process.stdin;
  let [held, size, ended, over, more]: [Buffer[], number, boolean, boolean, () => void] = [[], 0, false, false, () => undefined];
  // Sent again at its offset, where it is taken once, when its answer is lost or the first is still being read there.
  const taken = async (input: Record<string, unknown>) => {
    while (!over) {
      try {
        return await ask("writeProcess", { process: child, ...input });
      } catch (e) {
        if ((e as { status?: unknown }).status !== undefined && reason(e) !== "stdin_busy") throw e;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
  };
  const send = async () => {
    for (let offset = 0; !over; ) {
      while (!size && !ended) await new Promise<void>((r) => (more = r));
      const data = Buffer.concat(held);
      [held, size] = [[], 0];
      from.resume();
      await taken({ data: data.toString("base64"), offset, ...(data.length ? {} : { eof: true }) });
      if (!data.length) return;
      offset += data.length;
    }
  };
  if (tty) from.setRawMode(true);
  from.on("data", (d: Buffer) => {
    held.push(d);
    if ((size += d.length) >= PIECE) from.pause();
    more();
  });
  from.on("end", () => {
    ended = true;
    more();
  });
  try {
    // A command that reads no more of it runs on, and its own end says how it went. One whose input could not be sent is
    // stopped, never left to act on a part of it.
    const unsent = new Promise<never>((_, no) =>
      void send().catch((e: unknown) => {
        if (reason(e) === "stdin_closed") return;
        no(e as Error);
        return ask("signalProcess", { process: child, signal: "SIGKILL" }).catch(() => undefined);
      }),
    );
    return await Promise.race([written(run), unsent]);
  } finally {
    over = true;
    if (tty) from.setRawMode(false);
    from.destroy();
  }
}

type Thing = Record<string, unknown>;
type Chunk = { stream?: string; text?: string; base64?: string };

/** `name`'s stream over `routes`, from the one definition every SDK's handle writes in ([`STREAMS`]); none when it
 * starts none here. */
function streamOf(t: Transport, routes: Record<string, Route>, name: string, args: Record<string, unknown>, halt?: Halt): Stream<Chunk, Thing> | undefined {
  const [product, verb] = name.split(".");
  const s = STREAMS.find((x) => x.start === verb);
  const [start, read] = [routes[name], routes[`${product}.${s?.read}`]];
  if (!s || !start || !read || Object.keys(s.startWith).some((f) => args[f] !== undefined)) return undefined;
  const at = Object.fromEntries(start.params.map((p) => [p, args[p]]));
  return new Stream<Chunk, Thing>(
    // Its output's own bytes, whatever they are: as text, an image or a dump would come back damaged.
    async () => (await callRoute(t, start, { outputEncoding: "base64", ...args, ...s.startWith })) as Thing,
    async (thing, cursor) => {
      if (halt?.lost) throw new Error("Not followed any more.");
      const q = { ...at, [s.of.part]: thing[s.of.field], [s.cursor]: cursor, [s.wait]: s.waitMost, [s.hold]: s.holdMost };
      const a = (await callRoute(t, read, q)) as Thing;
      return { items: (a[s.items] as Chunk[] | undefined) ?? [], next: Number(a[s.next]), thing: a[s.thing] as Thing | undefined, truncated: a[s.lost.said] as boolean | undefined, dropped: a[s.lost.bytes] as number | undefined };
    },
    (thing, cursor) => thing[s.running.field] !== s.running.value && cursor >= Number(thing[s.end]),
  );
}

/** Each chunk of `run` written as it comes, to standard error when it is its, and the thing as it ended ([`printed`]). */
async function written(run: Stream<Chunk, Thing>, halt?: Halt): Promise<Thing> {
  for await (const c of run) (c.stream === "stderr" ? process.stderr : process.stdout).write(c.base64 ? Buffer.from(c.base64, "base64") : (c.text ?? ""));
  const thing = await run.wait();
  if (run.truncated && !halt?.unread) process.stderr.write(run.droppedBytes > 0 ? `${run.droppedBytes} bytes of its output are missing above: it wrote faster than they were read. Write large output to a file.\n` : "Its last output may be missing above.\n");
  if (typeof thing["reason"] === "string") process.stderr.write(`${thing["reason"]}\n`);
  printed.add(thing);
  return thing;
}

/** A list's answer as lines: what names each thing, its state, its size and when it was made. */
function table(answer: Thing): string {
  const items = (answer["items"] as Thing[] | undefined) ?? [];
  const has = (k: string) => items.some((x) => x[k] !== undefined && x[k] !== null);
  const known = ["name", "id", "path", "type", "state", "command", "exitCode", "vcpu", "memoryGB", "diskGB", "size", "sizeBytes", "createdAt", "startedAt", "modifiedAt"].filter(has);
  const columns = known.length > 1 ? known : [...new Set(items.flatMap((x) => Object.keys(x).filter((k) => x[k] === null || typeof x[k] !== "object")))].slice(0, 6);
  const rows = [columns.map((k) => k.toUpperCase()), ...items.map((x) => columns.map((k) => String(x[k] ?? "-").replace(/\s+/g, " ").replace(/^(.{60}).+$/, "$1...").replace(/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)\.\d+Z$/, "$1Z")))];
  const wide = columns.map((_, i) => Math.max(...rows.map((r) => r[i]!.length)));
  return rows.map((r) => `${r.map((v, i) => v.padEnd(wide[i]!)).join("  ").trimEnd()}\n`).join("");
}

/** A command's exit code: a streamed thing's own (124 when its time ran out or it has none, as `timeout` says it, and a
 * signal's as a shell says it, 137 for SIGKILL), else 0. */
function print(answer: unknown): number {
  if (answer instanceof Uint8Array) {
    process.stdout.write(answer);
    return 0;
  }
  if (answer && typeof answer === "object" && printed.has(answer)) {
    const { exitCode: code, state } = answer as Thing;
    return typeof code !== "number" || state === "timed_out" ? 124 : code < 0 ? 128 - code : code;
  }
  // An object's sentence for a person goes to them; the object itself to standard output.
  const said = answer as { object?: unknown; message?: unknown } | null | undefined;
  if (said && typeof said.object === "string" && typeof said.message === "string")
    process.stderr.write(`${said.message}\n`);
  if (answer !== undefined) process.stdout.write(`${JSON.stringify(answer, null, 2)}\n`);
  return 0;
}

/** `runtime ssh <id>`: a shell in the sandbox on this terminal, a process followed as every exec is ([`called`]; no SSH
 * server or key in it); fed by a pipe or a file, a plain shell that ends when that does. `runtime ssh <id> <command>` runs
 * a command line there, as ssh does. */
async function ssh(baseUrl: string, id: string | undefined, words: string[]): Promise<number> {
  if (!id) {
    process.stderr.write("Usage: runtime ssh <sandbox-id> [command]\n");
    return 2;
  }
  const line = words.slice(words[0] === "--" ? 1 : 0).join(" ");
  // A command's output kept in a file or read by a program is its own bytes, no terminal's.
  const here = { input: true, stops: true, tty: !line || Boolean(process.stdout.isTTY) };
  return print(await called(new Transport({ baseUrl }), routesOf(document()), "sandboxes.exec", { id, cmd: line || ["bash", "-l"] }, here));
}

/** The commands this file serves itself, ahead of the API's: each by its name, given the API's URL and what follows. */
export const own: Record<string, (baseUrl: string, rest: string[]) => number | Promise<number>> = {
  cp: (baseUrl, rest) => keyed(baseUrl, () => cp(new Transport({ baseUrl }), routesOf(document()), rest)),
  login: (baseUrl) => login(baseUrl),
  logout: (baseUrl) => logout(baseUrl),
  mcp: (baseUrl) => serveMcp(baseUrl),
  ssh: (baseUrl, rest) => keyed(baseUrl, () => ssh(baseUrl, rest[0], rest.slice(1))),
  up: (baseUrl, rest) => keyed(baseUrl, () => up(baseUrl, rest)),
  version: () => {
    process.stdout.write(`runtime ${version()}\n`);
    return 0;
  },
};
own["--version"] = own["version"]!;

/** The API's command argv names (a shortcut by its name, a verb by its product and verb), and what follows it; an
 * argv that names none is refused, with the verbs its product has. */
export function find(commands: Command[], argv: string[]): { c: Command; rest: string[] } {
  if (argv[0] === "ls" && (argv[1] ?? "--").startsWith("--")) argv = ["list", ...argv.slice(1)];
  const [first, second] = argv;
  const is = (x: Command) => kebab(x.product) === kebab(first ?? "");
  const c =
    commands.find((x) => x.shortcut && x.name === first) ??
    // Either spelling names it (`cronJobs`, `cron-jobs`), as the docs' addresses and its verbs are written.
    commands.find((x) => !x.shortcut && is(x) && x.verb === kebab(second ?? ""));
  // A word that is no product is a sandbox's verb (`runtime exec dev -- npm test`), but for one that deletes: what it
  // names may be another product's.
  const verb = c || !first || commands.some(is) ? undefined : commands.find((x) => x.product === "sandboxes" && x.verb === kebab(first));
  if (verb && !verb.deletes) return { c: verb, rest: argv.slice(1) };
  if (!c) {
    const own = first === undefined ? undefined : verbs(commands, first);
    const near = first && (commands.find((x) => kebab(x.product).startsWith(kebab(first)))?.product ?? (verb ? `sandboxes ${first}` : undefined));
    // A verb of its product; with no such product, a command, a product, or the sandboxes' verb.
    const theirs = own && Object.hasOwn(OWN, second ?? "") ? `; did you mean runtime ${second}` : own ? elsewhere(second ?? "", (o) => commands.find((x) => is(x) && x.verb === kebab(o))?.verb)
      : elsewhere(first ?? "", (o) => (o === "up" ? "runtime up" : commands.some((x) => x.product === o) ? kebab(o) : commands.some((x) => x.name === `sandboxes.${o}`) ? `sandboxes ${kebab(o)}` : undefined));
    throw new Error(own ? `runtime ${first} ${second ? `has no verb ${second}${theirs ?? ""}` : "needs a verb"}.\n\n${own}` : `runtime: no command ${first}${theirs ?? (near ? `; did you mean ${near}` : "")}. runtime --help lists them.`);
  }
  return { c, rest: argv.slice(c.shortcut ? 1 : 2) };
}

export async function main(argv: string[]): Promise<number> {
  const [baseUrl, first] = [apiUrl(), argv[0]];
  // The key every command sends, the MCP bridge's and the shims' too: the environment's, else the one login saved.
  if (argv[0] !== "login" && argv[0] !== "logout" && !process.env["RUNTIME_API_KEY"]) {
    const key = savedKey(baseUrl);
    if (key) process.env["RUNTIME_API_KEY"] = key;
  }
  const mine = Object.hasOwn(own, argv[0] ?? "") ? own[argv[0]!] : undefined;
  // An own command's `--help` tells of it, and begins nothing: no login that waits for someone, no shell, no folder sent.
  // Its flags end at `--`, and ssh's at its id: what follows is the command's (`ssh dev df -h`).
  const asked = (words: string[]) => words.slice(0, words.includes("--") ? words.indexOf("--") : undefined).some((a) => a === "--help" || a === "-h");
  const asks = Object.hasOwn(OWN, first ?? "") && asked(first === "ssh" ? argv.slice(1, 2) : argv.slice(1));
  if (mine && !asks) return Promise.resolve(mine(baseUrl, argv.slice(1))).catch(failed);
  const doc = document();
  const commands = commandsOf(doc);
  if (asks) {
    process.stdout.write(`${ownHelp(first!, commands)}\n`);
    return 0;
  }
  if (!first || first === "--help" || first === "-h" || first === "help") {
    process.stdout.write(`${usage(commands, productsOf(doc))}\n`);
    return first ? 0 : 2;
  }
  const its = !argv[1] || argv[1] === "--help" || argv[1] === "-h" ? verbs(commands, first) : undefined;
  if (its) {
    process.stdout.write(`${its}\n`);
    return argv[1] ? 0 : 2;
  }
  let found: { c: Command; rest: string[] };
  try {
    found = find(commands, argv);
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    return 2;
  }
  const { c, rest } = found;
  const line = split(c, rest, commands);
  if (asked(line.argv)) {
    process.stdout.write(`${help(c)}\n`);
    return 0;
  }
  const routes = routesOf(doc);
  let args: Record<string, unknown>;
  let here: Here = {};
  try {
    args = parse(c, line.argv, commands);
    for (const f of line.given) process.stderr.write(`runtime: ${f} went to the command: runtime's own flags go before it.\n`);
    here = (args[GIVEN] as Here | undefined) ?? {};
    delete args[GIVEN];
    if (attaches(c) && !here.input && args["stdin"] === undefined && piped()) process.stderr.write("runtime: the input piped to this is not sent to the command: -i sends it.\n");
    if (here.tty && !process.stdin.isTTY) process.stderr.write("runtime: there is no terminal here, so the command is given none (-t).\n");
    if (c.stdin) args["data"] = new Uint8Array(readFileSync(0));
    readSecret(c, args, () => (process.stdin.isTTY ? undefined : readFileSync(0, "utf8")));
  } catch (e) {
    return failed(e);
  }
  // A folder of this computer's as an image's context is sent once its build waits for it.
  const context = args["context"];
  const ours = c.name === "images.create" && typeof context === "string" && context !== "upload" && folder(context) ? context : undefined;
  return keyed(baseUrl, async () => {
    const t = new Transport({ baseUrl });
    if (ours) {
      const data = tarOf(ours);
      const { uploadTo, ...image } = (await called(t, routes, c.name, { ...args, context: "upload" })) as Thing;
      await t.request("PUT", String(uploadTo), { data, idempotent: true }).catch((e: Error) => {
        process.stderr.write(`${String(image["id"])} was made, but its folder could not be sent, so it will fail.\n`);
        throw e;
      });
      return print(image);
    }
    if (here.each) {
      let code = 0;
      for (const one of [args[c.args[0]!], ...here.each]) {
        try {
          print(await called(t, routes, c.name, { [c.args[0]!]: one }));
        } catch (e) {
          if ((e as { status?: unknown }).status === 401) throw e;
          process.stderr.write(`${String(one)}: `);
          code = failed(e);
        }
      }
      return code;
    }
    if (here.table) {
      const answer = (await called(t, routes, c.name, args)) as Thing;
      process.stdout.write(table(answer));
      if (answer["next"]) process.stderr.write(`More follow: --cursor ${String(answer["next"])}\n`);
      return 0;
    }
    const answer = await follow(() => (c.shortcut ? shortcut(t, routes, c, args, here) : called(t, routes, c.name, args, { ...here, stops: true })), baseUrl);
    // Made larger than asked, to hold the disk or the memory asked with it: said, as it is billed.
    const { vcpu, memoryGB } = (answer ?? {}) as { vcpu?: number; memoryGB?: number };
    if (c.name.endsWith(".create") && (Number(args["vcpu"]) < vcpu! || Number(args["memoryGB"]) < memoryGB!)) {
      process.stderr.write(`runtime: made with ${vcpu} vCPU and ${memoryGB} GB of memory, more than asked: the rest of what was asked needs it.\n`);
    }
    return print(answer);
  });
}

/** Runs `command`, which calls the API: refused for having no key on this computer, it logs in as `runtime login` does
 * and begins again. Before (24 Dec 2026), `runtime up` and `runtime ssh` with no key ended there. */
async function keyed(baseUrl: string, command: () => Promise<number>): Promise<number> {
  const held = Boolean(process.env["RUNTIME_API_KEY"]);
  try {
    return await command();
  } catch (e) {
    if (held || (e as { status?: unknown }).status !== 401) return failed(e);
  }
  const code = await login(baseUrl, { again: "the same command again: it goes on from there" });
  if (code !== 0) return code;
  const key = savedKey(baseUrl);
  if (!key) return 1;
  process.env["RUNTIME_API_KEY"] = key;
  return command().catch(failed);
}

/** A command that threw: why and what cures it, on standard error, and its exit code. */
function failed(e: unknown): number {
  const err = e as { code?: string; message?: string; requestId?: string; hint?: string };
  process.stderr.write(`runtime: ${err.code ? `${err.code}: ` : ""}${err.message ?? String(e)}${err.requestId ? ` (${err.requestId})` : ""}\n${err.hint ? `${err.hint}\n` : ""}`);
  return 1;
}
