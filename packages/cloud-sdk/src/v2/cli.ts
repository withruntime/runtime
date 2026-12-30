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

import { once } from "node:events";
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, fstatSync, openAsBlob, readFileSync, statSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import { CARRIED, ELSEWHERE, locked, NO_UNDO, OWN_HOSTS, SPEND, STREAMS, Stream, Transport, apiUrl, callRoute, cardWait, chunks, deployed, endEach, meaning, ofFolder, quiet, routesOf, sized, tarOf, type Live, type Route } from "../generated/runtime.js";
import { type Command, type Flag, commandsOf, document, kebab, productsOf } from "./table.js";
import { obj, str } from "./json.js";
import { cp, folder, saved } from "./cp.js";
import { login, logout, openBrowser, savedKey, sitePage, waitsForCard } from "./login.js";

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
  consume: ["consume <queue> [-- <command>]", "Runs a command for each message of a queue as it comes, the message on its standard input and in RUNTIME_MESSAGE: done with where it ends well, given back where it does not. With no command each is printed. --once takes what there is, --wait and --visibility-timeout are seconds."],
  lock: ["lock <store> <name> -- <command>", "Runs a command while this alone holds the lock of that name in a key-value store, and keeps it as long as the command runs. --ttl is how long it holds if this computer dies, 30s when left out; --wait is how many seconds to wait for another to be done."],
  "read-topic": ["read-topic <stream> <topic>", "Prints a stream's messages, a line each, from the beginning or where --from says (end, an offset, 1h), to what is there now; --follow goes on as they come. --limit, --partition, --wait and --json."],
  tunnel: ["tunnel <id> [local:]<port>", "Opens a port of anything you run on this computer, at 127.0.0.1 alone, until Ctrl-C: a database's own port when none is named."],
  switch: ["switch -- <command>", "Runs a program written for E2B, Daytona, Modal Sandboxes, Browserbase, Kernel or Vercel Sandbox on Runtime Cloud, unchanged: your own command, on this computer, its SDK pointed here for this run alone, with a key that holds only what those SDKs need. It changes no file of yours. With no command it says what this folder uses, and what to set to keep it."],
  up: ["up [folder, Git address or app]", "Runs the project in a folder (this one when none is named), at a Git address such as github.com/owner/project, or an open-source app by its name (n8n, umami: withruntime.com/deploy), and prints its address: a Compose file, a Dockerfile, an app or a site. Run again, it deploys what changed. --same: what has its name was put online from another computer or folder, and is this same project. --plain NAME: the app holds the key NAME itself, not a placeholder of it; --plain none: no key."],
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
 * verbs are its own help's ([`verbs`]): every verb of every product is 260 KB, more than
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
        `  ${"--from-file <path>".padEnd(26)} Its ${f.field}, read from this file, or else from standard input. ${f.doc}`,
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
 * not one. A number sent as its text (`--memory-gb 4` as "4") is refused by the API. */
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
      // Text in its place (`--run date`, `--volumes data:/data`) is the API's to read; what begins as JSON and is not is a mistake.
      if (o !== null && typeof o !== "object" && !/^\s*[{[]/.test(raw)) return raw;
      if (o === null || typeof o !== "object" || Array.isArray(o)) throw new Error(`--${f.flag} takes JSON, as '${f.list ? '[{"key": "value"}]' : '{"key": "value"}'}'.`);
      return o;
    }
    // Any value: text as it is, whose type is its reader's to say, or an object, a list or null.
    case "json": {
      const v = json(raw);
      return typeof v === "object" ? v : raw;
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
  const items = Array.isArray(all) && f.type === "json" ? all : Array.isArray(all) ? all.map((v) => {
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

function slip(a: string, b: string): boolean {
  let i = 0, j = 0;
  while (i < a.length && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const [x, y] = [a.slice(i, a.length - j), b.slice(i, b.length - j)];
  return Math.max(x.length, y.length) <= 1 || (x.length === 2 && x === [...y].reverse().join(""));
}

export function mistyped(word: string, known: string[]): string | undefined {
  const near = word.length < 4 ? [] : [...new Set(known)].filter((k) => k !== word && slip(word, k));
  return near.length === 1 ? near[0] : undefined;
}

/** `sandbox` for `sandboxes`: one of product `p`, as a person and every agent name it first. */
const single = (p: string) => kebab(p).replace(/ies$/, "y").replace(/(x|ss|sh|ch)es$/, "$1").replace(/([^s])s$/, "$1");

/** What another tool says a thing's verb by, where a product has none of that name. */
const PLAIN: Record<string, string> = { new: "create", show: "get", describe: "get", inspect: "get", info: "get", view: "get", wake: "resume", sleep: "pause", suspend: "pause", connect: "connection", "connection-string": "connection", "connection-info": "connection", credentials: "connection", url: "connection", uri: "connection", endpoint: "connection" };

/** The product `word` names among `commands`: its own name, one of it (`sandbox`), or another cloud's word that is it alone. */
function productOf(commands: Command[], word: string): string | undefined {
  const its = (is: (p: string) => boolean) => commands.find((x) => !x.shortcut && is(x.product))?.product;
  return its((p) => kebab(p) === kebab(word)) ?? its((p) => single(p) === kebab(word))
    ?? ELSEWHERE.flatMap(([word2, ours, also]) => ([kebab(word2), single(word2)].includes(kebab(word)) && !also ? (its((p) => p === ours) ?? []) : []))[0];
}

/** The verb `logs` reads, and whether `c` is `logs` of it. */
const LOGS = "processOutput";
const RAN = "cronJobs.getJobRunOutput";
const isLogs = (c: Command) => c.verb === "logs" && (c.name.endsWith(`.${LOGS}`) || c.name === RAN);

/** The verb of `product` that `second` and `third` say, and how many words it took: its own name; another cloud's word
 * that is it alone (`secret create` is `set`); a thing of it and what to do with it (`files list`, `process list`, and
 * `files read` where it takes a path; `process start` is an exec); a database's string (`url`); or a product made of one of its own (`sandbox preview ID`). One that deletes is
 * reached by its own name alone. */
function verbOf(commands: Command[], product: string, second = "", third = ""): [Command, number] | undefined {
  const named = (v: string, p = product) => commands.find((x) => !x.shortcut && x.product === p && x.verb === v);
  // Of its files, `put` and `cat` as their own calls name them.
  const filed = /^(files?|fs)$/.test(second) ? ({ ls: "list", cat: "read", get: "read", put: "write", upload: "write" } as Record<string, string>)[third] : undefined;
  const [a, b] = [kebab(second), filed ?? kebab(third === "ls" ? "list" : third)];
  const own = named(a);
  if (own) return [own, 1];
  // What a machine says: its start command's output, or a process's of it, as text ([`logs`]).
  const output = a === "logs" ? commands.find((x) => x.name === (product === "cronJobs" ? RAN : `${product}.${LOGS}`)) : undefined;
  if (output) return [{ ...output, verb: "logs" }, 1];
  // A database's string by any name another cloud gives it.
  const string = /^(url|uri|dsn|credentials|connection-(string|url|uri))$/.test(a) ? named("connection") : undefined;
  if (string) return [string, 1];
  // `ls` lists the machines, and `ls ID` what is in one.
  if (a === "ls") return [named(b && !b.startsWith("-") ? "list-files" : "list")].flatMap((x): [Command, number][] => (x ? [[x, 1]] : []))[0];
  const said = ELSEWHERE.flatMap(([its, ours, also]) => (kebab(its) === a && !also ? (named(kebab(ours)) ?? []) : []))[0];
  if (said && !said.deletes) return [said, 1];
  const inner = b && !b.startsWith("-") ? (named(`${b}-${a}`) ?? named(`${b}-${a}s`) ?? named(`${b}-${a}es`) ?? (/^(files?|fs)$/.test(a) ? [named(b), named(`${b}-files`)].find((x) => x?.bare === "path") : undefined)
    ?? (/^process(es)?$/.test(a) && /^(start|run|create|exec)$/.test(b) ? named("exec") : undefined)) : undefined;
  if (inner && !inner.deletes) return [inner, 2];
  const other = productOf(commands, a);
  const made = other && other !== product ? named("create", other) : undefined;
  return made?.args[0] === "id" ? [made, 1] : undefined;
}

/** Whether `next` is the value of `a`, a flag this CLI does not know: a word after it, but for one that says yes alone. */
const unread = (a: string, next: string | undefined) => (a.startsWith("--") || SHORT[a[1] ?? ""] !== undefined) && !a.includes("=") && !/^(-d|--(background|detach|json|yes))$/.test(a) && next !== undefined && !next.startsWith("-");

/** Text a flag this CLI does not know was given, as the JSON it plainly is: the API reads the word, or refuses it by name. */
function guess(raw: string): unknown {
  return /^-?\d+(\.\d+)?$/.test(raw) || /^\s*[{[]/.test(raw) || raw === "true" || raw === "false" ? (json(raw) ?? raw) : raw;
}

/** What a command is given of this terminal: its standard input (`-i`), the terminal itself (`-t`), and what stops it,
 * which a build of `up`'s is not given: stopped half way, it would leave a service half replaced; whether a list is
 * printed there as a `table`, as its `ids` alone or as their `count`; the file here its bytes go `out` to; and `each` thing a delete of several names. */
type Here = { out?: string; from?: string; field?: string; plain?: boolean; waits?: boolean; input?: boolean; tty?: boolean; table?: boolean; ids?: boolean; count?: boolean; exists?: boolean; gone?: boolean; each?: string[]; labels?: Record<string, string>; stops?: boolean; halt?: Halt };
const HERE: Record<string, Here> = { "-i": { input: true }, "--interactive": { input: true }, "-t": { input: true, tty: true }, "--tty": { input: true, tty: true }, "-it": { input: true, tty: true }, "-ti": { input: true, tty: true } };

/** Whether `c` runs a command that can be given it: an exec, and the shortcut that is one. */
const attaches = (c: Command) => c.flags.some((f) => f.command) && c.flags.some((f) => f.field === "stdin");

/** Whether `c` answers bytes, which `-o FILE` keeps. */
const answersBytes = (c: Command) => /^(read|screenshot|download-folder|dump)$/.test(c.verb);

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

/** What a line that gives a secret's value is told, in every case true: how the next one is given with no trace. */
const inHistory = (c: Command, args: Record<string, unknown>): string => {
  const name = String(args[c.args[0]!] ?? "");
  const [hosts] = [args["hosts"] ?? args["host"]].flat();
  const reaches = args["visible"] === true ? " --visible" : hosts ? ` --hosts ${String(hosts)}` : "";
  return `runtime: a value written out on a command line can stay in the shell's history. Piped in, it does not: printf %s "$VALUE" | runtime ${kebab(c.product)} ${c.verb} ${name}${reaches}\n`;
};

/** A command's secret field: as its line gave it, standard input then unread; else from --from-file's file, or else standard
 * input when it is piped in: one trailing newline dropped (what `echo` and editors add). Left out when none gives one, as a set
 * that keeps the value. */
export function readSecret(
  c: Command,
  args: Record<string, unknown>,
  stdin: () => string | undefined,
): void {
  const f = c.flags.find((x) => x.secret);
  const path = args[FROM_FILE] as string | undefined;
  delete args[FROM_FILE];
  if (!f) return;
  if (args[f.field] !== undefined) {
    if (path !== undefined) throw new Error(`${c.name} takes its ${f.field} once: on its line, or from --from-file.`);
    process.stderr.write(inHistory(c, args));
    return;
  }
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
    // A word of another cloud's before the command takes its value as `parse` reads it (`--timeout 30 -- ls`).
    if (!f && at < 0 && unread(a, argv[i + 1])) i++;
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
  // typed, and what follows `--`. One --cmd sent as a one-item list would be looked for as a program
  // (program_not_found).
  const command = c.flags.find((f) => f.command);
  const commands: string[] = [], filed: Record<string, string> = {};
  argv = split(c, argv, all).argv;
  // A list's order may begin with a dash (`--sort -created_at`).
  argv = argv.flatMap((a, i) => (/^--(sort|sort-by|order-by)$/.test(argv[i - 1] ?? "") && /^-[a-z]/i.test(a) ? [] : /^--(sort|sort-by|order-by)$/.test(a) && /^-[a-z]/i.test(argv[i + 1] ?? "") ? [`${a}=${argv[i + 1]}`] : [a]));
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] === "-e" && c.flags.some((f) => f.flag === "env") ? "--env" : argv[i]!;
    if (a === "--table" && c.verb.startsWith("list")) {
      args[GIVEN] = { table: true };
      continue;
    }
    // docker's `-q`: the ids alone, for another command to take.
    if (/^(-q|--quiet|--count)$/.test(a) && (c.verb.startsWith("list") || (c.verb === "create" && a !== "--count"))) {
      args[GIVEN] = a === "--count" ? { count: true } : { ids: true };
      continue;
    }
    if (attaches(c) && Object.hasOwn(HERE, a)) {
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), ...HERE[a] };
      continue;
    }
    if (a === "--") {
      const rest = argv.slice(i + 1);
      // A job runs a command; what else is made may run one or serve, which it is told apart by its own flag.
      const runs = !command && c.flags.some((f) => f.field === "run") && (/^(jobs|cronJobs)$/.test(c.product) || (c.name === "sandboxes.create" && args["port"] === undefined) || !c.flags.some((f) => f.field === "start"));
      // Made with a port to reach it at, or as what only serves, it is a server, kept running.
      const serves = !command && !runs && (args["port"] !== undefined || /^(workers|webServices)$/.test(c.product)) && c.flags.some((f) => f.field === "start");
      if (!command && !runs && !serves) throw new Error(`${c.name} takes nothing after --.`);
      if (command) args[command.field] = rest;
      else if (serves) args["start"] = { cmd: rest };
      else args["run"] = { cmd: rest };
      break;
    }
    // What a process is of, said by a flag: its id's own place is first.
    const of = c.args.length > 1 && c.args[0] === "id" && !c.deletes ? /^--(?:sandbox|machine)(?:-id)?(?:=(.*))?$/.exec(a) : null;
    if (of) {
      const id = of[1] ?? argv[++i];
      if (!id) throw new Error(`${a} needs its id.`);
      positional.unshift(id);
      continue;
    }
    // A file's bytes, from the one here.
    const from = c.stdin ? /^--(?:from-file|from|file|input-file)(?:=(.*))?$/.exec(a) : null;
    if (from) {
      const path = from[1] ?? argv[++i];
      if (!path) throw new Error(`${a} needs the file whose bytes it is.`);
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), from: path };
      continue;
    }
    // docker's and kubectl's own two flags of `logs`.
    if (isLogs(c) && a === "-f") {
      args["follow"] = true;
      continue;
    }
    const tail = isLogs(c) ? /^(?:--tail|--lines|-n)(?:=(.*))?$/.exec(a) : null;
    if (tail) {
      const lines = tail[1] ?? argv[++i];
      if (lines !== "all" && !/^\d+$/.test(lines ?? "")) throw new Error(`${a.split("=")[0]} takes a number of lines.`);
      if (lines !== "all") args["tail"] = Number(lines);
      continue;
    }
    if (answersBytes(c) && /^(-o|--out|--output|--output-file)(=|$)/.test(a)) {
      const out = a.split(/=(.*)/s)[1] ?? argv[++i];
      if (!out) throw new Error(`${a} needs the file its bytes go to.`);
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), out };
      continue;
    }
    // Its list's items alone, as the other clouds' word for JSON gives them: `list --json | jq '.[].name'`.
    if (a === "--json" && c.verb === "list") {
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), plain: true };
      continue;
    }
    // Its code by its language (`run-code ID --python 'print(1)'`).
    if (c.verb === "run-code" && /^--(python|javascript|typescript|bash|js|ts)$/.test(a) && argv[i + 1] !== undefined) {
      args["language"] = a.slice(2).replace(/^js$/, "javascript").replace(/^ts$/, "typescript");
      args["code"] = argv[++i];
      continue;
    }
    // Its link once something listens there: `url ID 3000 --wait`.
    if (a === "--wait" && c.name === "previews.create") {
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), waits: true };
      continue;
    }
    // A command's end is this program's own, asked or not.
    if (a === "--check" && c.verb === "exec") continue;
    // One field of what it answers, alone, or a few on one line: `--output id`, `--field messages`, `--fields createdAt,image`.
    const only = /^--print-([a-z][a-z-]*)$/.exec(a)?.[1];
    if (only && !c.flags.some((f) => `--${f.flag}` === a)) {
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), field: only };
      continue;
    }
    const alone = /^(--output|--fields?|--print|--format|-o)(?:=(.*))?$/.exec(a), field = alone?.[2] ?? argv[i + 1];
    if (alone && field && /^\.?[a-z]\w*(,\.?[a-z]\w*)*$/i.test(field) && !/^(json|text|table|yaml|wide|plain|value|raw)$/i.test(field) && !c.flags.some((f) => `--${f.flag}` === alone[1])) {
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), field: field.replace(/(^|,)\./g, "$1") };
      if (alone[2] === undefined) i++;
      continue;
    }
    // docker's `--env-file`: what the file sets, beneath each `--env` of the line.
    if (/^--env-file(=|$)/.test(a) && c.flags.some((f) => f.field === "env" && f.type === "map") && !c.flags.some((f) => f.flag === "env-file")) {
      const path = a.includes("=") ? a.slice(a.indexOf("=") + 1) : argv[++i];
      if (!path) throw new Error("--env-file needs a path.");
      Object.assign(filed, variablesOf(path));
      continue;
    }
    // Whether there is one, which no 404 fails; a delete of one that is not there, asked as done.
    if ((a === "--exists" && c.verb === "get") || (c.deletes && /^--(if-exists|ignore-not-found|ignore-missing|missing-ok)$/.test(a))) {
      args[GIVEN] = { ...(args[GIVEN] as Here | undefined), ...(c.deletes ? { gone: true } : { exists: true }) };
      continue;
    }
    // Its answer is JSON, and it asks nothing first.
    if (a === "--json" || a === "-y" || a === "--yes" || /^(--output|--format|-o)=json$/.test(a)) continue;
    if (/^(--output|--format|-o)$/.test(a) && argv[i + 1] === "json" && !c.flags.some((f) => `--${f.flag}` === a)) {
      i++;
      continue;
    }
    const short = /^-[a-z]/i.test(a) && !(c.args.length === 0 && attaches(c) && positional.length);
    const hidden = c.flags.find((x) => x.secret);
    // Never said back: it may be the secret itself.
    const dashed = hidden && new Error(`A ${hidden.field} that starts with a dash is given as --${hidden.flag}=..., or piped in.`);
    if (dashed && short && !(a.length === 2 && SHORT[a[1]!])) throw dashed;
    if (short && !(a.length === 2 && SHORT[a[1]!])) throw new Error(`${c.name} has no flag ${a}. runtime ${c.shortcut ? c.name : `${c.product} ${c.verb}`} --help lists them.`);
    if (!short && !a.startsWith("--")) {
      positional.push(a);
      continue;
    }
    const [name, inline] = (short ? SHORT[a[1]!]! : a.slice(2)).split(/=(.*)/s, 2) as [string, string | undefined];
    const secret = c.flags.find((x) => x.secret);
    if (secret && name === "from-file") {
      const path = inline ?? argv[++i];
      if (path === undefined) throw new Error("--from-file needs a path.");
      args[FROM_FILE] = path;
      continue;
    }
    // Its own flag, else the one another cloud's word is alone (`-w`, `--workdir`: `--cwd`); none that would put a list or
    // labels in the place of those an update's thing has.
    const f = c.flags.find((x) => x.flag === name || x.flag === kebab(name))
      ?? ELSEWHERE.flatMap(([its, ours, also]) => (kebab(its) === kebab(name) && !also ? c.flags.filter((x) => x.field === ours && (args[ours] === undefined || x.list || x.type === "map") && !x.command && x.type !== "object" && !(c.verb === "update" && (x.list || x.field === "labels"))) : []))[0];
    if (dashed && !f && inline === undefined && argv[i + 1] === undefined) throw dashed;
    if (f?.secret) {
      const value = inline ?? argv[++i];
      if (value === undefined) throw new Error(`--${f.flag} needs a value.`);
      args[f.field] = value;
      continue;
    }
    // Who opens it: anyone, or its members.
    if (f?.field === "visibility" && name === "public" && /^(true|false)?$/.test(inline ?? "")) {
      args["visibility"] = inline === "false" ? "private" : "public";
      continue;
    }
    // One label of an update's thing is set beside those it has: `labels` is all of them.
    if (!f && c.verb === "update" && /^(label|tag)$/.test(name) && c.flags.some((x) => x.field === "labels")) {
      const [, key, value] = /^([^=:]+)[=:](.*)$/s.exec(inline ?? argv[++i] ?? "") ?? [];
      if (key === undefined) throw new Error(`--${name} takes one label, KEY=VALUE.`);
      const here = args[GIVEN] as Here | undefined;
      args[GIVEN] = { ...here, labels: { ...here?.labels, [key]: value! } };
      continue;
    }
    if (!f) {
      const word = name.replace(/[-_]([a-z0-9])/g, (_, x: string) => x.toUpperCase());
      // Whether this waits for its command is this CLI's to know (`-d`): the API is asked to run it either way.
      if (/^(background|detach)$/.test(word) && inline === undefined && c.flags.some((x) => x.field === "wait")) {
        args["wait"] = false;
        continue;
      }
      // What deletes is told in its own words alone; a shortcut is several calls, and what its id is has its place: none
      // is a field the API could read.
      if (c.deletes || c.shortcut || inline === "" || (c.args.includes("id") && /^(id|sandbox|machine|.*-id)$/.test(name)))
        throw new Error(`${c.name} has no flag --${name}${meant(c, name, all)}. runtime ${c.shortcut ? c.name : `${c.product} ${c.verb}`} --help lists them.`);
      // `--sort -created_at`: the newest first.
      const order = /^(sort|order)(-by)?$/.test(kebab(name)) && /^-[a-z]\w+$/i.test(argv[i + 1] ?? "");
      const said = guess(inline ?? (order || unread(a, argv[i + 1]) ? argv[++i]! : "true"));
      args[word] = args[word] === undefined ? said : [args[word], said].flat();
      continue;
    }
    // A boolean flag alone is true; it takes the next argument only when that is true or false.
    const raw =
      inline ??
      (f.type === "boolean" && argv[i + 1] !== "true" && argv[i + 1] !== "false"
        ? "true"
        : argv[++i]);
    if (raw === undefined) throw new Error(`--${f.flag} needs a value.`);
    if (f.choices && !f.list && !f.choices.includes(raw)) {
      // A count given to a kind (`--cpu 4`) is the count's own.
      const count = ELSEWHERE.flatMap(([its, ours, also]) => (its === f.field && !also ? c.flags.filter((x) => x.field === ours && fits(x, raw)) : []))[0];
      if (count && args[count.field] === undefined) {
        args[count.field] = given(count, raw);
        continue;
      }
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
  if (Object.keys(filed).length) args["env"] = { ...filed, ...(args["env"] as object | undefined) };
  // The one field its verb takes bare, after its path's (`runtime sandboxes read ID /etc/hosts`); a command's text a shell line.
  const bare = c.flags.find((f) => f.field === c.bare);
  // A file's text given last (`write ID /tmp/a.txt hello`), in place of standard input.
  if (c.stdin && bare && positional.length === c.args.length + 2 && args[bare.field] === undefined) {
    const text = positional.pop()!;
    if (existsSync(text)) process.stderr.write(`runtime: its text is ${JSON.stringify(text)} itself: --file ${text} sends that file.\n`);
    args["data"] = new TextEncoder().encode(text);
  }
  // A new one's name, where its command follows `--`.
  if (c.verb === "create" && c.bare !== "name" && positional.length === c.args.length + 1 && args["run"] !== undefined && args["name"] === undefined && c.flags.some((f) => f.field === "name")) args["name"] = positional.pop();
  const other = c.verb === "create" && c.bare === "name" && all.find((x) => !x.shortcut && kebab(x.product) === positional[0] && x.product !== c.product);
  if (other) throw new Error(`${c.name}: ${positional[0]} is a product: runtime ${kebab(other.product)} ${all.some((x) => x.product === other.product && x.verb === "create") ? "create" : "--help"}. For a name, --name ${positional[0]}.`);
  if (bare && positional.length === c.args.length + 1 && args[bare.field] === undefined) {
    const text = positional.pop()!;
    if (c.verb === "run" && !bare.command && json(text) === undefined)
      throw new Error(`${c.name} makes a new one, runs its steps on it and deletes it: ${text} is no step. For one you have: runtime ${kebab(c.product)} exec ${text} -- <command>${all.some((x) => x.product === c.product && x.verb === "trigger") ? `, or its run now: runtime ${kebab(c.product)} trigger ${text}` : ""}.`);
    args[bare.field] = bare.command ? text : given(bare, text);
  }
  // A secret's value beside its name: `NAME VALUE`, or `NAME=VALUE`.
  const secret = c.flags.find((f) => f.secret);
  if (secret && args[secret.field] === undefined) {
    const [, name, value] = /^([^=]+)=(.*)$/s.exec(positional.length === c.args.length ? (positional.at(-1) ?? "") : "") ?? [];
    if (positional.length > c.args.length) args[secret.field] = positional.splice(c.args.length, 1)[0];
    else if (name !== undefined) [args[secret.field], positional[positional.length - 1]] = [value, name];
  }
  if (secret && positional.length > c.args.length) throw new Error(`${c.name} takes ${c.args.join(", ")} and one ${secret.field}, and no other argument: a ${secret.field} of several words is quoted.`);
  if (isLogs(c) && positional.length === 1) positional.push(c.name === RAN ? "latest" : "start");
  // An empty word is an unset variable's: nothing of its line is deleted.
  if (c.deletes && positional.includes("")) throw new Error(`${c.name}: one of its names is empty.`);
  // A key's delete said as a store's would take the store and all its keys.
  if (c.deletes && positional.length > 1 && c.product === "keyValueStores") throw new Error(`${c.name} deletes a store with every key in it, one store a command, and nothing was deleted. For a key of it: runtime kv del ${positional.join(" ")}`);
  // `delete box /tmp/a.txt` is of one file in it: read as two names, it took the machine and all its files.
  const path = c.deletes && positional.length > 1 && all.some((x) => x.name === `${c.product}.exec`) ? positional.find((p) => p.includes("/")) : undefined;
  if (path !== undefined) throw new Error(`${c.name} deletes the whole of each it is given, and ${path} names none, so nothing was deleted. For a file in it: runtime ${kebab(c.product)} files delete ${positional.join(" ")}`);
  if (c.deletes && positional.length > 1 && c.args.length === 1) args[GIVEN] = { ...(args[GIVEN] as Here | undefined), each: positional.splice(1) };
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
    // One said by another cloud's word is the API's to read.
    if (f.required && !f.secret && args[f.field] === undefined && !Object.keys(args).some((k) => !c.args.includes(k) && !c.flags.some((x) => x.field === k)))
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
 * verb's own call. What `here` gives it of this terminal
 * goes with it ([`fed`]). */
export async function called(t: Transport, routes: Record<string, Route>, name: string, args: Record<string, unknown>, here: Here = {}): Promise<unknown> {
  // It streams whenever it may: `--stream` asks for what it does.
  const { stream: _, ...rest } = args;
  const [product, verb] = name.split(".");
  if (verb === "delete" && (product === "webServices" || product === "containers")) return (await import("./copies.js")).ended(t, routes, await callRoute(t, routes[name]!, args));
  if (verb === "watchFiles") return changes(t, routes[name]!, args);
  // Made from a folder or a file of this computer, as the package makes it.
  if (verb === "create" && ["webServices", "containers", "workers", "sites"].includes(product!) && ofFolder(args)) return ((await deployed(t, args, {}, kebab(product!))) as { info: object }).info;
  if (name === "functions.create" && args["codeFile"] !== undefined) throw new Error(`there is no file ${String(args["codeFile"])} here.`);
  // A function by its code is a new one, or the next version of the one of that name.
  if (name === "functions.create" && typeof args["code"] === "string" && args["name"] !== undefined)
    return ((await (new (await import("../generated/functions.js")).Functions(t) as unknown as { deploy(input: object): Promise<{ info: object }> }).deploy(args)).info);
  if (name === "jobs.create" && (args["wait"] ?? args["logs"]) !== undefined) return ranJob(t, routes, args);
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

/** A job made to run once, waited for to its end: what its runs wrote, and the exit code of one that failed. */
async function ranJob(t: Transport, routes: Record<string, Route>, { wait: _, logs: __, ...args }: Record<string, unknown>): Promise<unknown> {
  let job = (await callRoute(t, routes["jobs.create"]!, args)) as Thing;
  if ((job["schedule"] as Thing | undefined)?.["cron"]) return job;
  const id = job["id"];
  while (job["state"] === "scheduled") {
    const began = Date.now();
    job = (await callRoute(t, routes["jobs.get"]!, { id, wait: 50, ifState: "scheduled" })) as Thing;
    if (job["state"] === "scheduled" && Date.now() - began < 1000) await new Promise((again) => setTimeout(again, 1000));
  }
  const refused = job["lastError"] as Thing | undefined;
  if (job["state"] === "error") throw new Error(`the job is made, and its run was refused: ${String(refused?.["message"] ?? "it says no reason")}`);
  const runs = ((await callRoute(t, routes["cronJobs.listRuns"]!, { id, order: "newest", limit: 100 })) as { items: Thing[] }).items;
  const last = runs.filter((r) => r["at"] === runs[0]?.["at"]), newest = last.filter((r) => !last.some((o) => o["index"] === r["index"] && Number(o["attempt"]) > Number(r["attempt"])));
  for (const r of newest.sort((a, b) => Number(a["index"] ?? 0) - Number(b["index"] ?? 0))) await logs(t, routes["cronJobs.getJobRunOutput"]!, { id, run: r["id"] });
  const thing: Thing = { id, exitCode: newest.map((r) => r["exitCode"]).find((c) => c !== 0) ?? (newest.length ? 0 : null) };
  printed.add(thing);
  return thing;
}

/** Each change to a watched folder's files as it happens, a line of JSON each. */
async function changes(t: Transport, r: Route, args: Record<string, unknown>): Promise<void> {
  for await (const change of ((await callRoute(t, r, args, undefined, true)) as { lines: AsyncIterable<unknown> }).lines) process.stdout.write(`${JSON.stringify(change)}\n`);
}

/** `argv` with no word of how long it is heard, and that in milliseconds (`logs web --follow --for 10s`, `watch dev /srv --timeout 10`). */
export function heardFor(argv: string[]): [string[], number | undefined] {
  const end = argv.indexOf("--") < 0 ? argv.length : argv.indexOf("--"), mine = argv.slice(0, end);
  if (!mine.includes("watch") && !mine.includes("watch-files") && !(mine.includes("logs") && mine.some((a) => /^(-f|--follow(=true)?)$/.test(a)))) return [argv, undefined];
  const at = mine.findIndex((a) => /^--(for|timeout|duration)(=|$)/.test(a));
  const [, inline] = mine[at]?.split("=") ?? [], [, n, unit = "s"] = /^(\d+)(ms|s|m|h)?$/.exec(inline ?? mine[at + 1] ?? "") ?? [];
  return n ? [[...argv.slice(0, at), ...argv.slice(at + (inline === undefined ? 2 : 1))], Number(n) * { ms: 1, s: 1000, m: 60_000, h: 3_600_000 }[unit]!] : [argv, undefined];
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

/** A machine's logs as they were written: all that is kept, its last `tail` lines, or on as they come (`follow`) until
 * the process ends. Its start begun again is read on from its first byte. */
export async function logs(t: Transport, read: Route, given: Record<string, unknown>): Promise<void> {
  const { follow: on, ...args } = given;
  let tail = args["tail"];
  delete args["tail"];
  const write = (c: Chunk) => (c.stream === "stderr" ? process.stderr : process.stdout).write(c.base64 ? Buffer.from(c.base64, "base64") : (c.text ?? ""));
  const ofRun = read.params.includes("run");
  let [cursor, of] = [Number(args["cursor"] ?? 0), undefined as unknown];
  for (;;) {
    const a = (await callRoute(t, read, { maxBytes: 196_608, ...args, ...(tail === undefined ? {} : { tail }), cursor, ...(on && !ofRun ? { waitSeconds: 8 } : {}) })) as Thing;
    // A cursor is of the one run it came with.
    if (a["run"]) args["run"] = a["run"];
    // Said once: what is read next goes on from there.
    tail = undefined;
    const its = a["process"] as Thing | undefined;
    if (of !== undefined && its && its["id"] !== of) {
      [cursor, of] = [0, its["id"]];
      continue;
    }
    of = its?.["id"];
    ((a["chunks"] as Chunk[] | undefined) ?? []).forEach(write);
    const next = Number(a["nextCursor"]);
    const more = next > cursor;
    cursor = next;
    if (more) continue;
    if (on && a["complete"] === false && ofRun) {
      await new Promise((again) => setTimeout(again, 1000));
      continue;
    }
    if (!on || its?.["state"] !== "running") return;
  }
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
  // The line that opens it, for another to run.
  if (words.length === 1 && /^--(print|command|show)$/.test(words[0]!)) {
    process.stdout.write(`npx withruntime ssh ${id}\n`);
    return 0;
  }
  const line = words.slice(words[0] === "--" ? 1 : 0).join(" ");
  // A command's output kept in a file or read by a program is its own bytes, no terminal's.
  const here = { input: true, stops: true, tty: !line || Boolean(process.stdout.isTTY) };
  return print(await called(new Transport({ baseUrl }), routesOf(document()), "sandboxes.exec", { id, cmd: line || ["bash", "-l"] }, here));
}

/** `runtime queue consume <id> -- <command>`: each message as it comes, on the command's standard input and in RUNTIME_MESSAGE: done with where it ends well,
 * given back where it does not. With no command each is printed, and done with. */
async function consume(baseUrl: string, given: string[]): Promise<number> {
  const cut = given.indexOf("--"), mine = cut < 0 ? given : given.slice(0, cut), said: Record<string, string> = {}, bare: string[] = [];
  let command = cut < 0 ? [] : given.slice(cut + 1);
  for (let i = 0; i < mine.length; i++) {
    const [, flag, inline] = /^--([a-z-]+)(?:=(.*))?$/.exec(mine[i]!) ?? [];
    if (!flag) bare.push(mine[i]!);
    else if (flag === "once") said[flag] = "true";
    else said[flag] = inline ?? mine[++i] ?? "";
  }
  if (said["exec"]) command = ["sh", "-c", said["exec"]];
  const [id] = bare, odd = Object.keys(said).find((k) => !["exec", "wait", "visibility-timeout", "once", "on-error"].includes(k)), wait = Number(said["wait"] ?? 20), hidden = said["visibility-timeout"];
  if (!id || bare.length > 1 || odd || !(wait >= 0 && wait <= 20) || (said["on-error"] !== undefined && said["on-error"] !== "release")) {
    process.stderr.write("Usage: runtime queue consume <queue> [--wait 20] [--visibility-timeout 60] [--once] [-- command]\n");
    return 2;
  }
  const t = new Transport({ baseUrl }), at = `/v2/queues/${encodeURIComponent(id)}/messages`, { spawn } = await import("node:child_process");
  let stops = false;
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => (stops = true));
  while (!stops) {
    const { items } = await t.request<{ items: { id: string; body: string }[] }>("POST", `${at}/receive`, { body: { limit: 1, waitSeconds: wait, ...(hidden && { visibilityTimeoutSeconds: Number(hidden) }) }, runs: true });
    for (const m of items) {
      const text = typeof m.body === "string" ? m.body : JSON.stringify(m.body);
      const code = !command.length ? (process.stdout.write(`${text}\n`), 0) : await new Promise<number>((ended) => {
        const run = spawn(command[0]!, command.slice(1), { stdio: ["pipe", "inherit", "inherit"], env: { ...process.env, RUNTIME_MESSAGE: text, RUNTIME_MESSAGE_ID: m.id } });
        run.on("error", (e) => (process.stderr.write(`runtime: ${e.message}\n`), ended(127)));
        run.on("close", (code) => ended(code ?? 1));
        run.stdin.on("error", () => undefined).end(text);
      });
      if (code === 0) await t.request("DELETE", `${at}/${encodeURIComponent(m.id)}`, { idempotent: true });
      else await t.request("POST", `${at}/${encodeURIComponent(m.id)}/release`, { body: {} });
    }
    if (said["once"]) break;
  }
  return 0;
}

/** `runtime cache lock <id> <name> -- <command>`: the command run while this alone holds the lock, kept as long as it runs. */
async function lockedRun(baseUrl: string, given: string[]): Promise<number> {
  const cut = given.indexOf("--"), mine = cut < 0 ? given : given.slice(0, cut), command = cut < 0 ? [] : given.slice(cut + 1), said: Record<string, string> = {}, bare: string[] = [];
  for (let i = 0; i < mine.length; i++) {
    const [, flag, inline] = /^--([a-z-]+)(?:=(.*))?$/.exec(mine[i]!) ?? [];
    if (!flag) bare.push(mine[i]!);
    else said[flag] = inline ?? mine[++i] ?? "";
  }
  const [id, name, ...more] = bare, odd = Object.keys(said).find((k) => !["ttl", "timeout", "wait"].includes(k)), wait = said["wait"] === undefined ? undefined : Number.parseFloat(said["wait"]);
  if (!id || !name || more.length || odd || !command.length || (wait !== undefined && !(wait >= 0))) {
    process.stderr.write("Usage: runtime cache lock <store> <name> [--ttl 30s] [--wait 60] -- <command>\n");
    return 2;
  }
  const lock = await locked(new Transport({ baseUrl }), id, name, { ttl: said["ttl"] ?? said["timeout"] ?? 30, ...(wait !== undefined && { wait }) });
  const { spawn } = await import("node:child_process");
  const run = spawn(command[0]!, command.slice(1), { stdio: "inherit" });
  let lost: Error | undefined;
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => run.kill(signal));
  const ended = new Promise<number>((done) => {
    run.on("error", (e) => (process.stderr.write(`runtime: ${e.message}\n`), done(127)));
    run.on("close", (code) => done(code ?? 1));
  });
  // Harm: a command that outlasts its lock would be run by two at once: it is kept while it runs, and ended where it is lost.
  const each = Math.max(100, lock.ms / 3);
  let kept = Date.now(), asks = false;
  const keeps = setInterval(() => {
    if (asks) return;
    asks = true;
    const at = Date.now();
    lock.extend().then(() => void (kept = at), (e: Error) => { if (/no longer held/.test(e.message) || Date.now() - kept >= lock.ms) { lost = e; run.kill("SIGTERM"); } }).finally(() => (asks = false));
  }, each);
  const code = await ended;
  clearInterval(keeps);
  if (lost) { process.stderr.write(`runtime: ${lost.message}\n`); return code || 1; }
  await lock.release().catch((e: Error) => process.stderr.write(`runtime: ${e.message}\n`));
  return code;
}

/** `runtime stream consume <id> <topic>`: its messages, a line each, from where it is told to what is there now, or on as they come with --follow. */
async function topicRead(baseUrl: string, given: string[]): Promise<number> {
  const said: Record<string, string> = {}, bare: string[] = [], alone = ["follow", "f", "from-beginning", "json", "earliest", "latest"];
  for (let i = 0; i < given.length; i++) {
    const [, flag, inline] = /^--?([a-z][a-z-]*)(?:=(.*))?$/s.exec(given[i]!) ?? [];
    if (!flag) bare.push(given[i]!);
    else said[flag] = inline ?? (alone.includes(flag) ? "true" : (given[++i] ?? ""));
  }
  const [id, topic = said["topic"], ...more] = bare, follow = "follow" in said || "f" in said, json = "json" in said;
  const most = said["limit"] ?? said["n"] ?? said["max-messages"] ?? said["count"] ?? said["max"], wait = said["wait"] ?? said["timeout"];
  const from = said["from"] ?? said["offset"] ?? said["since"] ?? ("latest" in said ? "end" : undefined);
  const odd = Object.keys(said).find((k) => ![...alone, "topic", "limit", "n", "max-messages", "count", "max", "wait", "timeout", "from", "offset", "since", "partition", "cursor"].includes(k));
  if (!id || !topic || more.length || odd || (most !== undefined && !(Number(most) >= 1)) || (wait !== undefined && !(Number.parseFloat(wait) >= 0))) {
    process.stderr.write("Usage: runtime stream consume <stream> <topic> [--from beginning|end|OFFSET|1h] [--limit 100] [--partition 0] [--wait 20] [--follow] [--json]\n");
    return 2;
  }
  const t = new Transport({ baseUrl }), at = `/v2/streams/${encodeURIComponent(id)}/topics/${encodeURIComponent(topic)}/messages`;
  let [left, quiet, stops] = [most === undefined ? Infinity : Number(most), wait === undefined ? 0 : Number.parseFloat(wait), false];
  let asks: Record<string, string> = { ...(from !== undefined && { from }), ...(said["cursor"] !== undefined && { cursor: said["cursor"] }) };
  const partition = said["partition"] === undefined ? {} : { partition: said["partition"] };
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => (stops = true));
  while (!stops && left > 0) {
    const waits = follow ? 20 : Math.min(20, Math.ceil(quiet));
    const { items, next } = await t.request<{ items: { value: string | null }[]; next: string }>("GET", at, { query: { ...asks, ...partition, limit: Math.min(left, 100), waitSeconds: waits }, idempotent: true, runs: true });
    for (const m of items) process.stdout.write(`${json ? JSON.stringify(m) : (m.value ?? "")}\n`);
    asks = { cursor: next };
    left -= items.length;
    if (!items.length && !follow && (quiet -= waits) <= 0) break;
  }
  return 0;
}

