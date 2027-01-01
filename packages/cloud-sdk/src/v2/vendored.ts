import { laravelOf, pairs, written } from "./needs.js";
import type { Project } from "./project.js";
import { ownOf_, type Own } from "./stores.js";

/**
 * A Compose file whose app is built from a folder among its packages, as Laravel Sail's is (vendor/laravel/sail/runtimes/8.4): it is never sent, so one service of a file that is
 * otherwise whole has nothing to be built from. That build alone is replaced, by the image `up` writes for the same project, in the folder the project is mounted at; the file's
 * databases, names, networks and mounts stay its author's.
 */
const AMONG = /^\s+(?:context|build):\s*["']?(?:\.\/)?vendor\//m;

/** The Dockerfile that stands in for it, of the project of `files` with no Compose file (`plain`), on the PHP that the missing folder is named after; undefined where nothing is missing,
 * it has another way of its own, or it needs a database here that the file does not run. */
export function standsIn(stack: string | undefined, files: string[], read: (file: string) => string, plain: () => Project | undefined): string | undefined {
  if (!stack || !AMONG.test(stack.replace(/^\s*#.*$/gm, "")) || !files.includes("artisan") || files.includes("Dockerfile") || files.some((f) => f.startsWith("vendor/")) || (laravelOf(files, read) && !ownOf_([stack], new Map()).some(tabular))) return undefined;
  const its = plain(), text = its?.kind === "compose" ? /^ {6}dockerfile_inline: \|\n((?: {8}.*\n|\n)+)/m.exec(its.text ?? "")?.[1] : undefined;
  const php = /^\s+(?:context|build):.*\/runtimes\/(\d\.\d)["']?\s*$/m.exec(stack)?.[1];
  return text?.replace(/^ {8}/gm, "").replaceAll("$$", "$")
    .replace(/^ARG PHP=.*$/m, (its) => (php ? `ARG PHP=${php}` : its))
    .replace("php artisan migrate --force;", `n=0; until o=$(LOG_CHANNEL=errorlog php artisan migrate --force 2>&1); s=$?; [ $s = 0 ] || [ $n = 90 ] || ! echo "$o" | grep -qE 'refused|\\[2002\\]|\\[08006\\]|starting up|getaddrinfo'; do n=$((n+1)); sleep 1; done; echo "$o";`);
}

/** Run in the stack's folder before its build, with `docker compose config` of every profile on its input and the folder's record, its path and that Dockerfile as arguments. */
export const VENDORED = String.raw`import json, os, re, sys
record, srv, image = sys.argv[1:4]
OPEN, cwd = "\n---\n# Put here by up: what this file builds or mounts from packages that are never sent.\n", os.getcwd()
file = next((f for f in ("compose.yaml", "compose.yml", "docker-compose.yml", "docker-compose.yaml") if os.path.exists(f)), None)
try: services = json.load(sys.stdin)["services"]
except (ValueError, KeyError): sys.exit()
if not file or OPEN in open(file, errors="surrogateescape").read(): sys.exit()
def gone(at): return (at or "").startswith(cwd + "/vendor/") and not os.path.exists(at)
theirs = {}
for s, x in services.items():
    its, mounts, ports = {}, x.get("volumes") or [], x.get("ports") or []
    if gone((x.get("build") or {}).get("context")):
        at = next((v["target"] for v in mounts if v.get("type") == "bind" and v["source"] == cwd), "/app")
        its["build"] = {"context": cwd, "dockerfile_inline": image.replace("WORKDIR /app\n", f"WORKDIR {at}\n")}
        # Its first port is the app's; what else it opens is of tools that only its author's computer runs, such as Vite's.
        if ports and not x.get("command"): its["environment"], its["ports"] = {"PORT": str(ports[0]["target"])}, ports[:1]
    stay = [v for v in mounts if v.get("type") != "bind" or not gone(v["source"])]
    if len(stay) < len(mounts): its["volumes"] = stay
    if its: theirs[s] = its
if theirs:
    was = os.lstat(file)
    text = re.sub(r'^(      "(?:build|ports|volumes)": )', r"\1!override ", json.dumps({"services": theirs}, indent=2).replace("$", "$$"), flags=re.M)
    # The sail command sets these two for its author; unset, each of Docker's own commands warns of them.
    own = re.sub(r"(?<!\$)\$\{(WWWUSER|WWWGROUP)\}", r"$" r"{\1:-1000}", open(file, errors="surrogateescape", newline="").read())
    open(file, "w", errors="surrogateescape", newline="").write(own + OPEN + text + "\n")
    line = lambda s: "%d %d.%09d0 " % (s.st_size, s.st_mtime_ns // 10**9, s.st_mtime_ns % 10**9) + os.path.relpath(file, srv) + "\n"
    try: lines = open(record, errors="surrogateescape").read()
    except OSError: lines = ""
    if line(was) in lines: open(record, "w", errors="surrogateescape").write(lines.replace(line(was), line(os.lstat(file))))`;

const tabular = (o: Own) => /^(postgres|mysql|mariadb)$/.test(o.kind);
const OWN_MACHINE = /^(|null|localhost|127\.0\.0\.1|host\.docker\.internal)$/;
const TOLD = ["DB_CONNECTION", "DB_HOST", "DB_PORT", "DB_DATABASE", "DB_USERNAME", "DB_PASSWORD", "REDIS_HOST", "REDIS_PORT", "MEMCACHED_HOST", "MAIL_HOST", "MAIL_PORT"];
/** Whether the settings `text` say a Laravel app's database is a file, or on the computer it runs on: in a container, on none that runs one. */
export const nowhere = (text: string) => { const its = new Map(pairs(text)); return OWN_MACHINE.test(its.get("DB_HOST") ?? ""); };

/** The settings of a Laravel project, `example`, as its Compose file, `stack`, runs what they name. What they say of its author's own computer, or nothing of, is at the services of that file, and
 * its database's name, user and password are those the file gives it; an address elsewhere, or of another database, stays. They are one set: of an app that was `online`, each stays as `there`, the
 * file made for it before, has it; else all are made from the Compose file. `held`: `there`, with what is settled here. `of`: the service its database is, where that was told. */
export function servedBy(example: string, stack: string, there = "", online = false): { text: string; held: string; of?: string } {
  const was = new Map(written(there)), said = new Map(pairs(example)), lines: [name: string, line: string | undefined][] = [];
  let of: string | undefined;
  if (online && there) for (const k of TOLD) was.has(k) && lines.push([k, was.get(k)]);
  else {
    const own = ownOf_([stack], new Map([...said, ...pairs(there).filter(([, v]) => v)].filter(([, v]) => v))), sql = own.filter(tabular), db = sql[0], host = said.get("DB_HOST") ?? "", kind = said.get("DB_CONNECTION") ?? "";
    const at = (o: Own | undefined, name: string, port?: string) => { if (o && OWN_MACHINE.test(said.get(name) ?? "")) lines.push([name, o.service], ...(port ? [[port, o.inside] as [string, string]] : [])); };
    const sets = /(?:^\s+(?:-\s*)?|(?<!\$)[{,]\s*)["']?DB_(CONNECTION|HOST|DATABASE|USERNAME|PASSWORD|URL)["']?\s*[:=]/m.test(stack);
    if (db && sql.length === 1 && !sets && /^(|sqlite|mysql|mariadb|pgsql)$/.test(kind) && (OWN_MACHINE.test(host) || host === db.service) && nowhereElse(said)) {
      const its = host !== db.service, is = db.kind === "postgres" ? "pgsql" : db.kind, set: typeof lines = [["DB_CONNECTION", kind === is || (is === "mariadb" && kind === "mysql") ? kind : is], ...(its ? [["DB_HOST", db.service], ["DB_PORT", db.inside]] as typeof lines : [])];
      for (const [f, k, or] of [["db", "DB_DATABASE", "laravel"], ["user", "DB_USERNAME", "sail"], ["password", "DB_PASSWORD", undefined]] as const) {
        const v = db[f];
        if (db.from[f] === k) set.push([k, v && !(f === "user" && v === "root" && is !== "pgsql") && !(f === "db" && /\.sqlite$/.test(v)) ? v : or]);
        else if (its) set.push([k, v ?? "\n"]);
      }
      if (set.every(([, v]) => v === undefined || !/[\n']/.test(v))) lines.push(...set), (of = its ? db.service : undefined);
    }
    at(own.find((o) => o.kind === "redis"), "REDIS_HOST", "REDIS_PORT"), at(own.find((o) => o.kind === "memcached"), "MEMCACHED_HOST"), at(own.find((o) => o.kind === "mail"), "MAIL_HOST", "MAIL_PORT");
    for (const line of lines) if (line[1] && !/^[\w@%+=:,./!~^*-]*$/.test(line[1])) line[1] = `'${line[1]}'`;
  }
  const text = lines.reduce((t, [k, v = ""]) => {
    const line = new RegExp(`^${new RegExp(`^${k}[ \\t]*=`, "m").test(t) ? "" : "#[ \\t]*"}${k}[ \\t]*=.*$`, "m");
    return line.exec(t)?.[0] === `${k}=${v}` || (said.get(k) === v && v) ? t : line.test(t) ? t.replace(line, () => `${k}=${v}`) : `${t}${k}=${v}\n`;
  }, example.replace(/\n*$/, "\n"));
  return { text, held: [lines.reduce((t, [k, v]) => (v === undefined && !/_ALLOW_EMPTY_/.test(stack) ? t.replace(new RegExp(`^${k}=.*\\n?`, "m"), "") : t), there), ...lines.flatMap(([k, v]) => (v === undefined ? [] : [`${k}=${v}`]))].join("\n"), ...(of && { of }) };
}
const nowhereElse = (said: Map<string, string>) => !said.get("DB_URL") && !said.get("DATABASE_URL");
