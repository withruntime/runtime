/* `runtime up [folder]`: a folder run by the product of its kind (`oneup`, project.ts): a Compose file or a Dockerfile by
   Docker's own Compose on a container of its own, an app by a web service, static files or a build's by a site. Public
   calls alone: the machine found by its name or made, the folder sent, its build run there, its address printed. Run
   again it is the deploy: Compose replaces what changed alone, a web service begins the new version beside the old. */

import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, isAbsolute, join, relative } from "node:path";
import { Transport, callRoute, routesOf } from "../generated/runtime.js";
import { called, parse } from "./cli.js";
import { BUILT, projectOf } from "./project.js";
import { commandsOf, document } from "./table.js";

type Thing = Record<string, unknown>;

/** The container's label saying which folder it runs, so another folder of the same name never takes it. */
const FOLDER = "compose.folder";
/** And which product runs it, since a name is one machine's whatever its product; one with none is a container. */
const PRODUCT = "compose.product";
const NOUN: Record<string, string> = { containers: "container", webServices: "web service", sites: "site" };
/** What a stack's container is made with when its flags say nothing: the peak of the public stacks it was raced on fits. */
const STACK = { image: "runtime/standard", vcpu: 4, memoryGB: 8, diskGB: 32, idlePauseSeconds: 0, restoreHistoryDays: 7 };
/** What any other folder is run by when its flags say nothing: room for its build; it sleeps as its product does. */
const BUILDS = { vcpu: 2, memoryGB: 4 };
/** What a folder outside git holds that its machine makes for itself. */
const MACHINES_OWN = /(^|\/)(node_modules|\.git|\.venv|venv|__pycache__|\.next)\//;

const git = (dir: string, ...args: string[]): string | undefined => {
  try {
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 2 ** 30 });
  } catch {
    return undefined;
  }
};

/** What `dir` is, for [`FOLDER`]: its repository's `origin` (no login in it) and its folder there; with none, its path. */
export function folderOf(dir: string): string {
  const origin = git(dir, "remote", "get-url", "origin")?.trim().replace(/^(https?:\/\/)[^@/]*@/, "$1");
  return origin ? `${origin}#${git(dir, "rev-parse", "--show-prefix")?.trim() ?? ""}` : realpathSync(dir);
}

/** The files of `dir` an `up` sends, and what it leaves: in a repository, what git does not ignore and a `.env`; else all. */
export function filesOf(dir: string): { sent: string[]; left: string[] } {
  const listed = (...how: string[]) => git(dir, "ls-files", "-z", "-o", "--exclude-standard", ...how)?.split("\0").filter(Boolean);
  const own = listed("-c");
  if (!own) {
    const all = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => !f.isDirectory());
    return { sent: all.map((f) => relative(dir, join(f.parentPath, f.name)).replaceAll("\\", "/")), left: [] };
  }
  const env = existsSync(join(dir, ".env")) ? [".env"] : [];
  // One git still lists but the folder no longer has is not sent.
  const sent = [...new Set([...own, ...env])].filter((f) => lstatSync(join(dir, f), { throwIfNoEntry: false }));
  return { sent, left: (listed("-i", "--directory") ?? []).filter((f) => f !== ".env") };
}

/** The ports a stack shares: each its files publish (`docker compose config`, on one line), and each Docker chose for one
 * they leave open (`docker compose ps`), on every address, never on this one alone. The files' word needs no container up:
 * read from `ps` alone, one that restarted itself as it was read (listmonk's first start) gave no address. */
export function portsOf(said: string): { service: string; port: number }[] {
  type Port = { host_ip?: string; published?: string; protocol?: string };
  type Line = { services?: Record<string, { ports?: Port[] }>; Service: string; Publishers?: { URL: string; PublishedPort: number; Protocol: string }[] };
  const out = new Map<number, string>();
  const take = (service: string, port: number, protocol: string, at: string) => {
    if (port && protocol === "tcp" && !/^(127\.|::1$)/.test(at)) out.set(port, service);
  };
  for (const line of said.split("\n").filter((l) => l.startsWith("{"))) {
    const c = JSON.parse(line) as Line;
    for (const p of c.Publishers ?? []) take(c.Service, p.PublishedPort, p.Protocol, p.URL);
    for (const [service, s] of Object.entries(c.services ?? {})) for (const p of s.ports ?? []) take(service, Number(p.published ?? 0), p.protocol ?? "tcp", p.host_ip ?? "");
  }
  return [...out].map(([port, service]) => ({ service, port })).sort((a, b) => a.port - b.port);
}

/** A build put in /app, which has two writers, `up` and the app. `up` records what it put there (size, time, path), before
 * its copy too, so a file not as recorded, or a database in use (a -wal or -journal beside it), is the app's: never
 * written over, never deleted, named when the folder or its build has one. The folders only builds write come whole. */