/** What `browser upload <id> '#file' ./data.csv` names: a browser, a field of its page and files for it; nothing where it says a file and where it goes in the
 * machine, as `upload` says of every other. */
function forField(commands: Command[], argv: string[]): { id: string; selector: string | undefined; files: string[] } | undefined {
  const [first = "", verb = "", ...rest] = argv;
  if (productOf(commands, first) !== "browsers" || !/^(upload|upload-files?|set-input-files|attach-files?|file-upload)$/.test(verb)) return undefined;
  const bare: string[] = [], said: { selector?: string; files: string[] } = { files: [] };
  for (let i = 0; i < rest.length; i++) {
    const [, flag, inline] = /^--(selector|field|files?|path)(?:=(.*))?$/s.exec(rest[i]!) ?? [];
    if (!flag) { if (rest[i]!.startsWith("--")) return undefined; bare.push(rest[i]!); continue; }
    const value = inline ?? rest[++i] ?? "";
    if (/^(selector|field)$/.test(flag)) said.selector = value; else said.files.push(value);
  }
  const [id, ...more] = bare;
  if (!id) return undefined;
  if (said.selector === undefined && !said.files.length && more.length === 2 && more[1]!.startsWith("/") && !existsSync(more[1]!) && existsSync(more[0]!)) return undefined;
  const selector = said.selector ?? (more.length > (said.files.length ? 0 : 1) ? more.shift() : undefined), files = [...said.files, ...more];
  return files.length ? { id, selector, files } : undefined;
}

