/* `runtime up [folder]`: a folder run by the product of its kind (`oneup`, project.ts): a Compose file or a Dockerfile by
   Docker's own Compose on a container of its own, an app by a web service, static files or a build's by a site. Public
   calls alone: the machine found by its name or made, the folder sent, its build run there, its address printed. Run
   again it is the deploy: Compose replaces what changed alone, a web service begins the new version beside the old. */

import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, isAbsolute, join, posix, relative } from "node:path";
import { Transport, callRoute, routesOf } from "../generated/runtime.js";
import { tarOf } from "./cp.js";
import { called, parse } from "./cli.js";
import { envOf, exampleOf, insistsOf, needsOf, ownOf } from "./needs.js";
import { BUILT, DJANGO, waysOf, type Project, type Way } from "./project.js";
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

/** What a project that reads nothing it lacks is given: no variable, and no database. */
const NONE: { asks?: string | undefined; env?: Record<string, string> | undefined; given: boolean; inside: string[] } = { given: false, inside: [] };
/** A machine's own variables, beside those its `/etc/environment` holds: none of what it was given. */
const MACHINES = /^(PATH|HOME|USER|LOGNAME|SHELL|SHLVL|PWD|OLDPWD|LANG|LC_\w+|TERM|HOSTNAME|_|RUNTIME_(ADDR|ID|MEMBERS|ID_TOKEN_REQUEST_(TOKEN|URL)))$/;

/** The settings `up` gives a Django project, beside its own. */
const SETTINGS = "runtime_settings.py";

/** A folder's own Compose files, as Docker finds them. */
const COMPOSE = /^(docker-)?compose(\.override)?\.ya?ml$/;
const UNTOLD = (name: string) => `${name} serves. This key may not make links (previews:create), so it is told no address.`;
const nameOf = (folder: string) => folder.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Every call of git up makes, with the same settings whatever folder it is in. */
const GIT = ["core.fsmonitor=false", "core.hooksPath=/dev/null", "safe.bareRepository=explicit"].flatMap((s) => ["-c", s]);
const git = (dir: string, ...args: string[]): string | undefined => {
  try {
    return execFileSync("git", [...GIT, "-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 2 ** 30 });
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
    // A link is one name, never walked: what it leads to is sent where it lies, and what lies outside the folder is not sent.
    const under = (at: string): string[] => readdirSync(join(dir, at), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? under(posix.join(at, f.name)) : [posix.join(at, f.name)]));
    return { sent: under(""), left: [] };
  }
  const env = existsSync(join(dir, ".env")) ? [".env"] : [];
  // One git still lists but the folder no longer has is not sent.
  const sent = [...new Set([...own, ...env])].filter((f) => lstatSync(join(dir, f), { throwIfNoEntry: false }));
  return { sent, left: (listed("-i", "--directory") ?? []).filter((f) => f !== ".env") };
}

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
  return open.size ? { shared: of(open), kept: of(alone).filter((p) => !open.has(p.port)) } : { shared: of(alone), kept: [] };
}

/** Whether a stack's services answer, looked at for up to 5 s: each `service:port` given ([`portsOf`]) is connected to on
 * this machine, where Docker takes a connection only to what listens (its `userland-proxy` is off here: a default one takes
 * any). A service is up at the first of its ports that takes one; one of another state says why, in Docker's and Linux's
 * words: `off` (it has no container), `ended`, `loops` (begun again 3 times or more) or `starts`. Given none, as where Docker's
 * start failed: each service that ended with a failure or is unhealthy. */
