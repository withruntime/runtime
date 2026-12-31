/* `runtime up [folder, Git address or app]`: a folder run by the product of its kind (`oneup`, project.ts): a Compose file or a Dockerfile by
   Docker's own Compose on a container of its own, an app by a web service, static files or a build's by a site. Public
   calls alone: the machine found by its name or made, the folder sent, its build run there, its address printed. Run
   again it is the deploy: Compose replaces what changed alone, a web service begins the new version beside the old. */

import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, posix, relative, sep } from "node:path";
import { byProxy } from "../generated/kept.js";
import { NO_UNDO, Transport, apiUrl, callRoute, routesOf, tarOf } from "../generated/runtime.js";
import { called, parse } from "./cli.js";
import { MACHINES, copied, copyOf } from "./copies.js";
import { handed } from "./hand.js";
import { KEPT } from "./kept.js";
import { BARE, FROM_SQL, MAKE_TABLES, TABLELESS, asSql, tablesOf, whereIn } from "./tables.js";
import { IN_PAGE, PLACEHOLDER, choiceOf, holdsSettings, hostsOf, keptPlain, keysIn, labelOf, plainIn, withKeys, without } from "./keys.js";
import { keyFile, savedKey } from "./login.js";
import { holdsSources, nearer } from "./mirrors.js";
import { AUDIT, PNPM, saysAudit, type Setting, withSettings } from "./images.js";
import { asSent, isSetup, textOf } from "./texts.js";
import { FOR_CPUS, leavesOpen } from "./torch.js";
import { type Mend, builtWith, endsForGood, mended, mendsOf, RELAY, RELAYED } from "./mends.js";
import { configOf, drawnOf, envOf, exampleOf, foldersOf, gpusOf, heldAt, insistsOf, needsOf, originAt, pairs, plainOf, ownOf, schemaOf, sealsOf, SHOWN, DOTENVS, unbuiltOf } from "./needs.js";
import { joinedOf, waysThere } from "./hosts.js";
import { portedAt, firstOf, BUILT, DJANGO, ELSEWHERE, profileOf, projectOf, sharesOf, storedOf, waysOf, workersOf, WRANGLER, type Project, type Way, SETTINGS_FILES } from "./project.js";
import { ALONE, BESIDE, BESIDES, RETIRED, RULES, SHOWN as SHOWS, TOLD } from "./rules.js";
import { commandsOf, document } from "./table.js";
import { PAGE, PAGE_AT, toppedOf, wholeOf } from "./whole.js";

type Thing = Record<string, unknown>;

/** The container's label saying which folder it runs, so another folder of the same name never takes it. */
const FOLDER = "compose.folder";
/** And which product runs it, since a name is one machine's whatever its product; one with none is a container. */
const PRODUCT = "compose.product";
/** On a web service or a site that never served: when its last `up` failed, and which programs listened at its port then, the sample it is born with or
 * none. Off once it serves. The file that `up` ended by asking for may make its folder another product, which then takes its place: within the hour, and
 * while no other program came to listen there, so nobody ever met what is deleted. Without it the next `up` refuses the very Dockerfile it asked for. */
const UNSERVED = "compose.unserved";
/** The label that keeps how `up` mended what a machine runs (mends.ts), by each mend's key; and that of one that has not come online yet. */
const [MENDS, UNMET] = ["compose.mends", "compose.unmet"];
/** The label that keeps which keys of known vendors a machine holds itself and which it has a placeholder of (keys.ts); one made before there was a choice has none. */
const KEYS = "compose.keys";
const LISTENS = "ss -Hltnp 'sport = :8080' | sed -E 's/.*pid=([0-9]+).*/-\\1/; t; s/.*/unknown/' | sort -u | tr -d '\\n'";
const NOUN: Record<string, string> = { containers: "container", webServices: "web service", sites: "site", workers: "worker" };
/** What a stack's container is made with when its flags say nothing: the peak of the public stacks it was raced on fits. */
const STACK = { image: "runtime/standard", vcpu: 4, memoryGB: 8, diskGB: 32, idlePauseSeconds: 0, restoreHistoryDays: 7 };
/** What a Compose file says of its own machine, in a line Docker skips: `x-runtime: { "vcpu": 1, "memoryGB": 2, "secrets": [] }`. It
 * asks for no more than `up` gives by itself, whoever wrote it: a larger machine, a network or a secret is a flag's to give. Pure. */