/** Files of this computer, or of the browser by a path only it has, put in a field of its page. */
async function fielded(baseUrl: string, { id, selector, files }: { id: string; selector: string | undefined; files: string[] }): Promise<number> {
  const t = new Transport({ baseUrl }), at = `/v2/browsers/${encodeURIComponent(id)}`, there: string[] = [];
  const missing = files.find((f) => !existsSync(f) && !f.startsWith("/"));
  if (missing !== undefined) throw new Error(`No file is at ${missing} on this computer, so nothing was sent.`);
  for (const f of files) {
    if (!existsSync(f)) { there.push(f); continue; }
    const to = `/tmp/uploads/${crypto.randomUUID()}/${f.split(/[\\/]/).at(-1)!}`;
    await t.request("PUT", `${at}/files`, { query: { path: to }, data: readFileSync(f), idempotent: true });
    there.push(to);
  }
  const did = await t.request<object>("POST", `${at}:act`, { body: { actions: [{ type: "upload", ...(selector === undefined ? {} : { selector }), files: there }] }, runs: true });
  process.stdout.write(`${JSON.stringify(did, null, 2)}\n`);
  return 0;
}

/** `runtime tunnel <id> [LOCAL:]PORT`: a port inside on this computer until it is stopped. */
async function tunnel(baseUrl: string, given: string[]): Promise<number> {
  const said: Record<string, string> = {}, bare: string[] = [];
  for (let i = 0; i < given.length; i++) {
    const [, flag, inline] = /^--?([a-z-]+)(?:=(.*))?$/.exec(given[i]!) ?? [];
    if (flag) said[/^(local|local-port|l)$/.test(flag) ? "local" : /^(remote|remote-port|port|p|r)$/.test(flag) ? "remote" : flag] = inline ?? given[++i] ?? "";
    else bare.push(given[i]!);
  }
  const [id, ports = ""] = bare, [remote, local] = ports.split(":").reverse(), numbers = [said["remote"] ?? remote, said["local"] ?? local].map((p) => (p ? Number(p) : undefined));
  if (!id || bare.length > 2 || Object.keys(said).some((k) => !["local", "remote"].includes(k)) || numbers.some((p) => p !== undefined && !(Number.isInteger(p) && p > 0 && p < 65536))) {
    process.stderr.write("Usage: runtime tunnel <id> [local:]<port>, as in runtime tunnel db1 5433:5432\n");
    return 2;
  }
  const { tunnelled } = await import("../generated/runtime.js"), t = new Transport({ baseUrl });
  const named = async (): Promise<{ id: string }> => {
    if (/^[a-z]+_[0-9a-f]{32}$/.test(id)) return { id };
    const { items } = await t.request<{ items: { id: string; name?: string }[] }>("GET", "/v2/resources", { query: { name: id } });
    const its = items.find((i) => i.name === id) ?? items[0];
    if (!its) throw new Error(`Nothing of yours that runs is named ${id}: runtime ps lists what is.`);
    return its;
  };
  const open = await tunnelled(t, named(), { remotePort: numbers[0], localPort: numbers[1], onError: (why) => process.stderr.write(`runtime: ${why}\n`) });
  process.stdout.write(`${open.address} -> ${id}:${open.remotePort}\n${open.url ? `${open.url}\n` : ""}`);
  process.once("SIGINT", () => void open.close());
  process.once("SIGTERM", () => void open.close());
  await open.closed();
  return 0;
}

/** The commands this file serves itself, ahead of the API's: each by its name, given the API's URL and what follows. */
export const own: Record<string, (baseUrl: string, rest: string[]) => number | Promise<number>> = {
  cp: (baseUrl, rest) => keyed(baseUrl, () => cp(new Transport({ baseUrl }), routesOf(document()), rest)),
  login: (baseUrl) => login(baseUrl),
  logout: (baseUrl) => logout(baseUrl),
  mcp: async (baseUrl) => (await import("./mcp.js")).serveMcp(baseUrl),
  ssh: (baseUrl, rest) => keyed(baseUrl, () => ssh(baseUrl, rest[0], rest.slice(1))),
  consume: (baseUrl, rest) => keyed(baseUrl, () => consume(baseUrl, rest)),
  lock: (baseUrl, rest) => keyed(baseUrl, () => lockedRun(baseUrl, rest)),
  "read-topic": (baseUrl, rest) => keyed(baseUrl, () => topicRead(baseUrl, rest)),
  tunnel: (baseUrl, rest) => keyed(baseUrl, () => tunnel(baseUrl, rest)),
  switch: (baseUrl, rest) => keyed(baseUrl, async () => (await import("./switch.js")).switched(new Transport({ baseUrl }), baseUrl, rest)),
  up: (baseUrl, rest) => keyed(baseUrl, async () => (await import("./up.js")).up(baseUrl, rest)),
  version: () => {
    process.stdout.write(`runtime ${version()}\n`);
    return 0;
  },
};
own["--version"] = own["version"]!;

/** A file's call of ours by what a word does to it. */
const FILED: Record<string, string> = { read: "read", download: "read", list: "list-files", rename: "rename", remove: "remove", stat: "stat", exists: "stat", mkdir: "mkdir", write: "write", watch: "watch-files", url: "link", share: "link" };

/** `processes VERB ID PROCESS ...` as the call of `of` that does it: started at once, never waited for; none for a word that
 * is no process's. */
function processed(of: string, verb: string, given: string[]): string[] | undefined {
  const [id = "", process = "", ...more] = given;
  const at = more.indexOf("--") < 0 ? more.length : more.indexOf("--");
  const does = meaning("processes", verb);
  if (does === "list") return [of, "list-processes", ...given];
  if (does === "output" || does === "get") return [of, "logs", ...given];
  if (does === "wait" || does === "follow") return [of, "logs", ...given, "--follow"];
  if (does === "signal") return [of, "signal-process", ...given];
  if (does === "input") return [of, "write-process", id, process, ...(more[0] !== undefined && !more[0].startsWith("-") && at > 0 ? ["--data", Buffer.from(more[0]).toString("base64"), ...more.slice(1)] : more)];
  if (does === "start") return [of, "exec", id, ...(given.some((a) => /^(-d|--(background|detach|wait))(=|$)/.test(a)) ? [] : ["--background"]), ...given.slice(1)];
  return undefined;
}

/** docker's own words of a machine it runs on: gone once it ended is what a run is, and a port the same on both sides is one. */
const dockered = (rest: string[]): string[] => {
  const end = rest.indexOf("--") < 0 ? rest.length : rest.indexOf("--");
  return [...rest.slice(0, end).map((a) => a.replace(/^(-p=|--port=|--publish=)?(\d+):\2$/, "$1$2").replace(/^--publish(?==|$)/, "--port")), ...rest.slice(end)];
};

/** A flag of packages with each it is given: every bare word after its first is one more. */
const packaged = (rest: string[]): string[] => {
  const end = rest.indexOf("--") < 0 ? rest.length : rest.indexOf("--"), out: string[] = [];
  let of: string | undefined;
  rest.slice(0, end).forEach((a, i) => {
    if (a.startsWith("-")) of = undefined;
    const before = rest[i - 1] ?? "";
    if (of && !/^--(pip|npm|apt)$/.test(before)) out.push(of);
    if (/^--(pip|npm|apt)$/.test(a)) of = a;
    out.push(a);
  });
  return [...out, ...rest.slice(end)];
};

/** `files VERB ID PATH ...` as the call of `of` that does it; none for a word that is no file's. */
function filed(of: string, verb: string, given: string[]): string[] | undefined {
  // A machine and a path in one word, as `cp` takes them (`files read box:/etc/hosts`).
  const joined = /^([^:/]+):(\/.*)$/.exec(given[0] ?? "");
  if (joined) given = [joined[1]!, joined[2]!, ...given.slice(1)];
  const [id = "", a, b, ...more] = given;
  const two = b !== undefined && !b.startsWith("-") && a !== undefined && !a.startsWith("-");
  const does = meaning("files", verb);
  // Said by its flag, a file's text is the last word of its line.
  const said = verb === "write" ? given.findIndex((v) => /^--(content|contents|data|text)$/.test(v)) : -1;
  if (said === 2 && given.length === 4 && !given[3]!.startsWith("-")) return [of, "write", id, a!, given[3]!];
  // Several files, each with its text.
  if (said === 2 && given.length > 4 && given.slice(1).every((v, i) => (i % 3 === 1) === /^--(content|contents|data|text)$/.test(v)) && given.length % 3 === 1)
    return [of, "update", id, `--files=${JSON.stringify(Object.fromEntries(given.slice(1).flatMap((v, i, all) => (i % 3 === 0 ? [[v, all[i + 2]!]] : []))))}`];
  // What each file is is in every list; `-a` is those a dot hides.
  if (does === "list" && given.some((v) => /^(-[lha]+|--(long|all))$/.test(v)))
    return [of, "list-files", ...given.filter((v) => !/^(-[lha]+|--(long|all))$/.test(v)), ...(given.some((v) => /^(-[lh]*a[lha]*|--all)$/.test(v)) ? ["--hidden"] : [])];
  if (verb === "mkdir") given = given.map((v) => (v === "-p" ? "--parents" : v));
  // Looked for by grep, in it: the path is the word that is one.
  if (does === "search" && two && !more.length && a.startsWith("/") !== b.startsWith("/")) return [of, "exec", id, "--", "grep", "-rn", "--", ...(a.startsWith("/") ? [b, a] : [a, b])];
  if (does === "upload" && two) return ["cp", a, `${id}:${b}`, ...more];
  if (does === "write" && given.length > 1 && given.slice(1).every((v) => /^\/[^=]+=/.test(v))) return [of, "update", id, `--files=${JSON.stringify(Object.fromEntries(given.slice(1).map((v) => v.split(/=(.*)/s).slice(0, 2))))}`];
  const ours = verb === "link" && !two ? "link" : does && FILED[does];
  if (ours === "rename" && two) return [of, ours, id, "--from", a, "--to", b, ...more];
  // A file or a whole folder brought here: which it is, its copy asks.
  if (ours === "read" && two && !more.length && /^(download|pull|fetch)$/.test(verb)) return ["cp", `${id}:${a}`, b];
  if (ours === "read" && two) return [of, ours, id, a, "-o", b, ...more];
  return ours ? [of, ours, ...given] : undefined;
}