const LOOK = String.raw`import json, socket, subprocess, sys, time
want, end = {}, time.monotonic() + 5
for a in sys.argv[1:]: want.setdefault(a.rsplit(":", 1)[0], []).append(int(a.rsplit(":", 1)[1]))
def run(*c, err=subprocess.DEVNULL): return subprocess.run(c, stdout=subprocess.PIPE, stderr=err, text=True, errors="replace").stdout
def takes(port):
    try: socket.create_connection(("127.0.0.1", port), 2).close()
    except OSError: return False
    return True
def held(s):
    its = run("docker", "compose", "ps", "-aq", s).split()
    return json.loads(run("docker", "inspect", *its)) if its else []
runs = lambda c: c["State"]["Status"] not in ("exited", "dead")
def why(s, cs):
    if not cs: return ["off", "", ""]
    c = next((c for c in cs if c["State"]["Status"] != "running"), cs[0])
    is_, logs = c["State"], run("docker", "compose", "logs", "--no-log-prefix", "--tail", "20", s, err=subprocess.STDOUT)
    code = f"code {is_['ExitCode']}{', out of memory' if is_['OOMKilled'] else ''}"
    if not any(map(runs, cs)): return ["ended", f"its container ended with {code}", logs]
    if c["RestartCount"] > 2: return ["loops", f"its container has ended and begun again {c['RestartCount']} times ({code})", logs]
    if not want: return ["starts", "its container is unhealthy", logs]
    at = [l.split()[3] for l in run("nsenter", "-t", str(is_["Pid"]), "-n", "ss", "-Hltn").splitlines() if "127.0.0.11:" not in l]
    to = ", ".join("0.0.0.0:" + p.split("/")[0] for p, b in c["NetworkSettings"]["Ports"].items() if b)
    return ["starts", f"its container listens on {', '.join(at) or 'nothing'}, not on {to}, which it publishes", logs]
while True:
    quiet = {s: [p for p in ps if not takes(p)] for s, ps in want.items()}
    left = {s: held(s) for s, q in quiet.items() if len(q) == len(want[s])}
    if not any(runs(c) for cs in left.values() for c in cs) or time.monotonic() > end: break
    time.sleep(0.2)
bad = lambda c: c["State"].get("Health", {}).get("Status") == "unhealthy" or not runs(c) and c["State"]["ExitCode"]
if not want: left = {s: cs for s in run("docker", "compose", "config", "--services").split() if any(map(bad, cs := held(s)))}
print(json.dumps({"left": {s: why(s, cs) for s, cs in left.items()}, "quiet": [p for s, q in quiet.items() if s not in left for p in q], "ps": run("docker", "compose", "ps", "-a", "--format", "table {{.Service}}\t{{.Status}}") if left else ""}))`;

/** A stack's start at each boot of its machine, which begins at once when it is first given: that one begin, in the boot whose
 * stack `up` just began, is its mark's (/run is empty after a boot), or a service that runs to its end (a seed) ran twice. */
const BEGINS = "rm /run/up 2> /dev/null || exec docker compose up -d";

/** Before a stack's first start: each folder of its own that its services mount and it does not have, made one that any user of
 * theirs writes in. Docker would make it root's alone, and a service that runs as another could not write (25 Dec: a SQLite
 * database, 500 on every page). A file it lacks is named and nothing starts: Docker would put an
 * empty folder there, which a container keeps for good once the file is sent. Nothing that is there, or past a link, is touched. */
const MOUNTS = String.raw`import json, os, re, sys
try: its = json.load(sys.stdin)["services"].values()
except (ValueError, KeyError): sys.exit()
lacks = 0
for at in sorted({v["source"] for s in its for v in s.get("volumes") or [] if v.get("type") == "bind"}):
    if not at.startswith(os.getcwd() + "/") or os.path.lexists(at) or os.path.realpath(at) != at: continue
    if re.search(r"(\.(json|ya?ml|toml|conf|cfg|ini|xml|txt|pem|key|crt|sh|sql|js|py|db|sqlite3?)|/\.env[\w.]*)$", at): lacks = print(f"Its Compose file mounts the file {os.path.relpath(at)}, which is not in your folder: write it, and run this again.") or 1
    else: os.makedirs(at); os.chmod(at, 0o777)
sys.exit(lacks)`;

/** Each name given that its machine holds no value of, then each file of settings its Compose file reads and its folder lacks. Compose
 * names one at a time, so it is asked again beside an empty one, in a folder of the Compose files alone. */
