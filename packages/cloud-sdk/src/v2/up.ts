import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { resolve4 } from "node:dns/promises";
import { appendFileSync, closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readSync, readdirSync, readlinkSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, posix, relative, sep } from "node:path";
import { byProxy } from "../generated/kept.js";
import { NO_UNDO, Transport, apiUrl, callRoute, routesOf, tarOf } from "../generated/runtime.js";
import { called, halting, parse } from "./cli.js";
import { COPY, MACHINES, copied, copyOf, isMadeFor } from "./copies.js";
import { handed } from "./hand.js";
import { KEPT } from "./kept.js";
import { PACKAGES, UNUSED } from "./packages.js";
import { keepsPhp, lockOf } from "./php.js";
import { nowhere, servedBy, standsIn, VENDORED } from "./vendored.js";
import { BARE, FROM_SQL, MAKE_TABLES, TABLELESS, asSql, tablesOf, whereIn } from "./tables.js";
import { IN_PAGE, PLACEHOLDER, choiceOf, holdsSettings, hostsOf, keptPlain, keysIn, labelOf, plainIn, withKeys, without } from "./keys.js";
import { keyFile, savedKey } from "./login.js";
import { holdsSources, nearer } from "./mirrors.js";
import { plainCaddy } from "./caddy.js";
import { AUDIT, emptied, PNPM, REFETCHES, saysAudit, type Setting, shownText, startedBy, withArchive, withHeaders, withHttps, withSettings } from "./images.js";
import { asSent, isSetup, textOf } from "./texts.js";
import { FOR_CPUS, leavesOpen } from "./torch.js";
import { type Mend, UNSET, builtWith, endsForGood, imageMadeBy, mended, mendsOf, RELAY, RELAYED } from "./mends.js";
import { configOf, exampleOf, foldersOf, gpusOf, heldAt, insistsOf, needsOf, originAt, pairs, standing, written, plainOf, ownOf, schemaOf, sealsOf, SHOWN, DOTENVS, unbuiltOf } from "./needs.js";
import { waysThere } from "./hosts.js";
import { awakeOf, awayOf, besideOf, desktopOf, portedAt, firstOf, BUILT, DJANGO, ELSEWHERE, PAGES_HERE, profileOf, projectOf, queueOf, sharesOf, startOf, storedOf, waysOf, workersOf, WRANGLER, type Project, type Way, SETTINGS_FILES } from "./project.js";
import { ALONE, BESIDE, BESIDES, LEFT, RETIRED, RULES, SHOWN as SHOWS, TOLD } from "./rules.js";
import { SCHEDULE, scheduled, schedulesOf } from "./schedules.js";
import { commandsOf, document } from "./table.js";
import { type Dotenv, dotenvsOf, sourcesOf } from "./settings.js";
import { OWN_LINK, runsTables, STORE } from "./stores.js";
import { PAGE, PAGE_AT, shownOf } from "./whole.js";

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
    if (flag ? !(typeof v === "number" && v >= least! && v <= most!) : !((k === "networks" || k === "secrets") && Array.isArray(v) && !v.length)) throw no(flag ? `gives ${k} ${JSON.stringify(v)}: from ${least}${most === Infinity ? " up" : ` to ${most}`}; to use more, pass ${flag}` : k === "networks" || k === "secrets" ? `names ${k}: only [] is allowed there; set it with --${k}` : `has no ${k}: the allowed fields are vcpu, memoryGB, diskGB, idlePauseSeconds, networks [] and secrets []`);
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
const UNTOLD = (name: string) => `${name} is running. This key can't create links (previews:create), so no URL is shown.`;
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
  if (!head || !objects) return undefined;
  const named = (list?: string) => (list ?? "").split("\n").filter((n) => /^[\w][\w./+-]*$/.test(n));
  const [branch = "main"] = named(git(dir, "symbolic-ref", "--short", "HEAD")), tags = named(git(dir, "tag", "--points-at", "HEAD"));
  try {
    const pack = execFileSync("git", [...GIT, "-C", dir, "pack-objects", "--stdout", "-q", "--threads=1"], { input: objects, stdio: ["pipe", "pipe", "ignore"], maxBuffer: 2 ** 30 });
    return { pack, said: (at) => `${head.length === 64 ? "rm -rf .git && git init -q --object-format=sha256 && " : ""}git index-pack --stdin < ${at} > /dev/null && echo ${head} > .git/shallow && git symbolic-ref HEAD refs/heads/${branch} && for r in ${[`heads/${branch}`, ...tags.map((t) => `tags/${t}`)].join(" ")}; do git -c core.logAllRefUpdates=false update-ref "refs/$r" ${head}; done && git read-tree HEAD` };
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
    process.stderr.write(`${file} could not be written (${(e as Error).message}), so the next runtime up in this folder needs --same.\n`);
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
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("a project's URL must start with https:// and contain no login; for a private one, sign git in to it, or clone it and run up in its folder.");
  const [, path = "", tree = ""] = /^(.*?)(?:\/(?:-\/)?tree\/(.*))?$/.exec(url.pathname.replace(/\/+$/, "")) ?? [];
  if (path.split("/").filter(Boolean).length < 2) throw new Error(`${said} is not a project's URL, which looks like github.com/owner/project.`);
  const [ref = "", ...rest] = (tree ? tree.replace("/", ":") : hash).split(":"), folder = posix.normalize(rest.join(":") || ".");
  if (![url.host, path, ref, folder].every((p) => /^[\w./-]*$/.test(p)) || ref.startsWith("-") || ref.includes("..") || /^(\.\.|\/)/.test(folder)) throw new Error(`${said} is not a URL up can read: its host, project, branch and folder can contain only letters, digits and . _ -`);
  return { url: `https://${url.host}${path.replace(/\.git$/, "")}`, ref, folder: folder === "." ? "" : folder.replace(/\/$/, "") };
}

/** The project at `address`, its newest commit alone, fetched by this computer's own git into a new folder of `under` that has the
 * project's name: nothing of it is run and nothing is asked; a private one is read only where git is signed in to it already (by ssh,
 * where this computer's own git settings read https:// so). */