const PUT = String.raw`set -e -o pipefail; export LC_ALL=C; t=$(mktemp -d)
list() { find . \( ${["node_modules", ".next", ".output", "dist", "build", ".svelte-kit", ".venv"].map((d) => `-name ${d}`).join(" -o ")} \) -prune -o -type f ! -path ./Procfile ! -path ./.runtime-up -printf '%s %T@ %P\n' | sort; }
(cd /app; list > $t/held; if [ -f .runtime-up ]; then cp .runtime-up $t/put; else cp $t/held $t/put; fi)
{ comm -13 $t/put $t/held; grep -E -e '-(wal|journal)$' $t/held || true; } | cut -d' ' -f3- | sed -E 's/-(wal|shm|journal)$//' | sed 'p;s/$/-wal/p;s/-wal$/-shm/p;s/-shm$/-journal/' | sort -u > $t/apps
while IFS= read -r f; do [ ! -f "$f" ] || { echo "Kept as the app wrote it, not as your folder has it: $f"; rm -f -- "$f"; }; done < $t/apps
list > $t/new; sort -u $t/put $t/new > $t/both; cp $t/both /app/.runtime-up; cp -a --remove-destination . /app/
cut -d' ' -f3- $t/put | sort -u | comm -23 - <({ cut -d' ' -f3- $t/new; cat $t/apps; } | sort -u) | (cd /app; xargs -r -d '\n' rm -f --)
cp $t/new /app/.runtime-up; rm -rf $t`;