/** The list of `product` that `given` asks, of the one machine it names bare or by a flag. */
const ofOne = (product: string, given: string[]) => {
  const flag = product === "events" ? "--resource-id" : "--sandbox-id";
  const its = given.map((a) => a.replace(/^--(sandbox|sandbox-id|id|machine|resource|resource-id)(?==|$)/, flag));
  return [product, "list", ...(/^[a-z]+_\w+$/.test(its[0] ?? "") ? [flag, ...its] : its)];
};

/** The two ends of a volume's copy, by the words for one (`cp ./a data:/a`, `upload data ./a /a`, `download data /a ./a`). */
function copied([verb = "", ...rest]: string[]): string[] | undefined {
  if (/^(cp|copy)$/.test(verb)) return rest;
  const does = /^(upload|put|push)$/.test(verb) ? "up" : /^(download|pull)$/.test(verb) ? "down" : undefined;
  if (!does || rest.length < 2 || rest.length > 3 || !bareWords(rest, rest.length)) return undefined;
  const [id, a, b] = rest as [string, string, string?];
  if (id.includes(":") || b?.includes(":")) return undefined;
  return does === "up" ? [a, `${id}:${b ?? "/"}`] : [`${id}:${a}`, b ?? "."];
}

/** `ID PORT` as a link's create takes them, its port a flag. */
const ported = (given: string[]) => given.flatMap((a, i) => (/^\d{1,5}$/.test(a) && (i === 0 || !/^--/.test(given[i - 1]!)) ? ["--port", a] : [a]));

/** `ID PORT ...` as the delete of that port's link. */
const closed = ([id, port, ...more]: string[]) => ["previews", "delete", `${port!}-${id!}`, ...more];

/** A step's `name` typed as `raw`: a place on the screen is a number. */
const guessed = (name: string, raw: string): unknown => (/^(x|y|toX|toY)$/.test(name) ? guess(raw) : name === "files" ? [raw] : raw);

/** Redis's own client beside its server. */
const VALKEY = ["valkey-cli", "-s", "/run/valkey/valkey.sock", "-e"];

/** `verb` of a store as the command of Redis's own client with its words, `a=1` being a name and its value; nothing for a word that is not Redis's. */
function redis(verb: string, given: string[]): string[] | undefined {
  if (/^p?subscribe$/.test(verb)) return given.length ? [verb === "subscribe" && given.some((c) => c.includes("*")) ? "psubscribe" : verb, ...given] : undefined;
  const [, , , path = "", , names = []] = CARRIED.find(([at, words]) => at.includes("key-value-stores") && words.includes(verb.replace(/[-_]/g, ""))) ?? [];
  const command = /^(get|set|del|incr|incrby|decr|decrby|keys|scan)$/.test(verb) ? verb : path.startsWith("redis/") ? path.slice(6).toLowerCase() : undefined;
  if (!command || (!given.length && names.length && !/^(keys|scan)$/.test(command))) return undefined;
  // Its keys that begin so, or that a pattern of Redis's takes (`keys sessions --prefix user:`).
  const those = /^(keys|scan)$/.test(command) ? /^--(prefix|match|pattern)(?:=(.*))?$/.exec(given[0] ?? "") : null, what = those && (those[2] ?? given[1]);
  if (those && what && given.length === (those[2] === undefined ? 2 : 1)) return ["keys", those[1] === "prefix" ? `${what.replace(/[*?[\]\\]/g, "\\$&")}*` : what];
  const step = /^(incr|decr)$/.test(command) && given.length > 1 ? /^(?:--by=)?(-?\d+)$/.exec(given.at(-1)!)?.[1] : undefined;
  if (step && given.length === (given[1] === "--by" ? 3 : 2)) return [`${command}by`, given[0]!, step];
  const first = names[0] === "key" && !given[0]?.includes("=") ? 1 : 0, set = given.slice(first), named = set.length > 0 && set.every((a) => /^[^-=][^=]*=/.test(a));
  // Several set at once by their names, whichever word asks it.
  if (named && (names.includes("pairs") || (command === "set" && !first))) return [command === "set" ? "mset" : command, ...given.slice(0, first), ...set.flatMap((a) => a.split(/=(.*)/s).slice(0, 2))];
  if (!given.length) return command === "keys" ? [command, "*"] : command === "scan" ? [command, "0"] : [command];
  // How long it lives, in Redis's own seconds (`--ttl 1h`).
  const lives = (t: string) => { const [, n, unit = "s"] = /^(\d+)([smhd])$/.exec(t) ?? []; return n ? String(Number(n) * { s: 1, m: 60, h: 3600, d: 86400 }[unit]!) : t; };
  const LIVES = /^--(?:ttl|ex|expires-in|ttl-seconds)(?:=(.*))?$/;
  return [command, ...given.flatMap((a, i) => { const its = LIVES.exec(a), of = i > 0 && LIVES.exec(given[i - 1]!); return its ? (its[1] === undefined ? ["EX"] : ["EX", lives(its[1])]) : [of && of[1] === undefined ? lives(a) : a]; })];
}

/** Whether `given` begins with `n` words, none a flag. */
const bareWords = (given: string[], n: number) => given.length >= n && given.slice(0, n).every((a) => a !== "" && !a.startsWith("-"));