export function machineOf(text: string): Thing {
  const line = /^x-runtime:(.*)$/m.exec(text)?.[1];
  // A block or an anchor of that name is its author's own.
  if (line === undefined || !/^\s*[{[]/.test(line)) return {};
  const no = (why: string) => new Error(`its Compose file's x-runtime ${why}`);
  let says: Thing;
  try {
    says = JSON.parse(line) as Thing;
  } catch {
    throw no(`is one line of JSON, as x-runtime: { "vcpu": 1, "memoryGB": 2 }`);
  }
  for (const [k, v] of Object.entries(says)) {
    const [least, most, flag] = ({ vcpu: [1, STACK.vcpu, "--vcpu"], memoryGB: [1, STACK.memoryGB, "--memory-gb"], diskGB: [1, STACK.diskGB, "--disk-gb"], idlePauseSeconds: [1, Infinity, "--idle-pause-seconds"] } as Record<string, [number, number, string]>)[k] ?? [];
    if (flag ? !(typeof v === "number" && v >= least! && v <= most!) : !((k === "networks" || k === "secrets") && Array.isArray(v) && !v.length)) throw no(flag ? `gives ${k} ${JSON.stringify(v)}: from ${least}${most === Infinity ? " up" : ` to ${most}`}; more is yours to give, with ${flag}` : k === "networks" || k === "secrets" ? `names ${k}: it may say [] alone, and you give it some with --${k}` : `has no ${k}: it says vcpu, memoryGB, diskGB, idlePauseSeconds, networks [] and secrets []`);
  }
  return says;
}
/** What any other folder is run by when its flags say nothing: room for its build; it sleeps as its product does. */
const BUILDS = { vcpu: 2, memoryGB: 4 };
/** The product that runs a project of this kind. */
const productOf = (p: Project) => (p.kind === "app" ? (p.worker ? "workers" : "webServices") : p.kind === "site" ? "sites" : "containers");
/** How many seconds a program that answers no visitor runs on before it is said to run. */
const RUNS_FOR_S = "8";
/** What a folder outside git holds that its machine makes for itself. */
const MACHINES_OWN = /(^|\/)(node_modules|\.venv|venv|__pycache__|\.next)\//;

/** What a project that reads nothing it lacks is given: no variable, and no database. */
const NONE: { asks?: string | undefined; env?: Record<string, string> | undefined; given: boolean; inside: string[] } = { given: false, inside: [] };

/** The settings `up` gives a Django project, beside its own. */
const SETTINGS = "runtime_settings.py";

/** A folder's own Compose files, as Docker finds them. */
const COMPOSE = /^(docker-)?compose(\.override)?\.ya?ml$/;
const UNTOLD = (name: string) => `${name} serves. This key may not make links (previews:create), so it is told no address.`;
const nameOf = (folder: string) => folder.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** The name `--name` gives. */
const nameIn = (argv: string[]) => argv.find((a) => a.startsWith("--name="))?.slice(7) ?? (argv.includes("--name") ? argv[argv.indexOf("--name") + 1] : undefined);

/** Every call of git up makes, with the same settings whatever folder it is in. */
const GIT = ["core.fsmonitor=false", "core.hooksPath=/dev/null", "safe.bareRepository=explicit"].flatMap((s) => ["-c", s]);
const git = (dir: string, ...args: string[]): string | undefined => {
  try {
    return execFileSync("git", [...GIT, "-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 2 ** 30 });
  } catch {
    return undefined;
  }
};

/** A build that asks Git for itself, by a command or its own folder: its version is its newest commit's. */
const ASKS_GIT = /(^|[\s"'\/=])\.git\b(?!\/hooks)|\bgit\b["'\s,\[]+(rev-parse|describe|log|rev-list|status|tag)\b|setuptools[-_.]scm|hatch-vcs|versioningit/m;
/** The files that say so, at the top of a project. */
const BUILDERS = /^(Dockerfile.*|(docker-)?compose.*\.ya?ml|pyproject\.toml|setup\.(py|cfg)|package\.json|Makefile|build\.rs|(vite|next|nuxt|astro|svelte|webpack|vue)\.config\.\w+)$/;

/** The newest commit of `dir`, for a build to ask of as on its author's computer: `pack`, the commit and the names in it (no file's content and no
 * commit before it), and `said`, what makes a repository of it, the same bytes each time (so no log of its refs, whose lines hold the time), in the folder it
 * runs in. A build that
 * stamps its version ends without it. */
export function commitOf(dir: string): { pack: Buffer; said: (pack: string) => string } | undefined {
  const [head, objects] = [git(dir, "rev-parse", "--verify", "HEAD")?.trim(), git(dir, "rev-list", "--objects", "--no-object-names", "--filter=blob:none", "-1", "HEAD")];
  if (!head || head.length !== 40 || !objects) return undefined;
  const named = (list?: string) => (list ?? "").split("\n").filter((n) => /^[\w][\w./+-]*$/.test(n));
  const [branch = "main"] = named(git(dir, "symbolic-ref", "--short", "HEAD")), tags = named(git(dir, "tag", "--points-at", "HEAD"));
  try {
    const pack = execFileSync("git", [...GIT, "-C", dir, "pack-objects", "--stdout", "-q", "--threads=1"], { input: objects, stdio: ["pipe", "pipe", "ignore"], maxBuffer: 2 ** 30 });
    return { pack, said: (at) => `git index-pack --stdin < ${at} > /dev/null && echo ${head} > .git/shallow && git symbolic-ref HEAD refs/heads/${branch} && for r in ${[`heads/${branch}`, ...tags.map((t) => `tags/${t}`)].join(" ")}; do git -c core.logAllRefUpdates=false update-ref "refs/$r" ${head}; done && git read-tree HEAD` };
  } catch {
    return undefined;
  }
}

/** The `origin` of the repository `dir` is in (no login in it) and its folder there; undefined with none. */
function originOf(dir: string): string | undefined {
  const origin = git(dir, "remote", "get-url", "origin")?.trim().replace(/^(https?:\/\/)[^@/]*@/, "$1");
  return origin && `${origin}#${git(dir, "rev-parse", "--show-prefix")?.trim() ?? ""}`;
}

/** Where this computer keeps what a folder with no `origin` is known as, a line each, beside its login's key and never in the folder: a copy of a project is
 * another one. */
const marksOf = (dir: string) => join(dirname(keyFile(apiUrl())), `folder-${createHash("sha256").update(realpathSync(dir)).digest("hex").slice(0, 32)}`);

/** Each [`FOLDER`] that is `dir`: its `origin`'s, else those this computer keeps. */
function knownAs(dir: string): string[] {
  const origin = originOf(dir);
  if (origin) return [origin];
  try {
    return readFileSync(marksOf(dir), "utf8").split("\n").filter(Boolean);
  } catch {
    return [];
  }
}

/** `label`, kept as one of those `dir` is known as. */
function keep(dir: string, label: string): string {
  const file = marksOf(dir);
  try {
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    appendFileSync(file, `${label}\n`, { mode: 0o600 });
  } catch (e) {
    process.stderr.write(`${file} could not be written (${(e as Error).message}), so the next up of this folder needs --same.\n`);
  }
  return label;
}

/** What is made of `dir` is labelled so ([`FOLDER`]): with no `origin`, by its path and a random mark, since any two containers have a folder /workspace/app. */
export const folderOf = (dir: string): string => knownAs(dir).find((l) => l.includes("#")) ?? keep(dir, `${realpathSync(dir)}#${randomBytes(8).toString("hex")}`);

/** Whether what is labelled `labels` was made of `dir`. A path with no mark is an earlier `up`'s, and says nothing of whose computer: it is this one's where the
 * key that made the thing is the one this computer's own login saved, as each login makes its own. A key given in the environment may be anywhere. */
async function isOf(t: Transport, routes: ReturnType<typeof routesOf>, dir: string, labels: Thing | undefined): Promise<boolean> {
  const is = labels?.[FOLDER], saved = savedKey(t.baseUrl), hex = (id: unknown) => String(id).replace(/^.*_/, "").replaceAll("-", "").toLowerCase();
  if (typeof is !== "string") return false;
  if (knownAs(dir).includes(is)) return true;
  if (is !== realpathSync(dir) || originOf(dir) || !saved || (process.env["RUNTIME_API_KEY"] || saved) !== saved) return false;
  if (hex(((await callRoute(t, routes["me.get"]!, {})) as Thing)["keyId"]) !== hex(labels!["runtime.key"])) return false;
  keep(dir, is);
  return true;
}

/** A project by its Git address: what is fetched, the branch, tag or commit (none: its default branch) and the folder in it. */
export type Address = { url: string; ref: string; folder: string };

/** `said` as a project's address: `github.com/owner/project`, or https:// and any host's; a page of a branch or a folder of it
 * (`/tree/main/web`), or `#ref:folder` as an image's `context` has it. None for what can only be a folder's name. */
export function addressOf(said: string): Address | undefined {
  if (!/^(https?:\/\/|(github\.com|gitlab\.com|bitbucket\.org)\/)/i.test(said)) return undefined;
  const [at = "", hash = ""] = (/^http/i.test(said) ? said : `https://${said}`).split("#");
  const url = new URL(at);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("a project's address begins with https:// and holds no login; for one only you may read, sign git in to it, or clone it and run up in its folder.");
  const [, path = "", tree = ""] = /^(.*?)(?:\/(?:-\/)?tree\/(.*))?$/.exec(url.pathname.replace(/\/+$/, "")) ?? [];
  if (path.split("/").filter(Boolean).length < 2) throw new Error(`${said} names no project; its address is like github.com/owner/project.`);
  const [ref = "", ...rest] = (tree ? tree.replace("/", ":") : hash).split(":"), folder = posix.normalize(rest.join(":") || ".");
  // Every message says it again as a command to type, so it is of plain characters alone.
  if (![url.host, path, ref, folder].every((p) => /^[\w./-]*$/.test(p)) || ref.startsWith("-") || ref.includes("..") || /^(\.\.|\/)/.test(folder)) throw new Error(`${said} is no address up reads: a host, a project, a branch and a folder of letters, digits and . _ - alone.`);
  return { url: `https://${url.host}${path.replace(/\.git$/, "")}`, ref, folder: folder === "." ? "" : folder.replace(/\/$/, "") };
}

/** The project at `address`, its newest commit alone, fetched by this computer's own git into a new folder of `under` that has the
 * project's name: nothing of it is run and nothing is asked; a private one is read only where git is signed in to it already (by ssh,
 * where this computer's own git settings read https:// so). */
function fetched({ url, ref, folder }: Address, under: string): string {
  const top = join(under, basename(url));
  mkdirSync(top);
  // One set for another repository (a hook's) would have git write there.
  for (const own of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete process.env[own];
  const run = (...args: string[]) => execFileSync("git", [...GIT, "-C", top, ...["allow=never", "https.allow=always", "ssh.allow=always"].flatMap((p) => ["-c", `protocol.${p}`]), ...args], { encoding: "utf8", stdio: ["ignore", "ignore", "pipe"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  try {
    run("init", "-q");
    run("remote", "add", "origin", url);
    run("fetch", "-q", "--depth", "1", "origin", ref || "HEAD");
    run("checkout", "-q", "FETCH_HEAD");
  } catch (e) {
    const { code, stderr } = e as { code?: string; stderr?: string };
    throw new Error(code === "ENOENT" ? "git is not on this computer, and up reads a project's address by it; install git, or run up in the project's own folder." : `${url}${ref && ` at ${ref}`} could not be read: ${stderr?.trim().split("\n").at(-1) ?? String(e)}`);
  }
  const at = join(top, folder);
  if (!existsSync(at) || !(realpathSync(at) + sep).startsWith(realpathSync(top) + sep) || !lstatSync(realpathSync(at)).isDirectory()) throw new Error(`${url} has no folder ${folder}.`);
  return at;
}

/** The files of `dir` an `up` sends (`sent`, no folder among them) and what git ignores in it: `left`, and `env`, its settings, sent all the same. Each repository
 * in it (`repositories`, itself as "") is read by its own rules, and none's `.git` is sent. All else is sent whole, as is a repository git reads nothing of here
 * (`unread`: there is no git, or it refuses another user's folder). `at` are the folders whose settings go, each that runs, and `had` whether what is online there has a file. */
export function filesOf(dir: string, at = [""], had?: (file: string) => boolean): Record<"sent" | "left" | "env" | "repositories" | "unread", string[]> {
  const by = (own: string[]) => (...how: string[]) => git(dir, ...own, "ls-files", "-z", "-o", "--exclude-standard", ...how)?.split("\0").filter(Boolean);
  let listed = by([]), all = listed("-c");
  // Harm: a folder with a .gitignore and no repository, an unzipped project, would put online what it names: git reads it by an empty repository beside it.
  if (!all && !existsSync(join(dir, ".git")) && existsSync(join(dir, ".gitignore"))) {
    const none = mkdtempSync(join(tmpdir(), "runtime-git-"));
    try {
      git(none, "init", "-q", "--bare");
      const loose = by([`--git-dir=${none}`, `--work-tree=${dir}`]), [sent, left] = [loose("-c"), loose("-i", "--directory")];
      if (sent) (all = sent), (listed = () => left);
    } finally {
      rmSync(none, { recursive: true, force: true });
    }
  }
  // A folder whose `.git` holds no repository is answered of by the one around it, as the one name ./
  const own = all?.includes("./") ? undefined : all, self = existsSync(join(dir, ".git")) || (own && git(dir, "rev-parse", "--git-dir")) ? [""] : [];
  // A Worker's own settings are in the file that its command line reads.
  const env = own ? [...at.flatMap((a) => settingsOf(join(dir, a), had && ((f) => had(posix.join(a, f)))).map((f) => posix.join(a, f))), ...(own.some((f) => WRANGLER.test(f)) && isFile(join(dir, ".dev.vars")) ? [".dev.vars"] : [])].filter((f) => !own.includes(f)) : [];
  const files = { sent: [] as string[], left: own ? (listed("-i", "--directory") ?? []).filter((f) => !env.includes(f)) : [], env, repositories: self, unread: own ? [] : self };
  const folder = (at: string) => {
    if (at && existsSync(join(dir, at, ".git"))) {
      const its = filesOf(join(dir, at), [""], had && ((f) => had(posix.join(at, f))));
      for (const k of Object.keys(files) as (keyof typeof files)[]) files[k] = files[k].concat(its[k].map((f) => posix.join(at, f)));
      return;
    }
    // A link is one name, never walked: what it leads to is sent where it lies, and what lies outside the folder is not sent.
    for (const f of readdirSync(join(dir, at), { withFileTypes: true }))
      if (f.isDirectory() && f.name !== ".git") folder(posix.join(at, f.name));
      else if (f.name !== ".git") files.sent.push(posix.join(at, f.name));
  };
  if (!own) folder("");
  // One git still lists but the folder no longer has is not sent; a folder it lists is another repository.
  else for (const f of [...own, ...env]) {
    const is = lstatSync(join(dir, f), { throwIfNoEntry: false });
    if (is?.isDirectory()) folder(f.replace(/\/$/, ""));
    else if (is) files.sent.push(f);
  }
  files.sent = [...new Set(files.sent)];
  return files;
}

const isFile = (at: string) => statSync(at, { throwIfNoEntry: false })?.isFile() === true;
/** A project's own settings files in `dir`, sent though git ignores them. `.env.local`, where Next.js, Vite and AI Studio have their author write a key, goes
 * where it is the only one: it wins over each other there, and would put its author's development values online. What is online keeps the set it
 * was put there with (`had`): a value that came or went by itself would change what its visitors get. */
const settingsOf = (dir: string, had?: (file: string) => boolean) => {
  const is = (f: string) => isFile(join(dir, f)), alone = ![".env", ".env.production", ".env.production.local"].some(is);
  return DOTENVS.filter((f) => is(f) && (f === ".env" || (had ? had(f) : f !== ".env.local" || alone)));
};

/** Those of `sent` that `up` itself may read: each that is, past any link, one of `sent`. A repository is often another's, and a link of its
 * own may lead to a key of whoever runs it: such a link is sent as the link it is, and is no file of the project's. */
export function readOf(dir: string, sent: string[]): string[] {
  const [top, all] = [realpathSync(dir), new Set(sent)];
  return sent.filter((f) => existsSync(join(dir, f)) && all.has(relative(top, realpathSync(join(dir, f))).replaceAll("\\", "/")));
}

/** The files of `dir` that git ignores and Docker reads at home: each its Compose files or a Dockerfile among `sent` name (an
 * `env_file`, a config mounted or copied in). Never a folder, one of git's own, nor one outside `dir`, a link on its way there included. */
export function namedOf(dir: string, sent: string[]): string[] {
  const names = (f: string) => [...readFileSync(join(dir, f), "utf8").replace(/^\s*#.*$/gm, "").matchAll(/[\w.@][\w.@-]*(?:\/[\w.@-]+)*/g)].flatMap(([its]) => [posix.normalize(its), posix.join(posix.dirname(f), its)]);
  const named = readOf(dir, sent).filter((f) => COMPOSE.test(f) || /(^|\/)([\w.-]+\.)?Dockerfile[\w.-]*$/.test(f)).flatMap(names);
  const within = (f: string) => !/(^|\/)(\.\.|\.git)(\/|$)/i.test(f) && lstatSync(join(dir, f), { throwIfNoEntry: false })?.isFile() && realpathSync(join(dir, f)) === join(realpathSync(dir), f);
  return [...new Set(named)].filter((f) => !sent.includes(f) && within(f)).sort();
}

/** A database's own port, which no browser opens. */
const STORE = (port: number) => [5432, 3306, 6379, 27017].includes(port);
/** Ports no browser opens: a store's, and those of mail, shells, names and queues. */
const PAGELESS_ = [5432, 3306, 6379, 27017, 22, 25, 53, 110, 143, 465, 587, 993, 995, 1883, 2222, 5672, 8883];
const PAGELESS = (port: number) => PAGELESS_.includes(port);

/** The port a Compose file, `text`, publishes its pages at, as it is written: the lowest that is no database's; none where it names none. */
const pageOf = (text: string) => [...text.replace(/^\s*#.*$/gm, "").replace(/\$\{\w+:?-([^}]*)\}/g, "$1").matchAll(/(?:^\s*-\s*|[[,]\s*)["']?(?:0\.0\.0\.0:)?(\d+):(\d+)(?:\/tcp)?["']?\s*(?=$|#|,|\])/gm)].filter(([, , to]) => !STORE(Number(to))).map(([, at]) => Number(at)).sort((a, b) => a - b)[0];

/** The ports a stack shares: each its files publish (`docker compose config`, on one line), and each Docker chose for one
 * they leave open (`docker compose ps`), on every address; those on this one alone only where it has no
 * other, since a link reaches both, and else named (`kept`). The files' word needs no container up:
 * read from `ps` alone, one that restarted itself as it was read (listmonk's first start) gave no address. */
export function portsOf(said: string): Record<"shared" | "kept", { service: string; port: number }[]> {
  type Port = { host_ip?: string; published?: string; protocol?: string };
  type Line = { services?: Record<string, { ports?: Port[] }>; Service: string; Publishers?: { URL: string; PublishedPort: number; Protocol: string }[] };
  const [open, alone] = [new Map<number, string>(), new Map<number, string>()];
  const take = (service: string, port: number, protocol: string, at: string) => {
    if (port && protocol === "tcp") (/^(127\.|::1$)/.test(at) ? alone : open).set(port, service);
  };
  for (const line of said.split("\n").filter((l) => l.startsWith("{"))) {
    const c = JSON.parse(line) as Line;
    for (const p of c.Publishers ?? []) take(c.Service, p.PublishedPort, p.Protocol, p.URL);
    for (const [service, s] of Object.entries(c.services ?? {})) for (const p of s.ports ?? []) take(service, Number(p.published ?? 0), p.protocol ?? "tcp", p.host_ip ?? "");
  }
  const of = (m: Map<number, string>) => [...m].map(([port, service]) => ({ service, port })).sort((a, b) => a.port - b.port);
  // One that opens its mail's ports and keeps its page to this machine, for a proxy of its author's: that page is what a visitor is shown.
  if (open.size && [...open.keys()].every(PAGELESS) && [...alone.keys()].some((p) => !PAGELESS(p))) return { shared: of(new Map([...open, ...[...alone].filter(([p]) => !PAGELESS(p))])), kept: of(alone).filter((p) => PAGELESS(p.port) && !open.has(p.port)) };
  return open.size ? { shared: of(open), kept: of(alone).filter((p) => !open.has(p.port)) } : { shared: of(alone), kept: [] };
}

/** Whether a stack's services answer, looked at for up to 5 s: each `service:port` given ([`portsOf`]) is connected to on
 * this machine, where Docker takes a connection only to what listens (its `userland-proxy` is off here: a default one takes
 * any). A service is up at the first of its ports that takes one; one of another state says why, in Docker's and Linux's
 * words: `off` (it has no container), `ended`, `loops` (begun again 3 times or more) or `starts`; `works`, its CPUs were busy for over 1 s of the look. Given none, as where Docker's
 * start failed: each service that ended with a failure or is unhealthy. Each port that answers is asked its page as a preview's
 * visitor asks it; `local`, those that refuse that name at any path and not `localhost`, the one they were written under. */
const LOOK = String.raw`import http.client, json, os, re, socket, subprocess, sys, threading, time
def used(): return sum(int(x) for i, x in enumerate(open("/proc/stat").readline().split()) if i in (1, 2, 3, 6, 7)) / os.sysconf("SC_CLK_TCK")
want, end, cpu = {}, time.monotonic() + 5, used()
for a in sys.argv[1:]: want.setdefault(a.rsplit(":", 1)[0], []).append(int(a.rsplit(":", 1)[1]))
def run(*c, err=subprocess.DEVNULL): return subprocess.run(c, stdout=subprocess.PIPE, stderr=err, text=True, errors="replace").stdout
served, fronts, early, asked = set(), {}, set(), {}
def takes(port):
    if port in served: return True
    try: socket.create_connection(("127.0.0.1", port), 2).close()
    except OSError: return False
    # A proxy that stands before a program answers for it until it is there, and for ever where it never is.
    fronts.pop(port, None); early.discard(port)
    is_ = answer(port, f"localhost:{port}", 2)
    # Or it hangs, for longer than any look: nobody is at the address of a container that ended.
    if is_ in (502, 504) or is_ == 0 and any(map(bad, sum(map(held, services()), []))): fronts[port] = is_ or "nothing"
    # So does a first page that is an error, while the program's own check of its health says it is not there.
    elif is_ and (is_ == 404 or is_ >= 500) and begins(port): fronts[port] = is_; early.add(port)
    else: served.add(port)
    return port in served
def answer(port, host, wait, path="/", **more):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=wait)
    try:
        c.request("GET", path, headers={"Host": host, "Accept": "text/html,*/*", "X-Forwarded-For": "192.0.2.1", **more})
        return c.getresponse().status
    except TimeoutError: return 0
    except (OSError, http.client.HTTPException): return None
    finally: c.close()
def refusal(*a, **more): return is_ if 400 <= (is_ := answer(*a, **more) or 0) < 500 else None
name = os.environ.get("ITS_NAME") or "%d-" + "0" * 32 + os.environ.get("__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS", ".runtimehost.com")
def ask(port):
    # One that refuses the name refuses it at any path; a page its author locked to this machine refuses alone, and stays so.
    first, any_ = (refusal(port, name % port, 2, p, **{"X-Forwarded-Proto": "https"}) for p in ("/", "/no-such-page"))
    # Asked by the name it takes it answers otherwise, be it that nothing is at its top; one that asks who calls says the same to any name.
    if first and first == any_ and refusal(port, f"localhost:{port}", 10) != first: local.append(port)
def held(s):
    its = run("docker", "compose", "ps", "-aq", s).split()
    return json.loads(run("docker", "inspect", *its)) if its else []
services = lambda: run("docker", "compose", "config", "--services").split()
def begins(port):
    # Asked once a look, and what that takes of its CPUs is not the program's.
    global cpu
    if port not in asked:
        was = used()
        asked[port] = any(map(sick, held(next(s for s, ps in want.items() if port in ps))))
        cpu += used() - was
    return asked[port]
def sick(c):
    how, *test = (c["Config"].get("Healthcheck") or {}).get("Test") or ["NONE"]
    if how == "NONE" or c["State"].get("Health", {}).get("Status") == "healthy": return False
    try: return subprocess.run(["docker", "exec", c["Id"], *(test if how == "CMD" else ["/bin/sh", "-c", *test])], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10).returncode != 0
    except subprocess.TimeoutExpired: return True
# Docker itself ends this state: once a check's tries are used up it says unhealthy.
starting = lambda: any(c["State"].get("Health", {}).get("Status") == "starting" for c in sum(map(held, services()), []))
runs = lambda c: c["State"]["Status"] not in ("exited", "dead")
bad = lambda c: c["State"].get("Health", {}).get("Status") == "unhealthy" or c["RestartCount"] or not runs(c) and c["State"]["ExitCode"]
def why(s, cs):
    if not cs: return ["off", "", ""]
    c = next((c for c in cs if c["State"]["Status"] != "running"), cs[0])
    is_, logs = c["State"], run("docker", "compose", "logs", "--no-log-prefix", "--tail", "20", s, err=subprocess.STDOUT)
    code = f"code {is_['ExitCode']}{', out of memory' if is_['OOMKilled'] else ''}"
    if not any(map(runs, cs)): return ["ended", f"its container ended with {code}", logs]
    if c["RestartCount"] > (2 if s in want else 0): return ["loops", f"its container has ended and begun again {c['RestartCount']} times ({code})", logs]
    if s not in want: return ["starts", "its container is unhealthy", logs]
    behind = [fronts[p] for p in want[s] if p in fronts]
    if behind and (early.intersection(want[s]) or starting()): return ["starts", f"it answers {behind[0]} and its own health check says it is still starting", logs]
    if behind: return ["starts", f"it answers {behind[0]}, as a proxy does whose program behind it is not there", logs]
    # One on its machine's own network has every service's listeners in sight: its own are those of its programs.
    hosted = c["HostConfig"]["NetworkMode"] == "host"
    def mine(l):
        for pid in re.findall(r"pid=(\d+)", l):
            try:
                if c["Id"] in open(f"/proc/{pid}/cgroup").read(): return True
            except OSError: pass
        return False
    at = [l.split()[3] for l in run("nsenter", "-t", str(is_["Pid"]), "-n", "ss", "-Hltnp").splitlines() if "127.0.0.11:" not in l and (not hosted or mine(l))]
    to = ", ".join(f"0.0.0.0:{p}" for p in want[s]) if hosted else ", ".join("0.0.0.0:" + p.split("/")[0] for p, b in c["NetworkSettings"]["Ports"].items() if b)
    return ["starts", f"its container listens on {', '.join(at) or 'nothing'}, not on {to}, which it {'is told' if hosted else 'publishes'}", logs]
while True:
    quiet = {s: [p for p in ps if not takes(p)] for s, ps in want.items()}
    left = {s: held(s) for s, q in quiet.items() if len(q) == len(want[s])}
    if not any(runs(c) for cs in left.values() for c in cs) or time.monotonic() > end: break
    time.sleep(0.2)
# One that does no work is not starting: its check is wrong, and that is its page.
if used() - cpu <= 1:
    for p in early: fronts.pop(p); served.add(p)
    quiet = {s: [p for p in q if p not in early] for s, q in quiet.items()}
    left = {s: cs for s, cs in left.items() if len(quiet[s]) == len(want[s])}
# Behind a proxy with nothing there, what ended says why.
if fronts or not want: left = {**{s: cs for s in services() if any(map(bad, cs := held(s)))}, **left}
local, asks = [], [threading.Thread(target=ask, args=(p,)) for s, ps in want.items() for p in ps if p not in quiet[s]]
for t in asks: t.start()
for t in asks: t.join()
print(json.dumps({"local": sorted(local), "left": {s: why(s, cs) for s, cs in left.items()}, "quiet": [p for s, q in quiet.items() if s not in left for p in q], "ps": run("docker", "compose", "ps", "-a", "--format", "table {{.Service}}\t{{.Status}}") if left else "", "works": used() - cpu > 1 or bool(fronts) and starting()}))`;

/** The ports that a stack's services on its machine's own network (`network_mode: host`) listen at, which its Compose file has no place to
 * say: each that answers a request, else each there is, once two looks agree. Those on 127.0.0.1 are its machine's alone. */
const HOSTED = String.raw`import http.client, json, re, subprocess, time
def run(*c): return subprocess.run(c, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, errors="replace").stdout
def talks(port):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    try: return c.request("GET", "/") or bool(c.getresponse())
    except (OSError, http.client.HTTPException): return False
    finally: c.close()
found, end = None, time.monotonic() + 60
while time.monotonic() < end:
    ids = run("docker", "compose", "ps", "-q").split()
    on = {c["Id"]: c["Config"]["Labels"]["com.docker.compose.service"] for c in (json.loads(run("docker", "inspect", *ids)) if ids else []) if c["HostConfig"]["NetworkMode"] == "host"}
    if not on: break
    now = set()
    for l in run("ss", "-Hltnp").splitlines():
        at, port = l.split()[3].rsplit(":", 1)
        if at.startswith("127.") or at == "[::1]": continue
        for pid in re.findall(r"pid=(\d+)", l):
            try: of = open(f"/proc/{pid}/cgroup").read()
            except OSError: continue
            now |= {(s, int(port)) for i, s in on.items() if i in of}
    if now and now == found: break
    found = now
    time.sleep(2)
found = sorted(found or [])
print(json.dumps({"ports": [{"service": s, "port": p} for s, p in [x for x in found if talks(x[1])] or found], "logs": "" if found else run("docker", "compose", "ps", "-a", "--format", "table {{.Service}}\t{{.Status}}") + run("docker", "compose", "logs", "--tail", "20")}))`;

/** The ports a stack's services answer a request at though its Compose file publishes none (its author puts a proxy of their own before it): of those their
 * images and its `expose` name, those of the images built here before any other's. Looked for as long as a page takes to come, and not at all where
 * nothing names one. */
const EXPOSED = String.raw`import http.client, json, subprocess, time
def run(*c): return subprocess.run(c, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, errors="replace").stdout
def talks(at, port):
    c = http.client.HTTPConnection(at, port, timeout=3)
    try: return c.request("GET", "/") or bool(c.getresponse())
    except (OSError, http.client.HTTPException): return False
    finally: c.close()
found, end = {}, time.monotonic() + 60
while time.monotonic() < end:
    ids, now, names = run("docker", "compose", "ps", "-aq").split(), {}, False
    for c in json.loads(run("docker", "inspect", *ids)) if ids else []:
        at = [n["IPAddress"] for n in c["NetworkSettings"]["Networks"].values() if n.get("IPAddress")]
        for p, by in (x.split("/") for x in c["Config"].get("ExposedPorts") or {}):
            if by != "tcp" or not p.isdigit() or int(p) in PAGELESS: continue
            names = True
            if at and talks(at[0], int(p)): now[(c["Config"]["Labels"]["com.docker.compose.service"], int(p))] = not any(i.get("RepoDigests") for i in json.loads(run("docker", "image", "inspect", c["Image"]) or "[{}]"))
    if not names or (now and now == found): break
    found = now
    time.sleep(2)
print(json.dumps({"ports": [{"service": s, "port": p} for s, p in sorted(k for k, own in found.items() if own or not any(found.values()))]}))`;
/** `compose.override.yaml`, `text` or none yet, with each of `ports` published by its service, under a mark that `up` did so. */
export const publishing = (text: string, ports: { service: string; port: number }[]): string =>
  ports.reduce((t, { service, port }) => {
    const at = `  ${service}:\n`, line = `    ports: ["${port}:${port}"]\n`;
    return t.includes(at) ? t.replace(at, `${at}${line}`) : `${t}${at}${line}`;
  }, `${PUBLISHED}\n${text || "services:\n"}`);
const PUBLISHED = "# Put here by up: a port this stack's own file publishes nowhere.";

/**
 * A stack's Docker asks a second registry for what Docker Hub refuses: it lets one address pull 100 times an hour, and a machine shares its own with
 * others (21 of 143 projects ended on its 429, each image there in the second). The order is `registryorder`'s, for a machine whose image is
 * older than it; settings of the owner's own stay, and nothing that runs is begun again.
 */
export const HUB = String.raw`f=/etc/docker/daemon.json; if [ -f $f ] && ! grep -q registry-mirrors $f; then sed -i 's|"userland-proxy": false$|&,\n  "registry-mirrors": ["https://registry-1.docker.io", "https://mirror.gcr.io"]|' $f && systemctl try-reload-or-restart docker; fi; true`;

/** An image built on the machine it runs on is not packed for another: Docker's newer store gzips each layer, and unpacks it again (a mean 17 of 72 s of
 * 265 strangers' stacks, 271 s of one). Its classic store is chosen where Docker holds nothing yet and its owner has chosen none; Docker goes on in the one its
 * data is in, whatever is said later. */
export const UNPACKED = String.raw`python3 - <<'X'
import json, os, subprocess
path = "/etc/docker/daemon.json"
said = json.load(open(path)) if os.path.exists(path) else {}
its = ["/var/lib/docker/containers", "/var/lib/docker/volumes", "/var/lib/docker/image", "/var/lib/containerd/io.containerd.content.v1.content/blobs/sha256"]
held = [p for p in its if os.path.isdir(p) and set(os.listdir(p)) - {"metadata.db", "backingFsBlockDev"}]
if "features" not in said and not held:
    said["features"] = {"containerd-snapshotter": False}
    with open(path + ".new", "w") as f: json.dump(said, f, indent=2)
    os.replace(path + ".new", path)
    subprocess.run(["systemctl", "try-restart", "docker"], check=False)
X`;
/** What a Compose file asks of a build that the classic store does not have. */
const PACKED = /^\s*(platforms|cache_to|provenance|sbom|attest|outputs?)\s*:/m;
/**
 * Public images that are gone, whose files start nowhere now: each released version of Docker Hub's `openjdk`, and MinIO's (14 of 1587 strangers'
 * projects keep files in it). The same program, by those who make it now, stands in under the old name on the stack's machine alone: the same Java, and
 * MinIO's community fork, of the same commands, folder and health checks. Only where the registry says there is none (Quay's word for a repository taken
 * away is that one may not see it): one still to be had is used itself.
 */
export const GONE = String.raw`for i in $(grep -rhoE --include='*ockerfile*' --include='*compose*.y*ml' "(^FROM .*|image: *[\"']?)(openjdk:[0-9]|((docker|quay)\.io/)?minio/(minio|mc)\b)[A-Za-z0-9._:-]*" . 2> /dev/null | sed -E "s/^FROM +(--[^ ]+ +)*//; s/.*image: *[\"']?//" | sort -u); do
  case $i in
    openjdk:*) t=$(cut -d: -f2 <<< "$i"); k=jdk; case $t in *jre*) k=jre;; esac; case $t in *alpine*) k=$k-alpine;; esac; of=eclipse-temurin:$(grep -oE '^[0-9]+' <<< "$t")-$k; is="the same Java";;
    *minio/minio*) of=pgsty/minio; is="MinIO's community fork";;
    *) of=pgsty/mc; is="MinIO's community fork";;
  esac
  docker image inspect "$i" > /dev/null 2>&1 && continue
  said=$(docker pull -q "$i" 2>&1) || { grep -qiE 'not found|does not exist|manifest unknown|unauthorized' <<< "$said" && docker pull -q $of > /dev/null && docker tag $of "$i" && echo "$i is gone from its registry: $of, $is, stands in for it."; }
done; true`;

/** A container Docker waits up to a minute to begin again, though what it lacked is there now: stopped, so this start is its first (its volumes stay). */
export const RESTED = "docker compose ps -q --status restarting 2> /dev/null | xargs -r docker stop > /dev/null 2>&1; true";

/** A stack's start at each boot of its machine, which begins at once when it is first given: that one begin, in the boot whose
 * stack `up` just began, is its mark's (/run is empty after a boot), or a service that runs to its end (a seed) ran twice. */
const BEGINS = "rm /run/up 2> /dev/null || exec docker compose up -d";
/** The same of a service `up` writes, in the folder `srv`: begun by what keeps its app's own files ({@link KEPT}). */
const KEEPS = (srv: string) => `rm /run/up 2> /dev/null || exec python3 -I ${srv}.up`;

/** Before a stack's first start: each folder of its own that its services mount and it does not have, made one that any user of
 * theirs writes in. Docker would make it root's alone, and a service that runs as another could not write (a SQLite
 * database then answers 500 on every page). A file it lacks is named and nothing starts: Docker would put an
 * empty folder there, which a container keeps for good once the file is sent. A folder that is there and is mounted to be written in, and that anyone may
 * read, any of them writes in too, as on its author's Mac (13 of 1286 strangers' projects run a service as a user of its own over such a one). No
 * private one, no file, and nothing past a link is touched.
 * A network or a volume its file takes from outside it, which the machine cannot hold yet, is made (a proxy's network).
 * Then an image that several services build under one name is built by the first alone, once: built by all at once, each but one ends at
 * "already exists". So is one that a service builds and another only names, which is asked of a registry that has none. */
const MOUNTS = String.raw`import json, os, re, subprocess, sys
try:
    whole = json.load(sys.stdin)
    named = whole["services"]
except (ValueError, KeyError): sys.exit()
its = named.values()
lacks, writes = 0, {v["source"] for s in its for v in s.get("volumes") or [] if v.get("type") == "bind" and not v.get("read_only")}
for at in sorted({v["source"] for s in its for v in s.get("volumes") or [] if v.get("type") == "bind"}):
    if not at.startswith(os.getcwd() + "/") or os.path.realpath(at) != at: continue
    if os.path.lexists(at):
        if os.path.isdir(at) and at in writes and "/." not in at[len(os.getcwd()):]:
            for d, ds, _ in os.walk(at):
                ds[:] = [x for x in ds if not x.startswith(".") and x != "node_modules"]
                if os.stat(d).st_mode & 0o005 == 0o005: os.chmod(d, os.stat(d).st_mode | 0o022)
        continue
    if re.search(r"(\.(json|ya?ml|toml|conf|cfg|ini|xml|txt|pem|key|crt|sh|sql|js|py|db|sqlite3?)|/\.env[\w.]*)$", at): lacks = print(f"Its Compose file mounts the file {os.path.relpath(at)}, which is not in your folder: write it, and run this again.") or 1
    else: os.makedirs(at); os.chmod(at, 0o777)
if lacks: sys.exit(1)
for kind in ("network", "volume"):
    for key, v in (whole.get(kind + "s") or {}).items():
        at = (v or {}).get("name") or key
        if (v or {}).get("external") and subprocess.run(["docker", kind, "inspect", at], capture_output=True).returncode and not subprocess.run(["docker", kind, "create", at], stdout=subprocess.DEVNULL).returncode:
            print(f"Its Compose file takes the {kind} {at} from outside it, which is not here: made, " + ("with nothing else on it." if kind == "network" else "empty."))
by = {}
for name, s in named.items():
    if s.get("build") and s.get("image"): by.setdefault(s["image"], []).append(name)
for image, of in by.items():
    if (len(of) > 1 or any(s.get("image") == image and not s.get("build") for s in its)) and subprocess.run(["docker", "image", "inspect", image], capture_output=True).returncode:
        code = subprocess.run(["docker", "compose", "build", of[0]], stdin=subprocess.DEVNULL, env={**os.environ, "BUILDX_NO_DEFAULT_ATTESTATIONS": "1"}).returncode
        if code: sys.exit(code)`;

/** Each name given that its machine holds no value of, then each file of settings its Compose file reads and its folder lacks. Compose
 * names one at a time, so it is asked again beside an empty one, in a folder of the Compose files alone. */
const UNREAD = String.raw`for k; do [ -n "$(printenv "$k")" ] || echo "unset $k"; done
d=$(mktemp -d); s=$PWD; cp -- *compose*.y*ml .env "$d" 2> /dev/null; cd "$d"
for n in {1..20}; do f=$(docker compose config -q 2>&1 | sed -n "s|^env file $d/\(.*\) not found.*|\1|p" | head -1); [ -n "$f" ] || break; [ -e "$s/$f" ] || echo "lacks $f"; mkdir -p "$(dirname "$f")"; : > "$f"; done
docker compose config --format json 2> /dev/null | python3 -I -c 'import json, os, sys
at, s = sys.argv[1:]
for x in (json.load(sys.stdin).get("secrets") or {}).values():
    f = os.path.relpath(x.get("file") or at, at)
    if f != "." and not f.startswith("..") and not os.path.exists(os.path.join(s, f)): print("guards " + f)' "$d" "$s"; rm -rf "$d"`;
/** Makes, in the folder it is run in, each file named that is not there: $1 the empty ones' count, those after them a random secret each. None over a file or a link, nor out of the folder. */
const MADE = String.raw`n=$1 i=0; shift; umask 022; for f; do i=$((i+1)); case /$f/ in */../*) continue;; esac; [ ! -e "$f" ] && [ ! -L "$f" ] || continue; mkdir -p -- "$(dirname -- "$f")"; if [ $i -le $n ]; then : > "$f"; else head -c 24 /dev/urandom | base64 | tr -d '\n' > "$f"; fi; done`;

/** How long a stack's service has to take its first connection: a web service's own, unless it says another. One still at its
 * first start (it listens on nothing and its machine is busy: a database's migrations, as Twenty's) has as long as that
 * lasts and 15 s more, 10 minutes in all. */
const ANSWERS_WITHIN_S = 60, STARTS_WITHIN_S = 600;

/** What stands aside put in a folder with two writers: `up`, and the app or services run from it. `up` records what it
 * put (size, time, path), before its copy too. A file not as recorded, or a database in use (a -wal or -journal beside
 * it), is theirs: never written over or deleted, and named; a folder of a database's many files is as one such file. A
 * folder that is there keeps its owner and mode, and no link there is written through. What only builds write (`skip`) comes whole. `sent`: the list a CLI
 * before this one left beside a Compose folder; a file of it newer than it is the services'. Said in python (-I: the
 * folder it runs in may hold a types.py), its arguments: the folder, its record, that list, the command that runs one there, and the names to skip. */
const PUT = String.raw`import os, re, shutil, subprocess, sys
to, record, sent, there, *skip = sys.argv[1:]
def listed(top):
    out = {}
    for d, ds, fs in os.walk(top):
        links = [x for x in ds if os.path.islink(os.path.join(d, x))]
        ds[:] = [x for x in ds if x not in skip]
        for f in (f for f in fs + links if f not in skip and "\n" not in f):
            try: s = os.lstat(os.path.join(d, f))
            except FileNotFoundError: continue
            out[os.path.relpath(os.path.join(d, f), top)] = "%d %d.%09d0" % (s.st_size, s.st_mtime_ns // 10**9, s.st_mtime_ns % 10**9)
    return out
read = lambda f: open(f, errors="surrogateescape").read().split("\n")
def keep(put): open(record, "w", errors="surrogateescape").write("".join(sorted({f"{v} {p}\n" for p, v in put})) + "~ ~ .runtime-up\n")  # sorted, as 1.30.4 reads it
os.makedirs(to, exist_ok=True)
held, new, link = listed(to), listed("."), lambda *at: os.path.islink(os.path.join(*at))
put = list(held.items())
if os.path.exists(sent):
    names, at = set(read(sent)), os.stat(sent).st_mtime
    put = [(p, v) for p, v in put if p in names and (float(v.split()[1]) <= at or p == "compose.yaml")]
elif os.path.exists(record): put = [(l.split(" ", 2)[2], " ".join(l.split(" ", 2)[:2])) for l in read(record) if l and l[0] != "~"]
linkless = os.path.exists(record) and "~ ~ .runtime-up" not in read(record)  # 1.30.4's own, which names no link
of = lambda p: re.sub("-(wal|shm|journal)$", "", p)
theirs = {p for p in held.items() if p not in set(put)}
theirs = {of(p) if of(p) in held else p for p in held if ((p, held[p]) in theirs and not (link(to, p) and link(p) and linkless)) or (of(p) != p and of(p) in held)}
many = {os.path.dirname(p) + "/" for p in held if os.path.basename(p) in ("PG_VERSION", "ibdata1", "WiredTiger")} - {"/"}
whole = {d for d in many if any(p.startswith(d) for p in theirs)} | {p + "/" for p in theirs if link(to, p)}
whose = lambda p: min((d for d in whole if p.startswith(d)), default=next((x for x in (p, of(p)) if x in theirs), None))
for f in sorted({whose(p) for p in new} - {None}):
    print(f"Kept as it was written there, not as your folder has it: {f}\n  To lose that one and take your folder's: {there} --cmd \"rm -rf '{to}/{f.rstrip('/')}'{{,-wal,-shm,-journal}}\", then up again.")
for p in [p for p in new if whose(p)]: os.remove(p); del new[p]
for d in whole: shutil.rmtree(d.rstrip("/"), ignore_errors=True)
keep(put + list(new.items()))
for p in (os.path.join(to, p) for p, _ in put if not whose(p) and (not os.path.lexists(p) or os.path.isdir(p) and not link(p))):
    if link(p) or os.path.isfile(p): os.remove(p)
subprocess.run(["bash", "-o", "pipefail", "-c", 'tar --format=posix -cf - . | tar --no-overwrite-dir -xpf - -C "$0"', to], check=True)
keep(new.items())
if os.path.exists(sent): os.remove(sent)`;

/** Says in one word what a build is made of: the files sent to $1 as they are before it, how it is built ($2), and each setting that they name or that a
 * bundler copies whole into its pages, but those that hold a database's address, which is each copy's own. */
export const STAMP = String.raw`import hashlib, os, re, sys
at, how, *own = sys.argv[1:]
all_, names = hashlib.sha256(how.encode()), set()
for f in sorted(set(open(at + ".sent", errors="surrogateescape").read().split("\n")) - {""}):
    try: data = open(os.path.join(at, f), "rb").read()
    except OSError: data = b""
    names.update(re.findall(rb"[A-Z][A-Z0-9_]{2,}", data))
    all_.update(f.encode(errors="surrogateescape") + b"\0" + hashlib.sha256(data).digest())
for k, v in sorted(os.environ.items()):
    if k not in own and (k.encode() in names or re.match("(VITE|NEXT_PUBLIC|PUBLIC|REACT_APP|NUXT|GATSBY|EXPO_PUBLIC|VUE_APP|NG_APP)_", k)): all_.update(f"{k}={v}\0".encode(errors="surrogateescape"))
print(all_.hexdigest())`;

/** Takes out of the app's folder $2 the pages a Next.js server before this one kept beside its build (`server/route-cache`, a page made as it was first
 * asked for), which name no build: the next version answered with them, for up to a year. What the new build, in $1, holds itself stays, and so do the data
 * Next.js kept, what older browsers still ask for, and all the app wrote elsewhere. */
export const FRESH = String.raw`import os, sys
at, to = sys.argv[1:]
for d, ds, fs in os.walk(at):
    ds[:] = [x for x in ds if x not in ("node_modules", ".git", "cache", "static")]
    if "BUILD_ID" not in fs or "server" not in ds: continue
    for e, _, gs in os.walk(os.path.join(to, os.path.relpath(d, at), "server")):
        for p in (os.path.join(e, f) for f in gs):
            if not os.path.lexists(os.path.join(at, os.path.relpath(p, to))):
                try: os.remove(p)
                except FileNotFoundError: pass`;

/** What no visitor is meant to read of a project: its settings and keys, then its databases. */
const PRIVATE: [settings: RegExp, databases: RegExp] = [
  /(^|\/)(\.env(\.(?!example|sample|template|dist)[\w.-]+)?|\.npmrc|\.netrc|\.pypirc|id_(rsa|ecdsa|ed25519)|[^/]*service[-_]?account[^/]*\.json|(credentials|secrets?|client_secret[^/]*)\.(json|ya?ml|toml)|[^/]+\.(pem|key|p12|pfx))$/i,
  /\.(sqlite3?|db|sql)$/i,
];

/** What a folder sent whole holds of its owner's alone: its settings and keys, and its `.git`, whose settings may hold a login. No package's own. */
export const privateOf = (dir: string, at = ""): string[] =>
  readdirSync(join(dir, at), { withFileTypes: true }).flatMap((f) => { const its = posix.join(at, f.name); return f.name === ".git" || (!f.isDirectory() && PRIVATE[0].test(its)) ? [its] : f.isDirectory() && f.name !== "node_modules" ? privateOf(dir, its) : []; });

/** Of the private ones of the `files` of `dir`, those that the address `url` gives as they are to whoever asks: a server of a project's whole folder
 * gives these too (`express.static(".")`). Asked for from here, as a visitor would, and told by what they hold there (`as`: those sent otherwise than they
 * are here), since a page may answer every path. */
async function givenAway(url: string, dir: string, files: string[], as: Map<string, Buffer>, unseen: (why: Error) => void): Promise<string[]> {
  const its = PRIVATE.flatMap((is) => files.filter((f) => is.test(f)).sort((a, b) => a.split("/").length - b.split("/").length)).slice(0, 16);
  const at = new URL(url), token = at.searchParams.get("runtime_preview_token"), of = Buffer.alloc(4096);
  const opened = its.map((f) => {
    const first = () => { const fd = openSync(join(dir, f), "r"); try { return Buffer.from(of.subarray(0, readSync(fd, of, 0, of.length, 0))); } finally { closeSync(fd); } };
    const holds = as.get(f)?.subarray(0, of.length) ?? first();
    // From its own folder's top too, where a service of the project serves that one alone.
    return Promise.all([...new Set([f, f.replace(/^[^/]+\//, "")])].map(async (path) => {
      const r = await byProxy(new URL(`/${path.split("/").map(encodeURIComponent).join("/")}`, at), { headers: { range: `bytes=0-${of.length - 1}`, ...(token && { "x-runtime-preview-token": token }) }, signal: AbortSignal.timeout(5_000) });
      let got = Buffer.alloc(0);
      if (r.ok && r.body) for await (const part of r.body as unknown as AsyncIterable<Uint8Array>) if ((got = Buffer.concat([got, part])).length >= holds.length) break;
      return holds.length > 0 && got.subarray(0, holds.length).equals(holds);
    }).map((asked) => asked.catch((e: Error) => (unseen(e), false))));
  });
  return (await Promise.all(opened)).flatMap((any, i) => (any.includes(true) ? [its[i]!] : []));
}

/** The first addresses the code of `files` answers a read at. */
export function routesOfCode(files: string[], read: (file: string) => string): string[] {
  const found = new Set<string>();
  for (const f of files) {
    if (found.size >= 5) break;
    if (!/\.([cm]?[jt]s|py|go|rs|java|kt|cs|rb|php|ex)$/.test(f) || /\.(test|spec|min|d)\.|(^|\/)(tests?|spec|dist|build|examples?|migrations)\//.test(f)) continue;
    for (const [, path] of read(f).matchAll(/(?:\b(?:app|router|api|server|r|mux|e|route)\.(?:get|GET|Get|HandleFunc)|\bMapGet|@GetMapping|Route::get|@(?:app|router|bp)\.route)\(\s*["'`](?:GET )?(\/[\w./-]+)["'`]/g)) if (found.size < 5) found.add(path!);
  }
  return [...found];
}

/** Whether the value `v` of `name` is its owner's alone, by its maker's own mark or its name: never a key made to be in a page (`pk_`, an `ANON_KEY`). */
function secret(name: string, v: string): boolean {
  if (v.length < 12) return false;
  if (PLACEHOLDER.test(v)) return true;
  if (/^(sk-|[sr]k_(live|test)_|whsec_|gh[opsru]_|github_pat_|xox[abp]-|SG\.|hf_|gsk_|xai-|r8_|pplx-|sbp_|sb_secret_|rtkey_|\w+(\+srv)?:\/\/[^/\s]*:[^/\s]+@)/.test(v)) return true;
  if (v.startsWith("eyJ")) return /"service_role"/.test(Buffer.from(v.split(".")[1] ?? "", "base64url").toString());
  return /SECRET|PASSWORD|PRIVATE_KEY|SERVICE_ROLE|GEMINI|OPENAI|ANTHROPIC|CLAUDE/.test(name.replace(SHOWN, "")) && !/^(pk_|https?:)|PUBLISHABLE/.test(v) && !/_(URL|MODEL|HOST|ID)$/.test(name);
}

/** Those of `held`, a project's settings, whose secret values the page at `url` or a script of it holds: a build put them there, and every visitor has them. */
async function inPages(url: string, held: [name: string, value: string][], unseen: (why: Error) => void): Promise<[name: string, value: string][]> {
  const secrets = held.filter(([k, v]) => secret(k, v)), at = new URL(url), token = at.searchParams.get("runtime_preview_token"), seen = new Set<string>(), found = new Set<[name: string, value: string]>();
  const read = async (to: string): Promise<string[]> => {
    const r = await byProxy(to, { headers: token ? { "x-runtime-preview-token": token } : {}, signal: AbortSignal.timeout(8_000) }), text = r.ok ? await r.text() : "";
    for (const its of secrets) if (text.includes(its[1])) found.add(its);
    // A script names those it opens later from its own folder, and a build's list of them from the top.
    return [...text.matchAll(/["'`=]([\w@./-]+\.m?js)\b/g)].flatMap(([, f]) => [new URL(f!, to), new URL(f!.replace(/^[./]*/, "/"), at)]).filter((u) => u.origin === at.origin).map((u) => u.href);
  };
  for (let next = secrets.length ? [new URL("/", at).href] : [], round = 0; next.length && round < 3; round++) {
    for (const u of next) seen.add(u);
    next = [...new Set((await Promise.all(next.map((u) => read(u).catch((e: Error) => (unseen(e), []))))).flat())].filter((u) => !seen.has(u)).slice(0, 40);
  }
  return [...found];
}

/** `text` as a shell takes it whole. */
const quoted = (text: string) => (/^[\w./:#-]+$/.test(text) ? text : `'${text.replaceAll("'", "'\\''")}'`);

/** How a run was named: `as`, what `up` is given to run a folder of it, for every message; and for a project at an address,
 * `label`, what each folder of it is ([`FOLDER`]). Its code is another's: it is given no secret of the organization, and
 * no network but one of its own, unless the flags give it more.
 * `fields` are its create's beside its flags' (`--input -`), and `answer`, with `--json`, is filled with what runs in place of its address printed. */
type By = { as: (at: string) => string; label?: (at: string) => string; fields: Thing; answer: Thing | undefined };

/** Where the site keeps the open-source apps `up` knows by name: a page each, its Compose file the page's first YAML. */
const APPS = "https://withruntime.com/deploy";

/** The Compose file of the app `name`, written to a folder of that name here: from then on it is a folder of its owner's
 * like any, theirs to change and to run again. Never over a file. */
async function taken(baseUrl: string, name: string, runs: string): Promise<void> {
  // One that runs is its owner's, changed since or not: our newest file never takes its place, from a computer that lacks its folder.
  const there = await callRoute(new Transport({ baseUrl }), routesOf(document())["containers.get"]!, { id: runs }).catch((e: { status?: number }) => {
    if (e.status !== 404) throw e;
  });
  if (there) throw new Error(`${runs} runs already, and there is no folder ${name} here. Run up in the folder it was made from, or give this one another name with --name.`);
  // Read as anyone reads the page: no key goes with it.
  const page = await byProxy(`${APPS}/${name}.md`, { signal: AbortSignal.timeout(30_000) }).catch((e: Error) => String(e.message));
  if (typeof page === "string" || (!page.ok && page.status !== 404)) throw new Error(`there is no folder ${name} here, and ${APPS}/${name} could not be read: ${typeof page === "string" ? page : page.status}. Run it again.`);
  const file = page.ok ? /^```ya?ml\b[^\n]*\n([\s\S]*?)^```$/m.exec(await page.text())?.[1] : undefined;
  if (!file || !/^services:/m.test(file)) throw new Error(`there is no folder ${name} here, and no app of that name; those up knows by name are at ${APPS}.`);
  mkdirSync(name);
  writeFileSync(join(name, "compose.yaml"), file);
  process.stderr.write(`${name}: its Compose file is yours now, ${name}/compose.yaml (what it is: ${APPS}/${name}). Change it as you like, then run this again.\n`);
}

/** `up` as `argv` asks for it. Its `--input -` reads the fields of its create as JSON from standard input, where no other program of this computer
 * reads an environment; `--json` prints what runs as one line, `{"product","id","name","url","urls"}`, in place of its address. */
export async function up(baseUrl: string, argv: string[]): Promise<number> {
  const at = argv.indexOf("--input"), answer: Thing | undefined = argv.includes("--json") ? {} : undefined;
  if (at >= 0 && argv[at + 1] !== "-") throw new Error("--input takes -, its fields as JSON on standard input.");
  const fields = at < 0 ? {} : (JSON.parse(readFileSync(0, "utf8")) as Thing);
  const code = await upAs(baseUrl, argv.filter((a, i) => a !== "--json" && (at < 0 || (i !== at && i !== at + 1))), { fields, answer });
  if (code === 0 && answer) process.stdout.write(`${JSON.stringify(answer)}\n`);
  return code;
}

/** `up` of the folder or the Git address `argv` begins with, of the app it names, or of this folder. A project fetched for it is
 * deleted again. */
async function upAs(baseUrl: string, argv: string[], told: Pick<By, "fields" | "answer">): Promise<number> {
  const first = argv[0] !== undefined && !argv[0].startsWith("--") ? argv[0] : undefined;
  const address = first === undefined || existsSync(first) ? undefined : addressOf(first);
  if (first !== undefined && !address && !existsSync(first) && /^[a-z0-9][a-z0-9-]*$/.test(first)) await taken(baseUrl, first, nameIn(argv) ?? first);
  if (!address) {
    const dir = first ?? ".", flags = first === undefined ? argv : argv.slice(1), its = (f: string[]) => upOf(baseUrl, dir, f, { ...told, as: (at) => quoted(join(dir, at)) });
    // A program that called it is asked nothing.
    return told.answer || Object.keys(told.fields).length ? its(flags) : handed(dir, flags, its, (e) => e instanceof Unsaid);
  }
  const under = mkdtempSync(join(tmpdir(), "runtime-up-"));
  try {
    const within = (at: string) => posix.join(address.folder, at).replace(/^\.$/, "");
    const by: By = {
      ...told,
      as: (at) => quoted([address.url, [address.ref, within(at)].join(":").replace(/:$/, "")].filter(Boolean).join("#")),
      label: (at) => `${address.url}#${within(at).replace(/(.)$/, "$1/")}`,
    };
    process.stderr.write(`${by.as("")}: read as it is there now. It runs with none of your secrets, on no network of yours; --secrets and --networks give it some.\n`);
    return await upOf(baseUrl, fetched(address, under), argv.slice(1), by);
  } finally {
    rmSync(under, { recursive: true, force: true });
  }
}

/** No file of a folder says how it runs. */
class Unsaid extends Error {}

/** `up` of `dir` with the flags `argv`; `had`, whether what it put online already was sent a file. */
async function upOf(baseUrl: string, dir: string, argv: string[], by: By, had?: (file: string) => boolean): Promise<number> {
  const typed: [string[], By] = [argv, by];
  const say = (line: string) => { ours = true; try { process.stderr.write(`${line}\n`); } finally { ours = false; } };
  const home = relative(realpathSync(dir), existsSync(homedir()) ? realpathSync(homedir()) : homedir());
  if (!home.startsWith("..") && !isAbsolute(home)) throw new Error(`${realpathSync(dir)} holds your home folder, keys and all; run up in a project's own folder.`);
  const same = argv.includes("--same"), { sent: all } = filesOf(dir, [""], had);
  const { rest, plain } = plainIn(argv.filter((a) => a !== "--same"));
  argv = rest;
  const asks = argv.findIndex((a) => /^--copy-of(=|$)/.test(a)), source = asks < 0 ? (by.fields["copyOf"] as string | undefined) : argv[asks]!.split("=")[1] ?? argv[asks + 1];
  if (asks >= 0) argv = argv.filter((_, i) => i !== asks && !(i === asks + 1 && !argv[asks]!.includes("=")));
  if (source !== undefined) { const { copyOf: _, ...others } = by.fields; by = { ...by, fields: others }; }
  const [own, read] = [readOf(dir, all.filter((f) => !MACHINES_OWN.test(f))), (f: string) => textOf(readFileSync(join(dir, f)))];
  // What no file of the folder says, whoever runs up may: `--start` is then its start, as a Procfile's `web:` would
  // say it, and no file is added to the project.
  const flag = argv.indexOf("--start"), begins = by.fields["start"], word = flag >= 0 ? argv[flag + 1] : typeof begins === "object" ? JSON.stringify(begins) : (begins as string | undefined), start = word?.trim().startsWith("{") ? String((JSON.parse(word) as Thing)["cmd"] ?? "") : word;
  const given = argv.flatMap((a, i) => /^(\w+)=/.exec(argv[i - 1] === "--env" ? a : /^--env=(.*)$/.exec(a)?.[1] ?? "")?.[1] ?? []).concat(Object.keys((by.fields["env"] as Thing | undefined) ?? {}));
  const said = waysOf(own, read, given), parts = said.filter((w) => !w.author), over = parts[0]?.under, folders = over ? parts.filter((w) => w.at) : parts, every = folders[0]?.at ? readOf(dir, filesOf(dir, ["", ...folders.map((w) => w.at)], had).sent.filter((f) => !MACHINES_OWN.test(f))) : own, whole = folders[0]?.at && !start ? wholeOf(folders, every, read, given, undefined, over !== undefined) : undefined;
  if (whole && over) whole.under = over;
  // One that is new is tried first by its pages and its program together; last here, so all that is online, or copied from it, is looked for as ever.
  const two = parts[0]?.project.joined, topped: Way | undefined = whole || start ? undefined : two ? { at: "", of: two.of, project: two.project, topped: true } : toppedOf(parts[0], own, read, given);
  // So is what a file for another host says of it: before every other but its pages and its program together.
  const hosted = start ? [] : waysThere(own, read, given, parts[0]);
  // With its pages where they are in a folder beside it: that program behind them.
  const join_ = (there?: [stores: string, program: string]) => joinedOf(hosted[0], folders, every, read, given, there, over !== undefined), joined = whole && join_();
  if (joined && over) joined.under = over;
  if (joined) hosted.push(joined);
  const found = whole ? [whole, ...parts] : said, ways: Way[] = (found.length || hosted.length) && (!found[0]?.at || !start) ? [...found, ...(topped ? [topped] : []), ...hosted] : start ? [{ at: "", project: { kind: "app", web: start } }] : [];
  // What answers no visitor, as its owner says.
  if (by.fields["worker"] === true) {
    const { worker: _, ...others } = by.fields;
    by = { ...by, fields: others };
    for (const w of ways) if (w.project.kind === "app") w.project.worker = true;
  }
  if (!ways.length) throw new Unsaid(`nothing in ${by.as("")} says how it runs: a Compose file, a Dockerfile, a Procfile (web: <command>, or worker: <command> for what answers no visitor), a package.json, a Python app, what another language builds by (go.mod, Cargo.toml, a web .csproj, mix.exs) or an index.html, at its top or in a folder of it. Or say its start, a web app's, which listens on $PORT: npx withruntime up ${by.as("")} --start '<command>'`);
  const top = basename(realpathSync(dir));
  const name = nameIn(argv) ?? (by.fields["name"] as string | undefined) ?? nameOf(top);
  const [t, routes] = [new Transport({ baseUrl }), routesOf(document())];
  // What runs under this name already is one of these ways, by the folder it was made of: a deploy goes that way alone.
  const product = (w: Way) => productOf(w.project);
  let made = !name ? undefined : ((await callRoute(t, routes[`${product(ways[0]!)}.get`]!, { id: name }).catch((e: { status?: number }) => {
    if (e.status !== 404) throw e;
    return undefined;
  })) as Thing | undefined);
  // What is online by another of its ways goes on so, whichever is the first found now: its databases alone, its pages alone.
  if (!made && name) {
    const others = [...new Set(ways.map(product))].filter((p) => p !== product(ways[0]!)), there = await Promise.all(others.map((p) => callRoute(t, routes[`${p}.get`]!, { id: name }).catch((e: { status?: number }) => {
      if (e.status !== 404) throw e;
      return undefined;
    }) as Promise<Thing | undefined>));
    for (const [n, one] of there.entries()) for (const w of ways) if (!made && one && product(w) === others[n]) {
      const marks = one["labels"] as Thing | undefined, is = marks?.[FOLDER];
      if (is !== undefined && (!w.host || madeBy(w, one)) && ((w.topped && keysOf(one).includes("topped")) || (by.label ? is === by.label(w.at) : await isOf(t, routes, join(dir, w.at), marks)))) made = one;
    }
  }
  /** What `its` was last sent, where the folder has a file that only what was sent it before is sent again ([`settingsOf`]). */
  const sentTo = async (its: Thing): Promise<typeof had> => {
    const ats = ["", ...new Set(ways.map((w) => w.at).filter(Boolean))], of = String((its["labels"] as Thing | undefined)?.[PRODUCT] ?? "containers");
    if (!filesOf(dir, ats, () => true).env.some((f) => DOTENVS.indexOf(posix.basename(f)) > 0)) return undefined;
    const said = (await callRoute(t, routes[`${of}.exec`]!, { id: its["id"], ...(of === "containers" && { user: "root" }), cwd: "/", cmd: ["bash", "-c", "cat /var/tmp/up.sent 2> /dev/null; true"] })) as Thing;
    const sent = new Set(String(said["stdout"]).split("\n"));
    return (f) => sent.has(f) || ats.some((a) => a && f.startsWith(`${a}/`) && sent.has(f.slice(a.length + 1)));
  };
  // Read again by the files it goes on with, so that all that is told of the folder is of those.
  if (made && !had && (had = await sentTo(made))) return await upOf(baseUrl, dir, ...typed, had);
  // A copy cut short is finished first, by whichever command comes next: it still runs what it woke with, and reaches nothing.
  const cut = copyOf(made?.["labels"]), from = cut?.closed ? cut.of : made ? undefined : source, copied_ = from !== undefined;
  if (from !== undefined) {
    if (!name) throw new Error("a copy needs a name of its own: --name");
    const both = topped && ((await callRoute(t, routes[`${product(topped)}.get`]!, { id: from }).catch(() => undefined)) as Thing | undefined), its = await Promise.all(hosted.map((w) => callRoute(t, routes[`${product(w)}.get`]!, { id: from }).catch(() => undefined))), as = topped && both && keysOf(both).includes("topped") ? topped : hosted.find((w, i) => its[i] && madeBy(w, its[i] as Thing)) ?? ways[0]!;
    const at = as.at, under = at ? `${at}/` : "";
    made = await copied(t, routes, { product: product(as), source: from, name, made, labels: { folder: FOLDER, product: PRODUCT, keys: KEYS }, folder: by.label?.(at) ?? folderOf(join(dir, at)), files: own.filter((f) => f.startsWith(under)).map((f) => f.slice(under.length)), read: (f) => read(under + f), say });
    had = await sentTo(made);
  }
  // One online by a start that its author's page said goes on by that one, whatever the page says since.
  if (made && keysOf(made).includes("author") && !start) {
    const wrote = String(((await callRoute(t, routes["webServices.exec"]!, { id: made["id"], cwd: "/", cmd: ["cat", "/app/Procfile"] }).catch(() => ({}))) as Thing)["stdout"] ?? "");
    const again = waysOf(own, read, given, /^web: (.*)$/m.exec(wrote)?.[1]?.replace(RELAYED, "") ?? "").filter((w) => w.author);
    ways.splice(0, ways.length, ...again, ...ways.filter((w) => !w.author));
  }
  const marks = made?.["labels"] as Thing | undefined, is = marks?.[FOLDER];
  let its: Way | undefined;
  if (is !== undefined) for (const w of ways.filter((w) => madeBy(w, made))) if (by.label ? is === by.label(w.at) : await isOf(t, routes, join(dir, w.at), marks)) { its = w; break; }
  // Its owner's word that this is the project it runs, kept, so said once on a computer.
  if (same && !its && !by.label && typeof is === "string") keep(join(dir, ways[0]!.at), is);
  // A Node project that runs in a container of its own already goes on in it, at the port it shares: its links and its domains are there.
  if (its && its.project.kind !== "compose" && own.includes(posix.join(its.at, "package.json")) && ((made!["labels"] as Thing)[PRODUCT] ?? "containers") === "containers") {
    const wrote = (await callRoute(t, routes["containers.exec"]!, { id: made!["id"], user: "root", cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${homeOf(made, name)}/compose.yaml`] })) as Thing;
    const shares = sharesOf(String(wrote["stdout"])), top = its.at && `${its.at}/`;
    its.project = (shares && projectOf(own.filter((f) => f.startsWith(top)).map((f) => f.slice(top.length)), (f) => read(top + f), shares)) || its.project;
  }
  // What answers no visitor but is online as a web service already goes on as one, where its folder has a start of that kind.
  if (its?.project.kind === "app" && its.project.worker && (made!["labels"] as Thing)[PRODUCT] === "webServices") {
    const top = its.at && `${its.at}/`, visited = projectOf(own.filter((f) => f.startsWith(top)).map((f) => f.slice(top.length)), (f) => read(top + f), undefined, true);
    if (visited?.kind === "app") its.project = visited;
  }
  const ahead = [topped, joined, whole, hosted[0]].filter((w): w is Way => w !== undefined);
  const tried = made ? [its ?? ways.find((w) => madeBy(w, made)) ?? ways[0]!] : [...ahead, ...ways.filter((w) => !w.kept && !w.host && !ahead.includes(w))];
  // Beside the databases it needs, where it was never put online. One that is so there goes on so, whatever its code says since; any other goes on as it is.
  if (!made) for (const w of tried) w.project = { ...(w.stored ?? w.project), ...(w.project.left && { left: w.project.left }) };
  else if (((made["labels"] as Thing | undefined)?.[PRODUCT] ?? "containers") === "containers" && /\.up$/.test((made["start"] as { cmd?: string[] } | undefined)?.cmd?.[2] ?? "") && its && !own.some((f) => posix.dirname(f) === (its.at || ".") && COMPOSE.test(posix.basename(f)))) {
    const at = (f: string) => callRoute(t, routes["containers.exec"]!, { id: made!["id"], user: "root", cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${homeOf(made, name)}/${f}`] }).then((r) => String((r as Thing)["stdout"]));
    const program = await at("compose.override.yaml"), top = its.at && `${its.at}/`, [files, reads] = its.view ?? [own.filter((f) => f.startsWith(top)).map((f) => f.slice(top.length)), (f: string) => read(top + f)];
    if (its === whole) its.project = wholeOf(folders, every, read, given, [await at("compose.yaml"), program], over !== undefined)?.project ?? its.project;
    else if (its === joined) its.project = join_([await at("compose.yaml"), program])?.project ?? its.project;
    else if (its === topped) its.project = toppedOf(parts[0], own, read, given, [await at("compose.yaml"), program])?.project ?? its.project;
    else if (/^  runtime-app:$/m.test(program)) its.project = storedOf(its.project, files, reads, given, [await at("compose.yaml"), program]).stored ?? its.project;
  }
  // How its owner says that what is refused is this same project's, which nothing on this computer does; an `origin` says it by itself.
  const orSame = by.label || originOf(join(dir, tried[0]!.at)) ? "" : ` Only if it is this same project, put online from another computer or folder, say so once: npx withruntime up ${quoted(realpathSync(dir))} --name ${name} --same`;
  const known = its !== undefined || (same && is !== undefined);
  // Each way in turn until one answers. One that did not is deleted again, with what was made for it: it held nothing but
  // what this command put there. The last stays as it failed, to be mended.
  for (const [n, way] of tried.entries()) {
    const both = way.project.kind === "compose" ? way.project.whole : undefined;
    const others = ways.filter((w) => w !== way && !w.host && w.at && w.at !== way.at && w.at !== both?.front && w.at !== both?.back).map((w) => `  npx withruntime up ${by.as(w.at)} --name ${nameOf(`${top}-${w.at}`)}`);
    const top_ = way.under ? `The ${way.under} at the top of ${by.as("")} runs its databases alone` : `Nothing at the top of ${by.as("")} says how it runs`;
    if (way.topped) say(`Its ${way.of} run together, at one address.`);
    else if (both) say(`${top_}: running its ${both.front} and its ${both.back} together, at one address.`);
    else if (way.of) say(`${top_}: running its ${way.of}${way.under && way.project.kind === "compose" && way.project.beside ? " beside them" : ", which is built from there"}.`);
    if (way.at) say(`${top_}: running its folder ${way.at}${way.project.kind === "site" && !way.project.build ? ", the pages it holds" : ""}.`);
    const from = way.above ? dir : join(dir, way.at), before = way.at && !way.above ? `${way.at}/` : "", its = own.filter((f) => f.startsWith(before)).map((f) => f.slice(before.length));
    const kept: Kept = { had, made, mine: [], copied: copied_ }, keys = keysOf(made), its_ = new Set([...given, ...keys]), lacks: Record<string, string> = {};
    if (way.cloud) say(`Its ${way.cloud} says how its pages are built: doing as it says.`);
    if (way.host) say(`Its ${way.host} says how it runs on another host: doing as it says.`);
    if (way.source && !made) say(`Its ${way.source} did not run as it is, for the cause said above: run from its own source instead. Once that file is mended, give it a name of its own with --name, or delete this one first.`);
    if (way.deploy) say(`${n ? "It is run by the Compose file its author deploys it with" : "Nothing at its top says how it runs: running the Compose file its author deploys it with"}, ${way.deploy}.`);
    if (way.author) say(`Its ${way.author} says how it is run: doing as it says.`);
    for (const k of [...HOW.filter((k) => way[k]), ...(way.host ? [`host:${way.host}`] : [])]) if (!keys.includes(k)) keys.push(k);
    // What an `up` before found it lacks is so still. What its own words say now, it is given all at once, and run again where it is, until they say nothing new.
    let [code, more] = [0, [] as Mend[]];
    for (;;) {
      const project = keys.reduce((p, k) => mended(p, k, its) ?? p, way.project), origin = originAt(String(kept.made?.["url"] ?? "http://localhost:8080"), project.kind === "compose" ? (project.beside?.text ?? project.text) : undefined);
      const mends = (said: string, moved?: "any" | "only") => (more = mendsOf(project, said, { files: its, read: (f) => read(before + f), given: (k) => its_.has(k), holds: (k) => kept.inside?.includes(k) ?? false, origin, draw: () => randomBytes(32).toString("hex"), day: git(dir, "log", "-1", "--format=%cs")?.trim(), ...(moved && { moved }), ...(kept.changed && { changed: kept.changed }) }, its_)).length > 0;
      code = await heard((said) => one(t, routes, from, { as: by.as(way.at), label: by.label?.(way.at), ...(way.above ? { above: way.at } : before && { over: { files: own.filter((f) => !f.startsWith(before)), read } }), fields: by.fields, answer: by.answer }, project, argv, name, { bidden: !found.length || (!!start && !!found[0]!.at), kept, its: known, same, orSame, plain, keys, lacks, mends: (last, moved) => mends(last ?? said(), moved), undo: n < tried.length - 1 }, say));
      if (code !== MENDED) break;
      for (const m of more) {
        say(m.said);
        for (const k of [...(m.key ? [m.key] : []), ...Object.keys(m.env ?? {})]) its_.add(k);
        if (m.key) keys.push(m.key);
        Object.assign(lacks, m.env);
      }
      more = [];
      kept.ran = true;
    }
    if (code === 0 && way.release) say(`Its ${way.host} runs this before each release there, and up does not, as it may change your data: ${way.release}`);
    if (code === 0 && (way.at || way.of) && others.length) say(`Other folders of it run too, each by its own command:\n${others.join("\n")}`);
    if (code <= 0 || n === tried.length - 1) return Math.abs(code);
    say(`${way.of ?? (way.at || "It")} did not run${way.of || way.at ? "" : " so"}; its machine is deleted again.`);
    made = undefined;
  }
  return 1;
}

/** Files that open what is the owner's: settings, and keys of other services. */
const KEYS_OF_OWNER = /(^|\/)\.(envrc|env|dev\.vars)(\.[\w-]+)*$|(^|\/)[^/]*(service[-_]?account|credential|secret|firebase-adminsdk)[^/]*\.(json|ya?ml|toml|ini|txt)$|\.(pem|key|p12|pfx|jks|keystore)$|(^|\/)\.(aws|gcloud|kube|ssh)\//i;
/** The folder a stack runs from: where its machine says it begins, as a copy's is its source's; else by its name. */
const homeOf = (made: Thing | undefined, name: string) => /^\/srv\/[\w.-]+$/.exec(String((made?.["start"] as Thing | undefined)?.["cwd"]))?.[0] ?? `/srv/${name}`;
/** The keys by which a machine keeps which of a folder's ways it was made by. */
const HOW = ["cloud", "author", "source", "deploy", "under", "topped"] as const;
/** Whether `made` was made by this way of its folder: by another host's file, that very one. */
const madeBy = (w: Way, made: Thing | undefined) => HOW.every((k) => Boolean(w[k]) === keysOf(made).includes(k)) && w.host === keysOf(made).find((k) => k.startsWith("host:"))?.slice(5);
/** What `one` ends with where a rule mends it; how much of its words is read. */
const [MENDED, HEARD] = [-2, 100_000];
/** Whether what is written is `up`'s own word, which is no project's: "set JWT_SECRET, as nothing here did" lacks nothing. Of it a project said what
 * follows "Its last lines:", and Docker which settings its Compose file has no value for. */
let ours = false;
/** Where a program that has no page at its top is most often read: its pages first, then what an interface says of itself. */
const PLACES = "/docs /swagger-ui/index.html /swagger/index.html /api/docs /api-docs /scalar/v1 /redoc /admin/login/ /admin /login /dashboard /ui /app /api /api/health /health /healthz /v1/models /openapi.json";
/** The status of the page at port $0 of the machine it runs on, asked as a visitor's browser asks; once it is no 503, which is a page that asks to be asked again, or 10 s went by; where it is a server's error, then the page's text and what $1 prints; where it is a 404, the first of [`PLACES`] that answers. */
const ERRED = String.raw`for i in 1 2 3 4 5 6 7 8 9 10; do p=$(curl -s -m 20 -w '\n%{http_code}' -H 'Accept: text/html,*/*' -H 'X-Forwarded-Proto: https' "http://127.0.0.1:$0/") || exit 0; s=${"$"}{p##*$'\n'}; [ "$s" = 503 ] || break; sleep 1; done
case $s in 404) for t in ${PLACES}; do [ "$(curl -s -m 3 -o /dev/null -w '%{http_code}' -H 'Accept: text/html,*/*' -H 'X-Forwarded-Proto: https' "http://127.0.0.1:$0$t")" != 200 ] || break; t=; done; echo "404 $t";;
5??) echo "$s"; bash -c "$1" | tail -c 6000; printf '%s' "${"$"}{p%$'\n'*}" | tr '\n' ' ' | sed -E 's/<(style|script)[^>]*>[^<]*<\/(style|script)>//g;s/<[^>]*>/ /g' | head -c 4000;; esac`;
/** What a web service with nothing in it yet answers (`runtime-app`). A version that ends gives its place back to the one before it, which on a first deploy
 * is this: online, and none of the project's (5 recorded projects were told as online so). */
const SAMPLE = "Hello from a Runtime App";
/** Says `sample` where that answers, and `local` where the program at port $0 of the machine it runs on refuses, at any path, the name a visitor asks for, and not `localhost`, the one it was written under ([`LOOK`]). */
const STRICT = String.raw`n="${"$"}{ITS_NAME:-$0-$(printf '0%.0s' {1..32})${"$"}{__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS:-.runtimehost.com}}"; ask() { curl -s -m 10 -o /dev/null -w '%{http_code}' -H "Host: $1" -H 'Accept: text/html,*/*' -H 'X-Forwarded-Proto: https' "http://127.0.0.1:$p$2"; }; p=$0
a=$(ask "$n" /); case $a in 4??) [ "$(ask "$n" /no-such-page)" = "$a" ] && [ "$(ask "localhost:$p" /)" != "$a" ] && echo local;; esac; curl -s -m 5 "http://127.0.0.1:$p/" | head -c 40 | grep -qx '${SAMPLE}' && echo sample; true`;
const wordsOf = (chunk: string) => (!ours || chunk.startsWith("Its Compose file does not start without a value for ") ? chunk : /Its last lines:\n([^]*)$/.exec(chunk)?.[1] ?? "");
/** `run`, given what the project wrote to this terminal since it began: its build's lines and its program's last. */
async function heard<T>(run: (said: () => string) => Promise<T>): Promise<T> {
  const write = process.stderr.write;
  let said = "";
  process.stderr.write = ((chunk: string | Uint8Array, ...more: never[]) => ((said = (said + wordsOf(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString())).slice(-HEARD)), write.call(process.stderr, chunk, ...more))) as typeof write;
  try {
    return await run(() => said);
  } finally {
    process.stderr.write = write;
  }
}
/** How what is `made` was mended, and by which way of its folder it runs, as its label keeps it. */
const keysOf = (made: Thing | undefined) => String((made?.["labels"] as Thing | undefined)?.[MENDS] ?? "").split(" ").filter(Boolean);
/** What a way made and holds from one run of it to the next: its machine, and all that this `up` made for it. */
type Kept = { had?: ((file: string) => boolean) | undefined; made: Thing | undefined; mine: [string, unknown][]; ran?: true; copied?: boolean; inside?: string[]; changed?: string[] };

/** The Compose `text` made of what a project says, for its owner to read: each password of the project's own settings, `held`, said by its name, which
 * Compose itself fills in from the .env beside it. One inside an address has no name of its own. */
function unsaid(text: string, held: (readonly [name: string, value: string])[]): string {
  const inside = held.flatMap(([, v]) => { try { const { password } = new URL(v); return password ? [password, decodeURIComponent(password)] : []; } catch { return []; } }), own = held.filter(([k, v]) => v && /PASS|PWD|SECRET|TOKEN|KEY/.test(k));
  const said = (is: string) => { const v = is.replaceAll("$$", "$"), name = own.find(([, h]) => h === v)?.[0]; return name ? `\${${name}}` : inside.includes(v) ? "<its password>" : undefined; };
  const shown = text.replace(/(\w*(?:PASS|PWD|SECRET|TOKEN|KEY)\w*"?:\s*|"--requirepass",\s*)("(?:[^"\\]|\\.)+")/g, (all, at: string, quoted: string) => {
    const v = JSON.parse(quoted) as string, [, name, otherwise] = /^\$\{(\w+):-(.*)\}$/.exec(v) ?? [], is = said(otherwise ?? v);
    return is ? `${at}${JSON.stringify(name ? `\${${name}}` : is)}` : all;
  }).replace(/(:\/\/[^:@/\s"]*:)([^@/\s"]+)(?=@)/g, (all, at: string, v: string) => { const is = said(v); return is ? `${at}${is}` : all; });
  return [...own.map(([, v]) => v), ...inside].filter((v) => v.length >= 8).reduce((t, v) => t.replaceAll(v, "<its password>"), shown);
}

/** What a run that did not serve ends with: what `up` took the folder to be, and the one file that says it otherwise. Whoever runs `up`, an agent
 * most of the time, has the whole project to read, and no rule here does: with this it writes that file, and runs `up` again. */
export function mendOf(project: Project, as: string, fetched: boolean, held: (readonly [name: string, value: string])[] = []): string {
  const worker = project.kind !== "site" && project.worker;
  const text = project.kind !== "compose" ? undefined : project.stores ? `${project.stores.replace(/^volumes:.*\n/m, "")}${project.beside!.text.replace(/^services:\n/, "")}` : project.beside?.text ?? project.text;
  const ran = text ? `this Compose file, made of what your files say:\n${unsaid(text, held).trimEnd().replace(/^/gm, "  ")}`
    : project.kind === "compose" ? "its own Compose file, as it is"
    : [["build", project.build], ["start", project.kind === "app" ? project.web ?? "what its Procfile, package.json or app.py says" : undefined]].filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`).join("\n  ").replace(/^/, "\n  ") || "the pages it holds";
  return `What up ran: ${ran}\nIf that is not how it runs, say how in one file at the top of ${fetched ? "a copy of it" : as}, and run up ${fetched ? "there" : "again"}. It comes before everything else up reads:\n`
    + "  compose.yaml  where it needs a database or another service beside it; publish the port its page is at (ports: [\"8080:8080\"])\n"
    // Its own Compose file goes before a Dockerfile or a Procfile.
    + (project.kind === "compose" && !text ? "" : "  Dockerfile    any language: its program listens at 0.0.0.0 on the port it EXPOSEs\n"
    + "  Procfile      web: <command>, for Node.js or Python: it listens at 0.0.0.0 on $PORT\n"
    + (worker ? "" : "                worker: <command>, for a bot or a queue's reader, which answers no visitor\n"))
    + "An agent can write it from these lines and the project's README.";
}

/** One way of a folder ([`Way`]) run under `name`: `dir` the folder it is at, or the one that holds it where its folder `above` reads files over it, named as [`By`] says, `kept` what holds that name already, `its` whether that is this folder's, `same`
 * whether its owner says so of all that has its names, `orSame` how they would. `plain`: the keys its owner says it holds itself. `keys`: how it is mended, `lacks`: settings made up for
 * it, `mends`: whether a rule mends what it said. `undo`: what it makes is deleted again where it does not answer. */
async function one(t: Transport, routes: ReturnType<typeof routesOf>, dir: string, { as, label, above, over, fields, answer }: { as: string; label: string | undefined; above?: string; over?: { files: string[]; read: (file: string) => string } } & Pick<By, "fields" | "answer">, project: Project, argv: string[], name: string, { bidden, kept, its: ofIts, same, orSame, plain: bared, keys, lacks, mends, undo }: { bidden: boolean; kept: Kept; its: boolean; same: boolean; orSame: string; plain: string[]; keys: string[]; lacks: Record<string, string>; mends: (last?: string, moved?: "any" | "only") => boolean; undo: boolean }, say: (line: string) => void): Promise<number> {
  const doc = document(), said = commandsOf(doc).find((c) => c.name === `${productOf(project)}.create`)!, { name: named, port, ...flags } = parse(said, argv);
  // The port its owner names is its program's, never that of the machine it runs in.
  const { name: wished, port: theirPort, ...more } = fields, listens = port ?? theirPort;
  if (listens !== undefined) project = portedAt(project, Number(listens));
  const both = project.kind === "compose" ? project.whole : undefined, runs = ["", ...(both ? [both.front, both.back] : [above ?? ""]).filter(Boolean)];
  const { sent: all, left, env: dotenv, repositories, unread: gitless } = filesOf(dir, runs, kept.had);
  const [own, read] = [readOf(dir, all.filter((f) => !MACHINES_OWN.test(f))), (f: string) => textOf(readFileSync(join(dir, f)))];
  const { kind } = project;
  let made = kept.made;
  const product = productOf(project), worker = project.kind !== "site" && project.worker === true;
  const asked: Thing = { ...flags, ...more };
  const theirs = (asked["env"] as Record<string, string> | undefined) ?? {};
  if (Object.keys(lacks).length) asked["env"] = { ...lacks, ...(asked["env"] as Thing | undefined) };
  if (!name) throw new Error(`no name can be made of the folder ${basename(realpathSync(dir))}; give one with --name.`);
  /** The programs that listen at the port `id`'s visitors reach; undefined where that cannot be known. */
  const listening = async (of: string, id: unknown) => {
    const said = ((await callRoute(t, routes[`${of}.exec`]!, { id, cwd: "/", cmd: ["bash", "-c", LISTENS] }).catch(() => undefined)) as Thing | undefined)?.["stdout"];
    return /^(-\d+)*$/.test(String(said)) ? String(said) : undefined;
  };
  const top = join(dir, above ?? ""), folder = label ?? folderOf(top), alone = label === undefined ? {} : { networks: [], secrets: [] }, mine = kept.mine;
  /** Whether nothing was put there yet: what a try before this one drew (its database's password) is kept, as its database is. */
  const untouched = mine.length > 0 && !kept.ran, anew = untouched || made === undefined;
  /** Whether it was never online. One that was is given nothing new: what it lacks now is its owner's to say. */
  const unmet = () => mine.length > 0 || UNMET in ((made?.["labels"] as Thing | undefined) ?? {});
  /** Its labels as they are, changed so. */
  const mark = async (change: (its: Thing) => Thing) => { made = kept.made = { ...made, labels: change({ ...(made?.["labels"] as Thing | undefined) }) }; await call("update", { id: made["id"], labels: made["labels"] }); };
  /** It answers: what said it never had goes. */
  const online = async () => { if ([UNSERVED, UNMET].some((k) => k in ((made?.["labels"] as Thing | undefined) ?? {}))) await mark(({ [UNSERVED]: _, [UNMET]: __, ...l }) => l); return 0; };
  /** A way that did not answer ends with `code`, what was made for it deleted where another way is tried next. */
  /** What the project says where its own page at `port` of its machine is an error of its server (`logs` prints its program's last lines), told to its owner. */
  let untabled = false;
  const erred = async (port: number, logs: string, stack?: { at: string; service: string; made: string }): Promise<boolean> => {
    const said = String((await call("exec", { id: made!["id"], ...(kind === "compose" && { user: "root" }), cwd: "/", cmd: ["bash", "-c", ERRED, String(port), logs] }).catch(() => ({} as Thing)))["stdout"] ?? "");
    place = /^404 (.*)$/m.exec(said)?.[1];
    const [, status, words = ""] = /^(5\d\d)\n([^]*)$/.exec(said) ?? [];
    if (!status) return false;
    if (unmet() && mends(words)) return true;
    // Its tables are made once, in a database its own stack runs ([`MAKE_TABLES`]); in any other, its owner makes them.
    const [, how, by, told = ""] = (stack && unmet() && TABLELESS.test(words) && /^(made|left)\n(.*)\n?([^]*)$/.exec(String((await call("exec", { id: made!["id"], user: "root", cwd: "/", cmd: MAKE_TABLES(stack.at, stack.service, stack.made, tablesOf(own, read)) }).catch(() => ({} as Thing)))["stdout"] ?? ""))) || [];
    if (how === "made") return say(`Its database had no tables yet: made once, by its own ${by}`), erred(port, logs);
    say(`Its page answers ${status}, an error of its own. What it says:\n${words.trim().split("\n").slice(-12).join("\n")}`);
    if (how) (untabled = true), say(`Its database has no tables, and ${by} made none in a database of this stack:\n${told.trim().split("\n").slice(-6).join("\n")}\nWhere its database is elsewhere, up changes nothing in it. To make them: npx withruntime containers exec ${name} --user root -- docker compose --project-directory ${stack!.at} exec ${stack!.service} ${by}`);
    return false;
  };
  /** Whether the database `up` made has no table yet, as it says itself. */
  const tableless = async () => ((await callRoute(t, routes["postgres.query"]!, { id: database, sql: BARE }).catch(() => ({}))) as { rows?: unknown[] }).rows?.length === 0;
  const failed = async (code: number) => {
    if (unmet() && mends()) return MENDED;
    if (undo) for (const [of, id] of mine.reverse()) await callRoute(t, routes[`${of}.delete`]!, { id }, NO_UNDO);
    else {
      say(mendOf(project, as, label !== undefined, valued));
      // What never served is marked so, where nothing but this `up`, or one that failed before it, put anything there. Who listened at first stays said.
      const its = (made?.["labels"] as Thing | undefined) ?? {}, marked = String(its[UNSERVED] ?? "").split("/")[1] ?? (mine.some(([of]) => of === product) ? await listening(product, made!["id"]) : undefined);
      if (["webServices", "sites"].includes(product) && marked !== undefined) {
        await call("update", { id: made!["id"], labels: { ...its, [UNMET]: "yes", [UNSERVED]: `${Date.now()}/${marked}` } }).then(() => say(`${name} never served: where that file makes it a container, the next up within the hour deletes this ${NOUN[product]} and takes its name.`), () => undefined);
      } else if (unmet() && !(UNMET in its)) await mark((l) => ({ ...l, [UNMET]: "yes" }));
      if ((!["webServices", "sites"].includes(product) || marked === undefined) && kind !== "compose" && label === undefined) say(`${name} stays a ${NOUN[product]}: where that file makes it a container, give that one a name of its own with --name.`);
    }
    return code;
  };
  const call = (verb: string, args: Thing) => callRoute(t, routes[`${product}.${verb}`]!, args) as Promise<Thing>;
  // What a site shows as it is holds no hidden file (a .env) but what a domain is asked for, nor a key: everyone could read it before a word is said.
  const shown = kind === "site" && !project.build && !project.bare, keysOf = kind === "site" ? all.filter((f) => PRIVATE[0].test(f)).sort() : [], unshown = shown ? keysOf.filter((f) => !/(^|\/)\./.test(f)) : [];
  const ignored = kind === "compose" ? namedOf(dir, all) : [];
  // A build that asks Git for its version is given the newest commit of the repository its files are in, and no more of it; where git reads none here, its `.git` whole.
  const stamped = kind === "compose" ? repositories.filter((r) => own.some((f) => posix.dirname(f) === (r || ".") && BUILDERS.test(posix.basename(f)) && ASKS_GIT.test(read(f)))) : project.build ? [""] : [];
  const gits = kind === "compose" ? stamped.filter((r) => gitless.includes(r) && lstatSync(join(dir, r, ".git")).isDirectory()).map((r) => posix.join(r, ".git")) : [];
  const sent = all.concat(ignored, gits.flatMap((g) => filesOf(join(dir, g)).sent.map((f) => posix.join(g, f)))).filter((f) => kind === "compose" || !(MACHINES_OWN.test(f) || (shown && (unshown.includes(f) || /(^|\/)\.(?!well-known\/)/.test(f)))));
  if (kind === "app" && project.django && sent.includes(SETTINGS)) throw new Error(`${SETTINGS} is the file up adds to a Django project; give yours another name.`);
  if (unshown.length) say(`Not sent, as each page's visitor could read ${unshown.length > 1 ? "them" : "it"}: ${unshown.join(", ")}`);
  if (left.some((f) => !ignored.includes(f))) say(`Not sent, as git ignores them: ${left.filter((f) => !ignored.includes(f)).join(", ")}`);
  const dotenvs = dotenv.filter((f) => sent.includes(f));
  if (dotenvs.length) say(`Sent though git ignores ${dotenvs.length > 1 ? "them" : "it"}, as ${both ? "each folder's own settings" : above ? "its folder's own settings" : "the settings of its repository"}: ${dotenvs.join(", ")}`);
  const without_ = kept.had ? filesOf(dir, runs).env.filter((f) => !dotenv.includes(f)) : [];
  if (without_.length) say(`${name} was put online without ${without_.join(", ")}, so goes on without. To set a value of it there: npx withruntime up ${as} --name ${name} --env NAME=...`);
  if (gitless.length) say(`git reads nothing of ${gitless.map((r) => join(dir, r)).join(", ")} here, so what it ignores there was sent too${gits.length ? `, and ${gits.join(", ")}, which a build asks for its version` : ""}.`);
  if (ignored.length) say(`Sent though git ignores them, as its Compose file or Dockerfile names them: ${ignored.join(", ")}`);

  // A start it was told in place of a file is the app's own, never its machine's.
  if (bidden) delete asked["start"];
  const settings = asked;
  const labels: Record<string, unknown> = { ...(asked["labels"] as Thing | undefined), [FOLDER]: folder, [PRODUCT]: product, ...(keys.length && { [MENDS]: keys.join(" ") }) };
  const marks = (made?.["labels"] as Thing | undefined) ?? {}, was = String(marks[PRODUCT]), old = made?.["id"], [, since, then] = /^(\d+)\/(.*)$/.exec(String(marks[UNSERVED])) ?? [];
  if (made && was !== product && (ofIts || marks[FOLDER] === folder) && Date.now() - Number(since ?? 0) < 3_600_000 && (was === "sites" || (await listening(was, old)) === then)) {
    say(`${name} was a ${NOUN[was]} that never served, and its folder now runs as a ${NOUN[product]}: that one is deleted, and this one takes its name.`);
    await callRoute(t, routes[`${was}.delete`]!, { id: old }, NO_UNDO);
    made = undefined;
  }
  // The keys of known vendors its settings hold, for an app or a build that runs its own code there: no container's, whose programs trust no
  // certificate of ours. What an app made before keeps is as it was, until its owner says otherwise.
  const keyed = kind === "app" || (kind === "site" && (project.build !== undefined || project.functions !== undefined));
  const choice = made ? choiceOf(marks[KEYS]) : choiceOf("hidden"), holds = ((made?.["secrets"] as unknown[] | undefined) ?? []).map(String);
  const turns = made !== undefined && !choice.hides && bared.includes("none");
  if (bared.includes("none")) Object.assign(choice, { hides: true, plain: [], named: [] });
  choice.plain = [...new Set([...choice.plain, ...bared.filter((k) => k !== "none")])];
  // A stored secret its owner names by one's name is that key here, whatever a file says.
  if (Array.isArray(settings["secrets"])) choice.named = settings["secrets"].filter((s): s is string => typeof s === "string" && choice.hides && hostsOf(s).length > 0);
  choice.named = choice.named.filter((k) => !choice.plain.includes(k));
  const settingsFiles = keyed ? [...new Set(own.filter((f) => sent.includes(f) && holdsSettings(f)).map((f) => relative(realpathSync(dir), realpathSync(join(dir, f))).replaceAll("\\", "/")))] : [];
  const found = keyed ? keysIn(settingsFiles, read, theirs) : new Map<string, { value?: string; two?: string[] }>(), open = [...found].filter(([k]) => !choice.plain.includes(k));
  const whys = keptPlain(own, read, theirs, open.flatMap(([name, { value }]) => (value ? [{ name, value }] : [])));
  for (const [k, { two }] of open) if (two) whys.set(k, { at: two.join(" and "), why: "say two values for it" });
  const hidden: { name: string; value: string }[] = [], stays: string[] = [], ever = open.filter(([k]) => !whys.has(k)).map(([k]) => k);
  const again = (flag: string) => `npx withruntime up ${as} --name ${name} --plain ${flag}`;
  if (!choice.hides) {
    if (ever.length) say(`${name} holds ${ever.join(", ")} itself, where any package it runs can read ${ever.length > 1 ? "them" : "it"}. To keep ${ever.length > 1 ? "them" : "it"} out: ${again("none")}`);
  } else for (const [k, { value }] of open) {
    if (choice.named.includes(k)) { stays.push(k); continue; }
    const why = whys.get(k);
    // One its app has a placeholder of already stays so: never put in it by a guess.
    if (why && !holds.includes(k) && why.why !== IN_PAGE) choice.plain.push(k), say(`${k} is in ${name} itself, where any package it runs can read it: ${why.at} ${why.why}.`);
    else if (value) {
      hidden.push({ name: k, value });
      // Harm: built into the page at the first up that had it, its owner's key was every visitor's before a word was said.
      if (why?.why === IN_PAGE && !holds.includes(k)) say(`${why.at} puts ${k} in the page every visitor gets, so ${name} holds only a placeholder of it: what the page asks with it is refused. Have a server of yours ask instead. To put the key itself in the page: ${again(k)}`);
      else if (why) say(`${name} has only a placeholder of ${k}, and ${why.at} ${why.why}: that is refused. To give ${name} the key itself: ${again(k)}`);
    } else stays.push(k), say(`${why!.at} ${why!.why.replace("it", k)}: ${name} goes on with the one it has.`);
  }
  const [news, back] = [hidden.map(({ name: k }) => k).filter((k) => !holds.includes(k)), bared.filter((k) => holds.includes(k) && hostsOf(k).length)];
  if (news.length) say(`${news.join(", ")}: not in ${name}, which holds a placeholder${news.length > 1 ? " of each. Each" : ". It"} goes in on the way to ${[...new Set(news.flatMap(hostsOf))].join(", ")} alone.`);
  // The same key written in its code is still there, and said, never changed.
  for (const { name: k, value } of hidden) {
    const its = own.filter((f) => sent.includes(f) && !settingsFiles.includes(f) && statSync(join(dir, f)).size < 512 * 1024 && readFileSync(join(dir, f)).includes(value));
    if (its.length) say(`${k} is written in ${its.join(", ")} too, which ${its.length > 1 ? "are" : "is"} sent as ${its.length > 1 ? "they are" : "it is"}: have your code read it from its environment instead.`);
  }
  if (asked["env"]) asked["env"] = Object.fromEntries(Object.entries(asked["env"] as Thing).filter(([k]) => !stays.includes(k) && !hidden.some((h) => h.name === k)));
  if (asked["env"] && !Object.keys(asked["env"] as Thing).length) delete asked["env"];
  if (keyed && (choice.hides || choice.plain.length)) labels[KEYS] = labelOf(choice);
  if (!made) {
    const says = kind === "compose" && !project.text && !project.stores ? machineOf(sent.filter((f) => COMPOSE.test(f)).map((f) => readFileSync(join(dir, f), "utf8")).join("\n")) : {};
    const its: Thing = { ...alone, ...(product === "workers" ? { vcpu: 1, memoryGB: 1 } : kind !== "compose" ? BUILDS : project.text || project.stores ? { ...STACK, ...BUILDS, ...(!worker && !(kind === "compose" && project.works) && { idlePauseSeconds: 300 }) } : STACK), ...says, ...settings };
    // A smaller machine than `up`'s own holds a smaller disk: 8 GB for each GB of its memory.
    if (kind === "compose" && says["diskGB"] === undefined && settings["diskGB"] === undefined) its["diskGB"] = Math.min(Number(its["diskGB"] ?? 8 * Number(its["memoryGB"])), 8 * Number(its["memoryGB"]));
    const rests = its["idlePauseSeconds"] === undefined && !worker ? "sleeps while nobody uses it" : its["idlePauseSeconds"] ? `sleeps after ${its["idlePauseSeconds"]} quiet seconds` : worker ? "never sleeps, as it answers no visitor" : "never sleeps (--idle-pause-seconds 300 lets it)";
    say(`${name}: a new ${NOUN[product]} of ${its["vcpu"]} vCPU and ${its["memoryGB"]} GB that ${rests}. What it costs: https://withruntime.com/pricing`);
    made = kept.made = await call("create", { ...its, ...(hidden.length && { secrets: withKeys(its["secrets"], hidden) }), name, labels });
    mine.push([product, made["id"]]);
  } else {
    // Refused before anything is sent: one not made here, one of another product, and one of another folder not named.
    const [of, is] = [(made["labels"] as Thing)?.[FOLDER], String((made["labels"] as Thing)?.[PRODUCT] ?? "containers")];
    if (of === undefined) throw new Error(`${name} was not made by up, which would replace what it holds; give this folder another name with --name.`);
    if (is !== product) throw new Error(`${name} is a ${NOUN[is] ?? is}, and this folder now runs as a ${NOUN[product]}: give this one a name of its own with --name, or delete that one, with all it holds: npx withruntime ${is.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)} delete ${name}`);
    // A name typed at a command replaces what it runs; one a program gives, as any script of another project may, names its own alone.
    if (named === undefined && !ofIts && of !== folder) throw new Error(`${name} is not this folder's; ${wished === undefined ? `give this one a name of its own with --name.${orSame}` : `give this one a name of its own${orSame ? `.${orSame}` : `, or replace what ${name} runs: npx withruntime up ${quoted(realpathSync(dir))} --name ${name}`}`}`);
    // A key its owner takes back in is let go as a secret. A list is all a machine gets, so one that got all it may goes on with each stored now.
    const rest = holds.filter((k) => !back.includes(k) && !hidden.some((h) => h.name === k)), every = back.length && !settings["secrets"] && label === undefined && rest.every((k) => hostsOf(k).length > 0);
    let stored: string[] = [];
    for (let cursor: unknown, page: { items?: { name: string }[]; next?: unknown } = {}; every && (cursor === undefined || cursor); cursor = page.next ?? null)
      stored.push(...((page = (await callRoute(t, routes["secrets.list"]!, { limit: 100, ...(cursor !== undefined && { cursor }) })) as typeof page).items ?? []).map((s) => s.name).filter((k) => !back.includes(k) && !rest.includes(k) && !hidden.some((h) => h.name === k)));
    // A machine is named 64 at most: of more, those its files name, as its code can use none it does not.
    const many = stored.length + rest.length + hidden.length > 64;
    if (many) stored = stored.filter((k) => own.some((f) => statSync(join(dir, f)).size < 512 * 1024 && readFileSync(join(dir, f)).includes(k)));
    const secrets = back.length ? withKeys(settings["secrets"] ?? [...rest, ...stored].map((k) => ({ name: k })), hidden) : withKeys(settings["secrets"], hidden);
    const its = { ...settings, ...(secrets !== undefined && { secrets }), ...(turns && news.length && { removeEnv: news }), ...(settings["labels"] ? { labels } : {}) };
    if (Object.keys(its).length) await call("update", { id: made["id"], ...its });
    if (back.length) say(`${back.join(", ")}: in ${name} itself from now on.${every ? ` It goes on with ${many ? `those of your stored secrets its files name (${stored.join(", ") || "none"})` : "each secret you store now"}; another, it gets only where --secrets names it.` : ""}`);
  }
  if (hidden.length || back.length) made = kept.made = { ...made, secrets: [...new Set([...holds.filter((k) => !back.includes(k)), ...hidden.map((h) => h.name)])] };
  // Kept before it runs so, so whatever ends this `up`, the next begins with it.
  const has = (made["labels"] as Thing | undefined) ?? {}, kept_ = [...(keys.length ? [MENDS] : []), ...(KEYS in labels ? [KEYS] : [])].filter((k) => has[k] !== labels[k]);
  if (kept_.length) await mark((l) => ({ ...l, ...Object.fromEntries(kept_.map((k) => [k, labels[k]])) }));
  const id = made["id"], database = `${name}-db`;
  // What it holds in each hidden key's place, which it alone says, and each file of settings as it is sent: that in the key's.
  const placed = hidden.length || stays.length || back.length ? await placeholders() : [], sentAs = new Map<string, Buffer>();
  // Its setup as Windows wrote it goes as every machine reads it, before a key is looked for in it.
  const [wides, lefts] = [[] as string[], new Set<string>()];
  for (const f of sent) if (isSetup(f) && lstatSync(join(dir, f)).isFile()) {
    const its = asSent(f, readFileSync(join(dir, f)));
    if (its) sentAs.set(f, its.data), its.wide && wides.push(f), its.left.forEach((p) => lefts.add(p));
  }
  if (wides.length) say(`Written in UTF-16, as Windows does, which no tool here reads: ${wides.join(", ")}. Sent as UTF-8; your folder stays as it is.`);
  if (lefts.size) say(`Made for Windows alone, so not installed here: ${[...lefts].join(", ")}.`);
  for (const f of placed.length ? settingsFiles : []) {
    const is = (sentAs.get(f) ?? readFileSync(join(dir, f))).toString("latin1"), to = without(f, is, placed);
    if (to !== is) sentAs.set(f, Buffer.from(to, "latin1"));
  }
  // Its packages come from where the mirrors its files name have them, but where a build of it went well by the mirrors alone.
  const inImages: Setting[] = kind !== "compose" || keys.includes("source") ? [] : [...(keys.includes("pnpm") ? [PNPM] : []), ...(keys.includes("torch") || !leavesOpen(own, read) ? [] : [FOR_CPUS]), ...(saysAudit(own, read) ? [] : [AUDIT])];
  const mirrored = new Set<string>(), put_ = new Set<string>(), near = (f: string, text: string) => {
    const its = keys.includes("mirrors") ? undefined : nearer(f, text, (x) => sent.includes(x)); for (const m of its?.mirrors ?? []) mirrored.add(m);
    const set = withSettings(f, its?.text ?? text, inImages);
    for (const k of set?.keys ?? []) put_.add(k);
    return set?.text ?? its?.text ?? text;
  };
  for (const f of sent) if (holdsSources(f) && lstatSync(join(dir, f)).isFile()) {
    const is = (sentAs.get(f) ?? readFileSync(join(dir, f))).toString("latin1"), to = near(f, is);
    if (to !== is) sentAs.set(f, Buffer.from(to, "latin1"));
  }
  /** Each hidden key with its placeholder, read of the machine's own environment, which holds a change within 5 seconds. */
  async function placeholders(): Promise<{ name: string; value: string; placeholder: string }[]> {
    const its_ = [...hidden, ...stays.map((k) => ({ name: k, value: "" }))], names = [...its_.map((h) => h.name), ...back];
    for (let n = 0; ; n++) {
      const said = String((await call("exec", { id, cwd: "/", cmd: ["bash", "-c", 'for k; do echo "$k=${!k}"; done', "up", ...names] }))["stdout"] ?? ""), its = new Map(said.split("\n").map((l) => [l.split("=")[0]!, l.slice(l.indexOf("=") + 1)]));
      const lacks = names.filter((k) => PLACEHOLDER.test(its.get(k) ?? "") === back.includes(k));
      if (!lacks.length) return its_.map((h) => ({ ...h, placeholder: its.get(h.name)! }));
      if (n >= 20) throw new Error(`${name} did not take ${lacks.join(", ")} as told; nothing of your folder was sent. Run it again${lacks.some((k) => !back.includes(k)) ? `, or have ${name} hold it itself: ${again(lacks.join(","))}` : ""}.`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  if (answer) Object.assign(answer, { product, id, name, url: undefined, urls: undefined });
  const valued = [...sent.filter((f) => DOTENVS.includes(posix.basename(f))).flatMap((f) => pairs(read(f))), ...Object.entries((asked["env"] as Record<string, string> | undefined) ?? {})].map(([k, v]): [string, string] => [k, v]).concat(placed.flatMap(({ name: k, value, placeholder }): [string, string][] => [...(value ? [[k, value] as [string, string]] : []), [k, placeholder]]));
  /** The first address told; and where its top is a 404, the path its program answers at, empty where none is found ([`ERRED`]). */
  let [at0, place]: [string | undefined, string | undefined] = [undefined, undefined];
  let unlooked: Error | undefined;
  const unseen = (why: Error) => void (unlooked ??= why);
  /** The address `url` of its `service` told to whoever ran this. */
  const serves = (url: string, service?: string) => {
    if (!answer) process.stdout.write(`${service === undefined ? "" : `${service} `}${url}\n`);
    else Object.assign(answer, { url: answer["url"] ?? url, ...(service !== undefined && { urls: { ...(answer["urls"] as Thing | undefined), [service]: url } }) });
    away.push(givenAway(url, dir, sent, sentAs, unseen)), built.push(inPages(url, valued, unseen)), at0 ??= url;
  };
  /** Each file no visitor is meant to read that an address told gives them, said. */
  const away: Promise<string[]>[] = [], built: Promise<[name: string, value: string][]>[] = [], warned = async () => {
    if (place !== undefined && at0) {
      const its = place ? [] : routesOfCode(own, read), to = new URL(at0);
      to.pathname = place;
      say(`Its program has no page at its top, which answers 404.${place ? ` It answers here: ${to}` : its.length ? ` Its code names: ${its.join(", ")}` : ""}`);
    }
    const [all_, its] = [[...new Set((await Promise.all(away)).flat())], (await Promise.all(built)).flat()], [keys, marks] = [false, true].map((is) => [...new Set(its.filter(([, v]) => PLACEHOLDER.test(v) === is).map(([k]) => k))]) as [string[], string[]];
    if (unlooked) say(`Could not look from here whether its address gives away a private file or a secret (${unlooked.message}): open it yourself, and try /.env at its end.`);
    if (keys.length) say(`Whoever opens it has the value of ${keys.join(", ")}: its build put ${keys.length > 1 ? "them" : "it"} in the page's own scripts. Use ${keys.length > 1 ? "each" : "it"} on a server the page asks instead, then make a new one where it came from.`);
    if (marks.length) say(`Its page's own scripts hold the placeholder of ${marks.join(", ")}, which works in ${name} and in no visitor's browser: what the page asks with it is refused. Have a server of yours ask instead, which the page asks.`);
    if (all_.length) say(`Whoever opens it can also read ${all_.join(", ")}: it serves its whole folder. ${kind === "site" ? "Move what visitors are not meant to read out of it" : "Have it serve a folder of what visitors are meant to read alone (public/)"}, then run this again.`);
  };
  /** The address of a container's `port`, made where it has none; none where this key may make no link. */
  const linkAt = async (port: number) => ((await callRoute(t, routes["previews.create"]!, { id, port }).catch((e: unknown) => { if (!/previews:create/.test(String(e))) throw e; })) as Thing | undefined)?.["url"];
  const stack = kind === "compose" && !project.text && !project.stores ? own.filter((f) => (project.in ? f.startsWith(`${project.in}/`) && COMPOSE.test(f.slice(project.in.length + 1)) : COMPOSE.test(f))).map(read).join("\n") : undefined;
  // Kept in its machine's environment, which each start of its stack reads; one its owner gives, or its own settings say, is theirs.
  const profile = stack === undefined || "COMPOSE_PROFILES" in ((asked["env"] as Thing | undefined) ?? {}) || own.some((f) => /(^|\/)\.env$/.test(f) && ownOf(read(f)).includes("COMPOSE_PROFILES")) ? undefined : profileOf(stack);
  if (profile) {
    await call("update", { id, env: { COMPOSE_PROFILES: profile } });
    say(`Its Compose file starts only what its program needs, and keeps the program in its profile ${profile}: that one runs too. For another: --env COMPOSE_PROFILES=...`);
  }
  // What `up` itself writes of its program.
  const ownText = project.kind !== "compose" ? undefined : project.beside?.text ?? project.text;
  if (kind === "compose") for (const [of, names] of Object.entries(project.needs ?? {})) say(`It needs ${of}, and nothing in it runs one: one runs beside it on its machine, for it alone, its data kept there.${names[0] ? ` For another: --env ${names[0]}=...` : ""}`);
  const [workers, works] = [workersOf(own, read).map(([k]) => k).join(", "), kind === "compose" && project.works === true];
  if (works) say(`Its Procfile's workers run beside its web, on the same machine and databases.${made["idlePauseSeconds"] ? ` It sleeps after ${String(made["idlePauseSeconds"])} quiet seconds, and their jobs wait then. To keep it awake: npx withruntime ${product} update ${name} --idle-pause-seconds 0` : ""}`);
  // Its own Compose file says itself what runs.
  else if (workers && (kind === "app" || ownText)) say(`Not run: ${workers}, of its Procfile. Only its web is. To run them too, say each as a service in a compose.yaml, with the database they share.`);
  if (project.left) say(`Not run: ${project.left.join(", ")}, of the same workspace. To run them together, say each as a service in a compose.yaml.`);
  const { asks, env, given, inside: held } = kind === "app" || ownText || (kind === "site" && project.build) ? await wants() : NONE;
  kept.inside = held;
  /** What the project reads and nothing sets, given it: its own Postgres, made before the build that may read it, random
   * signing secrets and its own address; kept in its machine's environment, whose names alone are read here. */
  async function wants(): Promise<typeof NONE> {
    // Of pages and the program behind them, the program's folder says it; of one built in its place in a larger project, its own.
    const at = both ? both.back : kind === "compose" ? above : undefined, under = at ? own.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)) : both ? own.filter((f) => !f.startsWith(`${both.front}/`)) : own, readIts = at ? (f: string) => read(`${at}/${f}`) : read;
    const all = needsOf(under, readIts, [], kind === "site");
    if (kind !== "compose" && ![all.database, all.secrets, all.addresses, all.others].some((n) => Object.keys(n).length)) return NONE;
    const said = String((await call("exec", { id, cwd: "/", cmd: ["bash", "-c", 'while IFS= read -r -d "" v; do [[ ${v#*=} =~ ^(https://)?80-[0-9a-f]{32}[.] ]] && continue; case $v in *@"$0":*|*="$0") echo "=${v%%=*}";; esac; echo "${v%%=*}"; done < <(env -0); sed -nE "s/^(export )?(\\w+)=.*/-\\2/p" /etc/environment /etc/default/locale 2>/dev/null; true', database] }))["stdout"]).split("\n");
    // An address at its machine's port 80 is one an `up` before told it wrongly (30 Dec: no Phoenix page came alive): told again.
    // What this up gives, its machine may not hold for 5 seconds yet: without it here, one given its database's address was made another.
    const needs = needsOf(under, readIts, [...said, ...Object.keys(theirs), ...Object.keys(lacks)], kind === "site"), env: Record<string, string> = {};
    // Its own Compose file runs its databases. A secret that its .env there holds, made of the example, stays as it is; so does
    // one that a program online already does without, but its framework's own.
    if (project.kind === "compose" && project.beside && !project.stores) {
      const made = new Set(under.includes(".env") ? [] : under.filter((f) => exampleOf(f) === ".env").flatMap((f) => [...readIts(f).matchAll(/^(\w+)=/gm)].map(([, k]) => k!)));
      [needs.database, needs.secrets] = [{}, needs.secrets.filter((k) => !made.has(k) && (mine.length || /^(APP_KEY|APP_SECRET|SECRET_KEY_BASE)$/.test(k)))];
    }
    const names = Object.keys(needs.database);
    if (names.length) {
      const db = (verb: string, args: Thing) => callRoute(t, routes[`postgres.${verb}`]!, args) as Promise<Thing>;
      const there = await db("get", { id: database }).catch((e: { status?: number }) => {
        if (e.status !== 404) throw e;
        return undefined;
      });
      const marks = there?.["labels"] as Thing | undefined;
      if (there && !(label !== undefined ? marks?.[FOLDER] === folder : (same && marks?.[FOLDER] !== undefined) || (await isOf(t, routes, top, marks)))) throw new Error(`${database} is a database up did not make for this folder; set ${names[0]} yourself (npx withruntime ${product} update ${name} --env ${names[0]}=...), or give this folder another name with --name.${orSame}`);
      if (!there) {
        say(`${database}: a new Postgres database for ${names.join(", ")}${needs.tls ? ", at an address on the internet with TLS and its password, as this project's code asks (what it sends there bills as traffic out)," : label === undefined ? ", on your private network alone," : ", on a private network of the two alone,"} that sleeps while nobody uses it. What it costs: https://withruntime.com/pricing`);
        // Another's project meets its database on a network of the two alone, named by its machine's id: a network is its databases' key.
        // A name of its own each time, so one left by an up cut short stands in no later one's way.
        const own = label === undefined ? undefined : ((await callRoute(t, routes["networks.create"]!, { name: `${id}-${randomBytes(3).toString("hex")}`, members: [id] })) as Thing)["id"];
        if (own !== undefined) mine.push(["networks", own]);
        mine.push(["postgres", (await db("create", { ...alone, name: database, labels: { [FOLDER]: folder }, ...(!needs.tls && { doors: [] }), ...(own === undefined ? {} : { networks: [own] }) }))["id"]]);
      }
      // One made before with no door to the internet was said to have none: opened by its owner alone.
      const open = needs.tls ? ((await db("connection", { id: database }))["connectionString"] as string | undefined) : undefined;
      if (needs.tls && !open) say(`This project's code asks for TLS, which ${database} speaks at its public address alone, and it has none. To open it, with its password: npx withruntime postgres update ${database} --doors '[{"port":5432,"protocol":"postgres"}]', and run this again.`);
      else for (const [k, value] of Object.entries(needs.database)) env[k] = value(database, open);
    }
    for (const k of needs.secrets) env[k] = k === "APP_KEY" ? `base64:${randomBytes(32).toString("base64")}` : randomBytes(32).toString("hex");
    // A container's address is its port's own link's, made first where its program asks for it.
    const port = project.kind === "compose" && Object.keys(needs.addresses).length ? /^      PORT: "(\d+)"$/m.exec(ownText ?? "")?.[1] : undefined;
    const url = made!["url"] ?? (port && (await linkAt(Number(port))));
    if (url) for (const [k, path] of Object.entries(needs.addresses)) env[k] = heldAt(k, originAt(String(url), port && ownText), path);
    // One it will not start without, where this key may make no link to tell: its machine's own.
    else if (port) for (const [k, path] of Object.entries(needs.addresses)) env[k] = heldAt(k, `http://localhost:${port}`, path);
    if (Object.keys(env).length) say(`${name}: set ${Object.keys(env).join(", ")}, as nothing here did.${needs.secrets.length ? ` To read one: npx withruntime ${product} exec ${name} -- printenv ${needs.secrets[0]}` : ""}`);
    needs.others = needs.others.filter((k) => !ownText?.includes(`      ${k}: `));
    const asks = needs.others.length ? `It also reads, and nothing sets: ${needs.others.join(", ")}. To set one: npx withruntime up ${as} --name ${name} --env ${needs.others[0]}=...` : undefined;
    // All its machine was given, now or before, its one container gets too, by name; but what its own .env sets. Given
    // what this up
    // gives alone, its container would be made again, from the second on, with no database's address.
    const its = new Set([...said.filter((l) => l.startsWith("-")).map((l) => l.slice(1)), ...(under.includes(".env") ? ownOf(readIts(".env")) : [])]);
    const inside = [...new Set([...said.filter((k) => /^[A-Za-z_]\w*$/.test(k) && !MACHINES.test(k) && !its.has(k)), ...Object.keys(asked["env"] ?? {}), ...Object.keys(env)])];
    return { asks, inside, env: Object.keys(env).length ? env : undefined, given: !needs.theirs && (names.length > 0 || said.some((l) => l.startsWith("="))) };
  }
  const user = kind === "compose" ? { user: "root" } : {};
  // Sent and built aside: a build in the folder being served takes away what still answers from it.
  const [at, srv] = ["/var/tmp/up", homeOf(made, name)];
  // A Compose file in a folder of deployment (`in`) runs from there, as its author types it, over the whole of its project.
  const pre = project.kind === "compose" && project.in ? `${project.in}/` : "", its = `${srv}/${pre}`.replace(/\/$/, "");
  // What is written there beside the folder's own files: the Compose file it does not have, a Django project's settings
  // with the address it has here; and an app's Procfile, whose write begins its new version, so one that needs none is
  // given an empty one.
  // The port its program was found at before is published still, while it is told the same one.
  const before = ownText && !mine.length ? String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${srv}/compose${project.kind === "compose" && project.beside ? ".override" : ""}.yaml`] }))["stdout"]) : "";
  const toldAt = /^      PORT: "(\d+)"$/m, moved = toldAt.exec(before)?.[1] === toldAt.exec(ownText ?? "")?.[1] ? /^    (?:ports: \["(\d+):\1"\]|network_mode: host # \d+)$/m.exec(before)?.[0] : undefined;
  const asBefore = before.includes("    env_file: [{path: .env, required: false}]\n") ? ownText?.replace(SETTINGS_FILES, "[{path: .env, required: false}]") : ownText;
  const withHeld = (moved ? asBefore?.replace(/^    ports: .*$/m, moved) : asBefore)?.replace(/^    environment:\n/m, `$&${held.filter((k) => !ownText!.includes(`      ${k}: `)).map((k) => `      ${k}:\n`).join("")}`), inIts = withHeld && builtWith(withHeld, held);
  const aside: Record<string, string> = kind === "compose" && project.stores ? { "compose.yaml": project.stores, "compose.override.yaml": inIts! } : kind === "compose" && project.beside ? { "compose.override.yaml": inIts! } : inIts !== undefined ? { "compose.yaml": inIts } : kind === "app" && RELAYED.test(project.web ?? "") ? { ".runtime-relay.py": RELAY, ...(project.django && { [SETTINGS]: DJANGO(project.django, made["url"] ? new URL(String(made["url"])).hostname : "localhost") }) } : kind === "app" && project.django ? { [SETTINGS]: DJANGO(project.django, made["url"] ? new URL(String(made["url"])).hostname : "localhost") } : {};
  if (project.kind === "app" && project.front) Object.assign(aside, { [PAGE_AT]: PAGE, [PAGE_AT.replace("mjs", "json")]: JSON.stringify(project.front) });
  // What its author copies to make its settings, as the page says to; what was made so before stays.
  for (const [example, to] of project.kind === "compose" ? [] : project.settings ?? []) if (!all.includes(to)) {
    const was = kind === "site" ? "" : String((await call("exec", { id, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `/app/${to}`] }))["stdout"]);
    // Its own address, its database and its secrets, given above, are said there too: a program may take this file's word over its machine's. The rest
    // is as its author says it: an empty key of another's service is how a program knows to go without.
    const its = new Map([...Object.entries(env ?? {}), ...pairs(was)]);
    aside[to] = read(example).replace(/\r/g, "").replace(/^(?:export[ \t]+)?([A-Z][A-Z0-9_]*)[ \t]*=.*$/gm, (line, k: string) => (its.has(k) ? `${k}=${its.get(k)}` : line));
    say(`${to} is not in your folder: made there of ${example}. To set your own, write ${to} and run this again.`);
  }
  // Settings its Compose file reads and its folder leaves out of git, with an example beside them: made there of the example,
  // as its README says to.
  // One begun with an empty password goes on with it, as its volume was made with it; one given a random one here keeps that.
  const seals = stack === undefined || own.includes(`${pre}.env`) ? [] : sealsOf(stack), begunWith = !seals.length || anew ? "" : String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${its}/.env`] }))["stdout"]);
  const lacked = stack === undefined ? [] : [...new Set([...insistsOf(stack), ...seals.filter((k) => anew || new RegExp(`^${k}=.`, "m").test(begunWith))])].filter((k) => !(k in ((asked["env"] as Thing | undefined) ?? {})));
  const fits = plainOf(stack ?? "", lacked, [basename(realpathSync(dir)), ...(own.includes("package.json") ? [String((JSON.parse(read("package.json")) as Thing)["name"] ?? "").replace(/^@[^/]+\//, "")] : []), ...[...(stack ?? "").matchAll(/^(?:name|\s+container_name):\s*["']?([\w.-]+)/gm)].map(([, x]) => x!)]);
  // An image its owner is to name, with the Dockerfile that makes it beside: built of that one.
  const unbuilt = stack !== undefined && all.includes(`${pre}Dockerfile`) && !own.some((f) => /compose\.override\.ya?ml$/.test(f)) ? unbuiltOf(stack) : undefined;
  if (unbuilt && lacked.includes(unbuilt.name)) {
    aside[`${pre}compose.override.yaml`] = `services:\n  ${unbuilt.service}:\n    build: .\n`;
    say(`Its Compose file leaves the image of ${unbuilt.service} to you: built of its own Dockerfile. To run another: npx withruntime up ${as} --name ${name} --env ${unbuilt.name}=...`);
  }
  const gpus = stack === undefined || own.some((f) => /compose\.override\.ya?ml$/.test(f)) ? {} : gpusOf(stack), asking = Object.keys(gpus);
  if (asking.length) {
    const built = unbuilt && aside[`${pre}compose.override.yaml`] ? unbuilt.service : undefined;
    aside[`${pre}compose.override.yaml`] = `services:\n${[...new Set([...(built ? [built] : []), ...asking])].map((s) => `  ${s}:\n${s === built ? "    build: .\n" : ""}${gpus[s] ?? ""}`).join("")}`;
    say(`${asking.join(", ")} ask${asking.length > 1 ? "" : "s"} for an NVIDIA GPU, which its machine does not have: begun without one, on its CPUs.`);
  }
  /** The plain values of those that `was`, the settings made before, does not hold. */
  const plain = async (was: string): Promise<Record<string, string>> => {
    const left = Object.entries(fits).filter(([k]) => !new RegExp(`^${k}=`, "m").test(was)), page = left.some(([, is]) => is !== "admin") ? pageOf(stack!) : undefined;
    const url = page && new URL(String((await linkAt(page)) ?? `http://localhost:${page}`));
    return Object.fromEntries([...(unbuilt && lacked.includes(unbuilt.name) ? [[unbuilt.name, `${unbuilt.service.toLowerCase()}:here`]] : []), ...left.flatMap(([k, is]) => (is === "admin" ? [[k, "admin"]] : url ? [[k, is === "host" ? url.hostname : url.origin]] : []))]);
  };
  const madeUp = (given: string[], told: string[] | undefined, values: Record<string, string>) => [given.length && `a random value for ${given.join(", ")}`, told && told.map((k) => `${k}=${values[k]}`).join(", ")].filter(Boolean).join(", and ");
  // Whether its programs are handed its settings file whole: what was made up for them is said there.
  const hands = (file: string) => new RegExp(`^\\s*env_file:[^\\n]*(\\n\\s*-[^\\n]*)*?(?<![\\w.-])${file.slice(pre.length).replace(/[^\w/-]/g, "\\$&")}(?![\\w.-])`, "m").test(stack ?? ""), handsIt = hands(`${pre}.env`);
  for (const example of stack === undefined ? [] : own.filter((f) => exampleOf(f) && !all.includes(exampleOf(f)!) && ([".env", `${pre}.env`].includes(exampleOf(f)!) || stack.replace(/\$\{\w+:?-([^{}]*)\}/g, "$1").includes(exampleOf(f)!)))) {
    const [to, top] = [exampleOf(example)!, exampleOf(example) === `${pre}.env`];
    const was = untouched ? "" : String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${srv}/${to}`] }))["stdout"]) + (hands(to) ? Object.entries(lacks).map(([k, v]) => `\n${k}=${v}`).join("") : "");
    const values = top ? { ...foldersOf(read(example), stack ?? ""), ...(await plain(was)) } : {}, { text, given, told } = envOf(read(example), top ? lacked : [], was, (k) => drawnOf(stack ?? "", k, randomBytes(32).toString("hex")), stack, values), up = madeUp(given, told, values);
    aside[to] = text;
    say(`${to} is not in your folder: made there of ${example}${up && `, with ${up}`}. To set your own, write ${to} and run this again.`);
  }
  // An image made here of its source takes all of it: what its author's own Dockerfile was to be spared is said for that one.
  if (kind === "compose" && project.text && keys.includes("source") && all.includes(".dockerignore")) aside[".dockerignore"] = "**/node_modules\n**/.git\n**/.venv\n**/__pycache__\n";
  // Its program's configuration that a service mounts, in the same way: as its example is, or as it was changed there.
  for (const example of stack === undefined ? [] : own.filter((f) => { const to = configOf(f); return to && !all.includes(to) && !own.some((o) => o < f && configOf(o) === to) && new RegExp(`(^|[\\s"':/-])${to.slice(to.startsWith(pre) ? pre.length : 0).replace(/[^\w/]/g, "\\$&")}(?=[\\s"':}]|$)`, "m").test(stack); })) {
    const to = configOf(example)!, was = untouched ? "" : String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${srv}/${to}`] }))["stdout"]);
    aside[to] = was || read(example);
    say(`${to} is not in your folder: made there of ${example}. To set your own, write ${to} and run this again.`);
  }
  // With no example either, what its Compose file will not start without, but what names a place or a person (`${SECRET_KEY:?}` alone).
  if (stack !== undefined && !all.includes(`${pre}.env`) && !aside[`${pre}.env`] && lacked.length) {
    const was = untouched ? "" : String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${its}/.env`] }))["stdout"]);
    const values = await plain(was), { text, given, told } = envOf("", lacked, was, (k) => drawnOf(stack ?? "", k, randomBytes(32).toString("hex")), "", values), names = lacked.filter((k) => given.includes(k) || told?.includes(k));
    if (text.trim()) aside[`${pre}.env`] = `${text.trim()}\n`;
    if (names.length) say(`Its Compose file does not start without ${names.join(", ")}: given ${told ? madeUp(given, told, values) : "a random value each"}, kept in ${its}/.env there. To set your own, write ${pre}.env and run this again.`);
  }
  // An .env written since, which leaves out what was made for it there: that stays, its database's password among it.
  if (stack !== undefined && own.includes(`${pre}.env`) && !untouched) {
    const wrote = read(`${pre}.env`), left = lacked.filter((k) => !ownOf(wrote).includes(k));
    const was = !left.length ? "" : String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${its}/.env`] }))["stdout"]);
    const kept = was.split("\n").filter((l) => left.some((k) => l.startsWith(`${k}=`)));
    if (kept.length) {
      aside[`${pre}.env`] = `${wrote.trimEnd()}\n${kept.join("\n")}\n`;
      say(`${pre}.env says nothing for ${kept.map((l) => l.split("=")[0]).join(", ")}: kept as made there before.`);
    }
  }
  // And what neither its example nor its owner names.
  if (handsIt && !all.includes(`${pre}.env`)) {
    const file = `${pre}.env`, text = aside[file] ?? "", was = untouched ? "" : String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${srv}/${file}`] }))["stdout"]);
    const more = Object.entries({ ...Object.fromEntries(pairs(was)), ...lacks }).filter(([k]) => !new RegExp(`^${k}=`, "m").test(text));
    if (more.length) aside[file] = `${text}${more.map(([k, v]) => `${k}=${v}\n`).join("")}`;
  }
  if (project.kind === "compose" && project.beside && !project.stores) say("Its Compose file runs only what the program beside it needs: that program runs with them, on the same machine's own network.");
  const beside = { Procfile: kind === "app" && project.web ? `${worker ? "worker" : "web"}: ${project.django ? project.web.replace("; ", given ? "; python manage.py migrate --noinput && " : own.some((f) => f.endsWith(".py") && /sqlite/i.test(read(f))) ? "; python -m runtime_settings; " : "; ") : project.web}\n` : own.includes("Procfile") ? read("Procfile") : "\n" };
  // What its author does once, before the first start, is done with none of its owner's settings there: no step of a page ever reaches what those open.
  const once = project.kind !== "compose" && (mine.length || kind === "site") ? project.once : undefined, later = once ? sent.filter((f) => KEYS_OF_OWNER.test(f) && !exampleOf(f) && !/example|sample|template/i.test(f)) : [];
  /** The files `its` of the folder put there, those that held a hidden key without it. */
  const put = async (its: string[]) => {
    const whole = its.filter((f) => !sentAs.has(f));
    if (whole.length || !its.length) await call("uploadFolder", { id: name, path: at, ...user, data: tarOf(dir, whole) });
    for (const f of its) if (sentAs.has(f)) await call("write", { id: name, path: `${at}/${f}`, mode: (statSync(join(dir, f)).mode & 0o777).toString(8), data: sentAs.get(f)! });
  };
  // By its name, which goes to the API's own address: a file call by an ID goes to the machine's, where a key kept as a
  // hidden secret is never filled in and a network that allows the API alone does not reach.
  await call("write", { id: name, path: `${at}.sent.new`, data: Buffer.from(`${[...new Set([...sent, ...Object.keys(aside), ...(kind === "app" ? ["Procfile"] : [])])].join("\n")}\n`) });
  await put(sent.filter((f) => !later.includes(f)));
  // What up says there of how the project runs is no part of its image: a setting changed in it would build again all that follows the image's copy of its folder.
  const ours = ["compose.yaml", "compose.override.yaml"].filter((f) => f in aside && !all.includes(f));
  if (ours.length) aside[".dockerignore"] = `${aside[".dockerignore"] ?? (all.includes(".dockerignore") ? read(".dockerignore") : "")}\n${ours.join("\n")}\n`;
  for (const [f, text] of Object.entries(aside)) await call("write", { id: name, path: `${at}/${f}`, data: Buffer.from(near(f, text)) });
  if (mirrored.size) say(`Its files fetch packages from ${[...mirrored].sort().join(", ")}, near their author and far from here: fetched from where those have them. Your folder stays as it is.`);
  if (put_.has("torch")) say("Its PyTorch is installed as the build for CPUs: the usual one brings 5 GB for a graphics card, which this machine has none of. Your folder stays as it is.");
  if (put_.has("audit")) say("npm's report of known weaknesses is left out of its image's build, which would wait up to a minute for it: npm audit gives it.");
  kept.changed = [...(mirrored.size ? ["mirrors"] : []), ...(put_.has("torch") ? ["torch"] : [])];
  // A web app's own build is always given its commit; an image's only where it asks, since each new commit makes such an image anew.
  const commits = stamped.flatMap((r, n) => { const its = commitOf(join(dir, r)); return its ? [{ ...its, to: quoted(posix.join(srv, r)), from: `${at}.git${n || ""}` }] : []; }), [commit] = commits;
  for (const c of commits) await call("write", { id: name, path: c.from, data: c.pack });
  say(`${name}: ${sent.length} files sent`);

  // The addresses alone go to standard output, so a build's lines go to the other.
  // Node takes half of a machine's memory at most by itself, and a build of many pages ends short of it with the other half free.
  const room = 'export NODE_OPTIONS="${NODE_OPTIONS:-} --max-old-space-size=$(awk \'/^MemTotal/ {print int($2 * 0.8 / 1024)}\' /proc/meminfo)"; ';
  const run = async (script: string) => ((await called(t, routes, `${product}.exec`, { id, ...user, cwd: at, env: env && { ...(asked["env"] as Thing | undefined), ...env }, cmd: ["bash", "-c", script, PUT, MOUNTS] })) as Thing)["exitCode"];
  if (once) {
    say("What its author does once, before the first start, is done there now, with none of your settings.");
    const its = Object.keys(env ?? {}).map((k) => `${k}="$${k}" `).join("");
    await run(`{ [ -e ${at}.once ] && [ ${kind} = app ]; } || { env -i HOME="$HOME" PATH="/tmp/once/bin:$PATH" LANG=C.UTF-8 CI=1 VIRTUAL_ENV=/tmp/once UV_PROJECT_ENVIRONMENT=/tmp/once ${its}timeout 180 bash -c ${quoted(`{ [ ! -e requirements.txt ] && [ ! -e pyproject.toml ]; } || uv venv -q --allow-existing /tmp/once; pip() { uv pip "$@"; }; ${once}; [ -n "$bad" ] || touch ${at}.once`)}; } >&2`);
    if (later.length) await put(later);
  }
  // A file made there of its example is there for each build after.
  const copies = kind === "app" && !mine.length ? [...(project.once ?? "").matchAll(/\{ cp (?:-\w+ )?[\w./-]+ ([\w./-]+); \}/g)].map(([, to]) => to!) : [];
  if (copies.length) await run(`for f in ${copies.map(quoted).join(" ")}; do [ -e "$f" ] || [ ! -f "/app/$f" ] || cp -p "/app/$f" "$f"; done`);
  const putIn = (...args: string[]) => `python3 -I -c "$0" ${args[0]} ${args[1]} "${args[2] ?? ""}" "npx withruntime ${product} exec ${name}${kind === "compose" ? " --user root" : ""}" ${args.slice(3).join(" ")}`;
  // What the last one sent and this one did not goes, so no build sees it.
  // Nor the lock its last build wrote from another tool's: Bun reads its own alone, and would keep the versions of the first deploy for good.
  const locks = kind === "compose" ? [] : [...new Set(sent.filter((f) => /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock)$/.test(f)).flatMap((f) => ["bun.lock", "bun.lockb"].map((l) => f.replace(/[^/]*$/, l))))].filter((f) => !sent.includes(f));
  const gone = `if [ -f ${at}.sent ]; then LC_ALL=C comm -23 <(LC_ALL=C sort ${at}.sent) <(LC_ALL=C sort ${at}.sent.new) | tr '\\n' '\\0' | (cd ${at} && xargs -0r rm -f --); fi; mv ${at}.sent.new ${at}.sent${locks.length ? ` && (cd ${at} && rm -f -- ${locks.map(quoted).join(" ")})` : ""}`;
  const keeps = project.kind === "compose" && Boolean(project.text ?? project.beside), begins = keeps ? KEEPS(srv) : BEGINS;
  let began = (made!["start"] as { cmd?: string[] } | undefined)?.cmd?.[2];
  if (keeps) {
    // There before its folder changes, so whatever ends this up, its machine's next boot keeps the app's files too.
    await call("write", { id: name, path: `${srv}.up`, data: Buffer.from(KEPT) });
    if (began && began !== begins) {
      await call("exec", { id, ...user, cwd: "/", cmd: ["touch", "/run/up"] });
      await call("update", { id, start: { cmd: ["bash", "-c", (began = begins)], cwd: srv, user: "root" } });
    }
  }
  // A build that changes nothing makes the same image, so Compose leaves its container alone: BuildKit's own note of when it built is left out.
  // A repository there already is its owner's, never touched.
  const repository = commit && `gits=(); trap 'rm -rf "\${gits[@]}" ${commits.map((c) => c.from).join(" ")}' EXIT; ${commits.map((c) => `[ -f ${c.to}/.git ] || [ -e ${c.to}/.git/HEAD ] || { gits+=(${c.to}/.git); (cd ${c.to} && git init -q && ${c.said(c.from)}) || true; }; `).join("")}`;
  const byHand = kind === "compose" ? firstOf(own, read) : [];
  for (const { at } of byHand) say(`A Dockerfile of it copies what ${at || "its top"} builds, which is not in your folder: built there first.`);
  // On its author's computer the folder is the author's, the first user's, which is whom an image's own user most often is: what it mounts it may write
  // there. A stack that is there already keeps whose it is.
  const owned = `{ [ -e ${srv} ] || install -d ${mine.length ? "-o 1000 -g 1000 " : ""}${srv}; } && chown -hR "$(stat -c %u:%g ${srv})" ${at} && export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'`;
  const builds = stack === undefined || (/^\s*build\s*:/m.test(stack) && !PACKED.test(stack));
  const compose = `{ ${HUB}; } && ${builds ? `{ ${UNPACKED}\n} && ` : ""}${owned} && ${putIn(srv, `${srv}.put`, `${srv}.sent`)} && cd ${its} && rm -rf ${at} && { ${repository ?? ""}true; } && { ! head -1 compose.override.yaml 2> /dev/null | grep -q '^# Put here by up' || docker compose config -q 2> /dev/null || rm -f compose.override.yaml; } && { ${GONE}; } && ${byHand.map((s) => `(cd ${srv}/${quoted(s.at || ".")} && ${s.run}) && `).join("")}{ docker compose config --format json 2> /dev/null | python3 -I -c "$1"; } && { ${RESTED}; } && BUILDX_NO_DEFAULT_ATTESTATIONS=1 docker compose ${begins !== BEGINS ? `build && python3 -I ${srv}.up` : "up -d --build --quiet-pull --remove-orphans"}${began === begins ? "" : " && touch /run/up"}`;
  // Then put in place whole, each file a new one: one the version before still reads is never written into. A site is
  // what its folder, or its build, holds and nothing else.
  const of = kind === "site" && project.from ? `${project.from}/` : "", functions = kind === "site" ? project.functions : undefined;
  const from = kind === "compose" || !project.build ? "." : kind === "site" && project.out ? project.out : BUILT.filter((d) => d !== "public" || !sent.includes(`${of}public/index.html`)).map((d) => `${of}${d}`).join(" ");
  // Else the page nearest the top that the build itself wrote, wherever its settings say.
  const wrote = kind === "site" && project.build ? `find . \\( -name node_modules -o -name '.*' ! -name . \\) -prune -o -name index.html -newer ${at}.sent -printf '%d %h\\n' | sort -n | head -1 | cut -d' ' -f2-` : "true";
  const fresh = kind === "app" && project.build && own.some((f) => /(^|\/)package\.json$/.test(f) && /"next"\s*:/.test(read(f))) ? `python3 -I -c ${quoted(FRESH)} ${at} /app` : undefined;
  const publish = kind === "app"
    ? `${putIn("/app", "/app/.runtime-up", "", ".runtime-up", "Procfile", "node_modules", ".next", ".output", "dist", "build", ".svelte-kit", ".venv")}${fresh ? ` && ${fresh}` : ""}`
    : `{ ${kind === "site" && project.bare ? `d=${project.out ?? "$(mktemp -d)"}; ` : `for d in ${from}; do [ ! -f "$d/index.html" ] || break; done; [ -f "$d/index.html" ] || d=$(${wrote}); [ -f "$d/index.html" ] || { echo "The build wrote no index.html (looked in ${from})."; exit 1; }; `}${functions ? BESIDE(at, functions, quoted(new URL(String(made!["url"] ?? "https://localhost")).origin), kind === "site" && project.bare) : ALONE}; ${kind === "site" && (project.build || functions || project.bare) ? `${SHOWS(keysOf.map(quoted), functions ? ["node_modules", ...BESIDES(functions)] : [], project.bare === true)}; ` : ""}${kind === "site" && project.bare ? "" : `${ELSEWHERE}; `}python3 -I -c ${quoted(RULES)} "$d" ${quoted(of)} ${(functions ?? []).map(quoted).join(" ")}; ${TOLD}; cp -a --remove-destination "$d/." /site/ && (cd /site && find . -type f -print0) | (cd "$d" && while IFS= read -r -d '' f; do [ -e "$f" ] || rm -f "/site/$f"; done); ${RETIRED}; }`;
  // An install that sets up Git's hooks ends where there is no repository, and a build may ask it for its version: its build alone is given one.
  const builds_ = kind !== "compose" && project.build && `(${room}trap 'rm -rf .git ${at}.git' EXIT; git init -q; ${commit ? `{ ${commit.said(`${at}.git`)}; } || true; ` : ""}${project.build})`;
  // A copy of what this very checkout runs as already begins from that build. Each other up builds, since what a build fetches may be new.
  const stamp = `python3 -I -c ${quoted(STAMP)} ${at} ${createHash("sha256").update(String(builds_)).digest("hex")} ${Object.keys(kind === "compose" ? {} : needsOf(own, read).database).join(" ")}`;
  const build = builds_ && `{ s=$(${stamp}); if ${kept.copied ? `[ "$s" = "$(cat ${at}.built 2> /dev/null)" ]` : "false"}; then echo "The same code and settings as what it was copied of: its build is there."; else rm -f ${at}.built; ${builds_} && echo "$s" > ${at}.built; fi; }`;
  // What did not go well there changed nothing, and the program is online all the same: it is its owner's to see.
  const by = given && kind === "app" && !project.migrate ? project.tables : undefined, there = by?.at.replace(/\/$/, ""), holdsSome = by?.once && !(await tableless()), redo = by && `npx withruntime ${product} exec ${name} --cwd /app${there && `/${there}`} ${by.again}`;
  const tables = by && !holdsSome && `{ (${there && `cd ${there} && `}{ [ -e node_modules ] || bun install; } && ${by.run}) || echo ${quoted(`Its database is as it was: that did not end well. To run it yourself: ${redo}`)}; }`;
  // Before the build, which may read what it holds.
  // Beside its folder too: the database of a project whose program is in a folder of it is often at the top.
  const reads = (f: string) => (f.startsWith("../") ? over!.read(f.slice(3)) : read(f)), named_ = (of: string[]) => of.map((f) => f.replace("../", "")).join(", ");
  const schema = given && kind === "app" && !project.migrate && !project.tables && !tablesOf(own, read) ? [schemaOf(own, read, "postgres"), ...(over?.files.some((f) => f.endsWith(".sql")) ? [schemaOf([...own, ...over.files.map((f) => `../${f}`)], reads, "postgres")] : [])].find((s) => s.run.length || s.left.length) : undefined, bySql = (f: string) => `npx withruntime postgres exec -i ${database} -- psql -U postgres postgres < ${quoted(f.replace("../", ""))}`;
  if (schema?.run.length && (await tableless())) {
    const ran = (await callRoute(t, routes["postgres.exec"]!, { id: database, cwd: "/", cmd: FROM_SQL, stdinText: asSql(schema.run, reads) })) as Thing;
    if (ran["exitCode"] === 0) say(`Its database had no tables: made once, by ${named_(schema.run)}`);
    else say(`Its database had no tables, and ${named_(schema.run)} did not make them:\n${whereIn(schema.run, reads, String(ran["stderr"] ?? "")).replaceAll("../", "").trim().split("\n").slice(-6).join("\n")}\n${(await tableless()) ? "It has none still" : "It has some of them now"}. Once that is mended: ${(await tableless()) ? "run this again" : bySql(schema.run[0]!)}`);
  }
  const code = await run(kind === "compose" ? `{ ${gone} && ${compose}; } >&2` : `{ ${[gone, build, given && kind === "app" && project.migrate, tables, publish].filter(Boolean).join(" && ")}; } >&2`);
  if (asks) say(asks);
  if (holdsSome && code === 0) say(`Its database's tables stay as they are. Where your code changed them since: ${redo}`);
  // Settings the folder leaves out of git: what its start says it lacks.
  const insists = code === 0 || stack === undefined ? [] : insistsOf(stack).filter((k) => !ownOf(aside[`${pre}.env`] ?? (own.includes(`${pre}.env`) ? read(`${pre}.env`) : "")).includes(k));
  const told = code === 0 || stack === undefined ? "" : String((await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", UNREAD, "up", ...insists] }))["stdout"]);
  const [unset, unread, guards] = [/^unset (.+)$/gm, /^lacks (.+)$/gm, /^guards (.+)$/gm].map((r) => [...told.matchAll(r)].map(([, x]) => x!).sort()) as [string[], string[], string[]];
  // Files git leaves out, with no example of theirs: made there, and what its program then says it lacks is mended as any other's.
  const bare = unread.filter((f) => !own.some((x) => exampleOf(x) === f));
  if (unmet() && !unset.length && bare.length === unread.length && bare.length + guards.length) {
    await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", MADE, "up", String(bare.length), ...bare, ...guards] });
    say(`Its Compose file reads ${[...bare, ...guards].join(", ")}, not in your folder: made there, ${[bare.length && "empty", guards.length && "a random secret in each of its secrets"].filter(Boolean).join(", and ")}. To use your own, write ${bare.length + guards.length > 1 ? "them" : "it"} here and run this again.`);
    return MENDED;
  }
  // One that is a link may be another project's too: never copied over.
  const first = all.includes(".env") || aside[".env"] ? undefined : own.find((f) => exampleOf(f) === ".env");
  if (unset.length) say(`Its Compose file does not start without a value for ${unset.join(", ")}: ${first ? `cp ${first} .env and set each there` : "set each in .env"}, or run up with ${unset.map((k) => `--env ${k}=...`).join(" ")}`);
  if (unread.length) say(`Its Compose file reads ${unread.join(", ")}, not in your folder: ${unread.map((f) => [own.find((x) => exampleOf(x) === f), f]).map(([x, f]) => (x ? `cp ${x} ${f}` : `write ${f}`)).join(" && ")}, set your own values, and run this again`);
  /** Asked by its own name, never by one like it: a program that takes that name alone refuses every other, as it should. */
  const itsHost = () => (made?.["url"] ? new URL(String(made["url"])).hostname : ""), asIts = (host = "", at = "") => (host ? { env: { ITS_NAME: at + host } } : {});
  type Look = { left: Record<string, [state: string, why: string, logs: string]>; quiet: number[]; ps: string; local?: number[]; works?: boolean };
  const looked = async (...of: string[]) => JSON.parse(String((await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", 'python3 -I -c "$0" "$@"', LOOK, ...of], ...asIts(/^\d+-([0-9a-f]{32}\..+)$/.exec(itsHost())?.[1], "%d-") }))["stdout"])) as Look;
  if (code !== 0) {
    if (kind === "compose") for (const [service, [, why, logs]] of Object.entries((await looked().catch(() => undefined))?.left ?? {})) say(`${service}: ${why}. Its last lines:\n${logs}`);
    if (kept.changed.length && mends(undefined, unmet() ? "any" : "only")) return MENDED;
    return failed(Number(code ?? 1));
  }

  if (kind === "compose") {
    await call("update", { id, env, start: { cmd: ["bash", "-c", begins], cwd: its, user: "root" } });
    const ps = await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", "docker compose ps --format json; docker compose config --format json | tr -d '\\n'"] });
    const published = portsOf(String(ps["stdout"]));
    // What was moved there before (below) is at the port that says so.
    const there = project.text ? /^    network_mode: host # (\d+)$/m.exec(inIts ?? "")?.[1] : undefined;
    if (there) published.shared = [{ service: "app", port: Number(there) }];
    // Its services on its machine's own network publish nothing, and listen all the same (28 Dec: 13 of 450 strangers' projects).
    if (!there && !project.beside && published.shared.every((p) => STORE(p.port)) && /"network_mode":\s*"host"/.test(String(ps["stdout"]))) {
      const { ports, logs } = JSON.parse(String((await call("exec", { id, ...user, cwd: its, cmd: ["python3", "-I", "-c", HOSTED] }))["stdout"])) as { ports: typeof published.shared; logs: string };
      if (ports.length) say(`On its machine's own network: ${ports.map((p) => `${p.service} listens on port ${p.port}`).join(", ")}`);
      else if (!published.shared.length) return say(`Its services are on its machine's own network, and none listened at a port within 60 s. What they say:\n${logs}`), failed(1);
      published.shared.unshift(...ports);
    }
    // One that publishes no port at all is given an address where a service of it answers: published there beside its own file, on its machine alone.
    if (!published.shared.length && !published.kept.length && !worker && !project.beside && !project.text && !own.some((f) => /compose\.override\.ya?ml$/.test(f))) {
      const ports = ((JSON.parse(String((await call("exec", { id, ...user, cwd: its, cmd: ["python3", "-I", "-c", EXPOSED.replace("PAGELESS", JSON.stringify(PAGELESS_))] }))["stdout"]) || "{}") as { ports?: typeof published.shared }).ports ?? []).filter((p, i, all) => all.findIndex((x) => x.port === p.port) === i);
      const once_ = ports.filter((p, i) => ports.findIndex((x) => x.service === p.service) === i);
      if (once_.length) {
        await call("write", { id: name, path: `${srv}/${pre}compose.override.yaml`, data: Buffer.from(publishing(aside[`${pre}compose.override.yaml`] ?? "", once_)) });
        if (Number((await call("exec", { id, ...user, cwd: its, cmd: ["docker", "compose", "up", "-d", "--no-build"] }))["exitCode"]) === 0) {
          say(`Its Compose file publishes no port. What answers in it has an address all the same: ${once_.map((p) => `${p.service}, at its port ${p.port}`).join("; ")}.`);
          published.shared = once_;
        }
      }
    }
    // Beside its databases, the program alone is shared: theirs are its own machine's.
    let { shared: ports, kept } = worker ? { shared: [], kept: [] } : both ? { shared: [{ service: "page", port: project.beside!.port }, { service: "runtime-app", port: both.port }, ...(both.serves ? [{ service: "front", port: both.serves }] : [])], kept: [] } : project.beside ? { shared: [{ service: "runtime-app", port: project.beside.port }], kept: [] } : published;
    // A database's port is looked at with the others, and has a link only where the stack has no other.
    let pages = both ? ports.slice(0, 1) : [PAGELESS, STORE].map((not) => ports.filter((p) => !not(p.port))).find((its) => its.length) ?? ports;
    const stores = both ? [] : ports.filter((p) => !pages.includes(p));
    // Live is that it answers, as a web service's is, never Docker's word that it began: of 27 public
    // projects that began, 11 answered nothing.
    let [look, untold]: [Look, boolean] = [{ left: {}, quiet: [], ps: "" }, false];
    // Each link once, the moment its service answers: one that waits for its settings held back another's for 60 s (25 Dec).
    // One moved to its machine's own network now, whose link is new; at a later `up` its owner's word on who may open it stands.
    let own_ = false;
    const linked = new Set<number>(), closed: number[] = [], slow: Record<string, string> = {};
    const share = async (its: typeof ports, print = true) => {
      for (const { service, port } of its.filter((p) => !linked.has(p.port))) {
        linked.add(port);
        // Told the name its program answers to, each time: one that needs it no more is told its own again.
        const local = look.local?.includes(port), link = async (more: Thing) => (await callRoute(t, routes["previews.create"]!, { id, port, ...more }).catch((e: unknown) => { if (!(untold = /previews:create/.test(String(e)))) throw e; })) as Thing | undefined;
        let p = await link({ ...(local && { host: "localhost" }), ...(own_ && { visibility: "private" }) });
        if (p?.["host"] === "localhost" && !local) p = await link({ host: "public" });
        if (!p) continue;
        if (p["token"]) closed.push(port);
        if (local) say(`${service} answers only as localhost:${port}, so its link tells it that name: every visitor is a local one to it.`);
        const url = `${String(p["url"])}${p["token"] ? `?runtime_preview_token=${String(p["token"])}` : ""}`;
        if (print) serves(url, service);
        else slow[service] = `${slow[service] ?? ""} ${url}`;
      }
    };
    let [waited, starting, heard] = [0, false, undefined as string | undefined];
    const words: Record<string, string> = {};
    /** Whether the one service answers a page or data at `port` of its own network's own address. */
    const pageAt = async (port: string) => ((await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", `p=$(docker inspect -f '{{.State.Pid}}' $(docker compose ps -q ${ports[0]!.service} | head -1)) && nsenter -t $p -n curl -s -m 5 -o /dev/null -w '%{http_code} %{content_type}' http://127.0.0.1:${port}/ | grep -qE '^(3|(2..|401|403|404) .*(text/|json))'`] })) as Thing)["exitCode"] === 0;
    for (let left = ANSWERS_WITHIN_S; ports.length && left > 0 && waited < STARTS_WITHIN_S; waited += 5) {
      look = await looked(...ports.map((p) => `${p.service}:${p.port}`));
      await share(pages.filter((p) => !look.left[p.service]));
      const waits = Object.entries(look.left).filter(([, [state]]) => state === "starts" || state === "loops").map(([service]) => service);
      if (!waits.length) break;
      left -= 5;
      // One that ends each time it begins says why at once.
      if (unmet() && Object.values(look.left).some(([state, , logs]) => /^(loops|ended)$/.test(state) && mends(logs))) break;
      const over = waits.map((s) => { const [state, why, logs] = look.left[s]!, was = words[s]; words[s] = logs; return state === "loops" && endsForGood(Number(/again (\d+) times/.exec(why)?.[1]), was, logs); });
      if (unmet() && over.every(Boolean)) break;
      // A program that never read the port it is told listens at its own: where `up` wrote its service, that one is published instead, as a web
      // service's is found ("listens on *:3000, not on 0.0.0.0:8080"). Beside its databases it is on its machine's own network, where the port is open as it
      // is.
      const on = (project.text || (project.beside && !both)) && Object.values(look.left).length === 1 ? /listens on (.*), not on/.exec(Object.values(look.left)[0]![1])?.[1] ?? "" : "";
      // One that listens to its own container alone is reached by nobody: on its machine's own network a link reaches it there, as a link's visitor comes
      // to that address, and no other machine does. At another port than it is told, only a page still alone there as the wait ends is it: not a debugger.
      const alone = (project.text || (project.beside && !both)) && ports.length === 1 ? /^(?:127\.0\.0\.1|\[::ffff:127\.0\.0\.1\]):(\d+)$/.exec(on)?.[1] : undefined;
      if (alone && (Number(alone) === ports[0]!.port ? heard === on : left <= 0 && (await pageAt(alone)))) {
        const code = project.beside ? 0 : ((await call("exec", { id, ...user, cwd: srv, cmd: ["bash", "-c", `sed -i -E 's/^    ports: .*$/    network_mode: host # ${alone}/' compose.yaml && python3 -I ${srv}.up >&2`] })) as Thing)["exitCode"];
        if (code !== 0) break;
        say(`${ports[0]!.service} listens to its own machine alone, at ${on}: its link goes there, and is yours alone, as every visitor is a local one to it, whom it may ask for no login.`);
        pages = ports = [{ service: ports[0]!.service, port: Number(alone) }];
        [own_, heard, left] = [true, undefined, Math.max(left, 15)];
        continue;
      }
      const its_ = [...new Set([...on.matchAll(/(?:^|, )(?:\*|0\.0\.0\.0|\[::\]):(\d+)/g)].map(([, at]) => at!))], many = its_.length > 1 && ports.length === 1 ? its_.join(" ") : undefined;
      let own = its_.length === 1 ? its_[0] : undefined;
      // Of several, twice the same, the one that answers a page: not its encrypted twin, nor its metrics before it.
      if (many && many === heard) for (const p of its_) if (!own && (await pageAt(p))) heard = own = p;
      if (own && own === heard) {
        const code = project.beside ? 0 : ((await call("exec", { id, ...user, cwd: srv, cmd: ["bash", "-c", `sed -i -E 's/^    ports: .*$/    ports: ["${own}:${own}"]/' compose.yaml && python3 -I ${srv}.up >&2`] })) as Thing)["exitCode"];
        if (code !== 0) break;
        say(`${ports[0]!.service} listens on port ${own}, not on the ${ports[0]!.port} it is told: its address goes there.`);
        pages = ports = [{ service: ports[0]!.service, port: Number(own) }];
        heard = undefined;
        continue;
      }
      heard = alone ? on : own ?? many;
      if (!waited) say(`${name}: ${waits.join(", ")} began and does not answer yet; waiting up to ${ANSWERS_WITHIN_S} s`);
      if (left >= 15 || !look.works || !waits.some((s) => /listens on nothing|still starting/.test(look.left[s]![1]))) continue;
      left = 15;
      if (!starting) say(`${name}: still at its first start, its CPU busy; waiting for as long as that lasts`);
      starting = true;
    }
    await share(pages.filter((p) => look.left[p.service]?.[0] === "starts"), false);
    // With no port to ask, live is that each still runs a few seconds on.
    if (!ports.length) await call("exec", { id, cwd: "/", cmd: ["sleep", RUNS_FOR_S] }), (look = await looked());
    if (worker && !Object.keys(look.left).length) say(`${name} runs. It answers no visitor, so it has no address. What it says: npx withruntime containers exec ${name} --user root -- docker compose --project-directory ${its} logs`);
    else if (!ports.length) say(`${name} runs, and its Compose file publishes no port, so it has no address: publish one (ports: ["8080:8080"]) and run this again.`);
    if (stores.length) say(`Not shared, as no browser opens it: ${stores.map((p) => `${p.service} ${p.port}`).join(", ")}`);
    if (kept.length) say(`Not shared, as its Compose file keeps them on its own machine: ${kept.map((p) => `${p.service} ${p.port}`).join(", ")}`);
    if (look.quiet.length) say(`Nothing answers at port ${look.quiet.join(", ")} yet, which its services publish too.`);
    const dead = Object.entries(look.left).filter(([, [state]]) => state !== "off");
    for (const [service, [, why, logs]] of dead) say(`${service} does not answer${slow[service] ? ` after ${waited} s; if it is only slow, it will at${slow[service]}` : ""}: ${why}. Its last lines:\n${logs}`);
    if (dead.length) say(`${look.ps}Mend it and run this again. All it says: npx withruntime containers exec ${name} --user root -- docker compose --project-directory ${its} logs`);
    if (untold && !dead.length) say(UNTOLD(name));
    for (const port of dead.length ? [] : closed) {
      const share = `npx withruntime previews create ${String(id)} --port ${port}`;
      say(`${closed.length > 1 ? `Port ${port}: the` : "The"} link is private and opens for a day. A new link: ${share}. For everyone: ${share} --visibility public`);
    }
    if (!dead.length && pages.length === 1 && (await erred(pages[0]!.port, `cd ${its} && docker compose logs --no-log-prefix --tail 40 ${pages[0]!.service === "page" ? "runtime-app" : pages[0]!.service} 2>&1`, { at: its, service: pages[0]!.service === "page" ? "runtime-app" : pages[0]!.service, made: given ? database : "" }))) return MENDED;
    // Pages that came stay, with why what is behind them does not: its owner mends that, and neither folder alone is the project.
    await warned();
    if (both && dead.length && !look.left["page"] && !look.left["front"]) return unmet() && mends() ? MENDED : (say(mendOf(project, as, label !== undefined, valued)), -1);
    if (untabled && !(UNMET in ((made?.["labels"] as Thing | undefined) ?? {}))) await mark((l) => ({ ...l, [UNMET]: "yes" }));
    return dead.length ? failed(1) : untabled ? 0 : online();
  }
  // A web service begins its new version on its files' update, beside the old one, and answers once it serves.
  const now = kind === "app" ? await call("update", { id, env, files: beside }) : await call("get", { id });
  if (worker) {
    // It listens nowhere, so live is that it still runs a few seconds on: a wrong token ends it at once, and it begins again.
    await call("exec", { id, cwd: "/", cmd: ["sleep", RUNS_FOR_S] });
    const start = (await call("get", { id }))["start"] as Thing | undefined, last = String(start?.["lastLines"] ?? "");
    if (Number(start?.["ends"] ?? 0) > 0) return (
      say(`${name}'s program ended${start!["exitCode"] === undefined ? "" : ` (exit ${String(start!["exitCode"])})`} and is begun again each time it does. ${last ? `Its last lines:\n${last}` : "It printed nothing."}\nMend it and run this again; or delete it, as it is billed until then: npx withruntime workers delete ${name}`), failed(1)
    );
    const p = start?.["processId"], read = p && `npx withruntime workers process-output ${name} ${String(p)}`;
    const says = !p ? "" : ((((await callRoute(t, routes["workers.processOutput"]!, { id, process: p }).catch(() => undefined)) as { chunks?: { text?: string }[] } | undefined)?.chunks ?? []).map((c) => c.text ?? "").join("").trimEnd().split("\n").slice(-10).join("\n"));
    say(`${name} runs, and is begun again whenever it ends. It answers no visitor, so it has no address.${says ? ` It says:\n${says}` : ""}${read ? `\nTo read more: ${read}` : ""}`);
    return online();
  }
  const ready = (now["ready"] as Thing | undefined)?.["state"];
  if (ready !== undefined && ready !== "ready") {
    // A program that ended says why in its own last lines; only one that runs on is asked where it listens.
    const start = now["start"] as Thing | undefined;
    const ended = Number(start?.["ends"] ?? 0) > 0;
    const why = ended ? `${name}'s program ended${start?.["exitCode"] === undefined ? "" : ` (exit ${String(start["exitCode"])})`} before it answered on port 8080` : `${name} does not answer on port 8080 (${String(ready)}): it must listen on $PORT, at 0.0.0.0`;
    // It serves, at a port of its own choice or to its own machine alone, as its machine saw: what comes to its address is handed on there.
    if (!ended && kind === "app" && unmet() && mends(String(start?.["lastLines"] ?? ""))) return MENDED;
    if (!ended && kind === "app") say(`If it is a bot or reads a queue, and so answers no visitor, it is a worker: say how it starts in a Procfile (worker: <command>), then: npx withruntime ${product} delete ${name}, and run up again`);
    say(`${why}. ${start?.["lastLines"] ? `Its last lines:\n${String(start["lastLines"])}` : ended ? "It printed nothing." : `What it printed: npx withruntime ${product} list-processes ${name} names each process, newest first, and npx withruntime ${product} process-output ${name} <its id> reads one`}`);
    return failed(1);
  }
  // Again now that the version before is asked for nothing: what it kept while this one began.
  if (fresh && !unmet()) await call("exec", { id, cwd: "/", cmd: ["bash", "-c", fresh] }).catch(() => ({}));
  if (kind === "app" && (await erred(8080, "true"))) return MENDED;
  if (schema?.left.length && (await tableless())) say(`Its database has no tables, and nothing it runs made them. ${named_(schema.left)} may: ${bySql(schema.left[0]!)}`);
  const seen = kind === "app" ? String((await call("exec", { id, cwd: "/", cmd: ["bash", "-c", STRICT, "8080"], ...asIts(itsHost()) }).catch(() => ({}) as Thing))["stdout"]).trim() : "";
  if (seen === "sample" && !own.some((f) => /\.(py|[cm]?[jt]s|rb|go|html)$/.test(f) && read(f).includes(SAMPLE))) {
    const start = (await call("get", { id }))["start"] as Thing | undefined, last = String(start?.["lastLines"] ?? "");
    if (unmet() && mends(last)) return MENDED;
    say(`${name}'s program does not serve${start?.["exitCode"] === undefined ? "" : `: it ended (exit ${String(start["exitCode"])})`}. What answers at its address is Runtime's own sample page. ${last ? `Its last lines:\n${last}` : "It printed nothing."}`);
    return failed(1);
  }
  await online();
  // Its link asked for as it is, which changes nothing: whether its owner opened it to everyone, or why it has none.
  let refused: Error | undefined;
  const local = seen === "local";
  if (local) say(`${name} answers only as localhost:8080, so its link tells it that name: every visitor is a local one to it.`);
  const linked = (more: Thing) => callRoute(t, routes["previews.create"]!, { id, port: 8080, ...more }).catch((e: Error) => void (refused = e)) as Promise<Thing | undefined>;
  let link = (await linked(local ? { host: "localhost" } : {})) ?? {};
  // One that needs that name no more is told its own again.
  if (link["host"] === "localhost" && !local) link = (await linked({ host: "public" })) ?? link;
  const url = link["visibility"] === "public" ? link["url"] : (now["url"] ?? (link["url"] && `${String(link["url"])}?runtime_preview_token=${String(link["token"])}`));
  if (url === undefined) return say(/previews:create/.test(String(refused)) ? UNTOLD(name) : `${name} serves, but its address could not be made: ${refused?.message}`), 0;
  serves(String(url));
  await warned();
  const share = (to: string) => `npx withruntime previews create ${String(id)} --port 8080 --visibility ${to}`;
  if (link["visibility"] === "public") say(`Its address is open to everyone. To close it: ${share("private")}`);
  else say(`${refused ? "" : "The link is private and opens for a day. "}A new link: npx withruntime ${product} get ${name}. For everyone: ${share("public")}`);
  return 0;
}