export async function up(baseUrl: string, argv: string[]): Promise<number> {
  const say = (line: string) => process.stderr.write(`${line}\n`);
  const dir = argv[0] !== undefined && !argv[0].startsWith("--") ? argv[0] : ".";
  const home = relative(realpathSync(dir), existsSync(homedir()) ? realpathSync(homedir()) : homedir());
  if (!home.startsWith("..") && !isAbsolute(home)) throw new Error(`${realpathSync(dir)} holds your home folder, keys and all; run up in a project's own folder.`);
  const doc = document();
  const { sent: all, left } = filesOf(dir);
  const project = projectOf(all.filter((f) => !MACHINES_OWN.test(f)), (f) => readFileSync(join(dir, f), "utf8"));
  if (!project) throw new Error(`nothing in ${dir} says how it runs: a Compose file, a Dockerfile, a Procfile (web: <command>), a package.json, a Python app or an index.html.`);
  const { kind } = project;
  const product = { compose: "containers", app: "webServices", site: "sites" }[kind];
  const asked = parse(commandsOf(doc).find((c) => c.name === `${product}.create`)!, dir === argv[0] ? argv.slice(1) : argv);
  const name = String(asked["name"] ?? basename(realpathSync(dir)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
  if (!name) throw new Error(`no name can be made of the folder ${basename(realpathSync(dir))}; give one with --name.`);
  const [t, routes, folder] = [new Transport({ baseUrl }), routesOf(doc), folderOf(dir)];
  const call = (verb: string, args: Thing) => callRoute(t, routes[`${product}.${verb}`]!, args) as Promise<Thing>;
  // What a site shows as it is holds no hidden file (a .env) but what a domain is asked for.
  const sent = all.filter((f) => kind === "compose" || !(MACHINES_OWN.test(f) || (kind === "site" && !project.build && /(^|\/)\.(?!well-known\/)/.test(f))));
  if (left.length) say(`Not sent, as git ignores them: ${left.join(", ")}`);

  let made = await call("get", { id: name }).catch((e: { status?: number }) => {
    if (e.status !== 404) throw e;
    return undefined;
  });
  const { name: named, ...settings } = asked;
  const labels = { ...(asked["labels"] as Thing | undefined), [FOLDER]: folder, [PRODUCT]: product };
  if (!made) {
    const its: Thing = { ...(kind !== "compose" ? BUILDS : project.text ? { ...STACK, ...BUILDS, idlePauseSeconds: 300 } : STACK), ...settings };
    const rests = its["idlePauseSeconds"] === undefined ? "sleeps while nobody uses it" : its["idlePauseSeconds"] ? `sleeps after ${its["idlePauseSeconds"]} quiet seconds` : "never sleeps (--idle-pause-seconds 300 lets it)";
    say(`${name}: a new ${NOUN[product]} of ${its["vcpu"]} vCPU and ${its["memoryGB"]} GB that ${rests}. What it costs: https://withruntime.com/pricing`);
    if (kind === "compose" && project.text) say("What it writes inside its container goes at the next up: keep data in a database, or in a volume of a Compose file.");
    made = await call("create", { ...its, name, labels });
  } else {
    // Refused before anything is sent: one not made here, one of another product, and one of another folder not named.
    const [of, is] = [(made["labels"] as Thing)?.[FOLDER], String((made["labels"] as Thing)?.[PRODUCT] ?? "containers")];
    if (of === undefined) throw new Error(`${name} was not made by up, which would replace what it holds; give this folder another name with --name.`);
    if (is !== product) throw new Error(`${name} is a ${NOUN[is] ?? is}, and this folder now runs as a ${NOUN[product]}; give it another name with --name.`);
    if (named === undefined && of !== folder) throw new Error(`${name} is not this folder's; give this one a name of its own with --name.`);
    if (Object.keys(settings).length) await call("update", { id: made["id"], ...settings, ...(settings["labels"] ? { labels } : {}) });
  }
  const id = made["id"];
  const user = kind === "compose" ? { user: "root" } : {};
  // An app and a site are sent and built aside: a build in the folder being served takes away what still answers from it.
  const at = kind === "compose" ? `/srv/${name}` : "/var/tmp/up";
  // What is written there beside the folder's own files: the Compose file it does not have; an app's Procfile, whose
  // write begins its new version, so one that needs none is given an empty one.
  const own = sent.includes("Procfile") ? readFileSync(join(dir, "Procfile"), "utf8") : "\n";
  const beside: Record<string, string> = kind === "app" ? { Procfile: project.web ? `web: ${project.web}\n` : own } : kind === "compose" && project.text ? { "compose.yaml": project.text } : {};
  const tar = execFileSync("tar", ["-czf", "-", "-C", dir, "--null", "-T", "-"], { input: sent.join("\0"), maxBuffer: 2 ** 31 - 1, env: { ...process.env, COPYFILE_DISABLE: "1" } });
  await call("write", { id, path: `${at}.sent.new`, data: Buffer.from(`${[...new Set([...sent, ...Object.keys(beside)])].join("\n")}\n`) });
  await call("uploadFolder", { id, path: at, ...user, data: tar });
  if (kind === "compose") for (const [f, text] of Object.entries(beside)) await call("write", { id, path: `${at}/${f}`, data: Buffer.from(text) });
  say(`${name}: ${sent.length} files sent`);

  // The addresses alone go to standard output, so a build's lines go to the other.
  const run = async (script: string) => ((await called(t, routes, `${product}.exec`, { id, ...user, cwd: at, cmd: ["bash", "-c", script] })) as Thing)["exitCode"];
  // What the last one sent and this one did not goes; what it wrote there is never touched.
  const gone = `if [ -f ${at}.sent ]; then LC_ALL=C comm -23 <(LC_ALL=C sort ${at}.sent) <(LC_ALL=C sort ${at}.sent.new) | tr '\\n' '\\0' | (cd ${at} && xargs -0r rm -f --); fi; mv ${at}.sent.new ${at}.sent`;
  // A build that changes nothing makes the same image, so Compose leaves its container alone: BuildKit's own note of when it built is left out.
  const compose = `; BUILDX_NO_DEFAULT_ATTESTATIONS=1 exec docker compose up -d --build --remove-orphans >&2`;
  // Then put in place whole, each file a new one: one the version before still reads is never written into. A site is
  // what its folder, or its build, holds and nothing else.
  const from = kind === "compose" || !project.build ? "." : BUILT.filter((d) => d !== "public" || !sent.includes("public/index.html")).join(" ");
  const publish = kind === "app"
    ? `( ${PUT} )`
    : `{ for d in ${from}; do [ ! -f "$d/index.html" ] || break; done; [ -f "$d/index.html" ] || { echo "The build wrote no index.html (looked in ${from})."; exit 1; }; cp -a --remove-destination "$d/." /site/ && (cd /site && find . -type f -print0) | (cd "$d" && while IFS= read -r -d '' f; do [ -e "$f" ] || rm -f "/site/$f"; done); }`;
  const code = await run(kind === "compose" ? `${gone}${compose}` : `{ ${[gone, project.build, publish].filter(Boolean).join(" && ")}; } >&2`);
  if (code !== 0) return Number(code ?? 1);

  if (kind === "compose") {
    await call("update", { id, start: { cmd: ["docker", "compose", "up", "-d"], cwd: at, user: "root" } });
    const ps = await call("exec", { id, ...user, cwd: at, cmd: ["bash", "-c", "docker compose ps --format json; docker compose config --format json | tr -d '\\n'"] });
    for (const { service, port } of portsOf(String(ps["stdout"]))) {
      const p = (await callRoute(t, routes["previews.create"]!, { id, port })) as Thing;
      process.stdout.write(`${service} ${String(p["url"])}${p["token"] ? `?runtime_preview_token=${String(p["token"])}` : ""}\n`);
    }
    return 0;
  }
  // A web service begins its new version on its files' update, beside the old one, and answers once it serves.
  const now = kind === "app" ? await call("update", { id, files: beside }) : await call("get", { id });
  const ready = (now["ready"] as Thing | undefined)?.["state"];
  if (ready !== undefined && ready !== "ready") {
    say(`${name} does not answer on port 8080 (${String(ready)}): it must listen on $PORT, at 0.0.0.0.\n${String((now["start"] as Thing | undefined)?.["lastLines"] ?? "")}`);
    return 1;
  }
  process.stdout.write(`${String(now["url"])}\n`);
  say(`The link is private and opens for a day. A new one: npx withruntime ${product} get ${name}. For everyone: npx withruntime previews create ${String(id)} --port 8080 --visibility public`);
  return 0;
}
