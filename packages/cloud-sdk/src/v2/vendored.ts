import { laravelOf } from "./needs.js";
import type { Project } from "./project.js";

/**
 * A Compose file whose app is built from a folder among its packages, as Laravel Sail's is (vendor/laravel/sail/runtimes/8.4): it is never sent, so one service of a file that is
 * otherwise whole has nothing to be built from. That build alone is replaced, by the image `up` writes for the same project, in the folder the project is mounted at; the file's
 * databases, names, networks and mounts stay its author's.
 */
const AMONG = /^\s+(?:context|build):\s*["']?(?:\.\/)?vendor\//m;

/** The Dockerfile that stands in for it, of the project of `files` with no Compose file (`plain`), on the PHP that the missing folder is named after; undefined where nothing is missing,
 * it has another way of its own, or it needs a database here that the file does not run. */
export function standsIn(stack: string | undefined, files: string[], read: (file: string) => string, plain: () => Project | undefined): string | undefined {
  if (!stack || !AMONG.test(stack.replace(/^\s*#.*$/gm, "")) || !files.includes("artisan") || files.includes("Dockerfile") || files.some((f) => f.startsWith("vendor/")) || (laravelOf(files, read) && !DATABASES.some((of) => hostOf(stack, of)))) return undefined;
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

/** The service of a Compose file, `stack`, that runs an image called `of`. */
const hostOf = (stack: string, of: RegExp) => [...stack.replace(/\r/g, "").matchAll(/^( +)([\w.-]+):[ \t]*\n(?:\1[ \t]+.*\n|\s*\n)*?\1[ \t]+image:[ \t]*["']?(?:[\w.-]+\/)*([\w.-]+)/gm)].find(([, , , image]) => new RegExp(`^(${of.source})$`).test(image!))?.[2];
const DATABASES = [/mysql(-server)?/, /mariadb/, /postgres|postgis|pgvector|timescaledb(-ha)?/];
/** The images of what an app reads the address of, each with the port it is at and the names that say so in Laravel's settings. */
const SERVERS: [RegExp, port: string, (port: string, host: string) => [name: string, value: string, stays: RegExp][]][] = [
  ...([[DATABASES[0]!, "3306", "mysql"], [DATABASES[1]!, "3306", "mariadb"], [DATABASES[2]!, "5432", "pgsql"]] as const).map(([of, at, is]): (typeof SERVERS)[number] => [of, at, (port, host) => [["DB_CONNECTION", is, is === "mariadb" ? /^(mysql|mariadb)$/ : new RegExp(`^${is}$`)], ["DB_HOST", host, /^$/], ["DB_PORT", port, /^$/], ["DB_DATABASE", "laravel", /^(?!.*\.sqlite$).+/], ["DB_USERNAME", "sail", /^(?!root$).+/], ["DB_PASSWORD", "", /./]]]),
  [/redis|valkey/, "6379", (port, host) => [["REDIS_HOST", host, /^$/], ["REDIS_PORT", port, /./]]],
  [/memcached/, "11211", (_, host) => [["MEMCACHED_HOST", host, /^$/]]],
  [/mailpit|mailhog/, "1025", (port, host) => [["MAIL_HOST", host, /^$/], ["MAIL_PORT", port, /^$/]]],
];
/** The example of a project's settings, `example`, as the command that wrote such a Compose file, `stack`, leaves it in its author's own .env, which git ignores: what it says of its author's own
 * computer, or nothing of, is at the services of that file. An address elsewhere, or of another database, stays. */
export function servedBy(example: string, stack: string): string {
  const valued = (text: string, k: string) => new RegExp(`^${k}=[ \\t]*["']?([^"'\\n]*?)["']?[ \\t]*$`, "m").exec(text)?.[1];
  let text = example.replace(/\n*$/, "\n");
  for (const [of, port, says] of SERVERS) {
    const host = hostOf(stack, of), lines = host ? says(port, host) : [], at = lines.find(([k]) => k.endsWith("_HOST"))?.[0];
    if (!host || !at || !["", "localhost", "127.0.0.1", "host.docker.internal", "null", host].includes(valued(text, at) ?? "")) continue;
    if (at === "DB_HOST" && !/^(|sqlite|mysql|mariadb|pgsql)$/.test(valued(text, "DB_CONNECTION") ?? "")) continue;
    for (const [k, v, stays] of lines) {
      const now = valued(text, k);
      if (now !== undefined && stays.test(now)) continue;
      const line = new RegExp(`^${now === undefined ? "#[ \\t]*" : ""}${k}=.*$`, "m");
      text = line.test(text) ? text.replace(line, () => `${k}=${v}`) : `${text}${k}=${v}\n`;
    }
  }
  return text;
}