function fetched({ url, ref, folder }: Address, under: string): string {
  const top = join(under, basename(url));
  mkdirSync(top);
  for (const own of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete process.env[own];
  const run = (...args: string[]) => execFileSync("git", [...GIT, "-C", top, ...["allow=never", "https.allow=always", "ssh.allow=always"].flatMap((p) => ["-c", `protocol.${p}`]), ...args], { encoding: "utf8", stdio: ["ignore", "ignore", "pipe"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  try {
    const fetch = (...format: string[]) => {
      run("init", "-q", ...format);
      run("remote", "add", "origin", url);
      run("fetch", "-q", "--depth", "1", "origin", ref || "HEAD");
    };
    try {
      fetch();
    } catch (e) {
      if (!/\bsha256\b/.test(String((e as { stderr?: string }).stderr)) && ref.length !== 64) throw e;
      rmSync(join(top, ".git"), { recursive: true, force: true });
      fetch("--object-format=sha256");
    }
    run("checkout", "-q", "FETCH_HEAD");
  } catch (e) {
    const { code, stderr } = e as { code?: string; stderr?: string };
    throw new Error(code === "ENOENT" ? "git is not installed on this computer, and up needs it to read a project's URL; install git, or run up in the project's own folder." : `${url}${ref && ` at ${ref}`} could not be read: ${stderr?.trim().split("\n").at(-1) ?? String(e)}`);
  }
  const parts = join(top, ".gitmodules");
  for (const [, part] of isFile(parts) ? readFileSync(parts, "utf8").matchAll(/^\s*path\s*=\s*(.*\S)\s*$/gm) : []) try {
    run("submodule", "--quiet", "update", "--init", "--recursive", "--depth", "1", "--", part!);
  } catch (e) {
    process.stderr.write(`Its submodule ${part} could not be read, so it goes on without: ${(e as { stderr?: string }).stderr?.trim().split("\n").at(-1) ?? String(e)}\n`);
  }
  const at = join(top, folder);
  if (!existsSync(at) || !(realpathSync(at) + sep).startsWith(realpathSync(top) + sep) || !lstatSync(realpathSync(at)).isDirectory()) throw new Error(`${url} has no folder ${folder}.`);
  return at;
}

/** The files of `dir` an `up` sends (`sent`, no folder among them) and what git ignores in it: `left`, and `env`, its settings, sent all the same. Each repository
 * in it (`repositories`, itself as "") is read by its own rules, and none's `.git` is sent. All else is sent whole, as is a repository git can't read here
 * (`unread`: there is no git, or it refuses another user's folder). `at` are the folders whose settings go, each that runs, and `had` whether what is online there has a file. */
export function filesOf(dir: string, at = [""], had?: (file: string) => boolean): Record<"sent" | "left" | "env" | "repositories" | "unread", string[]> {
  const by = (own: string[]) => (...how: string[]) => git(dir, ...own, "ls-files", "-z", "-o", "--exclude-standard", ...how)?.split("\0").filter(Boolean);
  let listed = by([]), all = listed("-c");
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
  const own = all?.includes("./") ? undefined : all, self = existsSync(join(dir, ".git")) || (own && git(dir, "rev-parse", "--git-dir")) ? [""] : [];
  const env = own ? [...at.flatMap((a) => settingsOf(join(dir, a), had && ((f) => had(posix.join(a, f)))).map((f) => posix.join(a, f))), ...(own.some((f) => WRANGLER.test(f)) && isFile(join(dir, ".dev.vars")) ? [".dev.vars"] : [])].filter((f) => !own.includes(f)) : [];
  const files = { sent: [] as string[], left: own ? (listed("-i", "--directory") ?? []).filter((f) => !env.includes(f)) : [], env, repositories: self, unread: own ? [] : self };
  const folder = (at: string) => {
    if (at && existsSync(join(dir, at, ".git"))) {
      const its = filesOf(join(dir, at), [""], had && ((f) => had(posix.join(at, f))));
      for (const k of Object.keys(files) as (keyof typeof files)[]) files[k] = files[k].concat(its[k].map((f) => posix.join(at, f)));
      return;
    }
    for (const f of readdirSync(join(dir, at), { withFileTypes: true }))
      if (f.isDirectory() && f.name !== ".git") folder(posix.join(at, f.name));
      else if (f.name !== ".git") files.sent.push(posix.join(at, f.name));
  };
  if (!own) folder("");
  else for (const f of [...own, ...env]) {
    const is = lstatSync(join(dir, f), { throwIfNoEntry: false });
    if (is?.isDirectory()) folder(f.replace(/\/$/, ""));
    else if (is) files.sent.push(f);
  }
  files.sent = [...new Set(files.sent)].filter((f) => !/(^|\/)(\.venv|node_modules)$/.test(f) && (!/(^|\/)public\/hot$/.test(f) || !isFile(join(dir, f, "../../package.json")) || !readFileSync(join(dir, f, "../../package.json"), "utf8").includes('"laravel-vite-plugin"')));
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

/** Ports no browser opens: a store's, and those of mail, shells, names and queues. */
const PAGELESS_ = [5432, 3306, 6379, 27017, 22, 25, 53, 110, 143, 465, 587, 993, 995, 1025, 1433, 1883, 2222, 4222, 5672, 7687, 8883, 9042, 9092, 11211];
const PAGELESS = (port: number) => PAGELESS_.includes(port);

/** Whether a program's own example of its settings, `text`, asks for what the Compose file `stack` publishes, by an address of its author's computer. */
const asksOf = (text: string, stack: string) => [...text.matchAll(/(?:localhost|127\.0\.0\.1):(\d+)/g)].some(([, port]) => STORE(Number(port)) && new RegExp(`\\b${port}:\\d+\\b`).test(stack));
/** The port a Compose file, `text`, publishes its pages at, as it is written: the lowest that is no database's; none where it names none. */
const pagesOf = (text: string) => [...text.replace(/^\s*#.*$/gm, "").replace(/\$\{\w+:?-([^}]*)\}/g, "$1").matchAll(/(?:^\s*-\s*|[[,]\s*)["']?(?:0\.0\.0\.0:)?(\d+):(\d+)(?:\/tcp)?["']?\s*(?=$|#|,|\])/gm)].filter(([, , to]) => !STORE(Number(to))).map(([, at]) => Number(at)).sort((a, b) => a - b);
const pageOf = (text: string) => pagesOf(text)[0];

/** The ports a stack shares: each its files publish (`docker compose config`, on one line), and each Docker chose for one
 * they leave open (`docker compose ps`), on every address; those on this one alone only where it has no
 * other, since a link reaches both, and else named (`kept`). The files' word needs no container up:
 * read from `ps` alone, one that restarted itself as it was read (listmonk's first start) gave no address. */
type Shared = { service: string; port: number; to?: number };
const pageless = (p: Shared) => PAGELESS(p.to ?? p.port);
export function portsOf(said: string): Record<"shared" | "kept", Shared[]> {
  type Port = { host_ip?: string; published?: string; target?: number; protocol?: string };
  type Line = { services?: Record<string, { ports?: Port[] }>; Service: string; Publishers?: { URL: string; PublishedPort: number; TargetPort?: number; Protocol: string }[] };
  const [open, alone] = [new Map<number, Shared>(), new Map<number, Shared>()];
  const take = (service: string, port: number, protocol: string, at: string, to = port) => {
    if (port && protocol === "tcp") (/^(127\.|::1$)/.test(at) ? alone : open).set(port, { service, port, ...(to !== port && PAGELESS(to) && { to }) });
  };
  for (const line of said.split("\n").filter((l) => l.startsWith("{"))) {
    const c = JSON.parse(line) as Line;
    for (const p of c.Publishers ?? []) take(c.Service, p.PublishedPort, p.Protocol, p.URL, p.TargetPort);
    for (const [service, s] of Object.entries(c.services ?? {})) for (const p of s.ports ?? []) take(service, Number(p.published ?? 0), p.protocol ?? "tcp", p.host_ip ?? "", p.target);
  }
  const of = (m: Map<number, Shared>) => [...m.values()].sort((a, b) => a.port - b.port), shown = [...alone].filter(([, p]) => !pageless(p));
  if (open.size && [...open.values()].every(pageless) && shown.length) return { shared: of(new Map([...open, ...shown])), kept: of(alone).filter((p) => pageless(p) && !open.has(p.port)) };
  return open.size ? { shared: of(open), kept: of(alone).filter((p) => !open.has(p.port)) } : { shared: of(alone), kept: [] };
}

/** The services of a stack (`docker compose config`, on one line) that are another's program as it is, Mailpit or Adminer: an image that nothing here builds and that reads no file of the project's. */
const asidesOf = (said: string) => {
  const config = said.split("\n").find((l) => /^\{\s*"/.test(l) && l.includes('"services":'));
  return !config ? [] : Object.entries((JSON.parse(config) as { services?: Record<string, { build?: unknown; volumes?: { type?: string; source?: string }[] }> }).services ?? {}).filter(([, s]) => !s.build && !s.volumes?.some((v) => v.type === "bind" && v.source?.startsWith("/srv/"))).map(([service]) => service);
};

/** How a program that takes only the name it was written under, `localhost`, is told. `refused(port)` asks it as a visitor's browser asks a link, and by
 * that name: `local`, it refuses the link's at any path, or at the one path MCP's own servers have where nothing else is at its top; that path, where
 * a page is beside it, whose own links are made of the name. */
const REFUSED = String.raw`import http.client, os, socket, ssl
said, secure, tls = {}, set(), ssl._create_unverified_context()
def over(port, host, wait): return tls.wrap_socket(socket.create_connection(("127.0.0.1", port), wait), server_hostname=host.rsplit(":", 1)[0])
def answer(port, host, wait, path="/", **more):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=wait)
    try:
        if port in secure: c.sock = over(port, host, wait)
        c.request("GET", path, headers={"Host": host, "Accept": "text/html,*/*", "X-Forwarded-For": "192.0.2.1", **more})
        r = c.getresponse()
        said[port, host, path] = r.status, r.getheader("content-type") or "", None if r.getheader("set-cookie") else r.getheader("location")
        return r.status
    except TimeoutError: return 0
    except (OSError, http.client.HTTPException): return None
    finally: c.close()
def refusal(*a, **more): return is_ if 400 <= (is_ := answer(*a, **more) or 0) < 500 else None
name = os.environ.get("ITS_NAME") or "%d-" + "0" * 32 + os.environ.get("__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS", ".runtimehost.com")
def refused(port):
    at, here, https = name.replace("%d", str(port)), f"localhost:{port}", {"X-Forwarded-Proto": "https"}
    # One that refuses the name refuses it at any path; a page its author locked to this machine refuses alone, and stays so.
    first, any_ = (refusal(port, at, 2, p, **https) for p in ("/", "/no-such-page"))
    # Asked by the name it takes it answers otherwise, be it that nothing is at its top; one that asks who calls says the same to any name; a 400 is no name it takes.
    if first and first == any_ and refusal(port, here, 10) not in (first, 400): return "local"
    for p in ("/mcp", "/sse"):
        if refusal(port, at, 2, p, **https) in (403, 421) and answer(port, here, 2, p) not in (403, 421, None): return "local" if first == 404 else p`;

/** Whether a stack's services answer, looked at for up to 5 s: each `service:port` given ([`portsOf`]) is connected to on
 * this machine, where Docker takes a connection only to what listens (its `userland-proxy` is off here: a default one takes
 * any). A service is up at the first of its ports that takes one; one of another state says why, in Docker's and Linux's
 * words: `off` (it has no container), `ended`, `loops` (begun again 3 times or more), `starts` or `within` (it runs on the network of another, whose port is silent); `works`, its CPUs were busy for over 1 s of the look. Given none, as where Docker's
 * start failed: each service that ended with a failure or is unhealthy. Each port that answers is asked its page as a preview's
 * visitor asks it ([`REFUSED`]). */
export const LOOK = String.raw`import json, re, subprocess, sys, threading, time
${REFUSED}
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
    # One that speaks HTTPS of its own tells plain HTTP so, hangs up on it, or waits.
    if is_ in (None, 0, 400) and port not in secure and speaks(port): secure.add(port); is_ = answer(port, f"localhost:{port}", 2)
    # Or it hangs, for longer than any look: nobody is at the address of a container that ended.
    if is_ in (502, 504) or is_ == 0 and any(map(bad, sum(map(held, services()), []))): fronts[port] = is_ or "nothing"
    # So does a first page that is an error, while the program's own check of its health says it is not there.
    elif is_ and (is_ == 404 or is_ >= 500) and begins(port): fronts[port] = is_; early.add(port)
    else: served.add(port)
    return port in served
def speaks(port):
    try: over(port, "localhost", 2).close()
    except OSError: return False
    return True
def ask(port):
    if (at := refused(port)) == "local": local.append(port)
    elif at: closed[port] = at
    # What its link opens, by the name that link uses: a page, or the way to one.
    at = f"localhost:{port}" if port in local else name.replace("%d", str(port))
    is_, kind, to = said.get((port, at, "/"), (0, "", None))
    # Asked over HTTPS, it sends its visitor to that same address, and does so again there.
    if 300 <= is_ < 400 and to in ("/", f"https://{at}", f"https://{at}/"): rounds.append(port)
    elif 300 <= is_ < 400 and str(to).startswith("https://") and port not in secure: away.append(port)
    if port not in rounds and (is_ < 300 and "html" in kind or 300 <= is_ < 400 or is_ == 401 and "json" not in kind): pages.append(port)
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
# A service on another's network (network_mode: service:x) answers at the ports that the other publishes: where one of them is silent, it is the one to look at.
within = {s: x["network_mode"][8:] for s, x in (json.loads(run("docker", "compose", "config", "--format", "json") or "{}").get("services") or {}).items() if str(x.get("network_mode")).startswith("service:")} if want else {}
bad = lambda c: c["State"].get("Health", {}).get("Status") == "unhealthy" or c["RestartCount"] or not runs(c) and c["State"]["ExitCode"]
def why(s, cs):
    if not cs: return ["off", "", ""]
    c = next((c for c in cs if c["State"]["Status"] != "running"), cs[0])
    is_, said = c["State"], run("docker", "compose", "logs", "--no-log-prefix", "--tail", "500", s, err=subprocess.STDOUT).splitlines(True)
    # The calls a trace of PHP's or Java's lists, which by its end have pushed out what went wrong.
    said = [l for l in said if not re.match(r"\s*(#\d+ |at [\w$.<>/@]+\(|\.\.\. \d+ (more|common frames))", l)] or said
    # One begun again and again that ends on the same words has said why the first time.
    logs = "".join(said[-20:] if len(set(said[-20:])) > 2 else list(dict.fromkeys(said))[:20])
    code = f"code {is_['ExitCode']}{', out of memory' if is_['OOMKilled'] else ''}"
    if not any(map(runs, cs)): return ["ended", f"its container exited with {code}", logs]
    if c["RestartCount"] > (2 if s in want else 0): return ["loops", f"its container has restarted {c['RestartCount']} times ({code})", logs]
    if s in within and not any(map(bad, cs)): return ["within", f"nothing listens on port {', '.join(map(str, quiet.get(within[s], [])))}, which {within[s]} publishes", logs]
    if s not in want: return ["starts", "its container is unhealthy", logs]
    behind = [fronts[p] for p in want[s] if p in fronts]
    if behind and (early.intersection(want[s]) or starting()): return ["starts", f"it returns {behind[0]} and its health check reports that it is still starting", logs]
    if behind: return ["starts", f"it returns {behind[0]}, as a proxy does when the app behind it is down", logs]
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
    left.update({s: held(s) for s, at in within.items() if s not in want and quiet.get(at) and at not in left})
    if not any(runs(c) for cs in left.values() for c in cs) or time.monotonic() > end: break
    time.sleep(0.2)
# One that does no work is not starting: its check is wrong, and that is its page.
if used() - cpu <= 1:
    for p in early: fronts.pop(p); served.add(p)
    quiet = {s: [p for p in q if p not in early] for s, q in quiet.items()}
    left = {s: cs for s, cs in left.items() if s in within or len(quiet[s]) == len(want[s])}
# Behind a proxy with nothing there, what ended says why.
if fronts or not want: left = {**{s: cs for s in services() if any(map(bad, cs := held(s)))}, **left}
local, closed, pages, rounds, away, turned, instead, asks = [], {}, [], [], [], {}, {}, [threading.Thread(target=ask, args=(p,)) for s, ps in want.items() for p in ps if p not in quiet[s]]
for t in asks: t.start()
for t in asks: t.join()
for s, ps in want.items():
    # One that only sends its visitor on to HTTPS has its page at the port that speaks it.
    to = next((p for p in ps if p in secure and p in served and p not in rounds), None)
    if to: instead.update({p: to for p in ps if p not in secure and p in rounds + away + quiet[s]})
    if s not in left and (its := [str(p) for p in ps if p in rounds and p not in instead]): turned[s] = ["turns", f"port {', '.join(its)} redirects every visitor to the address they asked for, over and over. Runtime serves HTTPS itself and passes plain HTTP on: turn off this service's own redirect to HTTPS, or have it read X-Forwarded-Proto", run("docker", "compose", "logs", "--no-log-prefix", "--tail", "20", s, err=subprocess.STDOUT)]
print(json.dumps({"local": sorted(local), "closed": closed, "pages": sorted(pages), "secure": sorted(secure), "instead": instead, "left": {**{s: why(s, cs) for s, cs in left.items()}, **turned}, "quiet": [p for s, q in quiet.items() if s not in left for p in q], "ps": run("docker", "compose", "ps", "-a", "--format", "table {{.Service}}\t{{.Status}}") if left else "", "works": used() - cpu > 1 or bool(fronts) and starting()}))`;

/** The ports that a stack's services on its machine's own network (`network_mode: host`) listen at, which its Compose file has no place to
 * say: each that answers a request, else each there is, once two looks agree. Those on 127.0.0.1 are its machine's alone, but for the page of a
 * service built here where no other of them has one: its author's own nginx, outside the file, leads to it. */
export const HOSTED = String.raw`import http.client, json, re, subprocess, time
def run(*c): return subprocess.run(c, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, errors="replace").stdout
def talks(port):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    try: return c.request("GET", "/") or bool(c.getresponse())
    except (OSError, http.client.HTTPException): return False
    finally: c.close()
its = json.loads(run("docker", "compose", "config", "--format", "json") or "{}").get("services", {})
built = {s for s, x in its.items() if x.get("build") and x.get("network_mode") == "host"}
found, begun = None, time.monotonic()
while time.monotonic() < begun + 60:
    ids = run("docker", "compose", "ps", "-q").split()
    on = {c["Id"]: c["Config"]["Labels"]["com.docker.compose.service"] for c in (json.loads(run("docker", "inspect", *ids)) if ids else []) if c["HostConfig"]["NetworkMode"] == "host"}
    if not on: break
    now = set()
    for l in run("ss", "-Hltnp").splitlines():
        at, port = l.split()[3].rsplit(":", 1)
        inner = at.startswith("127.") or at == "[::1]"
        for pid in re.findall(r"pid=(\d+)", l):
            try: of = open(f"/proc/{pid}/cgroup").read()
            except OSError: continue
            now |= {(s, int(port), inner) for i, s in on.items() if i in of}
    if now and now == found and (not built or built & {s for s, *_ in now} or time.monotonic() > begun + 20): break
    found = now
    time.sleep(2)
found = found or set()
inner = {(s, p) for s, p, i in found if i and s in built and talks(p)}
found = sorted({(s, p) for s, p, i in found if not i})
met = [x for x in found if talks(x[1])]
if inner and not built & {s for s, _ in met}: found = met = sorted(inner)
print(json.dumps({"ports": [{"service": s, "port": p} for s, p in met or found], "logs": "" if found else run("docker", "compose", "ps", "-a", "--format", "table {{.Service}}\t{{.Status}}") + run("docker", "compose", "logs", "--tail", "20")}))`;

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
export const HUB = String.raw`f=/etc/docker/daemon.json; if [ -f $f ] && ! grep -q registry-mirrors $f; then sed -i 's|"userland-proxy": false$|&,\n  "registry-mirrors": ["https://registry-1.docker.io", "https://mirror.gcr.io"]|' $f && systemctl -q is-active docker && [ -z "$(docker ps -q)" ] && systemctl restart docker; fi; true`;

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
export const GONE = String.raw`for i in $(grep -rhoE --include='*ockerfile*' --include='*compose*.y*ml' "(^FROM .*|image: *[\"']?)(openjdk:[0-9]|((docker|quay)\.io/)?minio/(minio|mc)\b|(docker\.io/)?bitnami/[a-z0-9-]+)[A-Za-z0-9._:-]*" . 2> /dev/null | sed -E "s/^FROM +(--[^ ]+ +)*//; s/.*image: *[\"']?//" | sort -u); do
  case $i in
    openjdk:*) t=$(cut -d: -f2 <<< "$i"); k=jdk; case $t in *jre*) k=jre;; esac; case $t in *alpine*) k=$k-alpine;; esac; of=eclipse-temurin:$(grep -oE '^[0-9]+' <<< "$t")-$k; is="the same Java";;
    *minio/minio*) of=pgsty/silo; is="MinIO's community fork";;
    *bitnami/*) of=bitnamilegacy/$(sed 's/.*bitnami.//' <<< "$i"); is="the same image, which gets no more updates";;
    *) of=pgsty/mc; is="MinIO's community fork";;
  esac
  docker image inspect "$i" > /dev/null 2>&1 && continue
  said=$(docker pull -q "$i" 2>&1) || { grep -qiE 'not found|does not exist|manifest unknown|unauthorized' <<< "$said" && docker pull -q $of > /dev/null && case $of in */silo) printf 'FROM %s\nRUN ln -s silo /usr/bin/minio\n' $of | docker build -q -t "$i" - > /dev/null;; *) docker tag $of "$i";; esac && echo "$i is gone from its registry: $of, $is, stands in for it."; }
done; true`;

/** A container Docker waits up to a minute to begin again, though what it lacked is there now: stopped, so this start is its first (its volumes stay). */
export const RESTED = "docker compose ps -q --status restarting 2> /dev/null | xargs -r docker stop > /dev/null 2>&1; true";

/** The lines of a command's output that say why it failed: from its first error on, without the stack frames after it, which some print last (Laravel); else its last. */
const errorOf = (told: string): string => {
  const lines = told.trim().split("\n").filter((l) => l.trim() && !/^\s*(#?\d+[\s▕|]|➜|\+\d+ vendor frames|at .*:\d+\)?$)|^\s+[\w\\]+(::|->)\w+\(/.test(l)), at = lines.findIndex((l) => /\b(SQLSTATE|FATAL|ERROR|[A-Za-z]*(Exception|Error))\b/.test(l));
  return (at < 0 ? lines.slice(-6) : lines.slice(at, at + 6)).join("\n");
};

/** What a stack runs and does not build, pulled before its build. One that a service builds and another only names (a web service and its workers) is asked of
 * no registry: Compose asks for an untagged one though it is here, is refused, and then stops each other pull too. With none to pull one that is built is named, which is skipped: no name is every one. `made`: images built here by hand. */
export const PULLS = (made: string[] = []): string => `docker compose pull --quiet --ignore-buildable --policy missing $(docker compose config --format json 2> /dev/null | python3 -I -c ${quoted(`import json, sys; its = json.load(sys.stdin)["services"]; here = {s.get("image") for s in its.values() if s.get("build")} | set(sys.argv[1:]); print(*([n for n, s in its.items() if s.get("image") and not s.get("build") and s["image"] not in here] or [n for n, s in its.items() if s.get("build")][:1]))`)}${made.map((m) => ` ${quoted(m)}`).join("")}) || true`;

/** The images that earlier builds of a stack left without a name, taken away before the next: each held its layers for ever, until the disk was full.
 * Only what a build made and no registry knows (a container someone committed may hold their data), and Docker keeps one that a container still has. */
export const UNNAMED = String.raw`docker image ls -q --no-trunc --filter dangling=true 2> /dev/null | xargs -r docker image inspect 2> /dev/null | python3 -I -c 'import json, sys
for i in json.loads(sys.stdin.read() or "[]"):
    if i.get("Comment") == "buildkit.dockerfile.v0" and not i.get("RepoTags") and not i.get("RepoDigests"): print(i["Id"])' | xargs -r docker image rm > /dev/null 2>&1; true`;

/** A stack's start at each boot of its machine, which begins at once when it is first given: that one begin, in the boot whose
 * stack `up` just began, is its mark's (/run is empty after a boot), or a service that runs to its end (a seed) ran twice. */
const BEGINS = "rm /run/up 2> /dev/null || exec docker compose up -d";
/** The same of a service `up` writes, in the folder `srv`: begun by what keeps its app's own files ({@link KEPT}). */
const KEEPS = (srv: string) => `rm /run/up 2> /dev/null || exec python3 -I ${srv}.up`;

/** The certificate that a stack's own HTTPS server (its nginx, Apache or HAProxy) is told to read, where one of its service's mounts has none at that place: its author's came of
 * Let's Encrypt on a server of theirs, or of mkcert on their computer, and the server ends without one. One self-signed pair, made once on this machine, stands in: a
 * visitor is given Runtime's own. A list of whose certificates a visitor may show is never made: it says who may come in. */
const CERTS = String.raw`def keys():
    own, never, texts = {}, set(), []
    for d, ds, fs in os.walk("."):
        ds[:] = [x for x in ds if x not in ("node_modules", ".git", "vendor", "target")]
        for f in fs:
            if not re.search(r"nginx|apache|httpd|haproxy|\.(conf|cfg|template|inc)$|^default$", os.path.join(d, f)) or os.path.islink(os.path.join(d, f)) or os.path.getsize(os.path.join(d, f)) > 1 << 18: continue
            texts.append(re.sub(r"^\s*#.*$", "", open(os.path.join(d, f), errors="replace").read(), flags=re.M))
    # Where a visitor is asked for a certificate, whose is taken is its owner's to say.
    asks = re.search(r"\b(ssl_verify_client|SSLVerifyClient|verify\s+(required|optional))\b", "\n".join(texts))
    for what, at in re.findall(r"\b(ssl_certificate_key|ssl_certificate|ssl_trusted_certificate|ssl_client_certificate|ssl_dhparam|SSLCertificateKeyFile|SSLCertificateFile|SSLCertificateChainFile|SSLCACertificateFile|ca-file|crt|include)\s+[\"']?(/[^\s;\"']+)", "\n".join(texts)):
        if what in ("ssl_client_certificate", "SSLCACertificateFile", "ca-file") or what == "ssl_trusted_certificate" and asks: never.add(at)
        elif what == "include":
            if re.fullmatch(r"/etc/letsencrypt/[^*]+\.conf", at): own[at] = "conf"
        elif what == "crt": own[at if re.search(r"\.\w+$", at) else at.rstrip("/") + "/site.pem"] = "both"
        else: own[at] = "key" if what.lower().endswith(("key", "keyfile")) else "dh" if what == "ssl_dhparam" else "cert"
    lacks, theirs = [], set()
    for s in its:
        for path, kind in own.items():
            env = s.get("environment") or {}
            at = re.sub(r"\$\{?(\w+)\}?", lambda m: str(env.get(m[1]) or "$"), path)
            if "$" in at or "/../" in at or path in never or at in never: continue
            v = max((v for v in s.get("volumes") or [] if v.get("type") in ("bind", "volume") and v.get("source") and (at + "/").startswith(v["target"].rstrip("/") + "/")), key=lambda v: len(v["target"]), default=None)
            if not v: continue
            root = v["source"]
            if v["type"] == "volume":
                name = ((whole.get("volumes") or {}).get(root) or {}).get("name") or root
                look = lambda: subprocess.run(["docker", "volume", "inspect", "-f", "{{.Mountpoint}}", name], capture_output=True, text=True).stdout.strip()
                if not look(): subprocess.run(["docker", "volume", "create", "--label", f"com.docker.compose.project={whole.get('name')}", "--label", f"com.docker.compose.volume={root}", name], stdout=subprocess.DEVNULL)
                root = look()
                if not root: continue
            to = root + at[len(v["target"].rstrip("/")):]
            # A folder of certificates that holds one already is its owner's.
            if kind == "both" and to.endswith("/site.pem") and os.path.isdir(os.path.dirname(to)) and os.listdir(os.path.dirname(to)): continue
            if os.path.lexists(to):
                if kind in ("cert", "key") and (not os.path.isfile(to) or open(to, errors="replace").read() != pem(kind)): theirs.add(os.path.dirname(to))
                continue
            if os.path.realpath(os.path.dirname(to)) != os.path.dirname(to): continue
            lacks.append((at, to, kind))
    # A certificate without its key, or a key without its certificate, is its owner's to complete: one made here would not fit it.
    lacks = [x for x in lacks if x[2] not in ("cert", "key") or os.path.dirname(x[1]) not in theirs]
    for at, to, kind in lacks:
        os.makedirs(os.path.dirname(to), exist_ok=True)
        with open(to, "w") as f: f.write(pem(kind))
    if lacks: print(f"Its own HTTPS server is told to read {', '.join(sorted({x[0] for x in lacks}))}, not in your folder: a self-signed certificate made on this machine stands in. Visitors see Runtime's certificate, which every browser trusts.")
def pem(kind, at="/var/lib/runtime-tls"):
    if kind == "conf": return ""
    os.makedirs(at, mode=0o700, exist_ok=True)
    run = lambda *c: subprocess.run(["openssl", *c], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if kind == "dh" and not os.path.exists(f"{at}/dh"): run("genpkey", "-genparam", "-algorithm", "DH", "-pkeyopt", "group:ffdhe2048", "-out", f"{at}/dh")
    if not os.path.exists(f"{at}/cert"): run("req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256", "-nodes", "-days", "3650", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost", "-keyout", f"{at}/key", "-out", f"{at}/cert")
    return "".join(open(f"{at}/{f}").read() for f in (("cert", "key") if kind == "both" else (kind,)))
keys()`;

/** Before a stack's first start: each folder of its own that its services mount and it does not have, made one that any user of
 * theirs writes in. Docker would make it root's alone, and a service that runs as another could not write (a SQLite
 * database then answers 500 on every page). A file it lacks is named and nothing starts: Docker would put an
 * empty folder there, which a container keeps for good once the file is sent. A folder that is there and is mounted to be written in, and that anyone may
 * read, any of them writes in too, as on its author's Mac, and in what another makes there later (a log that root began): of 27 strangers' Laravel projects that mount
 * the project itself, 20 serve it as a user that is not root, and 3 say that it may write. No private one, no file, nothing past a link, and none that holds the
 * Compose file, which root starts from, is touched.
 * A network or a volume its file takes from outside it, which the machine cannot hold yet, is made (a proxy's network).
 * Then an image that several services build under one name is built by the first alone, once: built by all at once, each but one ends at
 * "already exists". So is one that a service builds and another only names, which is asked of a registry that has none. */
const MOUNTS = String.raw`import json, os, re, struct, subprocess, sys
try:
    whole = json.load(sys.stdin)
    named = whole["services"]
except (ValueError, KeyError): sys.exit()
its = named.values()
${CERTS}
top, ANYONE = os.path.normpath(os.path.join(os.getcwd(), sys.argv[1])), struct.pack("<I" + "HHI" * 3, 2, *(x for tag in (1, 4, 32) for x in (tag, 7, 0xffffffff)))
lacks, writes = 0, {v["source"] for s in its for v in s.get("volumes") or [] if v.get("type") == "bind" and not v.get("read_only")}
for at in sorted({v["source"] for s in its for v in s.get("volumes") or [] if v.get("type") == "bind"}):
    if at != top and not at.startswith(top + "/") or os.path.realpath(at) != at: continue
    if os.path.lexists(at):
        if os.path.isdir(at) and at in writes and "/." not in at[len(top):]:
            if os.path.isfile(f"{at}/bin/console") and os.path.isfile(f"{at}/composer.json") and not os.path.lexists(f"{at}/var"): os.mkdir(f"{at}/var"); os.chmod(f"{at}/var", 0o755)
            for d, ds, _ in os.walk(at):
                ds[:] = [x for x in ds if not x.startswith(".") and x != "node_modules"]
                if (os.getcwd() + "/").startswith(d + "/") or os.stat(d).st_mode & 0o005 != 0o005: continue
                os.chmod(d, os.stat(d).st_mode | 0o022)
                try: os.setxattr(d, "system.posix_acl_default", ANYONE)
                except OSError: pass
        continue
    if re.search(r"(\.(json|ya?ml|toml|conf|cfg|ini|xml|txt|pem|key|crt|sh|sql|js|py|db|sqlite3?)|/\.env[\w.]*)$", at): lacks = print(f"Its Compose file mounts the file {os.path.relpath(at)}, which is not in your folder: create it, then run this again.") or 1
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
/** Makes, in the folder it is run in, each file named that is not there, of a random secret. None over a file or a link, nor out of the folder. */
const MADE = String.raw`umask 022; for f; do case /$f/ in */../*) continue;; esac; [ ! -e "$f" ] && [ ! -L "$f" ] || continue; mkdir -p -- "$(dirname -- "$f")"; head -c 24 /dev/urandom | base64 | tr -d '\n' > "$f"; done`;
/** What is said of files that a Compose file reads and its folder lacks, each made there. */
const created = (files: Dotenv[], guards: string[] = []) => {
  const all = [...files.map((s) => s.file), ...guards], from = files.filter((s) => s.from), bare = files.length - from.length;
  return `Its Compose file reads ${all.join(", ")}, not in your folder: created there, ${[from.length && `${from.length < all.length ? `${from.map((s) => s.file).join(", ")} ` : ""}from ${[...new Set(from.map((s) => s.from))].join(", ")}`, bare && "empty", guards.length && "a random secret in each of its secrets"].filter(Boolean).join(", and ")}. To use your own, write ${all.length > 1 ? "them" : "it"} here and run this again.`;
};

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
    print(f"Kept the version changed on the server, not the one in your folder: {f}\n  To discard it and use your folder's version: {there} --cmd \"rm -rf '{to}/{f.rstrip('/')}'{{,-wal,-shm,-journal}}\", then up again.")
for p in [p for p in new if whose(p)]: os.remove(p); del new[p]
for d in whole: shutil.rmtree(d.rstrip("/"), ignore_errors=True)
keep(put + list(new.items()))
for p in (os.path.join(to, p) for p, _ in put if not whose(p) and (not os.path.lexists(p) or os.path.isdir(p) and not link(p))):
    if link(p) or os.path.isfile(p): os.remove(p)
subprocess.run(["bash", "-o", "pipefail", "-c", 'tar --format=posix -cf - . | tar --no-overwrite-dir -xpf - -C "$0"', to], check=True)
keep(new.items())
if os.path.exists(sent): os.remove(sent)`;

/** A stack's start, in its folder beside its home `srv`, where `up` has replaced its files: a service begun with others is stopped first, so that `start` begins it with these. A container's
 * mount of one file is that file as it was at its start, a program read its code once, and Compose asks neither of a mounted file nor of a config written in its file. Stopped, never
 * made again: a container keeps what it wrote outside a volume. A look that fails holds up no start. `SRV.ran`, what each began with, is replaced once they run, so one cut anywhere is stopped once more. */
export const STARTS = (srv: string, start: string): string => `python3 -I -c ${quoted(RAN)} ${srv}; ${start} && { [ ! -e ${srv}.ran.new ] || mv -f ${srv}.ran.new ${srv}.ran; }`;
const RAN = String.raw`import hashlib, io, json, os, subprocess, sys, tarfile
srv, new = sys.argv[1], sys.argv[1] + ".ran.new"
if os.path.exists(new): os.remove(new)
said = subprocess.run(["docker", "compose", "config", "--format", "json"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
if said.returncode or not said.stdout or not os.path.exists(srv + ".put"): sys.exit()
whole = json.loads(said.stdout)
put = [l.split(" ", 2)[2] for l in open(srv + ".put", errors="surrogateescape").read().split("\n") if l and l[0] != "~"]
put = sorted(p for p in put if ".git" not in p.split("/"))
def sum_(p): return os.readlink(p) if os.path.islink(p) else hashlib.sha256(open(p, "rb").read()).hexdigest() if os.path.isfile(p) else ""
def began(s):
    """What service s begins with: each file sent that it mounts, and each config written in the Compose file, by its place."""
    given = [(x, (whole.get(k) or {}).get(x["source"]) or {}) for k in ("configs", "secrets") for x in s.get(k) or []]
    of = [v["source"] for v in s.get("volumes") or [] if v.get("type") == "bind"] + [d["file"] for _, d in given if d.get("file")]
    files = {p: sum_(at) for p in put for at in [os.path.join(srv, p)] if any((at + "/").startswith(o.rstrip("/") + "/") for o in of)}
    return {"files": files, "written": {x.get("target") or "/" + x["source"]: [d["content"], str(x.get("mode", "0444"))] for x, d in given if d.get("content") is not None}}
now = {name: began(s) for name, s in whole["services"].items()}
try: was = json.load(open(srv + ".ran"))
except (OSError, ValueError): was = {}
ids = subprocess.run(["docker", "compose", "ps", "-aq"], stdout=subprocess.PIPE, text=True).stdout.split()
here = json.loads(subprocess.run(["docker", "inspect", *ids], stdout=subprocess.PIPE).stdout or "[]") if ids else []
moved = [(c, s) for c in here for s in [c["Config"]["Labels"]["com.docker.compose.service"]] if any((now.get(s) or {}).values()) and now[s] != was.get(s)]
if on := [(c["Id"], s) for c, s in moved if c["State"]["Running"]]:
    print(f"Starting again, with the files you sent: {', '.join(sorted({s for _, s in on}))}.", flush=True)
    # What visitors reach goes last: it answers them while those behind it end, which takes a program deaf to its signal Docker's whole 10 s.
    fronts = {c["Id"] for c, _ in moved if c["HostConfig"].get("PortBindings") or c["HostConfig"]["NetworkMode"] == "host"}
    for wave in ([i for i, _ in on if i not in fronts], [i for i, _ in on if i in fronts]):
        if wave: subprocess.run(["docker", "stop", *wave], check=True, stdout=subprocess.DEVNULL)
for c, s in moved:
    written = [(at, x) for at, x in now[s]["written"].items() if x != ((was.get(s) or {}).get("written") or {}).get(at)]
    if not written: continue
    tar = io.BytesIO()
    with tarfile.open(fileobj=tar, mode="w") as out:
        for at, (text, mode) in written:
            body, e = text.replace("$$", "$").encode(), tarfile.TarInfo(at.lstrip("/"))
            e.size, e.mode, e.mtime = len(body), int(mode, 8), os.stat(srv + ".put").st_mtime
            out.addfile(e, io.BytesIO(body))
    subprocess.run(["docker", "cp", "-", c["Id"] + ":/"], input=tar.getvalue(), check=True, stdout=subprocess.DEVNULL)
with open(new, "w") as f: json.dump(now, f)`;

/** Moves one `up`'s own upload, $2, into the folder it builds in, $1, whose earlier builds stay: each file whole or not at all, and one no longer sent, or a
 * lockfile named after them that an earlier build wrote, taken out. The list names what either held until it is done, so one that was stopped leaves nothing; what an `up` before this one left beside it goes. */
const TAKE = String.raw`import glob, os, shutil, sys
at, up, *locks = sys.argv[1:]
def names(f):
    try: return set(open(f, errors="surrogateescape").read().split("\n")) - {""}
    except FileNotFoundError: return set()
os.makedirs(at, exist_ok=True)
new, old, lists = names(up + ".sent"), names(at + ".sent"), os.path.exists(up + ".sent")
if lists:  # moved there: in /var/tmp not even root may write another user's file
    if os.path.exists(at + ".built"): os.remove(at + ".built")
    if os.path.exists(at + ".once"): open(at + ".once", "w").close()
    with open(up + ".all", "w", errors="surrogateescape") as f: f.write("\n".join(sorted(old | new)) + "\n")
    os.replace(up + ".all", at + ".sent")
for d, ds, fs in os.walk(up):
    to = os.path.normpath(os.path.join(at, os.path.relpath(d, up)))
    if os.path.islink(to) or os.path.isfile(to): os.remove(to)
    if not os.path.isdir(to): os.mkdir(to); shutil.copymode(d, to)
    for f in fs + [x for x in ds if os.path.islink(os.path.join(d, x))]:
        p = os.path.join(to, f)
        if os.path.isdir(p) and not os.path.islink(p): shutil.rmtree(p)
        os.replace(os.path.join(d, f), p)
if lists:
    for p in (os.path.join(at, f) for f in (old - new) | set(locks)):
        if os.path.isfile(p) or os.path.islink(p): os.remove(p)
    os.replace(up + ".sent", at + ".sent")
shutil.rmtree(up, ignore_errors=True)
for p in glob.glob(glob.escape(at) + "-*"):
    if os.path.isdir(p): shutil.rmtree(p, ignore_errors=True)
    elif not p.startswith(up): os.remove(p)`;

/** What of another `up` runs on a machine, as its processes name it: a build, by the `up` that began it and what it is of, which a newer one of the same follows and
 * another ends; or what may change its data or what is online (a setup, a migration, a start), which is only waited for, as is all of a CLI that named neither. */
const [MARK, STOPPED] = ["/var/tmp/up.by", "stopped"];
/** There from the first `up` of a machine until what it runs has answered: files in their place are no sign of that, since an `up` may be cut off while its program starts. */
const NEVER = "/var/tmp/up.never";
const RUNS = /: up (build|finish) [0-9a-f]{16}(?: ([0-9a-f]{64}))?;|\{ (?:if )?\[ -[ef] \/var\/tmp\/up\.(?:sent|once) \]/;

/** Begins an `up`, $2, on its machine, and says what is there for it. A build is of the files sent, how it is built ($3, one word of both), and each setting that
 * those files name ($4) or that a bundler copies whole into its pages, but those that hold a database's address, which is each copy's own (after `--`). `up.built`
 * says what the folder $1 holds the build of, whoever began it, whether that was put online, and whether its end was told. A CLI before this one sent files and left that word: it is older than they are. */
export const ASKS = String.raw`import glob, hashlib, json, os, re, sys
at, token, how, first, *rest = sys.argv[1:]
names, own = rest[:rest.index("--")], rest[rest.index("--") + 1:]
def said(f):
    try: return open(f, errors="replace").read()
    except OSError: return ""
by = said(at + ".by").strip()
if not first and by != token and re.fullmatch("[0-9a-f]{16}", by): sys.exit(print(json.dumps({"by": by})))
with open(at + ".by", "w") as f: f.write(token)
of = hashlib.sha256(how.encode())
for k, v in sorted(os.environ.items()):
    if k not in own and (k in names or re.match("(VITE|NEXT_PUBLIC|PUBLIC|REACT_APP|NUXT|GATSBY|EXPO_PUBLIC|VUE_APP|NG_APP)_", k)): of.update(f"{k}={v}\0".encode(errors="surrogateescape"))
of = of.hexdigest()
runs = any(re.search(r"${RUNS.source}", c) and token not in c for c in map(said, glob.glob("/proc/[0-9]*/cmdline")))
was, *words = said(at + ".built").split() or [""]
built = was == of and os.path.getmtime(at + ".built") >= os.path.getmtime(at + ".sent")
print(json.dumps({"of": of, "runs": runs, "built": built, "put": "put" in words, "told": "told" in words, "once": said(at + ".once").strip() == of}))`;
type Asks = { by?: string; of: string; runs: boolean; built: boolean; put: boolean; told: boolean; once: boolean };

/** One word for all that is sent (each file as it is sent, and `how` it is built), and those of `among`, the settings its machine has, that it names. */
function digestOf(files: [name: string, from: string | Buffer][], how: string, among: Iterable<string>): [string, string[]] {
  const all = createHash("sha256").update(how), left = new Set([...among].filter((k) => /^[A-Z][A-Z0-9_]{2,}$/.test(k))), named: string[] = [];
  for (const [name, from] of files.sort(([a], [b]) => (a < b ? -1 : 1))) {
    const is = typeof from === "string" ? lstatSync(from) : undefined;
    all.update(`\0${name}\0${is ? is.mode & 0o100 : ""}\0`);
    if (is?.isSymbolicLink()) {
      all.update(readlinkSync(from as string));
      continue;
    }
    if (typeof from === "string" && is!.size > 64 << 20) {
      const its = openSync(from, "r"), piece = Buffer.allocUnsafe(8 << 20);
      try {
        for (let n: number; (n = readSync(its, piece)) > 0; ) all.update(piece.subarray(0, n));
      } finally {
        closeSync(its);
      }
      continue;
    }
    const data = typeof from === "string" ? readFileSync(from) : from;
    all.update(createHash("sha256").update(data).digest());
    for (const k of left) if (data.includes(k) && new RegExp(`(?<![A-Z0-9_])${k}(?![A-Z0-9_])`).test(data.toString("latin1"))) named.push(k), left.delete(k);
  }
  return [all.digest("hex"), named];
}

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
  const there = await callRoute(new Transport({ baseUrl }), routesOf(document())["containers.get"]!, { id: runs }).catch((e: { status?: number }) => {
    if (e.status !== 404) throw e;
  });
  if (there) throw new Error(`${runs} is already running, and there is no folder ${name} here. Run up in the folder it was created from, or give this one another name with --name.`);
  const page = await byProxy(`${APPS}/${name}.md`, { signal: AbortSignal.timeout(30_000) }).catch((e: Error) => String(e.message));
  if (typeof page === "string" || (!page.ok && page.status !== 404)) throw new Error(`there is no folder ${name} here, and ${APPS}/${name} could not be read: ${typeof page === "string" ? page : page.status}. Run it again.`);
  const file = page.ok ? /^```ya?ml\b[^\n]*\n([\s\S]*?)^```$/m.exec(await page.text())?.[1] : undefined;
  if (!file || !/^services:/m.test(file)) throw new Error(`there is no folder ${name} here, and no app has that name; the apps up can deploy by name are at ${APPS}.`);
  mkdirSync(name);
  writeFileSync(join(name, "compose.yaml"), file);
  process.stderr.write(`${name}: its Compose file is saved as ${name}/compose.yaml (about it: ${APPS}/${name}). Edit it as you like, then run this again.\n`);
}

/** `up` as `argv` asks for it. Its `--input -` reads the fields of its create as JSON from standard input, where no other program of this computer
 * reads an environment; `--json` prints what runs as one line, `{"product","id","name","url","urls"}`, in place of its address. */
export async function up(baseUrl: string, argv: string[]): Promise<number> {
  const at = argv.indexOf("--input"), answer: Thing | undefined = argv.includes("--json") ? {} : undefined;
  if (at >= 0 && argv[at + 1] !== "-") throw new Error("--input takes only -, which reads the fields as JSON from standard input.");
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
    process.stderr.write(`${by.as("")}: using its current version. It runs without your secrets and networks; --secrets and --networks add them.\n`);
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
  if (!home.startsWith("..") && !isAbsolute(home)) throw new Error(`${realpathSync(dir)} contains your home folder, with your keys in it; run up in a project's own folder.`);
  const same = argv.includes("--same"), { sent: all } = filesOf(dir, [""], had);
  const { rest, plain } = plainIn(argv.filter((a) => a !== "--same"));
  argv = rest;
  const asks = argv.findIndex((a) => /^--copy-of(=|$)/.test(a)), source = asks < 0 ? (by.fields["copyOf"] as string | undefined) : argv[asks]!.split("=")[1] ?? argv[asks + 1];
  if (asks >= 0) argv = argv.filter((_, i) => i !== asks && !(i === asks + 1 && !argv[asks]!.includes("=")));
  if (source !== undefined) { const { copyOf: _, ...others } = by.fields; by = { ...by, fields: others }; }
  const [own, read] = [readOf(dir, all.filter((f) => !MACHINES_OWN.test(f))), (f: string) => textOf(readFileSync(join(dir, f)))];
  const flag = argv.indexOf("--start"), begins = by.fields["start"], word = flag >= 0 ? argv[flag + 1] : typeof begins === "object" ? JSON.stringify(begins) : (begins as string | undefined), start = word?.trim().startsWith("{") ? String((JSON.parse(word) as Thing)["cmd"] ?? "") : word;
  const empty = by.label || !isFile(join(dir, ".gitmodules")) ? [] : [...readFileSync(join(dir, ".gitmodules"), "utf8").matchAll(/^\s*path\s*=\s*(.*\S)\s*$/gm)].map(([, p]) => p!).filter((p) => !existsSync(join(dir, p)) || (statSync(join(dir, p)).isDirectory() && !readdirSync(join(dir, p)).length));
  if (empty.length) say(`${empty.join(", ")}: empty here, since your copy was made without its Git submodules. To get ${empty.length > 1 ? "them" : "it"}: git submodule update --init --recursive`);
  const given = argv.flatMap((a, i) => /^(\w+)=/.exec(argv[i - 1] === "--env" ? a : /^--env=(.*)$/.exec(a)?.[1] ?? "")?.[1] ?? []).concat(Object.keys((by.fields["env"] as Thing | undefined) ?? {}));
  const said = waysOf(own, read, given), parts = said.filter((w) => !w.author), over = parts[0]?.under, folders = over ? parts.filter((w) => w.at) : parts, every = folders[0]?.at ? readOf(dir, filesOf(dir, ["", ...folders.map((w) => w.at)], had).sent.filter((f) => !MACHINES_OWN.test(f))) : own;
  const hosted = start ? [] : waysThere(own, read, given, parts[0]), first = hosted[0], again = new Map<Way, (there: [stores: string, program: string]) => Way | undefined>();
  /** The project with its pages before it, by its own files or as `host` says; one that is a web service also as the container an `up` before made of it. */
  const shown = (host?: Way): Way[] => {
    const as = (there?: [stores: string, program: string]) => shownOf(parts, every, read, given, there, host), way = start ? undefined : as(), box = way?.project.kind === "app" ? as(["", ""]) : undefined;
    return [...(way ? [way] : []), ...(box ? [{ ...box, kept: true as const }] : [])].map((w) => (again.set(w, as), w));
  };
  const whole = shown(), joined = first ? shown(first) : [], found = parts[0]?.at ? [...whole, ...parts] : [...said, ...whole];
  hosted.push(...joined);
  const ways: Way[] = (found.length || hosted.length) && (!found[0]?.at || !start) ? [...found, ...hosted] : start ? [{ at: "", project: { kind: "app", web: start } }] : [];
  if (by.fields["worker"] === true) {
    const { worker: _, ...others } = by.fields;
    by = { ...by, fields: others };
    for (const w of ways) if (w.project.kind === "app") w.project.worker = true;
  }
  if (!ways.length && desktopOf(own, read)) throw new Unsaid(`${by.as("")} is a desktop app: it opens a window on its user's own computer, so there is nothing to put online. If it also has a web version, pass the command that starts it on $PORT: npx withruntime up ${by.as("")} --start '<command>'`);
  if (!ways.length) throw new Unsaid(`no file in ${by.as("")} shows how to run it. Add one of these at the top level or in a subfolder: a Compose file, a Dockerfile, a Procfile (web: <command>, or worker: <command> for a process that serves no requests), a package.json, a Python app, another language's build file (go.mod, Cargo.toml, a web .csproj, mix.exs), an index.php or an index.html. Or pass the start command of a web app that listens on $PORT: npx withruntime up ${by.as("")} --start '<command>'`);
  const top = basename(realpathSync(dir));
  const name = nameIn(argv) ?? (by.fields["name"] as string | undefined) ?? nameOf(top);
  const [t, routes] = [new Transport({ baseUrl }), routesOf(document())];
  const product = (w: Way) => productOf(w.project);
  let made = !name ? undefined : ((await callRoute(t, routes[`${product(ways[0]!)}.get`]!, { id: name }).catch((e: { status?: number }) => {
    if (e.status !== 404) throw e;
    return undefined;
  })) as Thing | undefined);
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
  if (made && !had && (had = await sentTo(made))) return await upOf(baseUrl, dir, ...typed, had);
  const cut = copyOf(made?.["labels"]), from = cut?.closed ? cut.of : made ? undefined : source, copied_ = from !== undefined;
  if (from !== undefined) {
    if (!name) throw new Error("a copy needs its own name: --name");
    const marked = [...hosted, ...ways].filter((w) => w.host || w.topped), its = await Promise.all(marked.map((w) => callRoute(t, routes[`${product(w)}.get`]!, { id: from }).catch(() => undefined))), as = marked.find((w, i) => its[i] && madeBy(w, its[i] as Thing)) ?? ways[0]!;
    const at = as.at, under = at ? `${at}/` : "";
    made = await copied(t, routes, { product: product(as), source: from, name, made, labels: { folder: FOLDER, product: PRODUCT, keys: KEYS }, folder: by.label?.(at) ?? folderOf(join(dir, at)), files: own.filter((f) => f.startsWith(under)).map((f) => f.slice(under.length)), read: (f) => read(under + f), say });
    had = await sentTo(made);
  }
  if (made && keysOf(made).includes("author") && !start) {
    const wrote = String(((await callRoute(t, routes["webServices.exec"]!, { id: made["id"], cwd: "/", cmd: ["cat", "/app/Procfile"] }).catch(() => ({}))) as Thing)["stdout"] ?? "");
    const again = waysOf(own, read, given, /^web: (.*)$/m.exec(wrote)?.[1]?.replace(RELAYED, "") ?? "").filter((w) => w.author);
    ways.splice(0, ways.length, ...again, ...ways.filter((w) => !w.author));
  }
  const marks = made?.["labels"] as Thing | undefined, is = marks?.[FOLDER];
  for (const w of made && !start ? ways : []) {
    const top = w.at && `${w.at}/`, mine = own.filter((f) => f.startsWith(top)).map((f) => f.slice(top.length)), reads = (f: string) => read(top + f), kind = marks?.[PRODUCT] ?? "containers";
    if (w.project.kind !== "app" || !w.project.django || mine.includes("Procfile") || kind === "webServices" || !queueOf(mine, reads)) continue;
    const ran = kind === "workers" ? "CMD celery" : String(((await callRoute(t, routes["containers.exec"]!, { id: made!["id"], user: "root", cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${homeOf(made, name)}/compose.override.yaml`] })) as Thing)["stdout"]);
    const rest = mine.filter((f) => !/(^|\/)manage\.py$/.test(f)), worker = /^\s*CMD (celery|dramatiq|arq)\b/m.test(ran) ? projectOf(rest, reads) : undefined;
    if (!worker) continue;
    w.project = worker;
    w.view = [rest, reads];
    w.stored = storedOf(worker, rest, reads, given).stored;
    say(`${name} goes on as the worker of its queue. To put the site itself online too: npx withruntime up --name ${name}-site`);
  }
  let its: Way | undefined;
  const as_ = ways.filter((w) => madeBy(w, made)), same_ = as_.filter((w) => product(w) === (marks?.[PRODUCT] ?? "containers"));
  if (is !== undefined) for (const w of [...same_, ...as_]) if (by.label ? is === by.label(w.at) : await isOf(t, routes, join(dir, w.at), marks)) { its = w; break; }
  if (same && !its && !by.label && typeof is === "string") keep(join(dir, ways[0]!.at), is);
  if (its && its.project.kind !== "compose" && own.includes(posix.join(its.at, "package.json")) && ((made!["labels"] as Thing)[PRODUCT] ?? "containers") === "containers") {
    const wrote = (await callRoute(t, routes["containers.exec"]!, { id: made!["id"], user: "root", cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${homeOf(made, name)}/compose.yaml`] })) as Thing;
    const shares = sharesOf(String(wrote["stdout"])), top = its.at && `${its.at}/`;
    its.project = (shares && projectOf(own.filter((f) => f.startsWith(top)).map((f) => f.slice(top.length)), (f) => read(top + f), shares)) || its.project;
  }
  if (its?.project.kind === "app" && its.project.worker && (made!["labels"] as Thing)[PRODUCT] === "webServices") {
    const top = its.at && `${its.at}/`, visited = projectOf(own.filter((f) => f.startsWith(top)).map((f) => f.slice(top.length)), (f) => read(top + f), undefined, true);
    if (visited?.kind === "app") its.project = visited;
  }
  const ahead = [joined[0], whole[0], first].filter((w): w is Way => w !== undefined);
  const tried = made ? [its ?? ways.find((w) => madeBy(w, made)) ?? ways[0]!] : [...ahead, ...ways.filter((w) => !w.kept && !w.host && !ahead.includes(w))];
  const begun = made !== undefined && (((made["labels"] as Thing | undefined)?.[PRODUCT] ?? "containers") !== "containers" || ((made["start"] as { cmd?: unknown } | undefined)?.cmd ?? undefined) !== undefined);
  if (!begun) for (const w of tried) w.project = { ...(w.stored ?? w.project), ...(w.project.left && { left: w.project.left }) };
  else if (((made!["labels"] as Thing | undefined)?.[PRODUCT] ?? "containers") === "containers" && /\.up$/.test((made!["start"] as { cmd?: string[] } | undefined)?.cmd?.[2] ?? "") && its && (its.source || !own.some((f) => posix.dirname(f) === (its.at || ".") && COMPOSE.test(posix.basename(f))))) {
    const at = (f: string) => callRoute(t, routes["containers.exec"]!, { id: made!["id"], user: "root", cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${homeOf(made, name)}/${f}`] }).then((r) => String((r as Thing)["stdout"]));
    const program = await at("compose.override.yaml"), top = its.at && `${its.at}/`, [files, reads] = its.view ?? [own.filter((f) => f.startsWith(top)).map((f) => f.slice(top.length)), (f: string) => read(top + f)];
    const as = again.get(its);
    if (as) its.project = as([await at("compose.yaml"), program])?.project ?? its.project;
    else if (/^  runtime-app:$/m.test(program)) its.project = storedOf(its.project, files, reads, given, [await at("compose.yaml"), program], false, its.says).stored ?? its.project;
  }
  const orSame = by.label || originOf(join(dir, tried[0]!.at)) ? "" : ` If it is this same project, deployed from another computer or folder, say so once: npx withruntime up ${quoted(realpathSync(dir))} --name ${name} --same`;
  const known = its !== undefined || (same && is !== undefined);
  for (const [n, way] of tried.entries()) {
    const both = way.project.kind === "compose" ? way.project.whole : undefined;
    const others = ways.filter((w) => w !== way && !w.host && w.at && w.at !== way.at && w.at !== both?.front && w.at !== both?.back).map((w) => `  npx withruntime up ${by.as(w.at)} --name ${nameOf(`${top}-${w.at}`)}`);
    const top_ = way.under ? `The ${way.under} at the top of ${by.as("")} runs only its databases` : `Nothing at the top of ${by.as("")} says how it runs`;
    if (way.topped) say(`${way.of!.replace(/^the |^/, (w) => (w ? "The " : "Its "))} run together at one URL.`);
    else if (both) say(`${top_}: running its ${both.front} and its ${both.back} together at one URL.`);
    else if (way.of) say(`${top_}: running its ${way.of}${way.under && way.project.kind === "compose" && way.project.beside ? " beside them" : ", which is built from there"}.`);
    if (way.at) say(`${top_}: running its folder ${way.at}${way.project.kind === "site" && !way.project.build ? ", the pages it holds" : ""}.`);
    const from = way.above ? dir : join(dir, way.at), before = way.at && !way.above ? `${way.at}/` : "", its = own.filter((f) => f.startsWith(before)).map((f) => f.slice(before.length));
    const kept: Kept = { had, made, mine: [], copied: copied_ }, keys = keysOf(made), its_ = new Set([...given, ...keys]), lacks: Record<string, string> = {};
    if (way.cloud) say(`Building its pages the way its ${way.cloud} says.`);
    if (way.host) say(`Running it the way its ${way.host} says, a file for another host.`);
    if (way.source && !made) say(`Its ${way.source} did not run, for the reason above: running it from its source code instead. Once you fix that file, give it its own name with --name, or delete this one first.`);
    if (way.deploy) say(`${n ? "It is run by the Compose file its author deploys it with" : "Nothing at its top says how it runs: running the Compose file its author deploys it with"}, ${way.deploy}.`);
    if (way.author) say(`Running it the way its ${way.author} says.`);
    for (const k of [...HOW.filter((k) => way[k]), ...(way.host ? [`host:${way.host}`] : [])]) if (!keys.includes(k)) keys.push(k);
    let [code, more] = [0, [] as Mend[]];
    for (;;) {
      const project = keys.reduce((p, k) => mended(p, k, its) ?? p, way.project), origin = originAt(String(kept.made?.["url"] ?? "http://localhost:8080"), project.kind === "compose" ? (project.beside?.text ?? project.text) : undefined);
      const mends = (said: string, moved?: "any" | "only") => (more = mendsOf(project, said, { files: its, there: (f) => existsSync(join(dir, before, f)), read: (f) => read(before + f), given: (k) => its_.has(k), holds: (k) => kept.inside?.includes(k) ?? false, origin, draw: () => randomBytes(32).toString("hex"), day: git(dir, "log", "-1", "--format=%cs")?.trim(), ...(moved && { moved }), ...(kept.changed && { changed: kept.changed }) }, its_)).length > 0;
      code = await heard((said) => one(t, routes, from, { as: by.as(way.at), label: by.label?.(way.at), ...(way.above ? { above: way.at } : before && { over: { files: own.filter((f) => !f.startsWith(before)), read } }), fields: by.fields, answer: by.answer }, project, argv, name, { bidden: !found.length || (!!start && !!found[0]!.at), kept, its: known, same, orSame, plain, keys, lacks, mends: (last, moved) => mends(last ?? said(), moved), undo: n < tried.length - 1 }, say));
      if (code !== MENDED) break;
      for (const m of more) {
        if (m.said) say(m.said);
        for (const k of [...(m.key ? [m.key] : []), ...Object.keys(m.env ?? {})]) its_.add(k);
        if (m.key) keys.push(m.key);
        Object.assign(lacks, m.env);
      }
      more = [];
      kept.ran = true;
    }
    if (code === 0 && way.release) say(`Its ${way.host} runs this before each release there. up does not, because it may change your data: ${way.release}`);
    if (code === 0 && (way.at || way.of) && others.length) say(`Its other folders can run too, each with its own command:\n${others.join("\n")}`);
    if (code <= 0 || n === tried.length - 1) return Math.abs(code);
    say(`${way.of ?? (way.at || "It")} did not run${way.of || way.at ? "" : " this way"}; its machine is deleted.`);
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
/** Whether what is written is `up`'s own word, which is no project's: "set JWT_SECRET, which the project needs and doesn't set" lacks nothing. Of it a project said what
 * follows "Its last lines:", and Docker which settings its Compose file has no value for. */
let ours = false;
const LAST = "Its last lines:\n";
/** Where a program that has no page at its top is most often read: its pages first, then what an interface says of itself. */
const PLACES = "/docs /swagger-ui/index.html /swagger/index.html /api/docs /api-docs /scalar/v1 /redoc /admin/login/ /admin /login /dashboard /ui /app /api /api/health /health /healthz /v1/models /openapi.json";
/** What a program says whose database does not listen yet: its stack began them together, and MySQL's first start takes 10 s and more. */
const DOWN = String.raw`ECONNREFUSED|[Cc]onnection refused|[Cc]onnect call failed|database system is (starting up|not yet accepting)|Can.t connect to (local |MySQL |MariaDB )|Lost connection to (MySQL|MariaDB) server|EAI_AGAIN|ENOTFOUND|Temporary failure in name resolution|getaddrinfo(:| for)`;
/** The status of the page at port $0 of the machine it runs on, asked as a visitor's browser asks, which goes on where that page sends it on this same address, with its cookies; once something takes the call and it is no 503, which is a page that asks to be asked again, or 10 s went by (30 for one whose database still starts); where it is a server's error, then the page's text and what $1 prints; where it is a 404, the first of [`PLACES`] that answers. */
export const ERRED = String.raw`u=/; j=$(mktemp); trap 'rm -f $j' EXIT; for i in {1..30}; do p=$(curl -sk -m 20 -b $j -c $j -w '\n%{http_code} %{redirect_url}' -H 'Accept: text/html,*/*' -H 'X-Forwarded-Proto: https' "$2://127.0.0.1:$0$u") || { [ $? = 7 ] && [ $i -lt 10 ] || exit 0; s=; sleep 1; continue; }; s=${"$"}{p##*$'\n'}
case $s in 3??\ http*://127.0.0.1[:/]*) l=${"$"}{s#*://}; l=/${"$"}{l#*/}; [ "$l" != "$u" ] || exit 0; u=$l; continue;; esac; s=${"$"}{s%% *}; case $s in 503) [ $i -lt 10 ] || break;; 5??) { bash -c "$1" | tail -c 3000; printf %s "$p"; } | grep -qE '${DOWN}' || break;; *) break;; esac; sleep 1; done
case $s in 404) [ $u = / ] || exit 0; for t in ${PLACES}; do [ "$(curl -sk -m 3 -o /dev/null -w '%{http_code}' -H 'Accept: text/html,*/*' -H 'X-Forwarded-Proto: https' "$2://127.0.0.1:$0$t")" != 200 ] || break; t=; done; [ -n "$t" ] || case $(curl -sk -m 3 -o /dev/null -w '%{http_code}' -H 'Accept: text/html,*/*' "$2://127.0.0.1:$0/mcp") in 40[056]) t=/mcp;; esac; echo "404 $t";;
5??) echo "$s ${"$"}{u%%\?*}"; bash -c "$1" | grep -vE '^\s*(#[0-9]+ |\[stacktrace\]|"\} *$|at [][:alnum:]_$.<>/@]+\(|\.\.\. [0-9]+ (more|common frames))|:[0-9]+ (Accepted|Closing)$|"(GET|HEAD) [^"]* HTTP/[0-9.]+"? [0-9]{3}|\[(warn|notice)\] [0-9]+#' | tail -c 6000; printf '%s' "${"$"}{p%$'\n'*}" | tr -s '\n ' ' ' | sed -E 's/<(style|script)[ >]|<!--/\n&/g;s/<\/(style|script)>|-->/&\n/g' | grep -vE '^<(style|script|!--)' | tr '\n' ' ' | sed -E 's/<[a-zA-Z\/!][^>"]*("[^"]*"[^>"]*)*>/ /g;s/&(#0?39|apos);/\x27/g;s/&quot;/"/g;s/&lt;/</g;s/&gt;/>/g;s/&amp;/\&/g;s/ +/ /g' | head -c 4000;; esac`;
/** Says `lost` where a page of a Laravel app, at one of the ports $1, is an error now as its database is nowhere; its folder is $0. */
export const UNHELD = String.raw`f=$(mktemp); trap 'rm -f $f' EXIT; for p in $1; do case $(curl -sL -m 10 -o $f -w '%{http_code}' -H 'Accept: text/html,*/*' "http://127.0.0.1:$p/") in 5??) { cat $f; grep -a '\.ERROR: ' "$0/storage/logs/laravel.log" 2> /dev/null | tail -1; } | grep -aqE 'Database file at path .* does not exist|\[2002\] Connection refused|\[08006\]' && echo lost;; esac; done; true`;
const CLIENT = (name: string, at: URL) => `To add it to Claude Code: claude mcp add --transport http ${name} '${at}'`;
/** What a web service with nothing in it yet answers (`runtime-app`). A version that ends gives its place back to the one before it, which on a first deploy
 * is this: online, and none of the project's (5 recorded projects were told as online so). */
const SAMPLE = "Hello from a Runtime App";
/** Says `sample` where that answers, and what the program at port $0 of the machine it runs on refuses a visitor's name at ([`REFUSED`]). */
export const STRICT = (port: number): string[] => ["bash", "-c", `python3 -I -c "$1" "$0"; curl -s -m 5 --retry 10 --retry-connrefused --retry-delay 1 "http://127.0.0.1:$0/" | head -c 40 | grep -qx '${SAMPLE}' && echo sample; true`, String(port), `${REFUSED}\nimport sys; print(refused(int(sys.argv[1])) or "")`];
/** What its owner is told of a program that refuses, `at` what [`REFUSED`] says, the name of its own link `url`. */
const refusedAt = (name: string, port: number, url: string, at = ""): string[] =>
  at === "local" ? [`${name} accepts only the name localhost:${port}, so its link uses that name: it treats every visitor as local. A domain of your own is passed on as it is: add it to the names ${name} accepts.`]
  : at.startsWith("/") ? [`${name} refuses its own address at ${at}: its MCP server accepts only localhost. Add "${new URL(url).host}" to its allowed_hosts, or give it host="0.0.0.0": https://withruntime.com/how-to/fix-mcp-invalid-host-header`]
  : [];
const wordsOf = (chunk: string) => (!ours || chunk.startsWith(UNSET) ? chunk : chunk.split(LAST)[1] ?? "");
/** What Docker writes, with each of its warnings told once: every one of its commands warns again of the same file. That a file still says its `version` is nothing to act on. */
export function warnedOnce(): (chunk: string) => string {
  const told = new Set<string>();
  return (chunk) => chunk.replace(/^time="[^"]*" level=warning msg=("(?:[^"\\\n]|\\.)*")\r?\n/gm, (line, said: string) => {
    if (told.has(said) || said.includes("attribute `version` is obsolete")) return "";
    told.add(said);
    try { return `${JSON.parse(said)}\n`; } catch { return line; }
  });
}
/** `run`, given what the project wrote to this terminal since it began: its build's lines and its program's last. */
async function heard<T>(run: (said: () => string) => Promise<T>): Promise<T> {
  const write = process.stderr.write, once = warnedOnce();
  let said = "", lock: string | undefined;
  process.stderr.write = ((chunk: string | Uint8Array, ...more: never[]) => {
    const text = typeof chunk === "string" ? chunk : Buffer.from(chunk).toString();
    said = (said + wordsOf(text)).slice(-HEARD);
    lock = lockOf(text) ?? lock;
    return write.call(process.stderr, text.includes(" level=warning ") ? once(text) : chunk, ...more);
  }) as typeof write;
  try {
    return await run(() => said);
  } finally {
    process.stderr.write = write;
    if (lock) process.stderr.write(`${lock}\n`);
  }
}
/** How what is `made` was mended, and by which way of its folder it runs, as its label keeps it. */
const keysOf = (made: Thing | undefined) => String((made?.["labels"] as Thing | undefined)?.[MENDS] ?? "").split(" ").filter(Boolean);
/** What a way made and holds from one run of it to the next: its machine, and all that this `up` made for it. */
type Kept = { mark?: string; never?: boolean; names?: string[]; had?: ((file: string) => boolean) | undefined; made: Thing | undefined; mine: [string, unknown][]; ran?: true; copied?: boolean; inside?: string[]; changed?: string[]; long?: true };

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
  const text = project.kind !== "compose" ? undefined : project.stores ? `${/^secrets:\n(?: .*\n)+/.exec(project.beside!.text)?.[0] ?? ""}${project.stores.replace(/^volumes:.*\n/m, "")}${project.beside!.text.replace(/^(?:secrets:\n(?: .*\n)+)?services:\n/, "")}` : project.beside?.text ?? project.text;
  const ran = text ? `this Compose file, generated from your files:\n${unsaid(shownText(text), held).trimEnd().replace(/^/gm, "  ")}`
    : project.kind === "compose" ? "its own Compose file, unchanged"
    : [["build", project.build], ["start", project.kind === "app" ? project.web ?? "what its Procfile, package.json or app.py says" : undefined]].filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`).join("\n  ").replace(/^/, "\n  ") || "the pages it holds";
  return `What up ran: ${ran}\nIf that is not how to run it, say how in one file at the top of ${fetched ? "a copy of it" : as === "." ? "this folder" : as}, and run up ${fetched ? "there" : "again"}. up uses that file before anything else it reads:\n`
    + "  compose.yaml  if it needs a database or another service; publish the port its page is on (ports: [\"8080:8080\"])\n"
    + (project.kind === "compose" && !text ? "" : "  Dockerfile    any language; its program must listen on 0.0.0.0, at the port it EXPOSEs\n"
    + "  Procfile      web: <command>, for Node.js or Python; it must listen on 0.0.0.0, at $PORT\n"
    + (worker ? "" : "                worker: <command>, for a bot or a queue consumer, which serves no requests\n"))
    + "A coding agent can write it from this output and the project's README.";
}

/** One way of a folder ([`Way`]) run under `name`: `dir` the folder it is at, or the one that holds it where its folder `above` reads files over it, named as [`By`] says, `kept` what holds that name already, `its` whether that is this folder's, `same`
 * whether its owner says so of all that has its names, `orSame` how they would. `plain`: the keys its owner says it holds itself. `keys`: how it is mended, `lacks`: settings made up for
 * it, `mends`: whether a rule mends what it said. `undo`: what it makes is deleted again where it does not answer. */
async function one(t: Transport, routes: ReturnType<typeof routesOf>, dir: string, { as, label, above, over, fields, answer }: { as: string; label: string | undefined; above?: string; over?: { files: string[]; read: (file: string) => string } } & Pick<By, "fields" | "answer">, project: Project, argv: string[], name: string, { bidden, kept, its: ofIts, same, orSame, plain: bared, keys, lacks, mends, undo }: { bidden: boolean; kept: Kept; its: boolean; same: boolean; orSame: string; plain: string[]; keys: string[]; lacks: Record<string, string>; mends: (last?: string, moved?: "any" | "only") => boolean; undo: boolean }, say: (line: string) => void): Promise<number> {
  const doc = document(), said = commandsOf(doc).find((c) => c.name === `${productOf(project)}.create`)!, { name: named, port, ...flags } = parse(said, argv);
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
  if (!name) throw new Error(`can't make a name from the folder ${basename(realpathSync(dir))}; give one with --name.`);
  /** The programs that listen at the port `id`'s visitors reach; undefined where that cannot be known. */
  const listening = async (of: string, id: unknown) => {
    const said = ((await callRoute(t, routes[`${of}.exec`]!, { id, cwd: "/", cmd: ["bash", "-c", LISTENS] }).catch(() => undefined)) as Thing | undefined)?.["stdout"];
    return /^(-\d+)*$/.test(String(said)) ? String(said) : undefined;
  };
  const top = join(dir, above ?? ""), folder = label ?? folderOf(top), alone = label === undefined ? {} : { networks: [], secrets: [] }, mine = kept.mine;
  /** Whether nothing was put there yet: what a try before this one drew (its database's password) is kept, as its database is. */
  const untouched = mine.length > 0 && !kept.ran, anew = untouched || made === undefined;
  /** Whether it was never online. One that was is given nothing new: what it lacks now is its owner's to say. */
  const unmet = () => mine.length > 0 || kept.never === true || UNMET in ((made?.["labels"] as Thing | undefined) ?? {});
  /** Its labels as they are, changed so. */
  const mark = async (change: (its: Thing) => Thing) => { made = kept.made = { ...made, labels: change({ ...(made?.["labels"] as Thing | undefined) }) }; await call("update", { id: made["id"], labels: made["labels"] }); };
  /** It answers: what said it never had goes. */
  const online = async () => { const does = ends(true); if ([UNSERVED, UNMET].some((k) => k in ((made?.["labels"] as Thing | undefined) ?? {}))) await mark(({ [UNSERVED]: _, [UNMET]: __, ...l }) => l); return await does, 0; };
  /** A way that did not answer ends with `code`, what was made for it deleted where another way is tried next. */
  const bareStill = (stack: { at: string; service: string; ends?: true }, by: string, told: string) => `Its database has no tables, and ${by} created none in this stack's database:\n${errorOf(told)}\nIf its database is elsewhere, up changes nothing in it. To create them: npx withruntime containers exec ${name} --user root -- docker compose --project-directory ${stack.at} ${stack.ends ? "run --rm" : "exec"} ${stack.service} ${by}`;
  /** Its settings led to no database before, and lead to the one of its Compose file now. */
  let rehoused = false;
  /** What came of its database's tables, where a program of a stack said, in `words`, that there are none: made by the project's own command, once, before it was ever online. */
  const tabled = async (words: string, stack?: { at: string; service: string; made: string }) => {
    const [, how, other, by = "", told = ""] = (stack && (unmet() || rehoused) && TABLELESS.test(words) && /^(made|left)(?: (\S+))?\n(.*)\n?([^]*)$/.exec(String((await call("exec", { id: made!["id"], user: "root", cwd: "/", cmd: MAKE_TABLES(stack.at, stack.service, stack.made, tablesOf(own, read)) }).catch(() => ({} as Thing)))["stdout"] ?? ""))) || [];
    if (how === "made") say(`Its database had no tables yet: created once, with its own ${by}`);
    return { how, by, told, other };
  };
  /** What the project says where its own page at `port` of its machine is an error of its server (`logs` prints its program's last lines), told to its owner. */
  let untabled = false;
  const erred = async (port: number, logs: string, stack?: { at: string; service: string; made: string }, speaks = "http", service?: string): Promise<boolean> => {
    const said = String((await call("exec", { id: made!["id"], ...(kind === "compose" && { user: "root" }), cwd: "/", cmd: ["bash", "-c", ERRED, String(port), logs, speaks] }).catch(() => ({} as Thing)))["stdout"] ?? "");
    Object.assign(pageAt_(port), { service, place: /^404 (.*)$/m.exec(said)?.[1] });
    const [, status, at, words = ""] = /^(5\d\d)(?: \/(\S*))?\n([^]*)$/.exec(said) ?? [];
    if (!status) return false;
    if (/does not export a fetch\(\) function/.test(words)) return say("It has no page: this Worker runs only by its schedule."), false;
    if (unmet() && mends(words)) return true;
    const { how, by, told, other } = await tabled(words, stack);
    if (how === "made") return erred(port, logs, undefined, speaks, service);
    say(`${service ? `${service}: its` : "Its"} page${at ? ` /${at}` : ""} returns ${status}, an error from the app itself. What it says:\n${words.trim().split("\n").slice(-12).map((l) => (l.length > 800 ? `${l.slice(0, 800)}…` : l)).join("\n")}`);
    if (how) (untabled = true), say(bareStill({ ...stack!, ...(other && { service: other }) }, by, told));
    return false;
  };
  /** Whether the database `up` made has no table yet, as it says itself. */
  const tableless = async () => ((await callRoute(t, routes["postgres.query"]!, { id: database, sql: BARE }).catch(() => ({}))) as { rows?: unknown[] }).rows?.length === 0;
  /** Whether a newer `up` of it began since this one, which says so and changes nothing more: no other way of its folder is tried (a code below 0). */
  const newer = (by: string) => /^[0-9a-f]{16}$/.test(by) && by !== kept.mark && (say(`A newer up of ${name} replaced this one.`), true);
  const replaced = async () => kept.mark !== undefined && made !== undefined && newer(String(((await call("exec", { id: made["id"], cwd: "/", cmd: ["bash", "-c", `cat ${MARK}`] }).catch(() => ({}))) as Thing)["stdout"] ?? "").trim());
  const failed = async (code: number) => {
    if (await replaced()) return -1;
    if (unmet() && mends()) return MENDED;
    if (undo) for (const [of, id] of mine.reverse()) await callRoute(t, routes[`${of}.delete`]!, { id }, NO_UNDO);
    else {
      say(mendOf(project.kind === "app" && !project.web ? { ...project, web: startOf(all, read, worker) } : project, as, label !== undefined, valued));
      const its = (made?.["labels"] as Thing | undefined) ?? {}, marked = String(its[UNSERVED] ?? "").split("/")[1] ?? (mine.some(([of]) => of === product) ? await listening(product, made!["id"]) : undefined);
      if (["webServices", "sites"].includes(product) && marked !== undefined) {
        await call("update", { id: made!["id"], labels: { ...its, [UNMET]: "yes", [UNSERVED]: `${Date.now()}/${marked}` } }).then(() => say(`${name} never served a page: if that file makes it a container, the next up within the hour deletes this ${NOUN[product]} and uses its name.`), () => undefined);
      } else if (unmet() && !(UNMET in its)) await mark((l) => ({ ...l, [UNMET]: "yes" }));
      if ((!["webServices", "sites"].includes(product) || marked === undefined) && kind !== "compose" && label === undefined) say(`${name} stays a ${NOUN[product]}: if that file makes it a container, give that one its own name with --name.`);
    }
    if (!undo) await ends();
    return code;
  };
  /** How it ended was told: the next `up` of the same builds anew. */
  const ends = async (served = false) => void (await call("exec", { id: made!["id"], ...(kind === "compose" && { user: "root" }), cwd: "/", cmd: ["bash", "-c", `${served ? `rm -f ${NEVER}; ` : ""}[ ! -e /var/tmp/up.built ] || echo told >> /var/tmp/up.built; ${kind === "site" ? "[ ! -e /var/tmp/up.once ] || : > /var/tmp/up.once" : "true"}`] }).catch(() => undefined));
  const call = (verb: string, args: Thing) => callRoute(t, routes[`${product}.${verb}`]!, args) as Promise<Thing>;
  const shown = kind === "site" && !project.build && !project.bare, keysOf = kind === "site" ? all.filter((f) => PRIVATE[0].test(f)).sort() : [], unshown = shown ? keysOf.filter((f) => !/(^|\/)\./.test(f)) : [];
  const ignored = kind === "compose" ? namedOf(dir, all) : [];
  const asksGo = /^ +FROM golang:1-alpine\n +RUN apk add --no-cache git /m.test((project.kind === "compose" && project.text) || "");
  const stamped = kind === "compose" ? repositories.filter((r) => own.some((f) => posix.dirname(f) === (r || ".") && BUILDERS.test(posix.basename(f)) && ASKS_GIT.test(read(f))) || (r === "" && asksGo)) : project.build ? [""] : [];
  const gits = kind === "compose" ? stamped.filter((r) => gitless.includes(r) && lstatSync(join(dir, r, ".git")).isDirectory()).map((r) => posix.join(r, ".git")) : [];
  const sent = all.concat(ignored, gits.flatMap((g) => filesOf(join(dir, g)).sent.map((f) => posix.join(g, f)))).filter((f) => kind === "compose" || !(MACHINES_OWN.test(f) || (shown && (unshown.includes(f) || /(^|\/)\.(?!well-known\/)/.test(f)))));
  if (project.kind !== "site" && project.django && sent.includes(SETTINGS)) throw new Error(`${SETTINGS} is the file up adds to a Django project; give yours another name.`);
  if (unshown.length) say(`Not sent, because any visitor could read ${unshown.length > 1 ? "them" : "it"}: ${unshown.join(", ")}`);
  if (left.some((f) => !ignored.includes(f))) say(`Not uploaded, because git ignores them: ${left.filter((f) => !ignored.includes(f)).join(", ")}`);
  const dotenvs = dotenv.filter((f) => sent.includes(f));
  if (dotenvs.length) say(`Uploaded even though git ignores ${dotenvs.length > 1 ? "them" : "it"}, because they are ${both ? "each folder's settings" : above ? "its folder's settings" : "its repository's settings"}: ${dotenvs.join(", ")}`);
  const without_ = kept.had ? filesOf(dir, runs).env.filter((f) => !dotenv.includes(f)) : [];
  if (without_.length) say(`${name} was deployed without ${without_.join(", ")}, and still runs without it. To set a value there: npx withruntime up ${as} --name ${name} --env NAME=...`);
  if (gitless.length) say(`git can't read ${gitless.map((r) => join(dir, r)).join(", ")} here, so files it ignores there were sent too${gits.length ? `, and ${gits.join(", ")}, which a build asks for its version` : ""}.`);
  if (ignored.length) say(`Uploaded even though git ignores them, because the Compose file or Dockerfile uses them: ${ignored.join(", ")}`);

  if (bidden) delete asked["start"];
  const opened = kind === "compose" ? (asked["visibility"] ?? asked["public"]) : undefined, opens = opened !== undefined && { visibility: /^(true|public)$/.test(String(opened)) ? "public" : "private" };
  if (opens) for (const its of ["visibility", "public"]) delete asked[its];
  const settings = asked;
  const labels: Record<string, unknown> = { ...(asked["labels"] as Thing | undefined), [FOLDER]: folder, [PRODUCT]: product, ...(keys.length && { [MENDS]: keys.join(" ") }) };
  const marks = (made?.["labels"] as Thing | undefined) ?? {}, was = String(marks[PRODUCT]), old = made?.["id"], [, since, then] = /^(\d+)\/(.*)$/.exec(String(marks[UNSERVED])) ?? [];
  if (made && was !== product && (ofIts || marks[FOLDER] === folder) && Date.now() - Number(since ?? 0) < 3_600_000 && (was === "sites" || (await listening(was, old)) === then)) {
    say(`${name} was a ${NOUN[was]} that never served a page, and its folder now runs as a ${NOUN[product]}: the old one is deleted, and this one uses its name.`);
    await callRoute(t, routes[`${was}.delete`]!, { id: old }, NO_UNDO);
    made = undefined;
  }
  if (own.includes(".openai/hosting.json") && own.some((f) => /\.[jt]sx?$/.test(f) && sent.includes(f) && read(f).includes("oai-authenticated-user"))) say("This project came from ChatGPT Sites. If it knows its users by Sign in with ChatGPT, give it a login of its own before you share the link: outside ChatGPT, any visitor can send those headers.");
  const direct = [...own.filter((f) => sent.includes(f) && holdsSettings(f)).flatMap((f) => read(f).split("\n")), ...Object.entries((asked["env"] as Thing | undefined) ?? {}).map(([k, v]) => `${k}=${v}`)].flatMap((l) => { const m = /^\s*(?:export\s+)?(\w+)\s*=.*@(db\.[a-z0-9]+\.supabase\.co)\b/.exec(l); return m ? [[m[1]!, m[2]!] as const] : []; });
  const six = (await Promise.all(direct.map(async ([k, host]) => ((await resolve4(host).catch(() => [])).length ? [] : [k])))).flat();
  if (six.length) say(`${[...new Set(six)].join(", ")} ${new Set(six).size > 1 ? "use" : "uses"} Supabase's direct address, which has only IPv6, and Runtime connects over IPv4. Use the Session pooler string instead: in Supabase, under Connect.`);
  const keyed = kind === "app" || (kind === "site" && (project.build !== undefined || project.functions !== undefined));
  const choice = made ? choiceOf(marks[KEYS]) : choiceOf("hidden"), holds = ((made?.["secrets"] as unknown[] | undefined) ?? []).map(String);
  const turns = made !== undefined && !choice.hides && bared.includes("none");
  if (bared.includes("none")) Object.assign(choice, { hides: true, plain: [], named: [] });
  choice.plain = [...new Set([...choice.plain, ...bared.filter((k) => k !== "none")])];
  if (Array.isArray(settings["secrets"])) choice.named = settings["secrets"].filter((s): s is string => typeof s === "string" && choice.hides && hostsOf(s).length > 0);
  choice.named = choice.named.filter((k) => !choice.plain.includes(k));
  const settingsFiles = keyed ? [...new Set(own.filter((f) => sent.includes(f) && holdsSettings(f)).map((f) => relative(realpathSync(dir), realpathSync(join(dir, f))).replaceAll("\\", "/")))] : [];
  const found = keyed ? keysIn(settingsFiles, read, theirs) : new Map<string, { value?: string; two?: string[] }>(), open = [...found].filter(([k]) => !choice.plain.includes(k));
  const whys = keptPlain(own, read, theirs, open.flatMap(([name, { value }]) => (value ? [{ name, value }] : [])));
  for (const [k, { two }] of open) if (two) whys.set(k, { at: two.join(" and "), why: "say two values for it" });
  const hidden: { name: string; value: string }[] = [], stays: string[] = [], ever = open.filter(([k]) => !whys.has(k)).map(([k]) => k);
  const again = (flag: string) => `npx withruntime up ${as} --name ${name} --plain ${flag}`;
  if (!choice.hides) {
    if (ever.length) say(`${name} has the real ${ever.join(", ")}, which any package it runs can read. To keep ${ever.length > 1 ? "them" : "it"} out: ${again("none")}`);
  } else for (const [k, { value }] of open) {
    if (choice.named.includes(k)) { stays.push(k); continue; }
    const why = whys.get(k);
    if (why && !holds.includes(k) && why.why !== IN_PAGE) choice.plain.push(k), say(`${name} has the real ${k}, which any package it runs can read: ${why.at} ${why.why}.`);
    else if (value) {
      hidden.push({ name: k, value });
      if (why?.why === IN_PAGE && !holds.includes(k)) say(`${why.at} puts ${k} in the page every visitor gets, so ${name} has only a placeholder for it, and the page's requests with it are refused. Make those requests from a server instead. To put the real key in the page: ${again(k)}`);
      else if (why) say(`${name} has only a placeholder for ${k}, and ${why.at} ${why.why}: that is refused. To give ${name} the real key: ${again(k)}`);
    } else stays.push(k), say(`${why!.at} ${why!.why.replace("it", k)}: ${name} keeps the one it has.`);
  }
  const [news, back] = [hidden.map(({ name: k }) => k).filter((k) => !holds.includes(k)), bared.filter((k) => holds.includes(k) && hostsOf(k).length)];
  if (news.length) say(`${news.join(", ")}: not in ${name}, which has only ${news.length > 1 ? "placeholders. Runtime adds the real keys" : "a placeholder. Runtime adds the real key"} to requests to ${[...new Set(news.flatMap(hostsOf))].join(", ")} and nowhere else.`);
  for (const { name: k, value } of hidden) {
    const its = own.filter((f) => sent.includes(f) && !settingsFiles.includes(f) && statSync(join(dir, f)).size < 512 * 1024 && readFileSync(join(dir, f)).includes(value));
    if (its.length) say(`${k} is also written in ${its.join(", ")}, which ${its.length > 1 ? "are" : "is"} sent unchanged: have your code read it from its environment instead.`);
  }
  if (asked["env"]) asked["env"] = Object.fromEntries(Object.entries(asked["env"] as Thing).filter(([k]) => !stays.includes(k) && !hidden.some((h) => h.name === k)));
  if (asked["env"] && !Object.keys(asked["env"] as Thing).length) delete asked["env"];
  if (keyed && (choice.hides || choice.plain.length)) labels[KEYS] = labelOf(choice);
  const awake = awakeOf(project, own, read);
  if (!made) {
    const says = kind === "compose" && !project.text && !project.stores ? machineOf(sent.filter((f) => COMPOSE.test(f)).map((f) => readFileSync(join(dir, f), "utf8")).join("\n")) : {};
    const its: Thing = { ...alone, ...(product === "workers" ? { vcpu: 1, memoryGB: 1 } : kind !== "compose" ? { ...BUILDS, ...(awake && { idlePauseSeconds: 0 }) } : project.text || project.stores ? { ...STACK, ...BUILDS, ...(!awake && { idlePauseSeconds: 300 }) } : STACK), ...says, ...settings };
    if (kind === "compose" && says["diskGB"] === undefined && settings["diskGB"] === undefined) its["diskGB"] = Math.min(Number(its["diskGB"] ?? 8 * Number(its["memoryGB"])), 8 * Number(its["memoryGB"]));
    const rests = its["idlePauseSeconds"] === undefined && !worker ? "sleeps while nobody uses it" : its["idlePauseSeconds"] ? `sleeps after ${its["idlePauseSeconds"]} idle seconds` : `never sleeps${awake ? `, as ${awake}` : ""}${worker ? "" : " (it is billed while awake; --idle-pause-seconds 300 lets it sleep)"}`;
    say(`${name}: a new ${NOUN[product]} of ${its["vcpu"]} vCPU and ${its["memoryGB"]} GB that ${rests}. What it costs: https://withruntime.com/pricing`);
    made = kept.made = await call("create", { ...its, ...(hidden.length && { secrets: withKeys(its["secrets"], hidden) }), name, labels });
    mine.push([product, made["id"]]);
  } else {
    const [of, is] = [(made["labels"] as Thing)?.[FOLDER], String((made["labels"] as Thing)?.[PRODUCT] ?? "containers")];
    if (of === undefined) throw new Error(`${name} was not created by up, which would replace what is in it; give this folder another name with --name.`);
    if (is !== product) throw new Error(`${name} is a ${NOUN[is] ?? is}, and this folder now runs as a ${NOUN[product]}: give this one its own name with --name, or delete that one, with everything in it: npx withruntime ${is.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)} delete ${name}`);
    if (named === undefined && !ofIts && of !== folder) throw new Error(`${name} belongs to another folder; ${wished === undefined ? `give this one its own name with --name.${orSame}` : `give this one its own name${orSame ? `.${orSame}` : `, or replace what ${name} runs: npx withruntime up ${quoted(realpathSync(dir))} --name ${name}`}`}`);
    const rest = holds.filter((k) => !back.includes(k) && !hidden.some((h) => h.name === k)), every = back.length && !settings["secrets"] && label === undefined && rest.every((k) => hostsOf(k).length > 0);
    let stored: string[] = [];
    for (let cursor: unknown, page: { items?: { name: string }[]; next?: unknown } = {}; every && (cursor === undefined || cursor); cursor = page.next ?? null)
      stored.push(...((page = (await callRoute(t, routes["secrets.list"]!, { limit: 100, ...(cursor !== undefined && { cursor }) })) as typeof page).items ?? []).map((s) => s.name).filter((k) => !back.includes(k) && !rest.includes(k) && !hidden.some((h) => h.name === k)));
    const many = stored.length + rest.length + hidden.length > 64;
    if (many) stored = stored.filter((k) => own.some((f) => statSync(join(dir, f)).size < 512 * 1024 && readFileSync(join(dir, f)).includes(k)));
    const secrets = back.length ? withKeys(settings["secrets"] ?? [...rest, ...stored].map((k) => ({ name: k })), hidden) : withKeys(settings["secrets"], hidden);
    const its = { ...settings, ...(secrets !== undefined && { secrets }), ...(turns && news.length && { removeEnv: news }), ...(settings["labels"] ? { labels } : {}) };
    if (Object.keys(its).length) await call("update", { id: made["id"], ...its });
    if (back.length) say(`${back.join(", ")}: in ${name} itself from now on, as a real value.${every ? ` It keeps ${many ? `the stored secrets its files use (${stored.join(", ") || "none"})` : "every secret you have stored now"}; it gets any other secret only if you pass it with --secrets.` : ""}`);
  }
  if (hidden.length || back.length) made = kept.made = { ...made, secrets: [...new Set([...holds.filter((k) => !back.includes(k)), ...hidden.map((h) => h.name)])] };
  const has = (made["labels"] as Thing | undefined) ?? {}, kept_ = [...(keys.length ? [MENDS] : []), ...(KEYS in labels ? [KEYS] : [])].filter((k) => has[k] !== labels[k]);
  if (kept_.length) await mark((l) => ({ ...l, ...Object.fromEntries(kept_.map((k) => [k, labels[k]])) }));
  const id = made["id"], database = `${name}-db`;
  const placed = hidden.length || stays.length || back.length ? await placeholders() : [], sentAs = new Map<string, Buffer>();
  const [wides, lefts] = [[] as string[], new Set<string>()];
  for (const f of sent) if (isSetup(f) && lstatSync(join(dir, f)).isFile()) {
    const its = asSent(f, readFileSync(join(dir, f)));
    if (its) sentAs.set(f, its.data), its.wide && wides.push(f), its.left.forEach((p) => lefts.add(p));
  }
  if (wides.length) say(`Written in UTF-16, which the tools here can't read: ${wides.join(", ")}. Sent as UTF-8; your folder is unchanged.`);
  if (lefts.size) say(`Windows-only packages, not installed here: ${[...lefts].join(", ")}.`);
  for (const f of placed.length ? settingsFiles : []) {
    const is = (sentAs.get(f) ?? readFileSync(join(dir, f))).toString("latin1"), to = without(f, is, placed);
    if (to !== is) sentAs.set(f, Buffer.from(to, "latin1"));
  }
  const inImages: Setting[] = kind !== "compose" || keys.includes("source") ? [] : [...(keys.includes("pnpm") ? [PNPM] : []), ...(keys.includes("torch") || !leavesOpen(own, read) ? [] : [FOR_CPUS]), ...(saysAudit(own, read) ? [] : [AUDIT])];
  const caddies = plainCaddy(own, (f) => readFileSync(join(dir, f)).toString("latin1"), own.filter((f) => COMPOSE.test(kind === "compose" && project.in && f.startsWith(`${project.in}/`) ? f.slice(project.in.length + 1) : f)), ((made["doors"] as { port: number }[] | undefined) ?? []).map((d) => d.port));
  const mirrored = new Set<string>(), put_ = new Set<string>(), archived = new Set<string>(), near = (f: string, text: string) => {
    if (caddies[f]) return caddies[f];
    const its = keys.includes("mirrors") ? undefined : nearer(f, text, (x) => sent.includes(x)); for (const m of its?.mirrors ?? []) mirrored.add(m);
    const set = withSettings(f, its?.text ?? text, inImages);
    for (const k of set?.keys ?? []) put_.add(k);
    const there = kind === "compose" && keys.includes("archive") ? withArchive(f, set?.text ?? its?.text ?? text) : undefined;
    if (there) archived.add(f);
    const was = there ?? set?.text ?? its?.text ?? text, built = kind === "compose" ? withHeaders(f, was, own, read) : undefined, is = built ?? was;
    if (built) say(`${f}: libssl-dev added to the packages it installs, because the openssl gem in Gemfile.lock can't be built without it. Your own file is unchanged.`);
    return (kind === "compose" && withHttps(f, is, own, read)) || is;
  };
  for (const f of sent) if ((holdsSources(f) || caddies[f]) && lstatSync(join(dir, f)).isFile()) {
    const is = (sentAs.get(f) ?? readFileSync(join(dir, f))).toString("latin1"), to = near(f, is);
    if (to !== is) sentAs.set(f, Buffer.from(to, "latin1"));
  }
  const byPath = startedBy(own.filter((f) => sent.includes(f)), own.filter((f) => COMPOSE.test(posix.basename(f)) && sent.includes(f)), read).filter((f) => lstatSync(join(dir, f)).isFile()), starts = new Set(byPath.filter((f) => !(statSync(join(dir, f)).mode & 0o111)));
  for (const f of byPath) {
    const is = sentAs.get(f) ?? readFileSync(join(dir, f)), windows = /^#![^\n]*\r\n/.test(is.toString("latin1", 0, 256));
    if (windows || starts.has(f)) sentAs.set(f, windows ? Buffer.from(is.toString("latin1").replaceAll("\r\n", "\n"), "latin1") : is);
  }
  /** Each hidden key with its placeholder, read of the machine's own environment, which holds a change within 5 seconds. */
  async function placeholders(): Promise<{ name: string; value: string; placeholder: string }[]> {
    const its_ = [...hidden, ...stays.map((k) => ({ name: k, value: "" }))], names = [...its_.map((h) => h.name), ...back];
    for (let n = 0; ; n++) {
      const said = String((await call("exec", { id, cwd: "/", cmd: ["bash", "-c", 'for k; do echo "$k=${!k}"; done', "up", ...names] }))["stdout"] ?? ""), its = new Map(said.split("\n").map((l) => [l.split("=")[0]!, l.slice(l.indexOf("=") + 1)]));
      const lacks = names.filter((k) => PLACEHOLDER.test(its.get(k) ?? "") === back.includes(k));
      if (!lacks.length) return its_.map((h) => ({ ...h, placeholder: its.get(h.name)! }));
      if (n >= 20) throw new Error(`${name} did not apply ${lacks.join(", ")}, so nothing in your folder was sent. Run it again${lacks.some((k) => !back.includes(k)) ? `, or give ${name} the real value: ${again(lacks.join(","))}` : ""}.`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  if (answer) Object.assign(answer, { product, id, name, url: undefined, urls: undefined });
  const valued = [...sent.filter((f) => DOTENVS.includes(posix.basename(f))).flatMap((f) => pairs(read(f))), ...Object.entries((asked["env"] as Record<string, string> | undefined) ?? {})].map(([k, v]): [string, string] => [k, v]).concat(placed.flatMap(({ name: k, value, placeholder }): [string, string][] => [...(value ? [[k, value] as [string, string]] : []), [k, placeholder]]));
  /** Each page of it, by its port: its address as told, its service's name where it is one of several, and where its top is a 404, the path its program answers at, empty where none is found ([`ERRED`]). */
  const told_ = new Map<number, { url?: string; service?: string; place?: string }>(), pageAt_ = (port: number) => told_.get(port) ?? told_.set(port, {}).get(port)!;
  let unlooked: Error | undefined;
  const unseen = (why: Error) => void (unlooked ??= why);
  /** The address `url` of its `service` told to whoever ran this. */
  const serves = (url: string, port: number, service?: string) => {
    if (!answer) process.stdout.write(`${service === undefined ? "" : `${service} `}${url}\n`);
    else Object.assign(answer, { url: answer["url"] ?? url, ...(service !== undefined && { urls: { [service]: url, ...(answer["urls"] as Thing | undefined) } }) });
    away.push(givenAway(url, dir, sent, sentAs, unseen)), built.push(inPages(url, valued, unseen)), (pageAt_(port).url ??= url);
  };
  /** Each file no visitor is meant to read that an address told gives them, said. */
  const away: Promise<string[]>[] = [], built: Promise<[name: string, value: string][]>[] = [], warned = async () => {
    for (const { url, service, place } of told_.values()) {
      if (place === undefined || !url) continue;
      const its = place || service ? [] : routesOfCode(own, read), to = new URL(url);
      to.pathname = place;
      say(`${service ? `${service}: its` : "Its"} program has no page at /, which returns 404.${place ? ` It responds here: ${to}${place === "/mcp" ? `, as an MCP server. ${CLIENT(service || name, to)}` : ""}` : its.length ? ` Its code names: ${its.join(", ")}` : ""}`);
    }
    const [all_, its] = [[...new Set((await Promise.all(away)).flat())], (await Promise.all(built)).flat()], [keys, marks] = [false, true].map((is) => [...new Set(its.filter(([, v]) => PLACEHOLDER.test(v) === is).map(([k]) => k))]) as [string[], string[]];
    if (unlooked) say(`Could not check from here whether its URL exposes a private file or a secret (${unlooked.message}): open it yourself, and try /.env.`);
    if (keys.length) say(`Anyone who opens it can read ${keys.join(", ")}: its build put ${keys.length > 1 ? "them" : "it"} in the page's scripts. Use ${keys.length > 1 ? "each" : "it"} on a server the page calls instead, then replace it with a new one from its provider.`);
    if (marks.length) say(`Its page's scripts contain the placeholder for ${marks.join(", ")}, which works in ${name} but not in a visitor's browser, so the page's requests with it are refused. Make those requests from a server the page calls instead.`);
    if (all_.length) say(`Anyone who opens it can also read ${all_.join(", ")}: it serves its whole folder. ${kind === "site" ? "Move files visitors should not read out of it" : "Have it serve only a folder of public files (public/)"}, then run this again.`);
  };
  /** The address of a container's `port`, made where it has none; none where this key may make no link. */
  const linkAt = async (port: number) => ((await callRoute(t, routes["previews.create"]!, { id, port }).catch((e: unknown) => { if (!/previews:create/.test(String(e))) throw e; })) as Thing | undefined)?.["url"];
  const stack = kind === "compose" && !project.text && !project.stores ? own.filter((f) => (project.in ? f.startsWith(`${project.in}/`) && COMPOSE.test(f.slice(project.in.length + 1)) : COMPOSE.test(f))).map(read).join("\n") : undefined;
  const profile = stack === undefined || "COMPOSE_PROFILES" in ((asked["env"] as Thing | undefined) ?? {}) || own.some((f) => /(^|\/)\.env$/.test(f) && ownOf(read(f)).includes("COMPOSE_PROFILES")) ? undefined : profileOf(stack);
  if (profile) {
    await call("update", { id, env: { COMPOSE_PROFILES: profile } });
    say(`The Compose file starts only the app's dependencies by default. The app itself is in the profile ${profile}: that profile was started too. To use another: --env COMPOSE_PROFILES=...`);
  }
  const ownText = project.kind !== "compose" ? undefined : project.beside?.text ?? project.text;
  if (kind === "compose") for (const [of, names] of Object.entries(project.needs ?? {})) say(`It needs ${of}, and the project doesn't include one, so one runs next to it on the same machine, for this app only, with its data stored there.${names[0] ? ` To use another: --env ${names[0]}=...` : ""}`);
  const workers = workersOf(own, read).map(([k]) => k).join(", ");
  if (awake && made["idlePauseSeconds"]) say(`${name} sleeps after ${String(made["idlePauseSeconds"])} idle seconds, but ${awake}: those jobs wait until it wakes. To keep it awake: npx withruntime ${product} update ${name} --idle-pause-seconds 0`);
  const queue = kind !== "site" && !worker && !besideOf(project).length && !own.includes("Procfile") && (kind === "app" || ownText) ? queueOf(own, read) : undefined;
  if (queue) say(`Not run: the worker of its queue, so its tasks wait. To run it beside the site, name both in a Procfile (web: <the site's command>, and worker: ${queue}), as https://withruntime.com/how-to/deploy-celery-worker shows.`);
  if (workers && !awake?.includes("Procfile") && !besideOf(project).length && (kind === "app" || ownText)) say(`Not run: ${workers}, from its Procfile. Only its web process runs. To run them too, define each as a service in a compose.yaml, with the database they share.`);
  if (project.left) say(`Not run: ${project.left.join(", ")}, of the same workspace. To run them together, define each as a service in a compose.yaml.`);
  const { asks, env, given, inside: held } = kind === "app" || ownText || (kind === "site" && project.build) ? await wants() : NONE;
  if (env) await call("update", { id, env });
  kept.inside = held;
  /** What the project reads and nothing sets, given it: its own Postgres, made before the build that may read it, random
   * signing secrets and its own address; kept in its machine's environment, whose names alone are read here. */
  async function wants(): Promise<typeof NONE> {
    const pages_ = both?.front ?? (project.kind === "app" ? project.front?.of : undefined), at = both ? both.back : kind === "compose" ? above : undefined, under = at ? own.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)) : own.filter((f) => !pages_ || !f.startsWith(`${pages_}/`)), readIts = at ? (f: string) => read(`${at}/${f}`) : read;
    const all = needsOf(under, readIts, [], kind === "site");
    if (kind !== "compose" && ![all.database, all.secrets, all.addresses, all.others, all.trusts ?? [], all.store ?? {}].some((n) => Object.keys(n).length)) return NONE;
    const said = String((await call("exec", { id, cwd: "/", cmd: ["bash", "-c", 'while IFS= read -r -d "" v; do [[ ${v#*=} =~ ^(https://)?80-[0-9a-f]{32}[.] ]] && continue; case $v in *@"$0":*|*="$0") echo "=${v%%=*}";; esac; echo "${v%%=*}"; done < <(env -0); sed -nE "s/^(export )?(\\w+)=.*/-\\2/p" /etc/environment /etc/default/locale 2>/dev/null; true', database] }))["stdout"]).split("\n");
    const needs = needsOf(under, readIts, [...said, ...Object.keys(theirs), ...Object.keys(lacks)], kind === "site"), env: Record<string, string> = {};
    if (project.kind === "compose" && project.beside && !project.stores) {
      const made = new Set(under.includes(".env") ? [] : under.filter((f) => exampleOf(f) === ".env").flatMap((f) => [...readIts(f).matchAll(/^(\w+)=/gm)].map(([, k]) => k!)));
      delete needs.store;
      [needs.database, needs.secrets] = [mine.length && stack !== undefined && !runsTables(stack) ? needs.database : {}, needs.secrets.filter((k) => !made.has(k) && (mine.length || /^(APP_KEY|APP_SECRET|SECRET_KEY_BASE)$/.test(k)))];
    }
    const copy = copyOf(made?.["labels"]);
    /** The product `its` of this folder's, made for `names` unless an `up` before made it, and the address it opens to the internet, asked where `open`. */
    const owned = async (of: "postgres" | "keyValueStores", its: string, noun: string, names: string[], how: string, fields: Thing, open: boolean) => {
      const ask = (verb: string, args: Thing) => callRoute(t, routes[`${of}.${verb}`]!, args) as Promise<Thing>;
      const there = await ask("get", { id: its }).catch((e: { status?: number }) => {
        if (e.status !== 404) throw e;
        return undefined;
      });
      const marks = there?.["labels"] as Thing | undefined;
      if (there && copy && of === "keyValueStores" && !isMadeFor(copy, marks)) throw new Error(`${its} already exists and was not made for ${name}, a copy of ${copy.of}: give the copy another name with --name.`);
      if (there && !(label !== undefined ? marks?.[FOLDER] === folder : (same && marks?.[FOLDER] !== undefined) || (await isOf(t, routes, top, marks)))) throw new Error(`${its} is a ${noun} up did not create for this folder; set ${names[0]} yourself (npx withruntime ${product} update ${name} --env ${names[0]}=...), or give this folder another name with --name.${orSame}`);
      if (!there) {
        say(`${its}: a new ${noun} for ${names.join(", ")}${how} that sleeps while nobody uses it. What it costs: https://withruntime.com/pricing`);
        const own = label === undefined ? undefined : ((await callRoute(t, routes["networks.create"]!, { name: `${id}-${randomBytes(3).toString("hex")}`, members: [id] })) as Thing)["id"];
        if (own !== undefined) mine.push(["networks", own]);
        mine.push([of, (await ask("create", { ...alone, name: its, labels: { [FOLDER]: folder }, ...fields, ...(own === undefined ? {} : { networks: [own] }) }))["id"]]);
      }
      return open ? ((await ask("connection", { id: its }))["connectionString"] as string | undefined) : undefined;
    };
    const names = Object.keys(needs.database), stores = Object.entries(needs.store ?? {});
    if (names.length) {
      const how = needs.tls ? ", with a public endpoint over TLS and a password, because this project's code requires TLS (what it sends there is billed as outbound traffic)," : label === undefined ? ", reachable only on your private network," : ", reachable only on a private network shared by the two,";
      const open = await owned("postgres", database, "Postgres database", names, how, needs.tls ? {} : { doors: [] }, Boolean(needs.tls));
      if (needs.tls && !open) say(`This project's code asks for TLS, which ${database} supports only at a public address, and it has none. To open one, protected by its password: npx withruntime postgres update ${database} --doors '[{"port":5432,"protocol":"postgres"}]', and run this again.`);
      else for (const [k, value] of Object.entries(needs.database)) env[k] = value(database, open);
    }
    if (stores.length) {
      const open = await owned("keyValueStores", `${name}-kv`, "key-value store", stores.map(([k]) => k), ", with a public address and a password, because this project's Redis client speaks only HTTPS (what it sends there is billed as outbound traffic),", copy ? { labels: { [FOLDER]: folder, [COPY]: JSON.stringify({ of: copy.of, network: copy.network }) } } : {}, true);
      if (!open) say(`This project's Redis client needs a public address, and ${name}-kv has none. To open one, protected by its password: npx withruntime key-value-stores update ${name}-kv --doors '[{"port":6379,"protocol":"tls"}]', and run this again.`);
      else for (const [k, holds] of stores) env[k] = holds === "url" ? `https://${new URL(open).hostname}` : decodeURIComponent(new URL(open).password);
    }
    for (const k of needs.trusts ?? []) env[k] = "true";
    for (const k of needs.secrets) env[k] = k === "APP_KEY" ? `base64:${randomBytes(32).toString("base64")}` : randomBytes(32).toString("hex");
    const port = project.kind === "compose" && Object.keys(needs.addresses).length ? /^      PORT: "(\d+)"$/m.exec(ownText ?? "")?.[1] : undefined;
    const url = made!["url"] ?? (port && (await linkAt(Number(port))));
    if (url) for (const [k, path] of Object.entries(needs.addresses)) env[k] = heldAt(k, originAt(String(url), port && ownText), path);
    else if (port) for (const [k, path] of Object.entries(needs.addresses)) env[k] = heldAt(k, `http://localhost:${port}`, path);
    if (Object.keys(env).length) say(`${name}: set ${Object.keys(env).join(", ")}, which the project needs and doesn't set.${needs.secrets.length ? ` To read one: npx withruntime ${product} exec ${name} -- printenv ${needs.secrets[0]}` : ""}`);
    needs.others = needs.others.filter((k) => !ownText?.includes(`      ${k}: `));
    const links = mine.length ? [...(ownText ?? "").matchAll(OWN_LINK)].map(([, k]) => k!) : [], caught = links.includes("MAILER_DSN");
    if (links.length) say(`${name}: ${links.join(", ")} ${links.length > 1 ? "say" : "says"} where its own Compose file's services are, as no file of the project does.${caught ? " Its mail is caught there and not delivered: set MAILER_DSN with --env to send it." : ""}`);
    const asks = needs.others.length ? `It also reads settings that nothing sets: ${needs.others.join(", ")}. To set one: npx withruntime up ${as} --name ${name} --env ${needs.others[0]}=...` : undefined;
    const its = new Set([...said.filter((l) => l.startsWith("-")).map((l) => l.slice(1)), ...(under.includes(".env") ? ownOf(readIts(".env")) : [])]);
    const inside = [...new Set([...said.filter((k) => /^[A-Za-z_]\w*$/.test(k) && !MACHINES.test(k) && !its.has(k)), ...Object.keys(asked["env"] ?? {}), ...Object.keys(env)])].sort();
    return { asks, inside, env: Object.keys(env).length ? env : undefined, given: !needs.theirs && (names.length > 0 || said.some((l) => l.startsWith("="))) };
  }
  const user = kind === "compose" ? { user: "root" } : {};
  const [at, srv] = ["/var/tmp/up", homeOf(made, name)];
  type Runs = { process: Thing; builds: boolean; of?: string | undefined };
  /** What of another `up` runs there. */
  const others = async () => (((await call("listProcesses", { id }).catch(() => ({}) as Thing))["items"] ?? []) as Thing[]).flatMap((process): Runs[] => { const does = process["state"] === "running" && RUNS.exec(String(process["command"])); return does && !String(process["command"]).includes(token) ? [{ process, builds: does[1] === "build", of: does[2] }] : []; });
  /** Ends each build of `on`, what of an older `up` runs there, and waits for the rest of it. */
  const ended = async (on: Runs[]) => {
    const began = Date.now();
    for (let told: string[] = []; on.length; await new Promise((again) => setTimeout(again, 300)), on = await others()) {
      for (const { process: { id: process }, builds } of on) {
        const signal = !builds ? "" : Date.now() - began < 10_000 ? "SIGTERM" : "SIGKILL", does = `${process} ${signal}`;
        if (told.includes(does)) continue;
        told.push(does);
        if (signal) await call("signalProcess", { id, process, signal });
        else say(`An earlier up of ${name} is putting its version online: this one goes on once it is done. To end it: npx withruntime ${product.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)} signal-process ${name} ${process} --signal SIGKILL`);
      }
    }
  };
  const newest = !kept.mark, token = (kept.mark ??= randomBytes(8).toString("hex")), up = `${at}-${token}`;
  const names_ = newest ? call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", `compgen -e; ${kind === "app" ? "[ -e /app/.runtime-up ] && " : ""}[ ! -e ${NEVER} ] || echo =never`] }) : undefined;
  names_?.catch(() => undefined);
  /** What an `up` before this one gave the file `its` there: as it runs, else as the build that waits for its end holds it; none where it gave none. */
  const gave = async (its: string, from: string) => /^=([^]*)$/.exec(String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'for f in "$0" "$1"; do [ -f "$f" ] || continue; printf =; exec cat -- "$f"; done', its, from] }))["stdout"]))?.[1];
  const pre = project.kind === "compose" && project.in ? `${project.in}/` : "", its = `${srv}/${pre}`.replace(/\/$/, "");
  const before = ownText && !mine.length ? String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${srv}/compose${project.kind === "compose" && project.beside ? ".override" : ""}.yaml`] }))["stdout"]) : "";
  const toldAt = /^      PORT: "(\d+)"$/m, moved = toldAt.exec(before)?.[1] === toldAt.exec(ownText ?? "")?.[1] ? /^    (?:ports: \["(\d+):\1"\]|network_mode: host # \d+)$/m.exec(before)?.[0] : undefined;
  const asBefore = before.includes("    env_file: [{path: .env, required: false}]\n") ? ownText?.replace(SETTINGS_FILES, "[{path: .env, required: false}]") : ownText;
  const withHeld = (moved ? asBefore?.replace(/^    ports: .*$/m, moved) : asBefore)?.replace(/^    environment:\n/m, `$&${held.filter((k) => !ownText!.includes(`      ${k}: `)).map((k) => `      ${k}:\n`).join("")}`), links = [...(ownText ?? "").matchAll(OWN_LINK)].map(([, k]) => k!), inIts = withHeld && builtWith(builtWith(withHeld, held), links, true);
  const aside: Record<string, string> = kind === "compose" && project.stores ? { "compose.yaml": project.stores, "compose.override.yaml": inIts! } : kind === "compose" && project.beside ? { "compose.override.yaml": inIts! } : inIts !== undefined ? { "compose.yaml": inIts } : kind === "app" && RELAYED.test(project.web ?? "") ? { ".runtime-relay.py": RELAY } : {};
  if (project.kind !== "site" && project.django) aside[SETTINGS] = DJANGO(project.django, made["url"] ? new URL(originAt(String(made["url"]), inIts)).hostname : "localhost");
  if (project.kind === "app" && project.front) Object.assign(aside, { [PAGE_AT]: PAGE, [PAGE_AT.replace("mjs", "json")]: JSON.stringify({ ...project.front, run: project.front.run.map((r) => ({ ...r, run: r.run ?? project.web })) }) });
  for (const [example, to] of project.kind === "compose" ? [] : project.settings ?? []) if (!all.includes(to)) {
    const was = (await gave(kind === "site" ? "" : `/app/${to}`, `${at}/${to}`)) ?? "";
    const its = new Map([...Object.entries(env ?? {}), ...written(was)]);
    aside[to] = read(example).replace(/\r/g, "").replace(/^(?:export[ \t]+)?([A-Z][A-Z0-9_]*)[ \t]*=.*$/gm, (line, k: string) => (its.has(k) ? standing(line, its.get(k)!) : line));
    say(`${to} is not in your folder: created there from ${example}. To set your own, write ${to} and run this again.`);
  }
  const seals = stack === undefined || own.includes(`${pre}.env`) ? [] : sealsOf(stack), begunWith = !seals.length || anew ? "" : (await gave(`${its}/.env`, `${at}/${pre}.env`)) ?? "";
  const lacked = stack === undefined ? [] : [...new Set([...insistsOf(stack), ...seals.filter((k) => anew || new RegExp(`^${k}=.`, "m").test(begunWith))])].filter((k) => !(k in ((asked["env"] as Thing | undefined) ?? {})));
  const fits = plainOf(stack ?? "", lacked, [basename(realpathSync(dir)), ...(own.includes("package.json") ? [String((JSON.parse(read("package.json")) as Thing)["name"] ?? "").replace(/^@[^/]+\//, "")] : []), ...[...(stack ?? "").matchAll(/^(?:name|\s+container_name):\s*["']?([\w.-]+)/gm)].map(([, x]) => x!)]);
  const unbuilt = stack !== undefined && all.includes(`${pre}Dockerfile`) && !own.some((f) => /compose\.override\.ya?ml$/.test(f)) ? unbuiltOf(stack) : undefined;
  if (unbuilt && lacked.includes(unbuilt.name)) {
    aside[`${pre}compose.override.yaml`] = `services:\n  ${unbuilt.service}:\n    build: .\n`;
    say(`Its Compose file does not set an image for ${unbuilt.service}: built from its own Dockerfile. To use another: npx withruntime up ${as} --name ${name} --env ${unbuilt.name}=...`);
  }
  const gpus = stack === undefined || own.some((f) => /compose\.override\.ya?ml$/.test(f)) ? {} : gpusOf(stack), asking = Object.keys(gpus);
  if (asking.length) {
    const built = unbuilt && aside[`${pre}compose.override.yaml`] ? unbuilt.service : undefined;
    aside[`${pre}compose.override.yaml`] = `services:\n${[...new Set([...(built ? [built] : []), ...asking])].map((s) => `  ${s}:\n${s === built ? "    build: .\n" : ""}${gpus[s] ?? ""}`).join("")}`;
    say(`${asking.join(", ")} ask${asking.length > 1 ? "" : "s"} for an NVIDIA GPU, which its machine does not have: started without one, on its CPUs.`);
  }
  for (const f of emptied(own, read)) aside[f] = "";
  if (both?.page) aside["compose.override.yaml"] = `${aside["compose.override.yaml"] ?? "services:\n"}${both.page.text}`;
  /** The plain values of those that `was`, the settings made before, does not hold. */
  const plain = async (was: string): Promise<Record<string, string>> => {
    const left = Object.entries(fits).filter(([k]) => !new RegExp(`^${k}=`, "m").test(was)), page = left.some(([, is]) => is !== "admin") ? pageOf(stack!) : undefined;
    const url = page && new URL(String((await linkAt(page)) ?? `http://localhost:${page}`));
    return Object.fromEntries([...(unbuilt && lacked.includes(unbuilt.name) ? [[unbuilt.name, `${unbuilt.service.toLowerCase()}:here`]] : []), ...left.flatMap(([k, is]) => (is === "admin" ? [[k, "admin"]] : url ? [[k, is === "host" ? url.hostname : url.origin]] : []))]);
  };
  const madeUp = (given: string[], told: string[] | undefined, values: Record<string, string>) => [given.length && `a random value for ${given.join(", ")}`, told && told.map((k) => `${k}=${values[k]}`).join(", ")].filter(Boolean).join(", and ");
  const stood = kind === "compose" && !project.text && !project.beside && !pre ? standsIn(stack, own, read, () => projectOf(own.filter((f) => !/^(docker-)?compose[\w.-]*\.ya?ml$/.test(f)), read)) : undefined;
  /** Whether its page is an error now because its settings lead to no database: the file there is none of, or a server on the container itself. */
  const unheld = async () => rehoused = /^lost$/m.test(String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", UNHELD, its, pagesOf(stack!).join(" ")] }).catch(() => ({}) as Thing))["stdout"]));
  const readable = readOf(dir, sent), itsSettings = (named?: string[]) => dotenvsOf({
    all: sent, own: readable, read, stack: stack ?? "", pre, insists: lacked, lacks, online: !unmet(), draw: () => randomBytes(32).toString("hex"),
    more: [...(both?.serves ? [`${both.front}/.env`] : []), ...own.filter((f) => { const to = exampleOf(f); return to && ((project.kind === "compose" && project.beside && !project.stores && asksOf(read(f), stack!)) || stack!.replace(/\$\{\w+:?-([^{}]*)\}/g, "$1").includes(to)); }).map((f) => exampleOf(f)!)],
    held: async (f) => (untouched ? undefined : gave(`${srv}/${f}`, `${at}/${f}`)),
    ...(kind === "compose" && !project.text && !project.beside && !pre && own.includes("artisan") && { serves: async (example: string, was: string) => servedBy(example, stack!, was, !unmet() && !(nowhere(was) && (await unheld()))) }),
    plain: async (example, was) => ({ ...foldersOf(example, stack ?? ""), ...(await plain(was)) }),
  }, named);
  const made_ = stack === undefined ? [] : await itsSettings();
  for (const { file, text, from, given, told, values, of } of made_) {
    const up = madeUp(given, told, values), names = [...given, ...(told ?? [])];
    aside[file] = text;
    if (from) say(`${file} is not in your folder: created there from ${from}${up && `, with ${up}`}${of ? `${up ? " and" : ", with"} the address of ${of}, the database its Compose file runs` : ""}. To set your own, write ${file} and run this again.`);
    else if (names.length) say(`The Compose file requires ${names.join(", ")}: set to ${told ? up : "a random value each"}, stored in ${srv}/${file} there. To set your own values, create ${file} and run this again.`);
  }
  const bare = made_.filter((s) => !s.from && !s.text);
  if (bare.length && unmet()) say(created(bare));
  if (kind === "compose" && /dockerfile_inline/.test(`${project.text ?? project.beside?.text ?? ""}${both?.page?.text ?? ""}`) && all.includes(".dockerignore")) {
    if (both?.page) for (const f of own.filter((f) => /^[^/]*Dockerfile[^/]*$/.test(f) && !f.endsWith(".dockerignore") && !all.includes(`${f}.dockerignore`))) aside[`${f}.dockerignore`] = read(".dockerignore");
    aside[".dockerignore"] = `${read(".dockerignore").split("\n").filter((l) => /^\s*[^!#\s]*\.env\b/.test(l)).map((l) => `${l.trim()}\n`).join("")}**/node_modules\n${asksGo ? "" : "**/.git\n"}**/.venv\n**/__pycache__\n`;
  }
  for (const example of stack === undefined ? [] : own.filter((f) => { const to = configOf(f); return to && !all.includes(to) && !own.some((o) => o < f && configOf(o) === to) && new RegExp(`(^|[\\s"':/-])${to.slice(to.startsWith(pre) ? pre.length : 0).replace(/[^\w/]/g, "\\$&")}(?=[\\s"':}]|$)`, "m").test(stack); })) {
    const to = configOf(example)!, was = untouched ? "" : await gave(`${srv}/${to}`, `${at}/${to}`);
    aside[to] = was || read(example);
    say(`${to} is not in your folder: created there from ${example}. To set your own, write ${to} and run this again.`);
  }
  if (stack !== undefined && own.includes(`${pre}.env`) && !untouched) {
    const wrote = read(`${pre}.env`), left = lacked.filter((k) => !ownOf(wrote).includes(k));
    const was = !left.length ? "" : (await gave(`${its}/.env`, `${at}/${pre}.env`)) ?? "";
    const kept = was.split("\n").filter((l) => left.some((k) => l.startsWith(`${k}=`)));
    if (kept.length) {
      aside[`${pre}.env`] = `${wrote.trimEnd()}\n${kept.join("\n")}\n`;
      say(`${pre}.env has no value for ${kept.map((l) => l.split("=")[0]).join(", ")}: keeping the values generated there before.`);
    }
  }
  if (project.kind === "compose" && project.beside && !project.stores) say("Its Compose file runs only what its program needs: the program runs with them, on the same machine's network.");
  const beside = { Procfile: kind === "app" && project.front ? `web: node ${PAGE_AT}\n` : kind === "app" && project.web ? `${worker ? "worker" : "web"}: ${project.django ? project.web.replace("; ", given ? "; python manage.py migrate --noinput && " : own.some((f) => f.endsWith(".py") && /sqlite/i.test(read(f))) ? "; python -m runtime_settings; " : "; ") : project.web}\n` : own.includes("Procfile") ? read("Procfile") : "\n" };
  const names = (kept.names ??= String((await names_)?.["stdout"] ?? "").trim().split("\n"));
  if (newest) kept.never = names.includes("=never") && !mine.length;
  const once = project.kind !== "compose" && (mine.length || kept.never || kind === "site") ? project.once : undefined, later = once ? sent.filter((f) => KEYS_OF_OWNER.test(f) && !exampleOf(f) && !/example|sample|template/i.test(f)) : [];
  /** The files `its` of the folder put there, those that held a hidden key without it. */
  const put = async (its: string[]) => {
    const whole = its.filter((f) => !sentAs.has(f));
    if (whole.length || !its.length) await call("uploadFolder", { id: name, path: up, ...user, data: tarOf(dir, whole) });
    for (const f of its) if (sentAs.has(f)) await call("write", { id: name, path: `${up}/${f}`, mode: ((statSync(join(dir, f)).mode | (starts.has(f) ? 0o111 : 0)) & 0o777).toString(8), data: sentAs.get(f)! });
  };
  const ours = ["compose.yaml", "compose.override.yaml"].filter((f) => f in aside && !all.includes(f));
  if (ours.length) aside[".dockerignore"] = `${aside[".dockerignore"] ?? (all.includes(".dockerignore") ? read(".dockerignore") : "")}\n${ours.join("\n")}\n`;
  if (Object.keys(caddies).length) say(`Runtime serves HTTPS for this project's Caddy, so it is sent set to plain HTTP: ${Object.keys(caddies).sort().join(", ")}. Your folder is unchanged.`);
  if (mirrored.size) say(`Its files fetch packages from ${[...mirrored].sort().join(", ")}, mirrors far from here: downloading them from their original sources instead. Your folder is unchanged.`);
  if (put_.has("torch")) say("Installing PyTorch's CPU build: the default one adds 5 GB for a GPU, which this machine does not have. Your folder is unchanged.");
  if (archived.size) say(`apt did not find its packages for ${[...archived].join(", ")}. If that image's Debian or Ubuntu release has ended, they now come from its archive, which gets no security fixes: choose a newer image in FROM. Your folder is unchanged.`);
  if (put_.has("audit")) say("Skipping npm's audit in its image's build, which can wait up to a minute for it: run npm audit to see it.");
  kept.changed = [...(mirrored.size ? ["mirrors"] : []), ...(put_.has("torch") ? ["torch"] : [])];
  const commits = stamped.flatMap((r, n) => { const its = commitOf(join(dir, r)); return its ? [{ ...its, to: quoted(posix.join(srv, r)), from: `${up}.git${n || ""}` }] : []; }), [commit] = commits;
  const room = 'export NODE_OPTIONS="${NODE_OPTIONS:-} --max-old-space-size=$(awk \'/^MemTotal/ {print int($2 * 0.8 / 1024)}\' /proc/meminfo)"; ';
  const locks = kind === "compose" ? [] : [...new Set(sent.filter((f) => /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock)$/.test(f)).flatMap((f) => ["bun.lock", "bun.lockb"].map((l) => f.replace(/[^/]*$/, l))))].filter((f) => !sent.includes(f));
  /** The code `script` ended with there, as this `up`'s own `does` (what a newer one does with it: [`RUNS`]); a build ends with this command, and nothing else does. */
  const run = async (does: "build" | "finish", script: string, on = at) => {
    const cmd = ["bash", "-c", `: up ${does} ${token}${does === "build" ? ` ${held_.of}` : ""}; [ "$(cat ${MARK})" = ${token} ] || { rm -rf ${up} ${up}.*; exit 75; }; ${on === at ? `{ [ ! -d ${up} ] || python3 -I -c "$2" ${at} ${up} ${locks.map(quoted).join(" ")}; } && ` : ""}cd ${on} && ${script}${does === "finish" ? ` && { [ "$(cat ${MARK})" = ${token} ] || exit 75; }` : ""}`, PUT, MOUNTS, TAKE];
    const args = { id, ...user, cwd: "/", env: env && { ...(asked["env"] as Thing | undefined), ...env }, cmd };
    if (does === "finish") return ((await called(t, routes, `${product}.exec`, args)) as Thing)["exitCode"];
    const long = setTimeout(() => (kept.long ? undefined : ((kept.long = true), say("If this command is cut off, its build goes on. Run the same command again to follow it."))), 10_000);
    try {
      return await halting(false, async (halt) => {
        if (joins) halt.joins = joins.process;
        const code = ((await called(t, routes, `${product}.exec`, args, { halt })) as Thing)["exitCode"];
        if (halt.by === undefined) return code;
        say(`Stopped. What ${name} runs is unchanged.`);
        return STOPPED;
      }, true);
    } finally {
      clearTimeout(long);
    }
  };
  /** Sends the folder to a place of this `up`'s own, and runs what is to run in it once before it is built. */
  const send = async () => {
    const setUp = once !== undefined && held_.once;
    if (!setUp) {
      await call("write", { id: name, path: `${up}.sent`, data: Buffer.from(`${[...new Set([...sent, ...Object.keys(aside), ...(kind === "app" ? ["Procfile"] : [])])].join("\n")}\n`) });
      await put(sent.filter((f) => !later.includes(f)));
      for (const [f, text] of Object.entries(aside)) await call("write", { id: name, path: `${up}/${f}`, data: Buffer.from(near(f, text)) });
    }
    for (const c of commits) await call("write", { id: name, path: c.from, data: c.pack });
    say(`${name}: ${sent.length} files sent`);
    if (once && !setUp) await setsUp();
    if (later.length) await put(later);
    const copies = kind === "app" && !mine.length ? [...(project.once ?? "").matchAll(/\{ cp (?:-\w+ )?[\w./-]+ ([\w./-]+); \}/g)].map(([, to]) => to!) : [];
    if (copies.length) await run("finish", `for f in ${copies.map(quoted).join(" ")}; do [ -e "$f" ] || [ ! -f "/app/$f" ] || cp -p "/app/$f" "$f"; done`);
  };
  const setsUp = async () => {
    say("Running its one-time setup there now, before the first start, without your settings.");
    const its = Object.keys(env ?? {}).map((k) => `${k}="$${k}" `).join("");
    await run("finish", `{ { [ -e ${at}.once ] && [ ${kind} = app ]; } || { env -i HOME="$HOME" PATH="/tmp/once/bin:$PATH" LANG=C.UTF-8 CI=1 VIRTUAL_ENV=/tmp/once UV_PROJECT_ENVIRONMENT=/tmp/once ${its}timeout 180 bash -c ${quoted(`{ [ ! -e requirements.txt ] && [ ! -e pyproject.toml ]; } || uv venv -q --allow-existing /tmp/once; pip() { uv pip "$@"; }; ${once}; [ -n "$bad" ] || echo ${held_.of} > ${at}.once`)}; }; } >&2`);
  };
  const putIn = (...args: string[]) => `python3 -I -c "$0" ${args[0]} ${args[1]} "${args[2] ?? ""}" "npx withruntime ${product} exec ${name}${kind === "compose" ? " --user root" : ""}" ${args.slice(3).join(" ")}`;
  const keeps = project.kind === "compose" && Boolean(project.text ?? project.beside), begins = keeps ? KEEPS(srv) : BEGINS;
  let began = (made!["start"] as { cmd?: string[] } | undefined)?.cmd?.[2];
  if (keeps) {
    await call("write", { id: name, path: `${srv}.up`, data: Buffer.from(KEPT) });
    if (began && began !== begins) {
      await call("exec", { id, ...user, cwd: "/", cmd: ["touch", "/run/up"] });
      await call("update", { id, start: { cmd: ["bash", "-c", (began = begins)], cwd: srv, user: "root" } });
    }
  }
  const repository = commit && `gits=(); trap 'rm -rf "\${gits[@]}" ${commits.map((c) => c.from).join(" ")}' EXIT; ${commits.map((c) => `[ -f ${c.to}/.git ] || [ -e ${c.to}/.git/HEAD ] || { gits+=(${c.to}/.git); (cd ${c.to} && git init -q && ${c.said(c.from)}) || true; }; `).join("")}`;
  const ourText = project.kind === "compose" ? (project.text ?? project.beside?.text ?? "") : "";
  const byHand = kind === "compose" ? firstOf(own, read).filter(({ pages }) => !pages || !ourText.includes(PAGES_HERE)) : [];
  for (const { at, pages } of byHand) say(pages ? `Its pages are built by a script of ${at && `${at}/`}package.json, and the result is not in your folder: building them first.` : `One of its Dockerfiles copies what ${at || "its top"} builds, which is not in your folder: building it there first.`);
  const madeFirst = byHand.map(({ at: of, lines, out }) => `(d=$(mktemp -d) && printf %s ${quoted(`${lines.join("\n")}\n`)} > "$d/Dockerfile" && printf '.git\\n**/node_modules\\n' > "$d/Dockerfile.dockerignore" && docker build -f "$d/Dockerfile" -o ${quoted(of || ".")} ${quoted(of || ".")}; s=$?; rm -rf "$d"; exit $s) && ${out.map((o) => posix.join(of, o)).map((o) => `{ grep -qsF ${quoted(` ${o}/`)} ${srv}.put || rm -rf ${quoted(`${srv}/${o}`)}; } && `).join("")}`).join("");
  const owned = `{ [ -e ${srv} ] || install -d ${mine.length ? "-o 1000 -g 1000 " : ""}${srv}; } && chown -hR "$(stat -c %u:%g ${srv})" ${at} && export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'`;
  const madeNames = keys.flatMap((k) => /^image:(\S+)$/.exec(k)?.[1] ?? []);
  const madeHere = keys.flatMap((k) => { const name = /^image:(\S+)$/.exec(k)?.[1], its = name && imageMadeBy(name, own, read); return its ? [`docker build -t ${quoted(name)} -f ${quoted(`${srv}/${its.file}`)} ${quoted(`${srv}/${its.at}`)} && `] : []; }).join("");
  const builds = stack === undefined || (/^\s*build\s*:/m.test(stack) && !PACKED.test(stack));
  const keeps_ = keepsPhp(ourText);
  const hides = kind === "compose" && !project.text && !project.beside && own.some((f) => /(^|\/)(package\.json|composer\.json|uv\.lock|poetry\.lock)$/.test(f));
  const compose = `{ ${HUB}; } && ${builds ? `{ ${UNPACKED}\n} && ` : ""}{ ${UNNAMED}; } && ${madeFirst}${owned} && { trap 'cut=1' TERM INT; (trap '' TERM INT; ${putIn(srv, `${srv}.put`, `${srv}.sent`)}); s=$?; trap - TERM INT; [ $s = 0 ]; } && cd ${its} && { [ -z "$cut" ] || exit 143; } && rm -rf ${at} && { ${repository ?? ""}true; } && { ! head -1 compose.override.yaml 2> /dev/null | grep -q '^# Put here by up' || docker compose config -q 2> /dev/null || rm -f compose.override.yaml; } && { ${GONE}; } && ${stood === undefined ? "" : `{ docker compose --profile '*' config --format json 2> /dev/null | python3 -I -c ${quoted(VENDORED)} ${srv}.put ${srv} ${quoted(stood)}; } && `}{ docker compose config --format json 2> /dev/null | python3 -I -c "$1" ${pre.replace(/[^/]+/g, "..") || "."}; } && { ${RESTED}; } && ${madeHere}{ ${PULLS(madeNames)}; } && ${keeps_}BUILDX_NO_DEFAULT_ATTESTATIONS=1 docker compose build${keeps_ && " $php"}${hides ? ` && { docker compose --profile '*' config --format json 2> /dev/null | python3 -I -c ${quoted(PACKAGES)} ${srv}.put ${srv} || true; }` : ""}`;
  const composed = `${STARTS(srv, begins !== BEGINS ? `python3 -I ${srv}.up` : "docker compose up -d --quiet-pull --remove-orphans")}${began === begins ? "" : " && touch /run/up"}${hides ? ` && { ${UNUSED(srv)}; }` : ""}`;
  const of = kind === "site" && project.from ? `${project.from}/` : "", functions = kind === "site" ? project.functions : undefined;
  const netlifys = (functions ?? []).filter((f) => f.startsWith("netlify=")).map((f) => f.slice("netlify=".length)), begun = functions && [...functions, ...(copyOf(made!["labels"]) ? [] : schedulesOf(own, read, netlifys).runs).filter((r) => r.host === "netlify" && /^[\w-]+$/.test(r.path.split("/").pop()!)).map((r) => `scheduled=${r.path.split("/").pop()}=${r.cron}`)];
  const from = kind === "compose" || !project.build ? "." : kind === "site" && project.out ? project.out : BUILT.filter((d) => d !== "public" || !sent.includes(`${of}public/index.html`)).map((d) => `${of}${d}`).join(" ");
  const wrote = kind === "site" && project.build ? `find . \\( -name node_modules -o -name '.*' ! -name . ! -name .cloudflare \\) -prune -o -name index.html -newer ${at}.sent -printf '%d %h\\n' | sort -n | head -1 | cut -d' ' -f2-` : "true";
  const fresh = kind === "app" && project.build && own.some((f) => /(^|\/)package\.json$/.test(f) && /"next"\s*:/.test(read(f))) ? `python3 -I -c ${quoted(FRESH)} ${at} /app` : undefined;
  const publish = kind === "app"
    ? `${putIn("/app", "/app/.runtime-up", "", ".runtime-up", "Procfile", "node_modules", ".next", ".output", "dist", "build", ".svelte-kit", ".venv")}${fresh ? ` && ${fresh}` : ""}`
    : `{ ${kind === "site" && project.bare ? `d=${project.out ?? "$(mktemp -d)"}; ` : `for d in ${from}; do [ ! -f "$d/index.html" ] || break; done; [ -f "$d/index.html" ] || d=$(${wrote}); [ -f "$d/index.html" ] || { echo "The build wrote no index.html (looked in ${from})."; exit 1; }; `}${begun ? BESIDE(at, begun, quoted(new URL(String(made!["url"] ?? "https://localhost")).origin), kind === "site" && project.bare) : ALONE}; ${kind === "site" && (project.build || functions || project.bare) ? `${SHOWS(keysOf.map(quoted), functions ? ["node_modules", ...BESIDES(functions)] : [], project.bare === true)}; ` : ""}${kind === "site" && project.bare ? "" : `${ELSEWHERE}; `}python3 -I -c ${quoted(RULES)} "$d" ${quoted(of)} ${(functions ?? []).map(quoted).join(" ")}; ${TOLD}; cp -a --remove-destination "$d/." /site/ && (d=$(realpath "$d") to=/site/; ${LEFT}); ${RETIRED}; }`;
  const builds_ = kind !== "compose" && project.build && `(${room}trap 'rm -rf .git ${up}.git' EXIT; git init -q; ${commit ? `{ ${commit.said(commit.from)}; } || true; ` : ""}${fresh ? `${REFETCHES}; ` : ""}${project.build})`;
  const build = builds_ && `{ [ ! -e ${at}.cut ] || find . \\( -name node_modules -o -name .venv \\) -prune -exec rm -rf {} +; touch ${at}.cut; ${builds_}; c=$?; [ $c -gt 128 ] || rm -f ${at}.cut; (exit $c); }`;
  const first_ = kind === "compose" ? compose : build;
  /** The files and how they are built, as another `up` of the same has them: with no word that is one `up`'s own, nor the port a try before found and put right there. */
  const how = `${String(first_).replaceAll(up, at).replace("-o 1000 -g 1000 ", "")}\0${project.kind === "compose" ? "" : project.once ?? ""}`;
  const unmoved = (text: string) => (moved ? text.replace(moved, /^    ports: .*$/m.exec(asBefore ?? "")?.[0] ?? moved) : text), itsOwn = /(^|\/)\.git\/(index|logs\/|FETCH_HEAD|ORIG_HEAD)/;
  const [digest, settings_] = digestOf([...sent.filter((f) => !itsOwn.test(f)).map((f): [string, string | Buffer] => [f, sentAs.get(f) ?? join(dir, f)]), ...Object.entries(aside).map(([f, text]): [string, Buffer] => [f, Buffer.from(near(f, unmoved(text)))])], how, [...names, ...Object.keys((asked["env"] as Thing | undefined) ?? {}), ...Object.keys(env ?? {})]);
  const asks_ = async (first: boolean) => {
    const its = await call("exec", { id, ...user, cwd: "/", env: env && { ...(asked["env"] as Thing | undefined), ...env }, cmd: ["bash", "-c", `${unmet() ? `: > ${NEVER}; ` : ""}python3 -I -c "$0" "$@"`, ASKS, at, token, digest, first ? "first" : "", ...settings_, "--", ...(kind === "compose" ? [] : Object.keys(needsOf(own, read).database))] });
    if (its["exitCode"] !== 0) throw new Error(`${name} could not begin a deploy (exit ${String(its["exitCode"])}): ${String(its["stderr"] ?? "").trim().split("\n").at(-1)}`);
    return JSON.parse(String(its["stdout"])) as Asks;
  };
  let held_ = await asks_(newest), joins: Runs | undefined;
  if (held_.runs) {
    const on = await others();
    joins = first_ ? on.find((o) => o.builds && o.of === held_.of) : undefined;
    if (!joins) await ended(on), (held_ = await asks_(false));
  }
  if (held_.by !== undefined) return newer(held_.by), -1;
  const stands = Boolean(first_) && held_.built && (!held_.told || kept.copied === true);
  if (joins) say(`An earlier up of ${name} is still building the same: following its build.`);
  else if (stands) say(kept.copied ? "The same code and settings as what it was copied of: its build is there." : `An earlier up of ${name} was cut off once it had built the same: putting that online.`);
  else await send();
  const by = given && kind === "app" && !project.migrate ? project.tables : undefined, there = by?.at.replace(/\/$/, ""), holdsSome = by?.once && !(await tableless()), redo = by && `npx withruntime ${product} exec ${name} --cwd /app${there && `/${there}`} ${by.again}`;
  const tables = by && !holdsSome && `{ (${there && `cd ${there} && `}{ [ -e node_modules ] || bun install; } && ${by.run}) || echo ${quoted(`Its database is unchanged: that command failed. To run it yourself: ${redo}`)}; }`;
  const its_ = kind === "app" ? project.filed : undefined, itsAt = its_ && `/app${its_.at && `/${its_.at.replace(/\/$/, "")}`}`;
  const filed = its_ && `(cd ${itsAt} && [ -x node_modules/.bin/prisma ] || exit 0; ${its_.once ? `[ -z "$(find . -name node_modules -prune -o -type f -size +0 \\( -name '*.db' -o -name '*.sqlite' -o -name '*.sqlite3' \\) -print -quit)" ] || { echo ${quoted(`Its SQLite database's tables are unchanged. If your code has changed them since: npx withruntime ${product} exec ${name} --cwd ${itsAt} ${its_.again}`)}; exit 0; }; ` : ""}${its_.run} < /dev/null || echo ${quoted(`Its SQLite database's tables were not created: that command failed. To run it yourself: npx withruntime ${product} exec ${name} --cwd ${itsAt} ${its_.again}`)})`;
  const reads = (f: string) => (f.startsWith("../") ? over!.read(f.slice(3)) : read(f)), named_ = (of: string[]) => of.map((f) => f.replace("../", "")).join(", ");
  const schema = given && kind === "app" && !project.migrate && !project.tables && !tablesOf(own, read) ? [schemaOf(own, read, "postgres"), ...(over?.files.some((f) => f.endsWith(".sql")) ? [schemaOf([...own, ...over.files.map((f) => `../${f}`)], reads, "postgres")] : [])].find((s) => s.run.length || s.left.length) : undefined, bySql = (f: string) => `npx withruntime postgres exec -i ${database} -- psql -U postgres postgres < ${quoted(f.replace("../", ""))}`;
  if (schema?.run.length && (await tableless())) {
    const ran = (await callRoute(t, routes["postgres.exec"]!, { id: database, cwd: "/", cmd: FROM_SQL, stdinText: asSql(schema.run, reads) })) as Thing;
    if (ran["exitCode"] === 0) say(`Its database had no tables: created once, with ${named_(schema.run)}`);
    else say(`Its database had no tables, and ${named_(schema.run)} did not create them:\n${whereIn(schema.run, reads, String(ran["stderr"] ?? "")).replaceAll("../", "").trim().split("\n").slice(-6).join("\n")}\n${(await tableless()) ? "It still has none" : "It has some of them now"}. Once that is fixed: ${(await tableless()) ? "run this again" : bySql(schema.run[0]!)}`);
  }
  const toBuild = `{ ${first_} && echo ${held_.of} > ${at}.built; } >&2`;
  let came = first_ && !stands ? await run("build", toBuild) : 0;
  if (joins && came !== STOPPED && !(Number(came ?? -1) >= 0 && Number(came) <= 128)) {
    say("That build was stopped: building it again.");
    joins = undefined;
    await send();
    came = await run("build", toBuild);
  }
  if (came === STOPPED) return -130;
  const put_on = first_ ? ` && echo put >> ${at}.built` : "";
  const code = came !== 0 || (newest && stands && held_.put && !kept.copied) ? came : kind === "compose" ? await run("finish", `{ ${composed}${put_on}; } >&2`, its) : await run("finish", `{ ${[given && kind === "app" && project.migrate, tables, publish, filed].filter(Boolean).join(" && ")}${put_on}; } >&2`);
  if (code !== 0 && (await replaced())) return -1;
  if (asks) say(asks);
  if (holdsSome && code === 0) say(`Its database's tables are unchanged. If your code has changed them since: ${redo}`);
  const insists = code === 0 || stack === undefined ? [] : insistsOf(stack).filter((k) => !ownOf(aside[`${pre}.env`] ?? (own.includes(`${pre}.env`) ? read(`${pre}.env`) : "")).includes(k));
  const told = code === 0 || stack === undefined ? "" : String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", `cd ${its} 2> /dev/null || exit 0; ${UNREAD}`, "up", ...insists] }))["stdout"]);
  const [unset, unread, guards] = [/^unset (.+)$/gm, /^lacks (.+)$/gm, /^guards (.+)$/gm].map((r) => [...told.matchAll(r)].map(([, x]) => x!).sort()) as [string[], string[], string[]];
  const late = stack !== undefined && code !== 0 && unmet() && !unset.length ? await itsSettings(unread.filter((f) => !f.split("/").includes("..")).map((f) => pre + f)) : [];
  if (late.length + (unmet() && !unset.length && late.length === unread.length ? guards.length : 0)) {
    for (const { file, text } of late) await call("write", { id: name, path: `${srv}/${file}`, data: Buffer.from(text) });
    if (guards.length) await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", MADE, "up", ...guards] });
    say(created(late, guards));
    return MENDED;
  }
  const first = all.includes(".env") || aside[".env"] ? undefined : own.find((f) => exampleOf(f) === ".env");
  if (unset.length) say(`${UNSET}${unset.join(", ")}: ${first ? `cp ${first} .env and set each there` : "set each in .env"}, or run up with ${unset.map((k) => `--env ${k}=...`).join(" ")}`);
  if (unread.length) say(`The Compose file reads ${unread.join(", ")}, which is missing from your folder: ${unread.map((f) => [sourcesOf(sent, readable, read)(pre + f), pre + f]).map(([x, f]) => (x ? `cp ${x} ${f}` : `write ${f}`)).join(" && ")}, set your own values, and run this again`);
  /** What its project runs by a schedule, as cron jobs beside it. */
  const itsSchedules = async (port: number | undefined) => {
    const has = SCHEDULE in ((made?.["labels"] as Thing | undefined) ?? {});
    const networks = label === undefined ? undefined : async () => String(mine.find(([of]) => of === "networks")?.[1] ?? (made?.["networks"] as string[] | undefined)?.[0] ?? (made = kept.made = { ...made, networks: [((await callRoute(t, routes["networks.create"]!, { name: `${id}-${randomBytes(3).toString("hex")}`, members: [id] })) as Thing)["id"]] })["networks"]);
    const is = await scheduled(t, routes, { id: String(id), name, host: itsHost(), port, product, files: own, read, functions: functions ?? [], labels: { [FOLDER]: folder }, networks, copy: copyOf(made?.["labels"]) !== undefined, had: has, pages: kind === "site" }, say);
    if (is !== has) await mark(({ [SCHEDULE]: _, ...l }) => (is ? { ...l, [SCHEDULE]: "yes" } : l));
  };
  /** Asked by its own name, never by one like it: a program that takes that name alone refuses every other, as it should. */
  const itsHost = () => (made?.["url"] ? new URL(String(made["url"])).hostname : ""), asIts = (host = "", at = "") => (host ? { env: { ITS_NAME: at + host } } : {});
  type Look = { left: Record<string, [state: string, why: string, logs: string]>; quiet: number[]; ps: string; local?: number[]; closed?: Record<string, string>; pages?: number[]; secure?: number[]; instead?: Record<string, number>; works?: boolean };
  const looked = async (...of: string[]) => JSON.parse(String((await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", 'python3 -I -c "$0" "$@"', LOOK, ...of], ...asIts(/^\d+-([0-9a-f]{32}\..+)$/.exec(itsHost())?.[1], "%d-") }))["stdout"])) as Look;
  if (code !== 0) {
    if (kind === "compose") for (const [service, [, why, logs]] of Object.entries((await looked().catch(() => undefined))?.left ?? {})) say(`${service}: ${why}. ${LAST}${logs}`);
    if ((kept.changed.length || !unmet()) && mends(undefined, unmet() ? "any" : "only")) return MENDED;
    return failed(Number(code ?? 1));
  }

  if (kind === "compose") {
    await call("update", { id, start: { cmd: ["bash", "-c", begins], cwd: its, user: "root" } });
    const ps = await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", "docker compose ps --format json; docker compose config --format json | tr -d '\\n'"] });
    const published = portsOf(String(ps["stdout"]));
    const there = project.text ? /^    network_mode: host # (\d+)$/m.exec(inIts ?? "")?.[1] : undefined;
    if (there) published.shared = [{ service: "app", port: Number(there) }];
    if (!there && !project.beside && published.shared.every((p) => STORE(p.to ?? p.port)) && /"network_mode":\s*"host"/.test(String(ps["stdout"]))) {
      const { ports, logs } = JSON.parse(String((await call("exec", { id, ...user, cwd: its, cmd: ["python3", "-I", "-c", HOSTED] }))["stdout"])) as { ports: typeof published.shared; logs: string };
      if (ports.length) say(`On its machine's own network: ${ports.map((p) => `${p.service} listens on port ${p.port}`).join(", ")}`);
      else if (!published.shared.length) return say(`Its services are on its machine's own network, and none listened on a port within 60 s. What they say:\n${logs}`), failed(1);
      published.shared.unshift(...ports);
    }
    if (!published.shared.length && !published.kept.length && !worker && !project.beside && !project.text && !own.some((f) => /compose\.override\.ya?ml$/.test(f))) {
      const ports = ((JSON.parse(String((await call("exec", { id, ...user, cwd: its, cmd: ["python3", "-I", "-c", EXPOSED.replace("PAGELESS", JSON.stringify(PAGELESS_))] }))["stdout"]) || "{}") as { ports?: typeof published.shared }).ports ?? []).filter((p, i, all) => all.findIndex((x) => x.port === p.port) === i);
      const once_ = ports.filter((p, i) => ports.findIndex((x) => x.service === p.service) === i);
      if (once_.length) {
        await call("write", { id: name, path: `${srv}/${pre}compose.override.yaml`, data: Buffer.from(publishing(aside[`${pre}compose.override.yaml`] ?? "", once_)) });
        if (Number((await call("exec", { id, ...user, cwd: its, cmd: ["docker", "compose", "up", "-d", "--no-build"] }))["exitCode"]) === 0) {
          say(`Its Compose file publishes no port. What responds in it gets a URL anyway: ${once_.map((p) => `${p.service}, at its port ${p.port}`).join("; ")}.`);
          published.shared = once_;
        }
      }
    }
    const twice = (p: Shared) => (p.to ?? p.port) === 443 && published.shared.some((o) => o !== p && o.service === p.service), secured = published.shared.filter(twice);
    published.shared = published.shared.filter((p) => !twice(p));
    let { shared: ports, kept } = worker ? { shared: [], kept: [] } : both ? { shared: [{ service: "page", port: (both.page ?? project.beside!).port }, ...(both.page ? published.shared : [{ service: "runtime-app", port: both.port }]), ...(both.serves ? [{ service: "front", port: both.serves }] : [])], kept: both.page ? published.kept : [] } : project.beside ? { shared: [{ service: "runtime-app", port: project.beside.port }], kept: [] } : published;
    let pages = both && !both.page ? ports.slice(0, 1) : [PAGELESS, STORE].map((not) => ports.filter((p) => !not(p.to ?? p.port))).find((its) => its.length) ?? [];
    const stores = both && !both.page ? [] : ports.filter((p) => !pages.includes(p));
    const asides = asidesOf(String(ps["stdout"])), ofApp = () => { const own = pages.filter((p) => !asides.includes(p.service)); return own.length ? own : pages; };
    pages = [...ofApp(), ...pages.filter((p) => !ofApp().includes(p))];
    let [look, untold]: [Look, boolean] = [{ left: {}, quiet: [], ps: "" }, false];
    let own_ = false;
    const linked = new Set<number>(), closed: number[] = [], shown_: number[] = [], slow: Record<string, string> = {};
    const share = async (its: typeof ports, print = true) => {
      for (const { service, port } of its.filter((p) => !linked.has(p.port))) {
        linked.add(port);
        const local = look.local?.includes(port), link = async (more: Thing) => (await callRoute(t, routes["previews.create"]!, { id, port, ...more }).catch((e: unknown) => { if (!(untold = /previews:create/.test(String(e)))) throw e; })) as Thing | undefined;
        let p = await link({ protocol: look.secure?.includes(port) ? "https" : "http", ...(local && { host: "localhost" }), ...(own_ ? { visibility: "private" } : ofApp().some((p) => p.service === service) && opens) });
        if (p?.["host"] === "localhost" && !local) p = await link({ protocol: look.secure?.includes(port) ? "https" : "http", host: "public" });
        if (!p) continue;
        if (p["token"]) closed.push(port);
        else if (p["visibility"] === "public") shown_.push(port);
        for (const line of refusedAt(service, port, String(p["url"]), local ? "local" : look.closed?.[port])) say(line);
        const url = `${String(p["url"])}${p["token"] ? `?runtime_preview_token=${String(p["token"])}` : ""}`;
        if (print) serves(url, port, service);
        else slow[service] = `${slow[service] ?? ""} ${url}`;
      }
    };
    let [waited, starting, tried, heard] = [0, false, false, undefined as string | undefined];
    const words: Record<string, string> = {};
    /** Whether the one service answers a page or data at `port` of its own network's own address. */
    const pageAt = async (port: string) => ((await call("exec", { id, ...user, cwd: its, cmd: ["bash", "-c", `p=$(docker inspect -f '{{.State.Pid}}' $(docker compose ps -q ${ports[0]!.service} | head -1)) && nsenter -t $p -n curl -s -m 5 -o /dev/null -w '%{http_code} %{content_type}' http://127.0.0.1:${port}/ | grep -qE '^(3|(2..|401|403|404) .*(text/|json))'`] })) as Thing)["exitCode"] === 0;
    for (let left = ANSWERS_WITHIN_S; ports.length && left > 0 && waited < STARTS_WITHIN_S; waited += 5) {
      look = await looked(...[...ports, ...secured.filter((s) => ports.some((p) => p.service === s.service))].map((p) => `${p.service}:${p.port}`));
      look.quiet = look.quiet.filter((port) => !secured.some((s) => s.port === port));
      pages = pages.map((p) => ({ ...p, port: look.instead?.[p.port] ?? p.port })).filter((p, i, all) => all.findIndex((x) => x.port === p.port) === i);
      pages = pages.filter((p) => !look.secure?.includes(p.port) || !pages.some((o) => o.service === p.service && !look.secure!.includes(o.port) && look.pages?.includes(o.port)));
      await share(ofApp().filter((p) => !look.left[p.service] && look.pages?.includes(p.port)));
      const waits = Object.entries(look.left).filter(([, [state]]) => state === "starts" || state === "loops" || (state === "within" && look.works)).map(([service]) => service);
      if (!waits.length) break;
      left -= 5;
      if (unmet() && Object.values(look.left).some(([state, , logs]) => /^(loops|ended)$/.test(state) && mends(logs))) break;
      const bare = tried ? undefined : Object.entries(look.left).find(([, [state, , logs]]) => /^(loops|ended)$/.test(state) && TABLELESS.test(logs));
      if (bare && unmet()) {
        tried = true;
        const of = { at: its, service: bare[0], made: given ? database : "" }, { how, by, told } = await tabled(bare[1][2], of);
        if (how === "left") say(bareStill({ ...of, ends: true }, by, told));
        if (how === "made" && ((await call("exec", { id, ...user, cwd: its, cmd: ["docker", "compose", "restart", ...new Set([bare[0], ...waits])] })) as Thing)["exitCode"] === 0) {
          left = ANSWERS_WITHIN_S;
          continue;
        }
      }
      const over = waits.map((s) => { const [state, why, logs] = look.left[s]!, was = words[s]; words[s] = logs; return state === "loops" && endsForGood(Number(/restarted (\d+) times/.exec(why)?.[1]), was, logs); });
      if (unmet() && over.every(Boolean)) break;
      const on = (project.text || (project.beside && !both)) && Object.values(look.left).length === 1 ? /listens on (.*), not on/.exec(Object.values(look.left)[0]![1])?.[1] ?? "" : "";
      const alone = (project.text || (project.beside && !both)) && ports.length === 1 ? /^(?:127\.0\.0\.1|\[::ffff:127\.0\.0\.1\]):(\d+)$/.exec(on)?.[1] : undefined;
      if (alone && (Number(alone) === ports[0]!.port ? heard === on : left <= 0 && (await pageAt(alone)))) {
        const code = project.beside ? 0 : ((await call("exec", { id, ...user, cwd: srv, cmd: ["bash", "-c", `sed -i -E 's/^    ports: .*$/    network_mode: host # ${alone}/' compose.yaml && python3 -I ${srv}.up >&2`] })) as Thing)["exitCode"];
        if (code !== 0) break;
        say(`${ports[0]!.service} only listens on its own machine, at ${on}: its link connects there and is private to you, because the app sees every visitor as a local one and may not ask for a login.`);
        pages = ports = [{ service: ports[0]!.service, port: Number(alone) }];
        [own_, heard, left] = [true, undefined, Math.max(left, 15)];
        continue;
      }
      const its_ = [...new Set([...on.matchAll(/(?:^|, )(?:\*|0\.0\.0\.0|\[::\]):(\d+)/g)].map(([, at]) => at!))], many = its_.length > 1 && ports.length === 1 ? its_.join(" ") : undefined;
      let own = its_.length === 1 ? its_[0] : undefined;
      if (many && many === heard) for (const p of its_) if (!own && (await pageAt(p))) heard = own = p;
      if (own && own === heard) {
        const code = project.beside ? 0 : ((await call("exec", { id, ...user, cwd: srv, cmd: ["bash", "-c", `sed -i -E 's/^    ports: .*$/    ports: ["${own}:${own}"]/' compose.yaml && python3 -I ${srv}.up >&2`] })) as Thing)["exitCode"];
        if (code !== 0) break;
        say(`${ports[0]!.service} listens on port ${own}, not on the ${ports[0]!.port} it is configured with: its URL goes there.`);
        pages = ports = [{ service: ports[0]!.service, port: Number(own) }];
        heard = undefined;
        continue;
      }
      heard = alone ? on : own ?? many;
      if (!waited) say(`${name}: ${waits.join(", ")} started and does not respond yet; waiting up to ${ANSWERS_WITHIN_S} s`);
      if (left >= 15 || !look.works || !waits.some((s) => /listens on nothing|still starting/.test(look.left[s]![1]))) continue;
      left = 15;
      if (!starting) say(`${name}: still in its first start, with its CPU busy; waiting until that is done`);
      starting = true;
    }
    for (const [s, [state]] of Object.entries(look.left)) if (state === "within") delete look.left[s];
    await share(pages.filter((p) => !look.left[p.service]));
    await share(pages.filter((p) => look.left[p.service]?.[0] === "starts"), false);
    if (!ports.length) await call("exec", { id, cwd: "/", cmd: ["sleep", RUNS_FOR_S] }), (look = await looked());
    if (worker && !Object.keys(look.left).length) say(`${name} is running. It serves no requests, so it has no URL. Its logs: npx withruntime containers exec ${name} --user root -- docker compose --project-directory ${its} logs`);
    else if (!ports.length) say(`${name} is running, but its Compose file publishes no port, so it has no URL: publish one (ports: ["8080:8080"]) and run this again.`);
    if (stores.length) say(`Not shared, as no browser opens it: ${stores.map((p) => `${p.service} ${p.port}`).join(", ")}${pages.length ? "" : `. To use it from this computer: npx withruntime tunnel ${name} ${stores[0]!.port}`}`);
    if (kept.length) say(`Not public, because the Compose file publishes them only on the machine itself: ${kept.map((p) => `${p.service} ${p.port}`).join(", ")}`);
    if (look.quiet.length) say(`Nothing is responding on port ${look.quiet.join(", ")} yet, which its services also publish.`);
    const done = Object.entries(look.left).filter(([, [state, why]]) => state === "ended" && /exited with code 0$/.test(why)).filter(() => pages.some((p) => !look.left[p.service]));
    for (const [service, [, , logs]] of done) say(`${service} finished without an error (code 0), so it has no URL.${logs.trim() ? ` ${LAST}${logs}` : ""}`);
    const dead = Object.entries(look.left).filter(([service, [state]]) => state !== "off" && !done.some(([s]) => s === service));
    for (const [service, [, why, logs]] of dead) say(`${service} isn't responding${slow[service] ? ` after ${waited} s` : ""}: ${why}.${slow[service] ? ` If it's just slow to start, this link opens it once it responds:${slow[service]}\n` : " "}${LAST}${logs}`);
    if (dead.length) say(`${look.ps}Fix it and run this again. Its full logs: npx withruntime containers exec ${name} --user root -- docker compose --project-directory ${its} logs`);
    if (untold && !dead.length) say(UNTOLD(name));
    for (const port of shown_) say(`${shown_.length + closed.length > 1 ? `Port ${port}: its` : "Its"} URL is public. To make it private: npx withruntime previews create ${String(id)} --port ${port} --visibility private`);
    for (const port of dead.length ? [] : closed) {
      const share = `npx withruntime previews create ${String(id)} --port ${port}`;
      say(`${closed.length > 1 ? `Port ${port}: the` : "The"} link is private and works for a day. For a new link: ${share}. To make it public: ${share} --visibility public`);
    }
    for (const { service, port } of dead.length ? [] : pages) {
      const of = service === "page" ? "runtime-app" : service;
      if (await erred(port, `cd ${its} && docker compose logs --no-log-prefix --tail 400 ${of} 2>&1`, { at: its, service: of, made: given ? database : "" }, look.secure?.includes(port) ? "https" : "http", pages.length > 1 ? service : undefined)) return MENDED;
    }
    await warned();
    if (!dead.length && !worker) await itsSchedules(ofApp().length === 1 ? ofApp()[0]!.port : undefined);
    if (both && dead.length && !look.left["page"] && !look.left["front"]) return unmet() && mends() ? MENDED : (say(mendOf(project, as, label !== undefined, valued)), -1);
    if (untabled && !(UNMET in ((made?.["labels"] as Thing | undefined) ?? {}))) await mark((l) => ({ ...l, [UNMET]: "yes" }));
    return dead.length ? failed(1) : untabled ? (await ends(), 0) : online();
  }
  const now = kind === "app" ? await call("update", { id, files: beside }) : await call("get", { id });
  if (worker) {
    await call("exec", { id, cwd: "/", cmd: ["sleep", RUNS_FOR_S] });
    const start = (await call("get", { id }))["start"] as Thing | undefined, last = String(start?.["lastLines"] ?? "");
    if (Number(start?.["ends"] ?? 0) > 0) return (
      say(`${name}'s program ended${start!["exitCode"] === undefined ? "" : ` (exit ${String(start!["exitCode"])})`} and is restarted each time it does. ${last ? `${LAST}${last}` : "It printed nothing."}\nFix it and run this again, or delete it, because it is billed until then: npx withruntime workers delete ${name}`), failed(1)
    );
    const p = start?.["processId"], read = p && `npx withruntime workers process-output ${name} ${String(p)}`;
    const says = !p ? "" : ((((await callRoute(t, routes["workers.processOutput"]!, { id, process: p }).catch(() => undefined)) as { chunks?: { text?: string }[] } | undefined)?.chunks ?? []).map((c) => c.text ?? "").join("").trimEnd().split("\n").slice(-10).join("\n"));
    say(`${name} is running, and is restarted whenever it ends. It serves no requests, so it has no URL.${says ? ` It says:\n${says}` : ""}${read ? `\nTo read more: ${read}` : ""}`);
    return online();
  }
  const ready = (now["ready"] as Thing | undefined)?.["state"];
  if (ready !== undefined && ready !== "ready") {
    const start = now["start"] as Thing | undefined;
    const ended = Number(start?.["ends"] ?? 0) > 0;
    const why = ended ? `${name}'s program ended${start?.["exitCode"] === undefined ? "" : ` (exit ${String(start["exitCode"])})`} before it responded on port 8080` : `${name} isn't responding on port 8080 (${String(ready)}). It has to listen on 0.0.0.0 at the port in $PORT`;
    if (!ended && kind === "app" && unmet() && mends(String(start?.["lastLines"] ?? ""))) return MENDED;
    if (!ended && kind === "app") say(`If it is a bot or reads a queue, it serves no requests and is a worker: put its start command in a Procfile (worker: <command>), then: npx withruntime ${product} delete ${name}, and run up again`);
    say(`${why}. ${start?.["lastLines"] ? `${LAST}${String(start["lastLines"])}` : ended ? "It printed nothing." : `What it printed: npx withruntime ${product} list-processes ${name} names each process, newest first, and npx withruntime ${product} process-output ${name} <its id> reads one`}`);
    return failed(1);
  }
  if (fresh && !unmet()) await call("exec", { id, cwd: "/", cmd: ["bash", "-c", fresh] }).catch(() => ({}));
  if (kind === "app" && (await erred(8080, "true"))) return MENDED;
  if (schema?.left.length && (await tableless())) say(`Its database has no tables, and nothing it runs created them. ${named_(schema.left)} may: ${bySql(schema.left[0]!)}`);
  const seen = kind === "app" ? String((await call("exec", { id, cwd: "/", cmd: STRICT(8080), ...asIts(itsHost()) }).catch(() => ({}) as Thing))["stdout"]).trim() : "";
  if (seen === "sample" && !own.some((f) => /\.(py|[cm]?[jt]s|rb|go|html)$/.test(f) && read(f).includes(SAMPLE))) {
    const start = (await call("get", { id }))["start"] as Thing | undefined, last = String(start?.["lastLines"] ?? "");
    if (unmet() && mends(last)) return MENDED;
    say(`${name}'s program does not serve${start?.["exitCode"] === undefined ? "" : `: it ended (exit ${String(start["exitCode"])})`}. Its URL shows Runtime's own sample page. ${last ? `${LAST}${last}` : "It printed nothing."}`);
    return failed(1);
  }
  await online();
  for (const line of awayOf(own, read)) say(line);
  await itsSchedules(8080);
  let refused: Error | undefined;
  const local = seen === "local";
  const linked = (more: Thing) => callRoute(t, routes["previews.create"]!, { id, port: 8080, ...more }).catch((e: Error) => void (refused = e)) as Promise<Thing | undefined>;
  let link = (await linked(local ? { host: "localhost" } : {})) ?? {};
  if (link["host"] === "localhost" && !local) link = (await linked({ host: "public" })) ?? link;
  const url = link["visibility"] === "public" ? link["url"] : (now["url"] ?? (link["url"] && `${String(link["url"])}?runtime_preview_token=${String(link["token"])}`));
  if (url === undefined) return say(/previews:create/.test(String(refused)) ? UNTOLD(name) : `${name} is running, but its URL could not be created: ${refused?.message}`), 0;
  const spoken = project.kind === "app" && project.spoken ? new URL("/mcp", String(url)) : undefined;
  if (spoken) spoken.search = new URL(String(url)).search;
  for (const line of refusedAt(name, 8080, String(url), seen)) say(line);
  serves(String(spoken ?? url), 8080);
  if (spoken) pageAt_(8080).place = undefined, say(`${name} is an MCP server written for programs on the same computer. It is online at /mcp, unchanged. ${CLIENT(name, spoken)}`);
  await warned();
  const share = (to: string) => `npx withruntime previews create ${String(id)} --port 8080 --visibility ${to}`;
  if (link["visibility"] === "public") say(`Its URL is public. To make it private: ${share("private")}`);
  else say(`${refused ? "" : "The link is private and works for a day. "}For a new link: npx withruntime ${product} get ${name}. To make it public: ${share("public")}`);
  return 0;
}