const UNREAD = String.raw`for k; do [ -n "$(printenv "$k")" ] || echo "unset $k"; done
d=$(mktemp -d); s=$PWD; cp -- *compose*.y*ml .env "$d" 2> /dev/null; cd "$d"
for n in {1..20}; do f=$(docker compose config -q 2>&1 | sed -n "s|^env file $d/\(.*\) not found.*|\1|p" | head -1); [ -n "$f" ] || break; [ -e "$s/$f" ] || echo "lacks $f"; mkdir -p "$(dirname "$f")"; : > "$f"; done; rm -rf "$d"`;

/** How long a stack's service has to take its first connection: a web service's own, unless it says another. */
const ANSWERS_WITHIN_S = 60;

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

export async function up(baseUrl: string, argv: string[]): Promise<number> {
  const say = (line: string) => process.stderr.write(`${line}\n`);
  const dir = argv[0] !== undefined && !argv[0].startsWith("--") ? argv[0] : ".";
  const home = relative(realpathSync(dir), existsSync(homedir()) ? realpathSync(homedir()) : homedir());
  if (!home.startsWith("..") && !isAbsolute(home)) throw new Error(`${realpathSync(dir)} holds your home folder, keys and all; run up in a project's own folder.`);
  const { sent: all } = filesOf(dir);
  const [own, read] = [readOf(dir, all.filter((f) => !MACHINES_OWN.test(f))), (f: string) => readFileSync(join(dir, f), "utf8")];
  // What no file of the folder says, whoever runs up may: `--start` is then its start, as a Procfile's `web:` would
  // say it, and no file is added to the project. Before (27 Dec), up ended here whatever it was told.
  const flag = argv.indexOf("--start"), word = flag < 0 ? undefined : argv[flag + 1], start = word?.trim().startsWith("{") ? String((JSON.parse(word) as Thing)["cmd"] ?? "") : word;
  const found = waysOf(own, read), ways: Way[] = found.length && (!found[0]!.at || !start) ? found : start ? [{ at: "", project: { kind: "app", web: start } }] : [];
  if (!ways.length) throw new Error(`nothing in ${dir} says how it runs: a Compose file, a Dockerfile, a Procfile (web: <command>), a package.json, a Python app or an index.html, at its top or in a folder of it. Or say its start, a command that listens on $PORT: npx withruntime up ${dir} --start '<command>'`);
  const args = dir === argv[0] ? argv.slice(1) : argv, top = basename(realpathSync(dir));
  const named = args.find((a) => a.startsWith("--name="))?.slice(7) ?? (args.includes("--name") ? args[args.indexOf("--name") + 1] : undefined), name = named ?? nameOf(top);
  // What runs under this name already is one of these ways, by the folder it was made of: a deploy goes that way alone.
  const [t, routes] = [new Transport({ baseUrl }), routesOf(document())];
  const product = (w: Way) => ({ compose: "containers", app: "webServices", site: "sites" })[w.project.kind];
  let made = !name ? undefined : ((await callRoute(t, routes[`${product(ways[0]!)}.get`]!, { id: name }).catch((e: { status?: number }) => {
    if (e.status !== 404) throw e;
    return undefined;
  })) as Thing | undefined);
  const its = made && ways.find((w) => (made!["labels"] as Thing | undefined)?.[FOLDER] === folderOf(join(dir, w.at)));
  const tried = made ? [its ?? ways[0]!] : ways;
  // Each way in turn until one answers. One that did not is deleted again, with what was made for it: it held nothing but
  // what this command put there. The last stays as it failed, to be mended. Before (28 Dec), a top that said nothing ended
  // here with a command for each folder to type; of 64 strangers' projects 30 ended so.
  for (const [n, way] of tried.entries()) {
    const others = ways.filter((w) => w !== way).map((w) => `  npx withruntime up ${join(dir, w.at)} --name ${nameOf(`${top}-${w.at}`)}`);
    if (way.at) say(`Nothing at the top of ${dir} says how it runs: running its folder ${way.at}${way.project.kind === "site" && !way.project.build ? ", the pages it holds" : ""}.`);
    const code = await one(t, routes, join(dir, way.at), way.project, args, name, { bidden: !found.length || (!!start && !!found[0]!.at), made, undo: n < tried.length - 1 }, say);
    if (code === 0 && way.at && others.length) say(`Other folders of it run too, each by its own command:\n${others.join("\n")}`);
    if (code === 0 || n === tried.length - 1) return code;
    say(`${way.at} did not run; its machine is deleted again.`);
    made = undefined;
  }
  return 1;
}