/** The variables a `.env` file sets, read as dotenv reads one: quotes off, a comment left out, a value of several lines whole. */
function variablesOf(path: string): Record<string, string> {
  if (!existsSync(path)) throw new Error(`--env-file: no file at ${path}.`);
  const line = /^\s*(?:export\s+)?([\w.-]+)\s*=\s*?(\s*'(?:\\'|[^'])*'|\s*"(?:\\"|[^"])*"|\s*`(?:\\`|[^`])*`|(?:[^#\r\n]|(?<![\s=])#)+)?\s*(?:#.*)?$/gm;
  return Object.fromEntries([...readFileSync(path, "utf8").replace(/\r\n?/g, "\n").matchAll(line)].map(([, name, said = ""]) => {
    const value = said.trim(), bare = value.replace(/^(['"`])([\s\S]*)\1$/, "$2");
    return [name!, value.startsWith("\"") ? bare.replace(/\\n/g, "\n").replace(/\\r/g, "\r") : bare];
  }));
}

/** `argv` as our own line for it, where another cloud's says it in other words than ours or in another order; none deletes. */
function worded(commands: Command[], argv: string[]): string[] {
  const [first = "", second = "", ...rest] = argv;
  const [said, verb] = [ELSEWHERE.find(([its, , also]) => its === kebab(first) && also), kebab(second)];
  // A database by its engine (`db create --engine mysql shop`): one of those the word may be.
  const at = verb === "create" && said ? rest.findIndex((a) => /^--(engine|type)(=|$)/.test(a)) : -1;
  if (said && at >= 0) {
    const [, inline] = rest[at]!.split(/=(.*)/s);
    const engine = productOf(commands, inline ?? rest[at + 1] ?? "");
    if (engine && [said[1], ...(said[2].match(/\w+/g) ?? [])].includes(engine)) return [kebab(engine), "create", ...rest.slice(0, at), ...rest.slice(at + (inline === undefined ? 2 : 1))];
  }
  const its = productOf(commands, first);
  // Each secret says where its value goes, so none is taken from a list of values alone.
  if (its === "secrets" && /^(import|load|sync)$/.test(verb)) throw new Error("runtime secrets are set one at a time, each with the hosts its value goes to: runtime secret set NAME --hosts api.example.com. To give what you run every variable of a .env file: runtime container create ... --env-file .env.");
  // Whether there is one of its name; of a store asked with a key too, whether that is there.
  if (verb === "exists" && rest.filter((a) => !a.startsWith("-")).length === 1 && commands.some((x) => x.name === `${its}.get` && x.args.length === 1)) return [first, "get", ...rest, "--exists"];
  if (its === "queues" && /^(consume|work|process|listen)$/.test(verb)) return ["consume", ...rest];
  if (its === "keyValueStores" && verb === "lock") return ["lock", ...rest];
  if (its === "streams" && /^(consume|listen|subscribe|tail|poll)$/.test(verb)) return ["read-topic", ...rest];
  // A stream's topics by their own noun (`stream topic create events1 orders --partitions 3`, `stream topics events1`).
  if (its === "streams" && /^topics?$/.test(verb)) {
    const does = { create: "create-topic", new: "create-topic", add: "create-topic", delete: "delete-topic", rm: "delete-topic", remove: "delete-topic", list: "list-topics", ls: "list-topics" }[rest[0] ?? ""];
    return does ? [first, does, ...rest.slice(1)] : [first, "list-topics", ...rest];
  }
  // An image by docker's own line (`build ./app --tag app1`), and a shell by its other name.
  if (first === "build" && second && !its) return worded(commands, ["images", "build", second, ...rest.map((a) => a.replace(/^(--tag|-t)(?==|$)/, "--name"))]);
  if (first === "shell" && second && !second.startsWith("-") && !rest.some((a) => a.startsWith("--session"))) return ["ssh", second, ...rest];
  // A file's own verbs, after the word for what they are of (`sandbox files chmod dev1:/srv/run.sh 755`).
  if (/^(files?|fs)$/.test(verb) && commands.some((x) => x.name === `${its}.exec`) && /^(chmod|chown)$/.test(rest[0] ?? "")) {
    const [, on, at] = /^([^:/]+):(\/.*)$/.exec(rest[1] ?? "") ?? [], [id, path, to, ...more] = on ? [on, at!, ...rest.slice(2)] : rest.slice(1);
    if (id && path && to) return [first, "exec", id, ...more.filter((a) => /^--user/.test(a)), "--", rest[0]!, ...more.filter((a) => /^(-R|--recursive)$/.test(a)), to, path];
  }
  if (verb === "cat" && its && commands.some((x) => x.name === `${its}.read`) && (bareWords(rest, 2) || rest[0]?.includes(":/"))) return filed(first, "read", rest) ?? [first, "read", ...rest];
  // A command begun and left to run (`sandbox start dev1 --background -- npm run dev`).
  if (verb === "start" && rest.includes("--") && commands.some((x) => x.name === `${its}.exec`)) {
    const cut = rest.indexOf("--");
    return worded(commands, [first, "exec", ...rest.slice(0, cut).filter((a) => !/^(-d|--(background|detach))$/.test(a)), "--wait=false", ...rest.slice(cut)]);
  }
  if (/^(url|get-url|public-url)$/.test(verb) && rest.length > 1 && rest.slice(1).some((a) => /^(-p|--port)(=|$)/.test(a)) && commands.some((x) => x.name === `${its}.exec`)) return ["previews", "create", ...rest.map((a) => a.replace(/^-p(?==|$)/, "--port"))];
  if (its === "browsers" && /^(url|get-url)$/.test(verb)) return worded(commands, [first, "current-url", ...rest]);
  if (its === "browsers" && verb === "wait" && rest.slice(1).every((a) => /^(--(load|for|until|state)(=load)?|load)$/.test(a))) return worded(commands, [first, "wait-for-load", rest[0] ?? ""]);
  if (its === "browsers" && verb === "press" && bareWords(rest, 3)) return [first, "act", rest[0]!, `--actions=${JSON.stringify([{ type: "wait", selector: rest[1] }, { type: "evaluate", expression: `document.querySelector(${JSON.stringify(rest[1])})?.focus()` }, { type: "key", keys: rest[2] }])}`];
  // When a cron job runs, by its own word (`cron set nightly '*/15 * * * *'`).
  if (its === "cronJobs" && /^(set|schedule|reschedule|set-schedule)$/.test(verb) && bareWords(rest, 2) && rest[1]!.trim().split(/\s+/).length === 5) return [first, "update", rest[0]!, "--schedule", rest[1]!, ...rest.slice(2)];
  if (/^(health-?check|healthcheck)$/.test(verb) && bareWords(rest, 1) && rest.some((a) => /^--path(=|$)/.test(a))) return [first, "update", ...rest.map((a) => a.replace(/^--path(?==|$)/, "--health-check"))];
  if (verb === "address" && bareWords(rest, 1) && rest.length === 1) return [first, "get", ...rest];
  if (first === "billing" && /^(limits?|budgets?|spend-limit)$/.test(verb)) throw new Error("What the organization may spend in a month is set in the console, under Billing, by an owner or a Billing member signed in: no key raises or lowers it. What a key may spend is its own: runtime keys create --spend-cap.");
  // Someone new comes in by an invitation (`members invite sam@example.com --role viewer`).
  if (/^(members?|org|organizations?|team)$/.test(first) && /^(invite|add)$/.test(verb) && rest[0]?.includes("@")) {
    const last = rest.findIndex((a) => !a.includes("@")), who = last < 0 ? rest : rest.slice(0, last);
    return ["invitations", "create", ...who.flatMap((a) => ["--emails", a]), ...(last < 0 ? [] : rest.slice(last))];
  }
  // What joins a network and leaves it (`network attach net1 web1 dev1`).
  const joins = /^(attach|join|add|connect)$/.test(verb), leaves = /^(detach|leave|remove|disconnect)$/.test(verb);
  if (its === "networks" && (joins || leaves) && rest.length > 1 && bareWords(rest, rest.length)) return ["networks", "update", rest[0]!, ...rest.slice(1).flatMap((one) => [joins ? "--add-members" : "--remove-members", one])];
  if (its === "networks" && verb === "members") return ["networks", "get", ...rest];
  // A function called and not waited for, and what it answered.
  const later = /^--(async|no-wait|background|detach)$/;
  if (its === "functions" && (meaning("machine", verb) === "spawn" || (meaning("machine", verb) === "invoke" && rest.some((a) => later.test(a))))) return [first, "create-invocation", ...rest.filter((a) => !later.test(a)).map((a) => a.replace(/^--(payload|input|json|body)(?==|$)/, "--data").replace(/^-d$/, "--data"))];
  if (its === "functions" && /^(result|results|invocation|get-result)$/.test(verb)) return [first, "get-invocation", ...rest.filter((a) => a !== "--wait"), ...(rest.some((a) => /^--wait-/.test(a)) ? [] : ["--wait-seconds", "50"])];
  // What is on a volume, by its name first (`volume ls data /in`, `volume cat data /in/a.csv`).
  if (productOf(commands, first) === "volumes" && bareWords(rest, 1) && (/^(cat|read|write|mkdir|stat)$/.test(verb) || (verb === "ls" && rest.length > 1))) return filed("volumes", verb, rest) ?? argv;
  // Removed by its path, as a shell says it (`sandbox rm -r box:/srv/tmp`).
  if (/^(rm|remove)$/.test(verb)) {
    const [, id, path] = rest.map((a) => /^([^:/-][^:/]*):(\/.+)$/.exec(a)).find(Boolean) ?? [];
    if (id && path && rest.filter((a) => !a.startsWith("-")).length === 1) return [first, "remove", id, path, ...(rest.some((a) => /^(-r|-rf|-fr|-R|--recursive)$/.test(a)) ? ["--recursive"] : [])];
  }
  const files = /^(files?|fs)$/.test(first) ? filed("sandboxes", verb, rest) : /^(files?|fs)$/.test(verb) ? filed(first, kebab(rest[0] ?? ""), rest.slice(1)) : undefined;
  if (files) return files;
  const of = /^process(es)?$/.test(first) ? processed("sandboxes", verb, rest) : /^process(es)?$/.test(verb) ? processed(first, kebab(rest[0] ?? ""), rest.slice(1)) : undefined;
  if (of) return of;
  if (first === "deploy") {
    // A new version of a service that runs, by the image it names.
    const all = argv.slice(1), at = all.findIndex((a) => /^--name(=|$)/.test(a)), its = all[at]?.split(/=(.*)/s)[1];
    const id = at >= 0 ? (its ?? all[at + 1]) : bareWords(all, 1) && !folder(all[0]!) ? all[0] : undefined;
    const others = at >= 0 ? [...all.slice(0, at), ...all.slice(at + (its === undefined ? 2 : 1))] : all.slice(1);
    if (id && all.some((a) => /^--image(=|$)/.test(a)) && !bareWords(others, 1)) return worded(commands, ["web-services", "update", id, ...others]);
    return ["up", ...all];
  }
  // What one of any product printed, by its name alone.
  if (first === "logs" && second && !second.startsWith("-")) return ["sandboxes", ...argv];
  // SQL kept in a file of this computer (`postgres query main --file ./seed.sql`), read here.
  const sql = productOf(commands, first) === "postgres" && /^(query|sql|psql|exec|execute|run)$/.test(verb) ? rest.findIndex((a, i) => /^(--file|--sql-file|-f)(=|$)/.test(a) && i < (rest.indexOf("--") + 1 || rest.length + 1)) : -1;
  if (sql > 0 && bareWords(rest, 1)) {
    const inline = rest[sql]!.split(/=(.*)/s)[1], file = inline ?? rest[sql + 1];
    if (file) return ["postgres", "query", ...rest.slice(0, sql), `--sql=${readFileSync(file === "-" ? 0 : file, "utf8")}`, ...rest.slice(sql + (inline === undefined ? 2 : 1))];
  }
  // A CSV of this computer into a table: its file and its table said bare, in either order.
  if (/^(db|databases?|postgres|postgresql|pg)$/.test(first) && /^(import|import-?csv|load|load-?csv|load-data)$/.test(verb)) {
    const file = rest.findIndex((a, i) => i > 0 && !a.startsWith("-") && !/^--(table|delimiter|database|project)$/.test(rest[i - 1]!) && (/[/\\]|\.(csv|tsv|tab|txt)$/i.test(a) || existsSync(a)));
    const says = rest.map((a, i) => (i === file && !/^--(from-file|from|file|input-file)$/.test(rest[i - 1]!) ? `--from=${a}` : a)).filter((a) => !/^--(format=)?csv$/.test(a));
    const table = says.findIndex((a, i) => i > 0 && !a.startsWith("-") && !/^--(table|delimiter|database|project|from-file|from|file|input-file)$/.test(says[i - 1]!));
    return ["postgres", "load", ...says.map((a, i) => (i === table && !says.some((s) => /^--table(=|$)/.test(s)) ? `--table=${a}` : a))];
  }
  // SQL run in a database: its own client's words, and those of a cloud with one kind of database.
  if (first === "psql" && second && !second.startsWith("-")) return ["postgres", "query", second, ...rest.filter((a) => !/^(-c|--command)$/.test(a))];
  if (/^(db|databases?|postgres|postgresql|pg)$/.test(first) && /^(query|sql|psql)$/.test(verb)) return ["postgres", "query", ...rest.filter((a) => !/^(-c|--command)$/.test(a))];
  // Code run in one: `code run ID -- 'print(1)'`, `sandbox code ID --lang python -- 'print(1)'`.
  if ((first === "code" && verb === "run") || (productOf(commands, first) === "sandboxes" && /^(run-?|exec(ute)?-)?code$/.test(verb)))
    return ["sandboxes", "run-code", ...rest.flatMap((a, i) => (a === "--" && i === rest.length - 2 ? ["--code"] : [a.replace(/^--lang(?==|$)/, "--language").replace(/^--session(?==|$)/, "--context")]))];
  // SQL given to a database's exec in one text, which no shell reads as a command.
  if (/^(db|postgres|postgresql|pg)$/.test(first) && verb === "exec" && rest.length >= 2 && !rest.includes("--") && /^\s*(select|insert|update|delete|create|alter|drop|with|truncate|explain|begin|show)\s/i.test(rest[1]!)) return ["postgres", "query", ...rest];
  // The runners of its CI.
  if (first === "ci" && /^runners?$/.test(second)) return worded(commands, ["ci-runners", ...rest]);
  // A job named with the image it runs is made, and runs once, now (`job run resize1 --image python:3.12 --tasks 5 -- python a.py`).
  const cut = argv.indexOf("--"), mine = cut < 0 ? argv : argv.slice(0, cut);
  if (/^jobs?$/.test(first) && verb === "run" && mine.slice(2).some((a) => /^--image(=|$)/.test(a)) && (bareWords(rest, 1) || mine.some((a) => /^--(tasks|copies|parallelism)(=|$)/.test(a))))
    return ["jobs", "create", ...(bareWords(rest, 1) ? ["--name", ...rest] : rest)];
  // Gone once it ended is what a run is.
  const end = argv.indexOf("--") < 0 ? argv.length : argv.indexOf("--"), once = argv.findIndex((a, i) => a === "--rm" && i < end);
  if (once > 0 && (first === "run" || second === "run")) return worded(commands, argv.filter((_, i) => i !== once));
  // A run is waited for to its end.
  const waits = argv.findIndex((a, i) => a === "--wait" && i < end);
  if (waits > 0 && end < argv.length && (first === "run" || (second === "run" && /^(jobs|cronJobs)$/.test(productOf(commands, first) ?? "")))) return worded(commands, argv.filter((_, i) => i !== waits));
  // Kept of a machine there is, named by its id (`snapshot create ID --name ready`).
  if (/^(snapshots?|backups?)$/.test(first) && /^(create|new|take)$/.test(verb) && (/^[a-z]+_[0-9a-f]{32}$/.test(rest[0] ?? "") || (bareWords(rest, 1) && rest.some((a) => /^--name(=|$)/.test(a))))) return ["sandboxes", "snapshot", ...rest];
  // The machine, then the name it is kept by (`snapshot create dev1 before-upgrade`).
  if (/^(snapshots?|backups?)$/.test(first) && /^(create|new|take)$/.test(verb) && bareWords(rest, 2)) return ["sandboxes", "snapshot", rest[0]!, "--name", ...rest.slice(1)];
  // Its snapshots on a timer (`snapshot schedule dev1 --cron "0 3 * * *" --keep 7`).
  const timer = /^snapshots?$/.test(first) && verb === "schedule" ? ["sandboxes", ...rest] : /^snapshots?$/.test(verb) && rest[0] === "schedule" ? [first, ...rest.slice(1)] : verb === "schedule-snapshots" ? [first, ...rest] : undefined;
  if (timer && bareWords(timer, 2)) {
    const its: Record<string, unknown> = {}, [of, id, ...said] = timer;
    for (let i = 0; i < said.length; i++) {
      const [, flag, inline] = /^--(cron|schedule|timezone|tz|every|every-seconds|keep|keep-last|retain)(?:=(.*))?$/s.exec(said[i]!) ?? [];
      if (!flag) throw new Error(`${said[i]!} is no part of a snapshot schedule: --cron "0 3 * * *" --timezone Europe/Paris --keep 7`);
      const value = inline ?? said[++i] ?? "";
      its[/^(cron|schedule)$/.test(flag) ? "cron" : /^t/.test(flag) ? "timezone" : /^every/.test(flag) ? "everySeconds" : "keep"] = /^(cron|schedule|t)/.test(flag) ? value : Number(value);
    }
    return [of!, "update", id!, `--snapshot-schedule=${JSON.stringify(its)}`];
  }
  // Those kept of one machine, by its name or id, and one of them put back (`snapshot list dev1`, `sandbox snapshots list dev1`, `snapshot restore dev1 clean`).
  const [holder, act = "", ...named] = /^(snapshots?|backups?)$/.test(first) ? ["sandboxes", verb, ...rest] : /^(snapshots?|backups?)$/.test(verb) && !/^(snapshots?|backups?|volumes?)$/.test(first) && productOf(commands, first) ? [first, kebab(rest[0] ?? ""), ...rest.slice(1)] : [];
  if (holder && /^(list|ls)$/.test(act) && bareWords(named, 1)) return ["snapshots", "list", "--sandbox", ...named];
  if (holder && /^(restore|rollback|revert)$/.test(act) && bareWords(named, 2)) return [holder, "restore", ...named];
  // The links to a machine's ports, and what happened to it: each of its own product's.
  if (/^(ports?|previews?|links?|events?)$/.test(first) && /^[a-z]+_\w+$/.test(second)) return worded(commands, ["sandboxes", first, second, ...rest]);
  // `ports close box 3000`, never one that names a public port of its own.
  if (meaning("noun", first) === "ports" && meaning("ports", verb) === "close" && rest.length === 2 && /^\d{1,5}$/.test(rest[1]!)) return closed(rest);
  // `ports` alone is its own product's: the public TCP ones.
  if (/^(port|links?)$/.test(first) || (first === "ports" && /^(open|expose|share)$/.test(second))) return /^(ls|list)$/.test(verb) ? ofOne("previews", rest) : /^(open|expose|create|share|add)$/.test(verb) ? ["previews", "create", ...ported(rest)] : argv;
  const product = productOf(commands, first);
  // A function put online from its file (`function deploy hello ./hello.ts --timeout 30s`).
  if (product === "functions" && verb === "deploy") {
    const files = rest.map((a, i) => ({ a, i })).filter(({ a, i }) => /^--(path|source|file|entrypoint|code)(=|$)/.test(a) || (i < 2 && !a.startsWith("-") && /\.(py|[cm]?[jt]sx?)$/.test(a)));
    const [file] = files, inline = file?.a.startsWith("--") ? file.a.split(/=(.*)/s)[1] : file?.a, at = file && (inline ?? rest[file.i + 1]);
    if (at) {
      const others = rest.filter((_, i) => i !== file.i && !(inline === undefined && i === file.i + 1));
      const says = others.some((a) => /^--(runtime|language)(=|$)/.test(a)) || !at.endsWith(".py") ? [] : ["--runtime", "python"];
      return ["functions", "create", ...(bareWords(others, 1) ? ["--name", ...others] : others), ...says, existsSync(at) ? `--code=${readFileSync(at, "utf8")}` : file.a.startsWith("--code") && /[\s(]/.test(at) ? `--code=${at}` : `--code-file=${at}`];
    }
  }
  // Waited for: a port something listens on, or to run (`sandbox wait box --port 3000 --timeout 30s`).
  if (product && verb === "wait" && bareWords(rest, 1)) {
    const flag = rest.findIndex((a) => /^--port(=|$)/.test(a)), port = flag < 0 ? undefined : (rest[flag]!.split("=")[1] ?? rest[flag + 1]);
    const [id, ...more] = flag < 0 ? rest : rest.filter((a, i) => i !== flag && !(i === flag + 1 && !rest[flag]!.includes("=")));
    if (port) return [first, "wait-for-port", id!, port, ...more];
    if (!more.length || more.join(" ") === "--state running") return [first, "get", id!, "--wait", "50", "--if-state", "starting"];
  }
  // Its users, by a list's word (`postgres user create main reader --read-only`).
  if (product === "postgres" && /^users?$/.test(verb) && /^(create|add|new)$/.test(rest[0] ?? "")) return worded(commands, [first, "create-user", ...rest.slice(1)]);
  // What it cost is read; what it may cost is no key's to say.
  if (first === "billing" && /^(set-?)?(spend(ing)?-?)?(limits?|budgets?|cap)$/.test(verb)) throw new TypeError(SPEND);
  if (first === "billing") return worded(commands, ["usage", ...argv.slice(1)]);
  // The month is what usage is of.
  if (first === "usage" || verb === "usage") {
    const month = /^(this|current)?-?month(-to-date)?$|^mtd$/;
    const less = argv.filter((a, i) => !(/^--(this-|current-)?month(=true)?$/.test(a) || (a.startsWith("--period=") && month.test(a.slice(9))) || (a === "--period" && month.test(argv[i + 1] ?? "")) || (argv[i - 1] === "--period" && month.test(a))));
    if (less.length < argv.length) return worded(commands, less);
  }
  // One woken or paused is answered once it is.
  const waited = /^(resume|wake|start|pause|stop|sleep)$/.test(verb) && bareWords(rest, 1) ? rest.findIndex((a) => /^--wait(=true)?$/.test(a)) : -1;
  if (waited > 0 && end === argv.length) return worded(commands, [first, second, ...rest.filter((_, i) => i !== waited)]);
  // A public port of raw TCP, never a link over HTTPS (`sandbox expose box 5432 --tcp`).
  const raw = rest.findIndex((a, i) => /^--(tcp|protocol=tcp)$/.test(a) || (a === "--protocol" && rest[i + 1] === "tcp"));
  if (product && raw > 0 && meaning("machine", verb) === "open" && bareWords(rest, 2) && /^\d+$/.test(rest[1]!)) {
    const more = rest.slice(2).filter((a, i) => !/^--(tcp|protocol=tcp|public|protocol)$/.test(a) && !(a === "tcp" && rest[i + 1] === "--protocol"));
    return ["ports", "create", "--sandbox-id", rest[0]!, "--port", rest[1]!, ...more];
  }
  // A domain added to the service a flag names.
  const to = product === "domains" && /^(add|create)$/.test(verb) ? rest.findIndex((a) => /^--(service|web-service|app|to|for)(=|$)/.test(a)) : -1;
  if (to >= 0) {
    const [, inline] = rest[to]!.split(/=(.*)/s);
    return ["web-services", "domains", "add", inline ?? rest[to + 1] ?? "", ...rest.slice(0, to), ...rest.slice(to + (inline === undefined ? 2 : 1))];
  }
  // Whose domains they are.
  if (product && product !== "domains" && /^domains?$/.test(verb) && /^(ls|list)$/.test(rest[0] ?? "") && rest[1] && !rest[1].startsWith("-")) return ["domains", "list", "--sandbox-id", ...rest.slice(1)];
  // A folder in one, as cp says it (`sandbox ls box:/srv/app`).
  const [, holds, under] = /^([\w-]+):(\/.*)$/.exec(rest[0] ?? "") ?? [];
  if (product && holds && /^(ls|list|list-files)$/.test(verb)) return [first, "list-files", holds, under!, ...rest.slice(1)];
  if (product === "domains" && /^(ls|list)$/.test(verb)) return [first, "list", ...rest.flatMap((a, i) => (i === 0 && !a.startsWith("-") ? ["--sandbox-id", a] : [a.replace(/^--(service|web-service|app|for|of)(?==|$)/, "--sandbox-id")]))];
  if (product === "previews" && /^(ls|list|create)$/.test(verb)) return verb === "create" ? [first, verb, ...ported(rest)] : ofOne("previews", rest);
  if (product === "events" && second.startsWith("--") && second !== "--help") return ofOne("events", argv.slice(1));
  if (!product) return argv;
  // What docker and kubectl say of any thing there is. What ends one is told, never guessed.
  const ours = Object.hasOwn(PLAIN, verb) ? PLAIN[verb]! : undefined, has = (v: string) => commands.some((x) => !x.shortcut && x.product === product && x.verb === v);
  if (ours && !has(verb) && has(ours)) return [first, ours, ...rest];
  // Read once, as docker says it.
  if (/^(stats|metrics)$/.test(verb) && rest.includes("--no-stream")) return worded(commands, argv.filter((a) => a !== "--no-stream"));
  // Whether it may be deleted, by its own word.
  if (/^(un)?protect$/.test(verb) && bareWords(rest, 1) && commands.some((x) => x.name === `${product}.update` && x.flags.some((f) => f.field === "deleteProtection"))) return [first, "update", ...rest, `--delete-protection=${verb === "protect"}`];
  // A port of raw TCP, open to the internet: docker's `--port 5672/tcp` beside `--public`, or `--protocol tcp`.
  if (verb === "create" && !rest.some((a) => /^--doors(=|$)/.test(a))) {
    const flat = rest.slice(0, rest.indexOf("--") < 0 ? undefined : rest.indexOf("--")).flatMap((a) => (/^--[\w-]+=/.test(a) ? [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a])), tail = rest.slice(rest.indexOf("--") < 0 ? rest.length : rest.indexOf("--"));
    const of = (flag: RegExp) => flat.findIndex((a) => flag.test(a)), at = of(/^(-p|--(port|publish))$/), by = of(/^--protocol$/), open = of(/^--public$/), access = of(/^--(access|visibility)$/);
    const [, n, tcp] = /^(\d+)(\/tcp)?$/.exec(flat[at + 1] ?? "") ?? [];
    if (at >= 0 && n && (tcp || flat[by + 1] === "tcp" && by >= 0) && (open >= 0 || (access >= 0 && flat[access + 1] === "public"))) {
      const gone = new Set([at, at + 1, open, ...(by < 0 ? [] : [by, by + 1]), ...(access < 0 ? [] : [access, access + 1])]);
      return worded(commands, [first, second, ...flat.filter((_, i) => !gone.has(i)), "--doors", JSON.stringify([{ port: Number(n) }]), ...tail]);
    }
  }
  // Made with a port said twice, as docker says it, and with each package a flag names (`--pip requests flask`).
  if (verb === "create" && product !== "images") return [first, second, ...packaged(dockered(rest))];
  // docker's run of an image is one made, which stays: a run of steps names them.
  if (product === "containers" && verb === "run" && !rest.includes("--") && !rest.some((a) => /^--steps(=|$)/.test(a))) {
    const given = dockered(rest).filter((a) => !/^(-d|--detach)$/.test(a));
    const words = given.filter((a, i) => !a.startsWith("-") && (i === 0 || !given[i - 1]!.startsWith("-") || given[i - 1]!.includes("=")));
    const image = given.some((a) => /^--image(=|$)/.test(a));
    if (words.length === (image ? 0 : 1)) return [first, "create", ...(image ? given : ["--image", words[0]!, ...given.filter((a) => a !== words[0])])];
  }
  // The key a store's delete names is that key, and its store stays.
  if (product === "keyValueStores" && /^(delete|rm|remove)$/.test(verb) && rest.length === 2 && bareWords(rest, 2)) return [first, "exec", rest[0]!, "--", ...VALKEY, "del", rest[1]!];
  // Its variables, set and taken away in one line (`service env web --set A=1 --unset OLD`).
  if (verb === "env" && bareWords(rest, 1) && rest.slice(1).some((a) => /^--(set|unset)(=|$)/.test(a))) return [first, "update", rest[0]!, ...rest.slice(1).map((a) => a.replace(/^--set(?==|$)/, "--env").replace(/^--unset(?==|$)/, "--remove-env"))];
  // Steps on the page of a browser that is there (`browser run br1 --goto URL --fill "#user=ada" --click text=Sign`), and where it is.
  if (product === "browsers" && /^(url|current-?url|page-?url)$/.test(verb) && bareWords(rest, 1) && rest.length === 1) return [first, "act", rest[0]!, "--actions", '[{"type":"wait","ms":0}]'];
  if (product === "browsers" && verb === "run" && bareWords(rest, 1) && rest.length > 1 && rest.slice(1).every((a, i, all) => /^--(goto|open|fill|click|press|wait|print-url)(=|$)/.test(a) || /^--(goto|open|fill|click|press|wait)$/.test(all[i - 1] ?? ""))) {
    const said = rest.slice(1).join("\0").replace(/(--[a-z]+)\0(?!--)/g, "$1=").split("\0").filter((a) => a !== "--print-url");
    const steps = said.map((a) => {
      const [, does, value = ""] = /^--(\w+)=(.*)$/s.exec(a)!, cut = value.lastIndexOf("=");
      return does === "fill" ? { type: "type", clear: true, selector: value.slice(0, cut), text: value.slice(cut + 1) } : does === "click" ? { type: "click", selector: value } : does === "press" ? { type: "key", keys: value } : does === "wait" ? { type: "wait", ...(/^\d+$/.test(value) ? { ms: Number(value) } : { selector: value }) } : { type: "goto", url: value };
    });
    return [first, "act", rest[0]!, "--actions", JSON.stringify(steps)];
  }
  // Its lines run in one shell (`sandbox shell box --run "cd /srv" --run pwd`).
  if (/^(shell|ssh|terminal)$/.test(verb) && bareWords(rest, 1) && rest.length > 1) {
    const lines = rest.slice(1).join("\0").replaceAll("--run\0", "--run=").split("\0");
    if (lines.every((a) => a.startsWith("--run="))) return [first, "exec", rest[0]!, "--", "sh", "-c", lines.map((a) => a.slice(6)).join("\n")];
  }
  // Backups at a time, kept so many days: its history, every second of them (`postgres backup schedule main --cron "0 3 * * *" --keep-days 7`).
  if (/^(backups?|snapshots?)$/.test(verb) && rest[0] === "schedule" && product && bareWords(rest, 2))
    return [first, "update", rest[1]!, "--backups-enabled=true", ...rest.slice(2).map((a) => a.replace(/^--(cron|schedule|at)(?==|$)/, "--backup-schedule").replace(/^--(keep|keep-days|keep-for|retain|retention|retention-days|days)(?==|$)/, "--backup-retention"))];
  // Its variables, by a list's word (`service env list web`).
  if (verb === "env" && /^(list|ls|get|show)$/.test(rest[0] ?? "") && bareWords(rest, 2) && rest.slice(2).every((a) => /^--(names|names-only|keys|json)$/.test(a))) return [first, "env", rest[1]!];
  // A stored secret given by its name: beside those it gets, or as its variable (`KEY --secret KEY`, `KEY=secret:KEY`).
  const stored = (all: string[]) => all.flatMap((a, i) => { const name = /^--secret=(\w+)$/.exec(a)?.[1] ?? (all[i - 1] === "--secret" ? /^\w+$/.exec(a)?.[0] : undefined); return a === "--secret" && /^\w+$/.test(all[i + 1] ?? "") ? [] : name ? ["--secrets", JSON.stringify({ [name]: null })] : [a]; });
  if (verb === "env" && /^(set|add)$/.test(rest[0] ?? "") && rest.length > 2) {
    const its = rest.slice(2).map((a) => a.replace(/^(\w+)=secret:\1$/, "--secret=$1").replace(/^--(from-)?file(?==|$)/, "--env-file"));
    return [first, "update", rest[1]!, ...stored(its.filter((a, i) => !(/^\w+$/.test(a) && its[i + 1] === "--secret" && its[i + 2] === a))).flatMap((a) => (/^\w+=/.test(a) ? ["--env", a] : [a]))];
  }
  if (verb === "update" && commands.some((x) => x.product === product && x.verb === verb && x.flags.some((f) => f.flag === "secrets")) && rest.some((a) => /^--secret(=|$)/.test(a))) return [first, second, ...stored(rest)];
  // Its command in capitals, as Redis writes them, is no program's name (`cache exec cache1 INCR visits`).
  const redisOf = rest[1] === "--" ? [rest[0]!, ...rest.slice(2)] : rest;
  if (product === "keyValueStores" && /^(exec|run|cmd|command|cli)$/.test(verb) && bareWords(redisOf, 2) && /^[A-Z]{3,}$/.test(redisOf[1]!)) return [first, "exec", redisOf[0]!, "--", ...VALKEY, ...redisOf.slice(1)];
  // A key of a store, by Redis's own words: the store is named first, and its client run beside it.
  const asked = product === "keyValueStores" && bareWords(rest, 1) ? redis(verb, rest.slice(1)) : undefined;
  if (asked) return [first, "exec", rest[0]!, "--", ...VALKEY, ...asked];
  // A schedule's job run now (`cron run nightly`): a run of steps on a new one names them.
  if (product === "cronJobs" && verb === "run" && bareWords(rest, 1) && !rest.includes("--") && !/^\s*[[{]/.test(rest[0]!) && !rest.some((a) => /^--(steps|image)(=|$)/.test(a))) return [first, "trigger", ...rest];
  // A line of a shell that is kept: `sandbox exec dev --session work -- cd /srv`.
  // What it reads, said as text: `--stdin` alone is bytes in base64.
  const reads = /^(exec|run)$/.test(verb) ? rest.findIndex((a, i) => /^--stdin(=|$)/.test(a) && !rest.slice(0, i).includes("--")) : -1;
  if (reads > 0) {
    const [, inline] = rest[reads]!.split(/=(.*)/s), said = inline ?? rest[reads + 1] ?? "";
    if (!/^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(said)) return worded(commands, [first, second, ...rest.slice(0, reads), `--stdin-text=${said}`, ...rest.slice(reads + (inline === undefined ? 2 : 1))]);
  }
  const session = /^(exec|run)$/.test(verb) ? rest.findIndex((a, i) => /^--session(=|$)/.test(a) && !rest.slice(0, i).includes("--")) : -1;
  if (session > 0 && commands.some((x) => x.name === `${product}.runCode`)) {
    const [, inline] = rest[session]!.split(/=(.*)/s), asked = [...rest.slice(1, session), ...rest.slice(session + (inline === undefined ? 2 : 1))], cut = asked.indexOf("--");
    const line = cut < 0 ? asked.filter((a) => !a.startsWith("-")) : asked.slice(cut + 1), flags = cut < 0 ? asked.filter((a) => a.startsWith("-")) : asked.slice(0, cut);
    if (line.length) return [first, "run-code", rest[0]!, ...flags, "--context", inline ?? rest[session + 1] ?? "", "--language", "bash", "--code", line.length === 1 ? line[0]! : line.map((a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${a.replaceAll("'", `'\\''`)}'`)).join(" ")];
  }
  // The fewest and the most of it, grown as the API grows it: once those there are 70% busy.
  if (/^(scale|autoscale)$/.test(verb) && bareWords(rest, 1) && rest.some((a) => /^--(min|max)(=|$)/.test(a))) {
    const said = Object.fromEntries(rest.slice(1).join(" ").replaceAll("=", " ").split(/\s*--/).slice(1).map((f) => f.split(/\s+/) as [string, string?])) as Record<string, string | undefined>;
    const { min, max, metric, auto: _, ...cpu } = said, [full, ...more] = Object.entries(cpu);
    if (more.length || (full && (!/^(target|cpu|(target-)?cpu-(target|percent)|target-cpu(-percent)?)$/.test(full[0]) || !/^(70%?|0\.70?)$/.test(full[1] ?? ""))) || (metric !== undefined && metric !== "cpu"))
      throw new TypeError("It grows once its copies are 70% busy, and at no other share: say --min and --max alone.");
    return [first, "update", rest[0]!, ...(min === undefined ? [] : ["--copies", min]), ...(max === undefined ? [] : ["--max-copies", max])];
  }
  // A verb of ours is ours, whatever another cloud means by it (`sandboxes link ID --path FILE`).
  const own = commands.some((x) => !x.shortcut && x.product === product && x.verb === verb) && !rest.slice(1).some((a) => /^(--port(=|$)|\d{1,5}$)/.test(a));
  // A page asked for with no browser named goes in its ID's place: the API makes one for it alone.
  const page = verb === "screenshot" && !bareWords(rest, 1) ? rest.findIndex((a) => /^--url(=|$)/.test(a)) : -1;
  if (page >= 0) {
    const [, inline] = rest[page]!.split(/=(.*)/s);
    return [first, verb, inline ?? rest[page + 1] ?? "", ...rest.slice(0, page), ...rest.slice(page + (inline === undefined ? 2 : 1))];
  }
  // The page to open first, or the file here its picture goes to (`browser screenshot br https://example.com -o page.png`).
  if (verb === "screenshot" && bareWords(rest, 2)) return [first, verb, rest[0]!, /\.(png|jpe?g|pdf)$/i.test(rest[1]!) && !rest[1]!.includes("://") ? "-o" : "--url", ...rest.slice(1)];
  // Another cloud's word for what one of it does (`queue pull jobs`), before what a word is of every machine (`pull`, a file's copy).
  const [, , , path = "", always, names = []] = (bareWords(rest, 1) && carriedBy(commands, product, second)) || [];
  const machine = !own && (!path || verb === "deploy") && commands.some((x) => x.name === `${product}.update`) && commands.some((x) => x.name === `${product}.${LOGS}`);
  if (machine) {
    const [id = "", ...more] = rest, what = meaning("machine", verb);
    if (/^(shell|terminal|attach|console|bash|ssh)$/.test(verb) && id && !id.startsWith("-")) return ["ssh", ...rest];
    if (verb === "mv" && bareWords(rest, 3)) return filed(first, "mv", rest)!;
    if (verb === "watch" && id && !id.startsWith("-")) return filed(first, "watch", rest)!;
    if (/^(url|get-url)$/.test(verb) && /^\d+$/.test(more[0] ?? "")) return ["previews", "create", ...ported(rest)];
    if (verb === "git" && id === "clone" && bareWords(more, 2)) return [first, "exec", more[0]!, "--", "git", "clone", ...more.slice(2).filter((a) => a.startsWith("-") || /^--(branch|depth|origin)$/.test(more[more.indexOf(a) - 1] ?? "")), more[1]!, ...more.slice(2, 3).filter((a) => !a.startsWith("-"))];
    if (verb === "cdp-url" && product === "browsers") return [first, "get", ...rest];
    if (/^(pdf|print-to-pdf)$/.test(verb) && product === "browsers") return [first, "screenshot", ...rest, "--format", "pdf"];
    // Where it may connect out: read by its id alone, and set by what it says.
    if (verb === "network" && id && !id.startsWith("-") && !/^(get|show|set|update|allow|deny|add|remove)$/.test(id)) return [first, more.length ? "set-network" : "get-network", id, ...more.map((a) => a.replace(/^--none$/, "--no-internet"))];
    // The hosts it may reach, and no other (`sandbox egress dev1 --allow api.github.com`).
    if (verb === "egress" && more.some((a) => /^--allow(-out|-host)?(=|$)/.test(a))) return [first, "set-network", id, ...more.map((a) => a.replace(/^--allow(-out|-host)?(?==|$)/, "--allow-outbound"))];
    if (verb === "network" && /^(get|show|set|update)$/.test(id)) return [first, /^(get|show)$/.test(id) ? "get-network" : "set-network", ...more.map((a) => a.replace(/^--none$/, "--no-internet"))];
    if (verb === "count") return [first, "list", ...rest, "--count"];
    if (/^(status|state|health)$/.test(verb) && id && !id.startsWith("-")) return [first, "get", ...rest];
    if (verb === "watch" && bareWords(rest, 2)) return [first, "watch-files", ...rest.filter((a) => a !== "--recursive" && a !== "-r"), "--recursive"];
    if (/^(stats|top)$/.test(verb) && id && !id.startsWith("-")) return [first, "metrics", ...rest.filter((a) => !/^--(once|no-stream)$/.test(a))];
    // What it has cost, and a file between it and this computer.
    if (/^(usage|cost|costs)$/.test(verb) && id && !id.startsWith("-")) return ["usage", "export", "--resource-id", id, ...more];
    if (verb === "stop" && id && commands.some((x) => x.name === `${product}.pause`)) return [first, "pause", ...rest];
    if (/^(upload|push)$/.test(verb) && more.length === 2 && !more.some((a) => a.startsWith("-"))) return ["cp", more[0]!, `${id}:${more[1]}`];
    if (/^(download|pull)$/.test(verb) && /^[12]$/.test(String(more.length)) && !more.some((a) => a.startsWith("-"))) return ["cp", `${id}:${more[0]}`, more[1] ?? "."];
    // Its time limit moved later, or set from now: by the word whose unit the API reads (`1h`).
    if ((/^(extend|set-timeout)$/.test(verb) || what === "idles") && id && more.length && more.length <= 2) {
      const by = /^(?:--(?:by|seconds|duration|for|timeout)(?:=(.*))?)$/.exec(more[0]!);
      const time = by ? (by[1] ?? more[1]) : more.length === 1 ? more[0] : undefined;
      if (time && !time.startsWith("-")) return [first, "update", id, verb === "extend" ? "--extend" : what === "idles" ? "--idle-pause" : "--timeout", time];
    }
    // One label of it, beside those it has.
    if (/^(label|tag)$/.test(verb) && more.length && more.every((a) => /^[^-=][^=]*=/.test(a))) return [first, "update", id, ...more.flatMap((a) => ["--label", a])];
    if (/^(command|cmd|cli)$/.test(verb) && product === "keyValueStores" && more.length) return [first, "exec", id, "--", ...VALKEY, ...(more[0] === "--" ? more.slice(1) : more)];
    if (meaning("machine", verb) === "restart" && id) return [first, "update", id, "--restart", ...more];
    if (/^(password|credentials)$/.test(verb) && /^(rotate|reset|new|regenerate)$/.test(id ?? "") && more[0]) return [first, "update", more[0], "--make-password", ...more.slice(1)];
    if (/^(password|credentials)$/.test(verb) && bareWords(rest, 1)) return [first, "connection", ...rest];
    if (meaning("machine", verb) === "repassword" && id) return [first, "update", id, "--make-password", ...more];
    const at = meaning("ports", id);
    if (what === "open" && verb !== "port") return ["previews", "create", ...ported(rest)];
    // A port shared no more: its one link, by the port and what has it.
    if (what === "close" && bareWords(rest, 2)) return closed(rest);
    if (meaning("noun", verb) === "ports" && at === "close" && bareWords(more, 2)) return closed(more);
    if (meaning("noun", verb) === "ports") return at === "list" ? ofOne("previews", more) : at === "open" ? ["previews", "create", ...ported(more)] : more.some((a) => /^(--port(=|$)|\d+$)/.test(a)) ? ["previews", "create", ...ported(rest)] : ofOne("previews", rest);
    if (what === "events") return ofOne("events", ((given) => (given[0] && !given[0].startsWith("-") ? ["--resource-id", ...given] : given))((id === "list" ? more : rest).map((a) => a.replace(/^--(newest|oldest)(-first)?$/, "--order=$1"))));
    // Where it answers is in what it is.
    if (/^(url|get-url)$/.test(verb) && /^(webServices|sites|containers|functions)$/.test(product) && id && !id.startsWith("-") && !more.length) return [first, "get", id];
    // A volume beside those it has: `web-services volumes attach web data --path /data`.
    if (/^volumes?$/.test(verb) && /^(attach|mount|add|detach|unmount|remove)$/.test(id)) {
      const on = /^(attach|mount|add)$/.test(id), there = on && bareWords(more, 3) && more[2]!.startsWith("/");
      return [first, on ? "attach-volume" : "detach-volume", ...(there ? [...more.slice(0, 2), "--path", ...more.slice(2)] : more)];
    }
    // One that is made is waited out of its start.
    if (/^wait(-until-(running|ready))?$/.test(verb) && id && more.every((a, i) => /^(--(state|for|until)(=running)?|running)$/.test(a) && (a !== "running" || i > 0))) return [first, "get", id, "--wait", "50", "--if-state", "starting"];
    // What it runs with, or any other of its settings: said beside what it has.
    if (verb === "set" && id && !id.startsWith("-") && /^-/.test(more[0] ?? "")) return [first, "update", ...rest];
    // A folder or a file of code put up as this product.
    if (verb === "deploy" || (verb === "publish" && product === "sites")) {
      const at = rest.findIndex((a) => /\.[mc]?[jt]s$/.test(a) && existsSync(a));
      if (product === "functions" && at >= 0) return [first, "create", ...rest.slice(0, at), ...rest.slice(at + 1), `--code=${readFileSync(rest[at]!, "utf8")}`];
      // A folder of this computer's; the image of a new version (`service deploy web nginx:1.27`) is an update's.
      const image = rest.some((a) => /^--image(=|$)/.test(a)) || (path && rest.length === 2 && bareWords(rest, 2) && !folder(rest[1]!));
      if (/^(sites|webServices|containers)$/.test(product) && !image) return ["up", ...rest.filter((a, i) => !/^(--output|-o|--format)(=|$)/.test(a) && !/^(--output|-o|--format)$/.test(rest[i - 1] ?? ""))];
    }
  }
  // Its row's verb of ours, with what that is always given and the word's arguments by their fields.
  // What a page says is read once that page is open.
  const steps = (its: Record<string, unknown>) => { const { url, ...read } = its; return JSON.stringify(!["goto", "cookies"].includes(String(its["type"])) && url !== undefined ? [{ type: "goto", url }, read] : [its]); };
  if (path.startsWith(":")) {
    const [id = "", ...more] = rest, flags = more.findIndex((a) => a.startsWith("-")), said = flags < 0 ? more : more.slice(0, flags);
    // A place on the page by its text or its selector, where a mouse's word takes two numbers (`click br "text=Sign in"`).
    const asks = path === ":act" && names.join() === "x,y" && said.length === 1 && !/^\d+$/.test(said[0]!) ? ["selector"] : names.filter((n) => !n.endsWith("?") || said.length >= names.length).map((n) => n.replace("?", ""));
    const its = Object.fromEntries(said.map((a, i) => [asks[i], guessed(asks[i] ?? "", a)]));
    // What a step takes beside its place, by its fields' names (`click br --text "More information"`).
    if (path === ":act" && flags >= 0 && !more.some((a) => /^--(actions|help)(=|$)/.test(a)) && more.slice(flags).every((a, i, all) => /^--\w[\w-]*(=|$)/.test(a) || (i > 0 && all[i - 1]!.startsWith("--") && !all[i - 1]!.includes("=")))) {
      for (let i = flags; i < more.length; i++) {
        const [name = "", inline] = more[i]!.slice(2).split(/=(.*)/s), field = name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
        const next = more[i + 1];
        its[field] = inline !== undefined ? guess(inline) : next === undefined || next.startsWith("--") ? true : (i++, /^(text|name|selector|url|keys|expression)$/.test(field) ? next : guess(next));
      }
      return [first, "act", id, "--actions", steps({ ...always, ...its })];
    }
    if (path === ":act" && flags < 0 && said.length === asks.length) return [first, "act", id, "--actions", steps({ ...always, ...its })];
    if (path !== ":act" && said.length <= names.length && more.length >= names.length) return [first, path.slice(1), id, ...Object.entries({ ...always, ...its }).map(([k, v]) => `--${kebab(k)}=${String(v)}`), ...more.slice(said.length)];
  }
  // Several messages, each a word of the line.
  const flag = rest.findIndex((a) => /^--/.test(a)), sent = flag < 0 ? rest : rest.slice(0, flag), kept = rest.slice(sent.length);
  if (((path === "messages" && names[0] === "body" && sent.length > 2) || (path === "messages/batch" && sent.length > 1 && !/^\s*\[/.test(sent[1]!))) && bareWords(sent, sent.length)) return [first, "send-batch", sent[0]!, JSON.stringify(sent.slice(1).map((a) => json(a) ?? a)), ...kept];
  if (product === "images" && verb === "build") return [first, "create", ...built(rest)];
  // An image made of a sandbox: its disk, by that name.
  if (product === "images" && verb === "create" && /^[a-z]+_[0-9a-f]{32}$/.test(rest[0] ?? "")) return ["sandboxes", "snapshot", rest[0]!, ...rest.slice(1).map((a) => a.replace(/^--name(?==|$)/, "--image"))];
  const bare = rest.length > 1 && !rest.slice(0, 2).some((a) => a.startsWith("-"));
  // What a job's newest run wrote, or the one named.
  if (/^(jobs|cronJobs)$/.test(product) && /^(logs?|(last-|latest-)?output)$/.test(verb) && rest[0] && !rest[0].startsWith("-")) {
    // What the last run that failed wrote.
    const broke = rest.findIndex((a, i) => /^--((last|latest)-)?failed$/.test(a) || (/^--(status|state)$/.test(a) && rest[i + 1] === "failed") || /^--(status|state)=failed$/.test(a));
    if (broke > 0) return ["cron-jobs", "logs", rest[0], "latest-failed", ...rest.slice(1).filter((a) => !/^--((last|latest)(-failed)?|failed|(status|state)(=failed)?)$|^failed$/.test(a))];
    if (product === "cronJobs" && verb === "logs" && !rest.some((a) => /^--(latest|last)$/.test(a))) return argv;
    return ["cron-jobs", "logs", ...rest.filter((a) => !/^--(latest|last)$/.test(a))];
  }
  if (/^(jobs|cronJobs)$/.test(product) && verb === "runs" && rest.some((a) => /^--(latest|last)$/.test(a)))
    return ["cron-jobs", ...(rest.some((a) => /^--(logs?|output)$/.test(a)) ? ["logs"] : ["list-runs", "--limit", "1"]), ...rest.filter((a) => !/^--(latest|last|logs?|output)$/.test(a))];
  if (/^(jobs|cronJobs)$/.test(product) && verb === "runs") return ["cron-jobs", "list-runs", ...rest.slice(/^(list|ls)$/.test(rest[0] ?? "") ? 1 : 0)];
  if (/^(backups?|snapshots?)$/.test(verb) && /^(list|ls)$/.test(rest[0] ?? "") && bareWords(rest, 2)) return ["snapshots", "list", "--sandbox", ...rest.slice(1)];
  if (/^backups?$/.test(verb) && rest[0] === "create") return [first, "snapshot", ...rest.slice(1)];
  // What listens on a port of it, by the port.
  const by = verb === "kill" ? rest.findIndex((a) => /^--port(=|$)/.test(a)) : -1;
  if (by > 0 && bareWords(rest, 1)) return [first, "stopPort", rest[0]!, rest[by]!.split("=")[1] ?? rest[by + 1] ?? ""];
  // A process of it, named after it: a machine alone is deleted by that word, and is told so.
  if (verb === "kill" && bare) return [first, "signal-process", ...rest];
  // A copy of it, by its name.
  if (verb === "fork" && bare && rest.length === 2) return [first, "fork", rest[0]!, "--name", rest[1]!];
  // What it is called; `rename` with two paths is a file's.
  if (verb === "scale" && bare && rest.length === 2 && /^\d+$/.test(rest[1]!)) return [first, "update", rest[0]!, "--copies", rest[1]!];
  if (verb === "rename" && bare && !rest[1]!.includes("/")) return [first, "update", rest[0]!, "--name", ...rest.slice(1)];
  // What it does and to what, in one word (`sandbox rm-file box /tmp/a`).
  const [, does = "", noun = ""] = /^([a-z]+)-([a-z]+)$/.exec(verb) ?? [];
  if (/^(files|processes|ports)$/.test(meaning("noun", noun) ?? "") && meaning(meaning("noun", noun)!, does) && !commands.some((x) => x.product === product && x.verb === verb)) return worded(commands, [first, meaning("noun", noun)!, does, ...rest]);
  return argv;
}

/** What `word` asks of one of `product` ([`CARRIED`]), where no verb of ours is that word. */
function carriedBy(commands: Command[], product: string, word = ""): (typeof CARRIED)[number] | undefined {
  if (commands.some((x) => !x.shortcut && x.product === product && x.verb === kebab(word))) return undefined;
  return CARRIED.find(([at, words]) => at.includes(kebab(product)) && words.includes(word.replace(/[-_]/g, "").toLowerCase()));
}

/** docker's own words of a build: its tag is the image's name, the folder at its end its context, and `-f` that folder's
 * Dockerfile, the text of one with no folder. */
function built(rest: string[]): string[] {
  const out: string[] = [];
  let [file, at]: (string | undefined)[] = [];
  for (let i = 0; i < rest.length; i++) {
    const [name, inline] = rest[i]!.split(/=(.*)/s, 2) as [string, string | undefined];
    if (/^(-t|--tag)$/.test(name)) out.push("--name", (inline ?? rest[++i] ?? "").replace(/:latest$/, ""));
    else if (/^(-f|--file)$/.test(name)) file = inline ?? rest[++i];
    else if (at === undefined && (i === 0 || i === rest.length - 1) && !name.startsWith("-") && rest[i - 1] !== "--context" && folder(rest[i]!)) at = rest[i];
    else out.push(rest[i]!);
  }
  if (at !== undefined) out.push("--context", at);
  if (file !== undefined) out.push(...(at !== undefined ? ["--dockerfile-path", relative(at, file)] : [`--dockerfile=${readFileSync(file === "-" ? 0 : file, "utf8")}`]));
  return out;
}

const EACH = "deleteAll";

/** A document database's collection asked by its shell's words (`db find docs1 users '{"name": "Ada"}'`, `db query docs1 'db.users.findOne({name: "Ada"})'`). */
function ofShell([first = "", verb = "", id = "", ...rest]: string[]): { c: Command; rest: string[] } | undefined {
  if (!/^(db|databases?|mongo|mongodb|docdb|docs?|documents?|document-?databases?)$/i.test(first) || !id || id.startsWith("-")) return undefined;
  const line = /^(query|run|exec|eval|command|shell)$/.test(verb) ? /^\s*db\.(?:getCollection\(["'](.+?)["']\)|([\w-]+))\.(\w+)\(([\s\S]*)\)\s*;?\s*$/.exec(rest.filter((a) => a !== "--")[0] ?? "") : null;
  // The shell's own way of writing JSON: names bare, text in single quotes.
  const read = (text: string): unknown => { try { return JSON.parse(text); } catch { return JSON.parse(text.replace(/'([^'"]*)'/g, '"$1"').replace(/([{,]\s*)([\w$]+)\s*:/g, '$1"$2":')); } };
  const word = (line?.[3] ?? verb).replace(/-/g, "").toLowerCase();
  if (!/^(find|findone|insert|insertone|insertmany|updateone|updatemany|replaceone|deleteone|deletemany|count|countdocuments|aggregate|distinct|findoneandupdate|findoneanddelete|findoneandreplace|collections)$/.test(word)) return undefined;
  const flags = Object.entries({ filter: "json", update: "json", document: "json", documents: "json", pipeline: "json", projection: "json", sort: "json", key: "string", limit: "integer", skip: "integer", upsert: "boolean", database: "string" }).map(([field, type]): Flag => ({ flag: field, field, type, list: false, required: false, doc: "" }));
  const at = (path: string, method = "POST"): Route => ({ method, path: `/v2/databases/{id}/collections${path}`, params: path ? ["id", "collection"] : ["id"], query: [], body: method === "GET" ? "none" : "json", raw: false, idempotent: /^(find|findone|count|countdocuments|distinct|collections)$/.test(word), runs: null });
  const c = (path: string, args: string[], method?: string): Command => ({ name: `documentDatabases.${verb}`, product: "documentDatabases", verb, doc: "A command of its shell's.", args, flags, stdin: false, at: at(path, method) });
  if (word === "collections") return { c: c("", ["id"], "GET"), rest: [id, ...rest] };
  const names = /^insert/.test(word) ? ["document"] : word === "aggregate" ? ["pipeline"] : word === "distinct" ? ["key", "filter"] : /^(update|replace|findoneand)/.test(word) ? ["filter", "update"] : ["filter", "projection"];
  let given: unknown[], collection: string, more: string[] = [];
  try {
    if (line) [collection, given] = [line[1] ?? line[2]!, read(`[${line[4]}]`) as unknown[]];
    else {
      const end = rest.findIndex((a) => a.startsWith("--")), said = end < 0 ? rest : rest.slice(0, end);
      more = end < 0 ? [] : rest.slice(end);
      if (!said[0]) throw new Error(`${first} ${verb} ID COLLECTION '{"name": "Ada"}'`);
      [collection, given] = [said[0], said.slice(1).map((a, i) => (names[i] === "key" ? a : read(a)))];
    }
  } catch (e) {
    throw new Error(`${first} ${verb}: ${e instanceof SyntaxError ? "what it takes is JSON" : "it takes"} (${first} find ${id} users '{"name": "Ada"}'): ${(e as Error).message}`);
  }
  return { c: c(`/{collection}/${word}`, ["id", "collection"]), rest: [id, collection, ...given.slice(0, names.length).map((v, i) => `--${names[i] === "document" && Array.isArray(v) ? "documents" : names[i]}=${typeof v === "string" ? v : JSON.stringify(v)}`), ...more] };
}

/** The API's command argv names (a shortcut by its name, a verb by its product and verb), and what follows it; an
 * argv that names none is refused, with the verbs its product has. */
export function find(commands: Command[], argv: string[]): { c: Command; rest: string[] } {
  // What runs in one (`ps box`).
  if (argv[0] === "ps" && argv.length === 2 && !argv[1]!.startsWith("-")) argv = ["sandboxes", "list-processes", argv[1]!];
  if (argv[0] === "ps" && bareWords(argv.slice(1), 2)) argv = ["process", "get", ...argv.slice(1)];
  // Everything that runs, whatever product each is of: `ps`, `ps -a`, `resources list`, `list --status running`.
  const all = argv[0] === "ps" ? argv.slice(1) : /^resources?$/.test(argv[0] ?? "") && /^(list|ls)$/.test(argv[1] ?? "list") ? argv.slice(2) : argv[0] === "list" && (argv[1] ?? "-").startsWith("-") ? argv.slice(1) : undefined;
  const lists = commands.find((x) => x.name === "sandboxes.list");
  if (all && lists) {
    const rest = all.filter((a) => !/^(-a|--all)$/.test(a)), whole = argv[0] !== "ps" || rest.length < all.length || rest.some((a) => /^--(state|status)(=|$)/.test(a));
    return { c: { ...lists, product: "resources", at: { path: "/v2/resources" } }, rest: whole ? rest : ["--state", "running", ...rest] };
  }
  // What one project runs (`project resources staging`, `project ls staging`).
  if (lists && /^projects?$/.test(argv[0] ?? "") && /^(resources?|items|ls)$/.test(argv[1] ?? "") && argv[2] !== undefined && !argv[2].startsWith("-")) return { c: { ...lists, product: "resources", args: ["id"], at: { path: "/v2/projects/{id}/resources", params: ["id"] } }, rest: argv.slice(2) };
  if (argv[0] === "ls") argv = ["sandboxes", ...argv];
  const shell = ofShell(argv);
  if (shell) return shell;
  argv = worded(commands, argv);
  const [first, second] = argv;
  const product = first === undefined ? undefined : productOf(commands, first);
  // A domain of a service, added at the service's own path, which moves no name that serves another.
  const domain = /^domains?$/.test(second ?? "") && /^(add|create)$/.test(argv[2] ?? "") && commands.some((x) => x.name === `${product}.${LOGS}`) ? commands.find((x) => x.name === "domains.create") : undefined;
  if (domain) return { c: { ...domain, args: ["id"], bare: "hostname", flags: domain.flags.filter((f) => f.field !== "sandboxId"), at: { path: `/v2/${kebab(product!)}/{id}/domains`, params: ["id"] } }, rest: argv.slice(3) };
  const is = (x: Command) => !x.shortcut && x.product === product;
  // A volume's files, by a machine's own calls of them.
  const file = product === "volumes" ? commands.find((x) => !x.shortcut && x.product === "sandboxes" && x.verb === second && (/^(read|write|list-files|mkdir|stat)$/.test(x.verb) || (x.verb === "rename" && argv.includes("--from")) || (x.verb === "remove" && argv.length === 4 && argv[3]!.startsWith("/")))) : undefined;
  if (file) return { c: { ...file, volume: true }, rest: argv.slice(2) };
  // A word one of a product is asked at a path of its own (`queue push jobs hi`, `kv get cache user`).
  const carried = product && carriedBy(commands, product, second);
  if (carried && !carried[3].startsWith(":")) {
    const [, , method, path, , asks] = carried, at = kebab(product), names = asks.map((n) => n.replace(/\?.*$/, ""));
    const params = ["id", ...names.filter((n) => path.includes(`{${n}}`))], given = names.filter((n) => !params.includes(n));
    const flags: Flag[] = given.map((field) => ({ flag: kebab(field), field, type: field === "limit" ? "integer" : field === "messages" ? "json" : "string", list: field === "messages", required: false, doc: "" }));
    // What a user that only reads is given beside its name.
    if (path === "users") flags.push(...["password", "database", "access", "role"].map((field): Flag => ({ flag: field, field, type: "string", list: false, required: false, doc: "" })), { flag: "read-only", field: "readOnly", type: "boolean", list: false, required: false, doc: "" });
    const route: Route = { method, path: `/v2/${at}/{id}/${path}`, params, query: method === "GET" ? given : [], body: method === "GET" ? "none" : "json", raw: false, idempotent: true, runs: null };
    return { c: { name: `${product}.${second}`, product: product!, verb: second!, doc: `${method} ${route.path}`, args: params, flags, stdin: false, ...(given[0] ? { bare: given[0] } : {}), at: route }, rest: argv.slice(2) };
  }
  // A function's own answer to the JSON it is sent (`function invoke hello --data '{"name": "Ada"}'`).
  if (product === "functions" && meaning("machine", second ?? "") === "invoke") {
    const at: Route = { method: "POST", path: "/v2/functions/{id}/invoke", params: ["id"], query: [], body: "json", whole: "data", raw: true, idempotent: false, runs: null };
    const flag = (name: string): Flag => ({ flag: name, field: "data", type: "json", list: false, required: false, doc: "The JSON it is sent" });
    return { c: { name: "functions.invoke", product, verb: "invoke", doc: "Sends a function JSON and prints its answer.", args: ["id"], flags: [flag("data")], stdin: false, bare: "data", at }, rest: argv.slice(2).map((a) => a.replace(/^(--(payload|body|json|input)|-d)(?==|$)/, "--data")) };
  }
  // Those that carry a label, each by its own delete.
  if (product && /^(delete|rm|remove|destroy)$/.test(second ?? "") && argv.slice(2).some((a) => /^(--labels?(=|$)|-l$)/.test(a)) && commands.some((x) => x.name === `${product}.exec`)) {
    const label: Flag = { flag: "label", field: "label", type: "string", list: true, required: true, doc: "KEY=VALUE, whole: each it names is deleted for good" };
    return { c: { name: `${product}.${EACH}`, product, verb: EACH, doc: "Deletes every one that carries the label.", args: [], flags: [label], stdin: false }, rest: argv.slice(2).map((a) => a.replace(/^(--labels|-l)(?==|$)/, "--label")) };
  }
  const brief = commands.find((x) => x.shortcut && x.name === first);
  const [c, words] = brief ? [brief, 0] : ((product && verbOf(commands, product, second, argv[2])) || [undefined, 0]);
  // A command to run on one new and gone after (`job run --image python:3.12 -- python a.py`) is the shortcut's.
  const its = c && !c.shortcut && c.verb === "run" && argv[3] === "--" && !argv[2]!.startsWith("-") ? commands.find((x) => x.name === `${product}.exec`) : undefined;
  // In one that is there, named before it (`sandbox run box -- npm test`).
  if (its) return { c: its, rest: argv.slice(2) };
  const run = c && !c.shortcut && c.verb === "run" && !c.flags.some((f) => f.command) && argv.includes("--") ? commands.find((x) => x.shortcut && x.name === "run") : undefined;
  if (run) return { c: run, rest: argv.slice(2) };
  // A word that is no product's own name is a sandbox's verb (`runtime exec dev -- npm test`), but for one that deletes:
  // what it names may be another product's.
  const verb = c || !first || kebab(product ?? "") === kebab(first) ? undefined : commands.find((x) => x.product === "sandboxes" && x.verb === kebab(first));
  if (verb && !verb.deletes) return { c: verb, rest: argv.slice(1) };
  // A product that is one thing, no ID of it to name, says it when named alone (`runtime usage`, `billing usage`).
  const own = !c && product !== undefined ? commands.find((x) => is(x) && x.verb === "get" && !x.args.length) : undefined;
  const again = second !== undefined && !second.startsWith("-") && productOf(commands, second) === product;
  if (own && (again || second === undefined || (second.startsWith("--") && second !== "--help"))) return { c: own, rest: argv.slice(again ? 2 : 1) };
  if (!c) {
    // One of a product, and no verb of it after: another cloud's word first (docker's `build -t a .`).
    const said = product === undefined || (kebab(product) !== kebab(first!) && ELSEWHERE.some(([its]) => its === first)) ? undefined : verbs(commands, kebab(product));
    const near = first && (commands.find((x) => kebab(x.product).startsWith(kebab(first)))?.product ?? (verb ? `sandboxes ${first}` : undefined));
    // A verb of its product; with no such product, a command, a product, or the sandboxes' verb.
    const theirs = said && Object.hasOwn(OWN, second ?? "") ? `; did you mean runtime ${second}` : said ? elsewhere(second ?? "", (o) => commands.find((x) => is(x) && x.verb === kebab(o))?.verb)
      : elsewhere(first ?? "", (o) => (o === "up" ? "runtime up" : commands.some((x) => x.product === o) ? kebab(o) : commands.some((x) => x.name === `sandboxes.${o}`) ? `sandboxes ${kebab(o)}` : undefined));
    const typed = theirs ? undefined : said ? mistyped(second ?? "", commands.filter(is).map((x) => x.verb))
      : near ? undefined : mistyped(first ?? "", [...Object.keys(OWN), "--version", ...commands.flatMap((x) => (x.shortcut ? [x.name] : [kebab(x.product), single(x.product)]))]);
    const told = theirs ?? (typed ? `; did you mean ${typed}` : undefined);
    throw new Error(said ? `runtime ${kebab(product!)} ${second ? `has no verb ${second}${told ?? ""}` : "needs a verb"}.\n\n${said}` : `runtime: no command ${first}${told ?? (near ? `; did you mean ${near}` : "")}. runtime --help lists them.`);
  }
  return { c, rest: argv.slice(1 + words) };
}

/** `db query shop ...`: a database by its name alone is whichever has it, so its product's own word takes the group's place: `mysql ...`. What makes one, lists
 * them or says its engine is read by its words. */
async function engined(baseUrl: string, commands: Command[], argv: string[]): Promise<string[]> {
  const flag = argv.findIndex((a) => a.startsWith("-")), [first = "", verb = "", ...names] = argv.slice(0, flag < 0 ? undefined : flag);
  if (!/^(db|databases?)$/.test(first) || !verb || ofShell(argv) || /^(create|new|list|ls|help|psql)$/.test(verb) || productOf(commands, verb) || argv.some((a) => /^--(engine|type|help)(=|$)/.test(a))) return argv;
  const name = /^(backups?|snapshots?|connections?|tables?|branch|branches|passwords?|credentials)$/.test(verb) && names.length > 1 ? names[1] : names[0];
  if (name === undefined) return argv;
  const it = obj(await new Transport({ baseUrl }).request("GET", `/v2/databases/${encodeURIComponent(name)}`));
  const of = productOf(commands, str(it["object"]) ?? "");
  return of ? [kebab(of), ...argv.slice(1)] : argv;
}

/** A call may take its time, a create or a query: only where the API answers nothing else either is it said, once. */
let quietly: Promise<unknown> | undefined;
const toldQuiet = (baseUrl: string, ms: number) => (quietly ??= import("../generated/kept.js").then(({ byProxy }) => byProxy(`${baseUrl}/health`, { signal: AbortSignal.timeout(4_000) })).then(
  () => void (quietly = undefined),
  () => void process.stderr.write(`Runtime's API has not answered for ${Math.round((ms + 4_000) / 1000)} s. Its state now: https://status.withruntime.com. Still trying.\n`),
));

export async function main(argv: string[]): Promise<number> {
  if (argv[0] === "help" && argv.length > 1) return main([...argv.slice(1).filter((a) => a !== "--help"), "--help"]);
  const [baseUrl, first] = [apiUrl(), argv[0]];
  cardWait.for = (message) => waitsForCard(message, baseUrl);
  quiet.told = (ms) => void toldQuiet(baseUrl, ms);
  // A port here of one inside, by kubectl's word, or after what it is of (`db tunnel db1 5433:5432`).
  const TUNNEL = /^(tunnel|port-?forward|forward(-port)?)$/;
  if (TUNNEL.test(argv[0] ?? "") && argv[0] !== "tunnel") return main(["tunnel", ...argv.slice(1)]);
  if (TUNNEL.test(argv[1] ?? "") && argv[0] !== "help" && /^[a-z-]+$/.test(argv[0]!) && !Object.hasOwn(own, argv[0]!)) return main(["tunnel", ...argv.slice(2)]);
  const mine = Object.hasOwn(own, argv[0] ?? "") ? own[argv[0]!] : undefined;
  // An own command's `--help` tells of it, and begins nothing: no login that waits for someone, no shell, no folder sent.
  // Its flags end at `--`, and ssh's at its id: what follows is the command's (`ssh dev df -h`).
  const asked = (words: string[]) => words.slice(0, words.includes("--") ? words.indexOf("--") : undefined).some((a) => a === "--help" || a === "-h");
  const asks = Object.hasOwn(OWN, first ?? "") && asked(first === "ssh" ? argv.slice(1, 2) : argv.slice(1));
  if (mine && !asks) return Promise.resolve(mine(baseUrl, argv.slice(1))).catch(failed);
  const doc = document();
  const commands = commandsOf(doc);
  // `sandbox cp a ID:/b` is this file's own; `volume cp a data:/b` is a file of a volume's.
  const kept = productOf(commands, first ?? "") === "volumes" ? copied(argv.slice(1)) : undefined;
  if (kept) return keyed(baseUrl, () => cp(new Transport({ baseUrl }), routesOf(doc), kept, "volume"));
  if (argv[1] === "cp" && productOf(commands, first ?? "")) return main(argv.slice(1));
  const field = asked(argv) ? undefined : forField(commands, argv);
  if (field) return keyed(baseUrl, () => fielded(baseUrl, field));
  const [heard, most] = heardFor(argv);
  if (most !== undefined) [argv] = [heard, setTimeout(() => process.exit(0), most).unref()];
  try {
    argv = await engined(baseUrl, commands, argv);
    if (!ofShell(argv)) argv = worded(commands, argv);
  } catch (e) {
    return failed(e);
  }
  // One of this file's own, by another word.
  if (!mine && Object.hasOwn(own, argv[0] ?? "")) return main(argv);
  if (asks) {
    process.stdout.write(`${ownHelp(first!, commands)}\n`);
    return 0;
  }
  if (!first || first === "--help" || first === "-h" || first === "help") {
    process.stdout.write(`${usage(commands, productsOf(doc))}\n`);
    return first ? 0 : 2;
  }
  const product = productOf(commands, first);
  // A product that is one thing, read by one call of nothing (`usage`, `me`), is that call.
  const alone = product && (!argv[1] || (argv[1].startsWith("--") && argv[1] !== "--help")) ? commands.find((c) => c.name === `${product}.get` && !c.args.length) : undefined;
  if (alone) argv = [first, "get", ...argv.slice(1)];
  const its = product && (!argv[1] || argv[1] === "--help" || argv[1] === "-h") ? verbs(commands, kebab(product)) : undefined;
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
  if (c.at) routes[c.name] = { ...routes[c.name]!, ...c.at };
  if (c.volume) routes[c.name] = { ...routes[c.name]!, path: routes[c.name]!.path.replace("/v2/sandboxes/", "/v2/volumes/") };
  let args: Record<string, unknown>;
  let here: Here = {};
  try {
    args = parse(c, line.argv, commands);
    for (const f of line.given) process.stderr.write(`runtime: ${f} went to the command: runtime's own flags go before it.\n`);
    here = (args[GIVEN] as Here | undefined) ?? {};
    delete args[GIVEN];
    if (attaches(c) && !here.input && args["stdin"] === undefined && piped()) process.stderr.write("runtime: the input piped to this is not sent to the command: -i sends it.\n");
    if (here.tty && !process.stdin.isTTY) process.stderr.write("runtime: there is no terminal here, so the command is given none (-t).\n");
    if (c.name.endsWith(".writeProcess") && args["data"] === undefined && args["eof"] === undefined && piped()) args["data"] = readFileSync(0).toString("base64");
    readSecret(c, args, () => (process.stdin.isTTY ? undefined : readFileSync(0, "utf8")));
  } catch (e) {
    return failed(e);
  }
  // A folder of this computer's as an image's context is sent once its build waits for it.
  const context = args["context"];
  const ours = c.name === "images.create" && typeof context === "string" && context !== "upload" && folder(context) ? context : undefined;
  const does = () => keyed(baseUrl, async () => {
    const t = new Transport({ baseUrl });
    if (ours) {
      const sent = (await import("./up.js")).privateOf(ours);
      if (sent.length) process.stderr.write(`Sent with ${ours}: ${sent.join(", ")}. The image holds each that its Dockerfile copies and its .dockerignore does not name.\n`);
      return sized(tarOf(ours), async (data) => {
        const { uploadTo, ...image } = (await called(t, routes, c.name, { ...args, context: "upload" })) as Thing;
        await t.request("PUT", String(uploadTo), { data, idempotent: true }).catch(async (e: Error) => {
          const gone = await t.request("DELETE", `/v2/images/${String(image["id"])}`, { options: NO_UNDO, idempotent: true }).then(() => true, () => false);
          process.stderr.write(gone ? "Its folder could not be sent, so no image was made.\n" : `${String(image["id"])} was made, but its folder could not be sent, so it will fail.\n`);
          throw e;
        });
        return print(image);
      });
    }
    if (here.labels) {
      // Ours of its maker and its key stay its own: an update never takes them.
      const now = (await called(t, routes, `${c.product}.get`, { id: args["id"] })) as { labels?: Record<string, unknown> };
      const own = Object.entries(now.labels ?? {}).filter(([k]) => !k.startsWith("runtime."));
      args["labels"] = { ...Object.fromEntries(own), ...(args["labels"] as object | undefined), ...here.labels };
    }
    if (here.exists) {
      const is = await called(t, routes, c.name, args).then(() => true, (e: { status?: number }) => {
        if (e.status !== 404) throw e;
        return false;
      });
      return process.stdout.write(`${is}\n`), 0;
    }
    if (here.each || (here.gone && c.args.length === 1)) {
      let code = 0;
      for (const one of [args[c.args[0]!], ...(here.each ?? [])]) {
        try {
          print(await called(t, routes, c.name, { [c.args[0]!]: one }));
        } catch (e) {
          if ((e as { status?: unknown }).status === 401) throw e;
          if (here.gone && (e as { status?: unknown }).status === 404) continue;
          process.stderr.write(`${String(one)}: `);
          code = failed(e, c);
        }
      }
      return code;
    }
    if (c.verb === EACH) {
      const all = await endEach(t, kebab(c.product), args["label"]);
      print(all);
      return all.items.some((one) => one.error) ? 1 : 0;
    }
    if (isLogs(c)) return logs(t, routes[c.name]!, args).then(() => 0);
    if (here.count || (here.ids && c.verb !== "create")) {
      let n = 0;
      for (let cursor: unknown = args["cursor"]; ; ) {
        const page = (await called(t, routes, c.name, { ...args, ...(cursor ? { cursor } : {}) })) as { items?: Thing[]; next?: string };
        n += page.items?.length ?? 0;
        if (here.ids) process.stdout.write((page.items ?? []).map((x) => `${String(x["id"] ?? x["name"])}\n`).join(""));
        cursor = page.next;
        if (!cursor || (here.ids && args["limit"] !== undefined)) break;
      }
      if (here.count) process.stdout.write(`${n}\n`);
      return 0;
    }
    if (here.table) {
      const answer = (await called(t, routes, c.name, args)) as Thing;
      process.stdout.write(table(answer));
      if (answer["next"]) process.stderr.write(`More follow: --cursor ${String(answer["next"])}\n`);
      return 0;
    }
    if (here.ids) {
      const made = [await called(t, routes, c.name, args)].flat() as Thing[];
      process.stdout.write(made.map((one) => `${String(one["id"])}\n`).join(""));
      return 0;
    }
    if (here.waits) await t.request("POST", `/v2/sandboxes/${encodeURIComponent(String(args["id"]))}/ports/${Number(args["port"])}/wait`, { idempotent: true, runs: true }).catch((e: { status?: number }) => {
      if (e.status !== 404) throw e;
    });
    if (/\.(read|downloadFolder|dump)$/.test(c.name) && !c.shortcut && !here.field) {
      const bytes = chunks(() => callRoute(t, routes[c.name]!, args, undefined, true) as Promise<Live>);
      if (here.out) await saved(here.out, bytes);
      else for await (const part of bytes) if (!process.stdout.write(part)) await once(process.stdout, "drain");
      return 0;
    }
    const answer = await follow(() => (c.shortcut ? shortcut(t, routes, c, args, here) : called(t, routes, c.name, args, { ...here, stops: true })), baseUrl);
    // Made larger than asked, to hold the disk or the memory asked with it: said, as it is billed.
    const { vcpu, memoryGB } = (answer ?? {}) as { vcpu?: number; memoryGB?: number };
    if (c.name.endsWith(".create") && (Number(args["vcpu"]) < vcpu! || Number(args["memoryGB"]) < memoryGB!)) {
      process.stderr.write(`runtime: made with ${vcpu} vCPU and ${memoryGB} GB of memory, more than asked: the rest of what was asked needs it.\n`);
    }
    if (here.out && answer instanceof Uint8Array) {
      writeFileSync(here.out, answer);
      return 0;
    }
    if (here.field && answer && typeof answer === "object") {
      const said = [(answer as { items?: Thing[] }).items ?? answer].flat().map((it) => {
        const own = Object.entries(it as Thing), named = (f: string) => own.find(([k]) => kebab(k) === kebab(f) || kebab(k) === `${kebab(f)}-gb`);
        const at = here.field!.split(",").map((f) => named(f) ?? (own.length === 1 && typeof own[0]![1] !== "object" ? own[0] : undefined));
        return at.every((v) => v) ? at.map((v) => (typeof v![1] === "object" ? JSON.stringify(v![1]) : String(v![1]))).join("\t") : undefined;
      });
      if (said.every((v) => v !== undefined)) return process.stdout.write(said.map((v) => `${v}\n`).join("")), 0;
      process.stderr.write(`runtime: it answers no ${here.field}; this is all it answers.\n`);
    }
    const page = answer as { items?: unknown[]; next?: string } | undefined;
    if (here.plain && Array.isArray(page?.items)) {
      if (page.next) process.stderr.write(`More follow: --cursor ${page.next}\n`);
      return print([...page.items]);
    }
    return print(answer);
  }, c);
  if (!c.stdin || args["data"] !== undefined) return does();
  const whole = async (data: Uint8Array | Blob) => ((args["data"] = data), does());
  const sends = async () => (here.from && here.from !== "-" && statSync(here.from).size > 0 && statSync(here.from).isFile() ? whole(await openAsBlob(here.from)) : sized(here.from && here.from !== "-" ? createReadStream(here.from) : process.stdin, whole));
  return sends().catch((e) => failed(e, c));
}

/** Runs `command`, which calls the API: refused for having no key on this computer, it logs in as `runtime login` does
 * and begins again. Each client reads the saved key itself ([`savedKey`]): it is never in this process's environment, which every program it starts is given. */
async function keyed(baseUrl: string, command: () => Promise<number>, c?: Command): Promise<number> {
  const held = Boolean(process.env["RUNTIME_API_KEY"] || savedKey(baseUrl));
  try {
    return await command();
  } catch (e) {
    if (held || (e as { status?: unknown }).status !== 401) return failed(e, c);
  }
  const code = await login(baseUrl, { again: "the same command again: it goes on from there" });
  if (code !== 0) return code;
  if (!savedKey(baseUrl)) return 1;
  return command().catch((e) => failed(e, c));
}

/** The API's words `said`, each field they give with its value (`hosts: ["api.example.com"]`, `visible: true`) as `c`'s flag
 * of it, ready to type (`--hosts api.example.com`, `--visible`). */
export function flagged(c: Command, said: string): string {
  return said?.replace(/`?\b([a-z]\w*): (true|-?\d+(?:\.\d+)?|"[^"]*"|\["[^"]*"\])(?![\w"])`?/g, (all, field: string, raw: string) => {
    const f = c.flags.find((x) => x.field === field && !x.secret);
    let v: unknown = f && JSON.parse(raw);
    return f ? `--${f.flag}${v === true ? "" : ` ${typeof (v = Array.isArray(v) ? v[0] : v) === "string" && /[^\w./:@-]/.test(v) ? JSON.stringify(v) : String(v)}`}` : all;
  });
}

/** A command that threw: why and what cures it, on standard error, and its exit code. */
function failed(e: unknown, c?: Command): number {
  const err = { ...(e as { code?: string; requestId?: string; hint?: string }), message: (e as Error).message };
  if (c) [err.message, err.hint] = [flagged(c, err.message), err.hint && flagged(c, err.hint)];
  process.stderr.write(`runtime: ${err.code ? `${err.code}: ` : ""}${err.message ?? String(e)}${err.requestId ? ` (${err.requestId})` : ""}\n${err.hint ? `${err.hint}\n` : ""}${err.code === "card_required" ? "Once it is added, run the same command again.\n" : ""}`);
  return 1;
}