/** One way of a folder ([`Way`]) run under `name`: `dir` the folder it is at, `made` what holds that name already. `undo`: what
 * it makes is deleted again where it does not answer. */
async function one(t: Transport, routes: ReturnType<typeof routesOf>, dir: string, project: Project, argv: string[], name: string, { bidden, made, undo }: { bidden: boolean; made: Thing | undefined; undo: boolean }, say: (line: string) => void): Promise<number> {
  const doc = document();
  const { sent: all, left } = filesOf(dir);
  const [own, read] = [readOf(dir, all.filter((f) => !MACHINES_OWN.test(f))), (f: string) => readFileSync(join(dir, f), "utf8")];
  const { kind } = project;
  const product = { compose: "containers", app: "webServices", site: "sites" }[kind];
  const asked = parse(commandsOf(doc).find((c) => c.name === `${product}.create`)!, argv);
  if (!name) throw new Error(`no name can be made of the folder ${basename(realpathSync(dir))}; give one with --name.`);
  const folder = folderOf(dir), mine: [string, unknown][] = [];
  /** A way that did not answer ends with `code`, what was made for it deleted where another way is tried next. */
  const failed = async (code: number) => {
    if (undo) for (const [of, id] of mine.reverse()) await callRoute(t, routes[`${of}.delete`]!, { id });
    return code;
  };
  const call = (verb: string, args: Thing) => callRoute(t, routes[`${product}.${verb}`]!, args) as Promise<Thing>;
  // What a site shows as it is holds no hidden file (a .env) but what a domain is asked for.
  const ignored = kind === "compose" ? namedOf(dir, all) : [];
  const sent = all.concat(ignored).filter((f) => kind === "compose" || !(MACHINES_OWN.test(f) || (kind === "site" && !project.build && /(^|\/)\.(?!well-known\/)/.test(f))));
  if (kind === "app" && project.django && sent.includes(SETTINGS)) throw new Error(`${SETTINGS} is the file up adds to a Django project; give yours another name.`);
  if (left.some((f) => !ignored.includes(f))) say(`Not sent, as git ignores them: ${left.filter((f) => !ignored.includes(f)).join(", ")}`);
  if (ignored.length) say(`Sent though git ignores them, as its Compose file or Dockerfile names them: ${ignored.join(", ")}`);

  // A start it was told in place of a file is the app's own, never its machine's.
  if (bidden) delete asked["start"];
  const { name: named, ...settings } = asked;
  const labels = { ...(asked["labels"] as Thing | undefined), [FOLDER]: folder, [PRODUCT]: product };
  if (!made) {
    const its: Thing = { ...(kind !== "compose" ? BUILDS : project.text ? { ...STACK, ...BUILDS, idlePauseSeconds: 300 } : STACK), ...settings };
    const rests = its["idlePauseSeconds"] === undefined ? "sleeps while nobody uses it" : its["idlePauseSeconds"] ? `sleeps after ${its["idlePauseSeconds"]} quiet seconds` : "never sleeps (--idle-pause-seconds 300 lets it)";
    say(`${name}: a new ${NOUN[product]} of ${its["vcpu"]} vCPU and ${its["memoryGB"]} GB that ${rests}. What it costs: https://withruntime.com/pricing`);
    if (kind === "compose" && project.text) say("What it writes inside its container goes at the next up: keep data in a database, or in a volume of a Compose file.");
    made = await call("create", { ...its, name, labels });
    mine.push([product, made["id"]]);
  } else {
    // Refused before anything is sent: one not made here, one of another product, and one of another folder not named.
    const [of, is] = [(made["labels"] as Thing)?.[FOLDER], String((made["labels"] as Thing)?.[PRODUCT] ?? "containers")];
    if (of === undefined) throw new Error(`${name} was not made by up, which would replace what it holds; give this folder another name with --name.`);
    if (is !== product) throw new Error(`${name} is a ${NOUN[is] ?? is}, and this folder now runs as a ${NOUN[product]}; give it another name with --name.`);
    if (named === undefined && of !== folder) throw new Error(`${name} is not this folder's; give this one a name of its own with --name.`);
    if (Object.keys(settings).length) await call("update", { id: made["id"], ...settings, ...(settings["labels"] ? { labels } : {}) });
  }
  const id = made["id"], database = `${name}-db`;
  const stack = kind === "compose" && !project.text ? own.filter((f) => COMPOSE.test(f)).map(read).join("\n") : undefined;
  const { asks, env, given, inside: held } = kind === "app" || (kind === "compose" && project.text) ? await wants() : NONE;
  /** What the project reads and nothing sets, given it: its own Postgres, made before the build that may read it, random
   * signing secrets and its own address; kept in its machine's environment, whose names alone are read here. */
  async function wants(): Promise<typeof NONE> {
    const all = needsOf(own, read);
    if (kind === "app" && ![all.database, all.secrets, all.addresses, all.others].some((n) => Object.keys(n).length)) return NONE;
    const said = String((await call("exec", { id, cwd: "/", cmd: ["bash", "-c", 'while IFS= read -r -d "" v; do case $v in *@"$0":*|*="$0") echo "=${v%%=*}";; esac; echo "${v%%=*}"; done < <(env -0); sed -nE "s/^(export )?(\\w+)=.*/-\\2/p" /etc/environment /etc/default/locale 2>/dev/null; true', database] }))["stdout"]).split("\n");
    const needs = needsOf(own, read, said), env: Record<string, string> = {}, names = Object.keys(needs.database);
    if (names.length) {
      const db = (verb: string, args: Thing) => callRoute(t, routes[`postgres.${verb}`]!, args) as Promise<Thing>;
      const there = await db("get", { id: database }).catch((e: { status?: number }) => {
        if (e.status !== 404) throw e;
        return undefined;
      });
      if (there && (there["labels"] as Thing | undefined)?.[FOLDER] !== folder) throw new Error(`${database} is a database up did not make for this folder; set ${names[0]} yourself (npx withruntime ${product} update ${name} --env ${names[0]}=...), or give this folder another name with --name.`);
      if (!there) {
        say(`${database}: a new Postgres database for ${names.join(", ")}, on your private network alone, that sleeps while nobody uses it. What it costs: https://withruntime.com/pricing`);
        mine.push(["postgres", (await db("create", { name: database, labels: { [FOLDER]: folder }, doors: [] }))["id"]]);
      }
      for (const [k, value] of Object.entries(needs.database)) env[k] = value(database);
    }
    for (const k of needs.secrets) env[k] = k === "APP_KEY" ? `base64:${randomBytes(32).toString("base64")}` : randomBytes(32).toString("base64url");
    if (made!["url"]) for (const [k, path] of Object.entries(needs.addresses)) env[k] = `${new URL(String(made!["url"])).origin}${path}`;
    if (Object.keys(env).length) say(`${name}: set ${Object.keys(env).join(", ")}, as nothing here did.${needs.secrets.length ? ` To read one: npx withruntime ${product} exec ${name} -- printenv ${needs.secrets[0]}` : ""}`);
    const asks = needs.others.length ? `It also reads, and nothing sets: ${needs.others.join(", ")}. To set one: npx withruntime ${kind === "compose" ? `up ${dir} --name ${name}` : `${product} update ${name}`} --env ${needs.others[0]}=...` : undefined;
    // All its machine was given, now or before, its one container gets too, by name; but what its own .env sets. Before
    // (25 Dec), what this up gave alone: from the second on, its container was made again with no database's address.
    const its = new Set([...said.filter((l) => l.startsWith("-")).map((l) => l.slice(1)), ...(own.includes(".env") ? ownOf(read(".env")) : [])]);
    const inside = [...new Set([...said.filter((k) => /^[A-Za-z_]\w*$/.test(k) && !MACHINES.test(k) && !its.has(k)), ...Object.keys(asked["env"] ?? {}), ...Object.keys(env)])];
    return { asks, inside, env: Object.keys(env).length ? env : undefined, given: names.length > 0 || said.some((l) => l.startsWith("=")) };
  }
  const user = kind === "compose" ? { user: "root" } : {};
  // Sent and built aside: a build in the folder being served takes away what still answers from it.
  const [at, srv] = ["/var/tmp/up", `/srv/${name}`];
  // What is written there beside the folder's own files: the Compose file it does not have, a Django project's settings
  // with the address it has here; and an app's Procfile, whose write begins its new version, so one that needs none is
  // given an empty one.
  const aside: Record<string, string> = kind === "compose" && project.text ? { "compose.yaml": project.text.replace(/^    environment:\n/m, `$&${held.filter((k) => !project.text!.includes(`      ${k}: `)).map((k) => `      ${k}:\n`).join("")}`) } : kind === "app" && project.django ? { [SETTINGS]: DJANGO(project.django, made["url"] ? new URL(String(made["url"])).hostname : "localhost") } : {};
  // Settings its Compose file reads and its folder leaves out of git, with an example beside them: made there of the example,
  // as its README says to. Before (28 Dec), up named the copy for its owner to do, and ended: 3 of 64 strangers' projects.
  for (const example of stack === undefined ? [] : own.filter((f) => exampleOf(f) && !all.includes(exampleOf(f)!) && (exampleOf(f) === ".env" || stack.includes(exampleOf(f)!)))) {
    const [to, top] = [exampleOf(example)!, exampleOf(example) === ".env"];
    const was = mine.length ? "" : String((await call("exec", { id, ...user, cwd: "/", cmd: ["bash", "-c", 'cat -- "$0" 2> /dev/null; true', `${srv}/${to}`] }))["stdout"]);
    const { text, given } = envOf(read(example), top ? insistsOf(stack!) : [], was, () => randomBytes(32).toString("hex"));
    aside[to] = text;
    say(`${to} is not in your folder: made there of ${example}${given.length ? `, with a random value for ${given.join(", ")}` : ""}. To set your own, write ${to} and run this again.`);
  }
  const beside = { Procfile: kind === "app" && project.web ? `web: ${given && project.django ? project.web.replace("; ", "; python manage.py migrate --noinput && ") : project.web}\n` : own.includes("Procfile") ? read("Procfile") : "\n" };
  const tar = tarOf(dir, sent);
  // By its name, which goes to the API's own address: a file call by an ID goes to the machine's, where a key kept as a
  // hidden secret is never filled in and a network that allows the API alone does not reach (24 Dec: `up` failed there).
  await call("write", { id: name, path: `${at}.sent.new`, data: Buffer.from(`${[...new Set([...sent, ...Object.keys(aside), ...(kind === "app" ? ["Procfile"] : [])])].join("\n")}\n`) });
  await call("uploadFolder", { id: name, path: at, ...user, data: tar });
  for (const [f, text] of Object.entries(aside)) await call("write", { id: name, path: `${at}/${f}`, data: Buffer.from(text) });
  say(`${name}: ${sent.length} files sent`);

  // The addresses alone go to standard output, so a build's lines go to the other.
  const run = async (script: string) => ((await called(t, routes, `${product}.exec`, { id, ...user, cwd: at, env: env && { ...(asked["env"] as Thing | undefined), ...env }, cmd: ["bash", "-c", script, PUT, MOUNTS] })) as Thing)["exitCode"];
  const putIn = (...args: string[]) => `python3 -I -c "$0" ${args[0]} ${args[1]} "${args[2] ?? ""}" "npx withruntime ${product} exec ${name}${kind === "compose" ? " --user root" : ""}" ${args.slice(3).join(" ")}`;
  // What the last one sent and this one did not goes, so no build sees it.
  const gone = `if [ -f ${at}.sent ]; then LC_ALL=C comm -23 <(LC_ALL=C sort ${at}.sent) <(LC_ALL=C sort ${at}.sent.new) | tr '\\n' '\\0' | (cd ${at} && xargs -0r rm -f --); fi; mv ${at}.sent.new ${at}.sent`;
  // A build that changes nothing makes the same image, so Compose leaves its container alone: BuildKit's own note of when it built is left out.
  const compose = `${putIn(srv, `${srv}.put`, `${srv}.sent`)} && cd ${srv} && rm -rf ${at} && { docker compose config --format json 2> /dev/null | python3 -I -c "$1"; } && BUILDX_NO_DEFAULT_ATTESTATIONS=1 docker compose up -d --build --remove-orphans${(made!["start"] as { cmd?: string[] } | undefined)?.cmd?.[2] === BEGINS ? "" : " && touch /run/up"}`;
  // Then put in place whole, each file a new one: one the version before still reads is never written into. A site is
  // what its folder, or its build, holds and nothing else.
  const from = kind === "compose" || !project.build ? "." : BUILT.filter((d) => d !== "public" || !sent.includes("public/index.html")).join(" ");
  const publish = kind === "app"
    ? putIn("/app", "/app/.runtime-up", "", ".runtime-up", "Procfile", "node_modules", ".next", ".output", "dist", "build", ".svelte-kit", ".venv")
    : `{ for d in ${from}; do [ ! -f "$d/index.html" ] || break; done; [ -f "$d/index.html" ] || { echo "The build wrote no index.html (looked in ${from})."; exit 1; }; cp -a --remove-destination "$d/." /site/ && (cd /site && find . -type f -print0) | (cd "$d" && while IFS= read -r -d '' f; do [ -e "$f" ] || rm -f "/site/$f"; done); }`;
  // An install that sets up Git's hooks ends where there is no repository; its build alone is given an empty one.
  const build = kind !== "compose" && project.build && `(trap 'rm -rf .git' EXIT; git init -q; ${project.build})`;
  const code = await run(kind === "compose" ? `{ ${gone} && ${compose}; } >&2` : `{ ${[gone, build, given && kind === "app" && project.migrate, publish].filter(Boolean).join(" && ")}; } >&2`);
  if (asks) say(asks);
  // Settings the folder leaves out of git: what its start says it lacks.
  const insists = code === 0 || stack === undefined ? [] : insistsOf(stack).filter((k) => !ownOf(aside[".env"] ?? (own.includes(".env") ? read(".env") : "")).includes(k));
  const told = code === 0 || stack === undefined ? "" : String((await call("exec", { id, ...user, cwd: srv, cmd: ["bash", "-c", UNREAD, "up", ...insists] }))["stdout"]);
  const [unset, unread] = [/^unset (.+)$/gm, /^lacks (.+)$/gm].map((r) => [...told.matchAll(r)].map(([, x]) => x!).sort()) as [string[], string[]];
  // One that is a link may be another project's too: never copied over.
  const first = all.includes(".env") || aside[".env"] ? undefined : own.find((f) => exampleOf(f) === ".env");
  if (unset.length) say(`Its Compose file does not start without a value for ${unset.join(", ")}: ${first ? `cp ${first} .env and set each there` : "set each in .env"}, or run up with ${unset.map((k) => `--env ${k}=...`).join(" ")}`);
  if (unread.length) say(`Its Compose file reads ${unread.join(", ")}, not in your folder: ${unread.map((f) => [own.find((x) => exampleOf(x) === f), f]).map(([x, f]) => (x ? `cp ${x} ${f}` : `write ${f}`)).join(" && ")}, set your own values, and run this again`);
  type Look = { left: Record<string, [state: string, why: string, logs: string]>; quiet: number[]; ps: string };
  const looked = async (...of: string[]) => JSON.parse(String((await call("exec", { id, ...user, cwd: srv, cmd: ["bash", "-c", 'python3 -I -c "$0" "$@"', LOOK, ...of] }))["stdout"])) as Look;
  if (code !== 0) {
    if (kind === "compose") for (const [service, [, why, logs]] of Object.entries((await looked().catch(() => undefined))?.left ?? {})) say(`${service}: ${why}. Its last lines:\n${logs}`);
    return failed(Number(code ?? 1));
  }

  if (kind === "compose") {
    await call("update", { id, env, start: { cmd: ["bash", "-c", BEGINS], cwd: srv, user: "root" } });
    const ps = await call("exec", { id, ...user, cwd: srv, cmd: ["bash", "-c", "docker compose ps --format json; docker compose config --format json | tr -d '\\n'"] });
    const { shared: ports, kept } = portsOf(String(ps["stdout"]));
    // Live is that it answers, as a web service's is. Before (25 Dec), Docker's word that it began was enough: of 27 public
    // projects that began, 11 answered nothing and `up` ended as a success.
    let [look, untold]: [Look, boolean] = [{ left: {}, quiet: [], ps: "" }, false];
    // Each link once, the moment its service answers: one that waits for its settings held back another's for 60 s (25 Dec).
    const linked = new Set<number>(), slow: Record<string, string> = {};
    const share = async (its: typeof ports, print = true) => {
      for (const { service, port } of its.filter((p) => !linked.has(p.port))) {
        linked.add(port);
        const p = (await callRoute(t, routes["previews.create"]!, { id, port }).catch((e: unknown) => { if (!(untold = /previews:create/.test(String(e)))) throw e; })) as Thing | undefined;
        if (!p) continue;
        const url = `${String(p["url"])}${p["token"] ? `?runtime_preview_token=${String(p["token"])}` : ""}`;
        if (print) process.stdout.write(`${service} ${url}\n`);
        else slow[service] = `${slow[service] ?? ""} ${url}`;
      }
    };
    for (let left = ANSWERS_WITHIN_S; ports.length && left > 0; left -= 5) {
      look = await looked(...ports.map((p) => `${p.service}:${p.port}`));
      await share(ports.filter((p) => !look.left[p.service]));
      const waits = Object.entries(look.left).filter(([, [state]]) => state === "starts" || state === "loops").map(([service]) => service);
      if (!waits.length) break;
      if (left === ANSWERS_WITHIN_S) say(`${name}: ${waits.join(", ")} began and does not answer yet; waiting up to ${ANSWERS_WITHIN_S} s`);
    }
    await share(ports.filter((p) => look.left[p.service]?.[0] === "starts"), false);
    if (!ports.length) say(`${name} runs, and its Compose file publishes no port, so it has no address: publish one (ports: ["8080:8080"]) and run this again.`);
    if (kept.length) say(`Not shared, as its Compose file keeps them on its own machine: ${kept.map((p) => `${p.service} ${p.port}`).join(", ")}`);
    if (look.quiet.length) say(`Nothing answers at port ${look.quiet.join(", ")} yet, which its services publish too.`);
    const dead = Object.entries(look.left).filter(([, [state]]) => state !== "off");
    for (const [service, [, why, logs]] of dead) say(`${service} does not answer${slow[service] ? ` after ${ANSWERS_WITHIN_S} s; if it is only slow, it will at${slow[service]}` : ""}: ${why}. Its last lines:\n${logs}`);
    if (dead.length) say(`${look.ps}Mend it and run this again. All it says: npx withruntime containers exec ${name} --user root -- docker compose --project-directory ${srv} logs`);
    if (untold && !dead.length) say(UNTOLD(name));
    return dead.length ? failed(1) : 0;
  }
  // A web service begins its new version on its files' update, beside the old one, and answers once it serves.
  const now = kind === "app" ? await call("update", { id, env, files: beside }) : await call("get", { id });
  const ready = (now["ready"] as Thing | undefined)?.["state"];
  if (ready !== undefined && ready !== "ready") {
    // A program that ended says why in its own last lines; only one that runs on is asked where it listens.
    const start = now["start"] as Thing | undefined;
    const ended = Number(start?.["ends"] ?? 0) > 0;
    const why = ended ? `${name}'s program ended${start?.["exitCode"] === undefined ? "" : ` (exit ${String(start["exitCode"])})`} before it answered on port 8080` : `${name} does not answer on port 8080 (${String(ready)}): it must listen on $PORT, at 0.0.0.0`;
    say(`${why}. ${start?.["lastLines"] ? `Its last lines:\n${String(start["lastLines"])}` : "It printed nothing."}`);
    return failed(1);
  }
  if (now["url"] === undefined) return say(UNTOLD(name)), 0;
  process.stdout.write(`${String(now["url"])}\n`);
  say(`The link is private and opens for a day. A new one: npx withruntime ${product} get ${name}. For everyone: npx withruntime previews create ${String(id)} --port 8080 --visibility public`);
  return 0;
}
