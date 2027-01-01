import { ASIDE } from "./needs.js";

/** The step many a project leaves to its README: a stack that never served, whose page fails as its database has no tables, has them made by its own
 * framework's command, once. A new machine says nothing of whose the database is: its settings may name its owner's live one, in a file no search of
 * them finds, and a migration waiting there may drop what is in it. So nothing is looked up: the command runs in a container of its own, with the
 * service's image, settings and volumes, on a network with no way out, where nothing is but the databases this stack runs and the one `up` made it
 * (whose bytes are passed on, by name). Any other is not there. A socket in a volume could lead out past that (a cloud database's proxy), so with one nothing runs. */

/** What a page's error says where its database has no tables, or none of the functions that the same migrations make there. */
export const TABLELESS = /relation "[^"\n]+" does not exist|ERROR:\s+function \w+\([^()\n]*\) does not exist|UndefinedTable|no such table\b|Table '[^'\n]+' doesn't exist|SQLSTATE\[42S02\]|\bP2021\b|PendingMigrationError|Migrations are pending/i;

/** What runs a project's own files of SQL on its database's machine, each after the other as one: all of it is there, or none. */
export const FROM_SQL = ["psql", "-X", "-q", "-1", "-v", "ON_ERROR_STOP=1", "-f", "-", "-U", "postgres", "postgres"];
/** The files' text as that reads it. One that begins and ends its own would leave a part where a later one fails: those lines alone are left empty. */
const linesOf = (text: string, all = text) => {
  const made = new Set(["postgres", "public", "current_user", "session_user", ...[...all.matchAll(/^\s*CREATE (?:ROLE|USER)\s+(?:IF NOT EXISTS\s+)?"?(\w+)/gim)].map(([, r]) => r!.toLowerCase())]);
  let rows = false;
  return text.replace(/^\uFEFF/, "").split("\n").map((l) => {
    if (rows) return (rows = l.trimEnd() !== "\\."), l;
    rows = /^COPY\s.*\bFROM\s+stdin\b/i.test(l);
    const role = /^(?:ALTER\s.*\sOWNER TO|(?:GRANT|ALTER DEFAULT PRIVILEGES)\s.*\sTO|(?:REVOKE|ALTER DEFAULT PRIVILEGES)\s.*\sFROM)\s+"?(\w+)"?(?:\s+WITH GRANT OPTION)?;\s*$/i.exec(l)?.[1] ?? /^ALTER DEFAULT PRIVILEGES FOR ROLE\s+"?(\w+)"?\s.*;\s*$/i.exec(l)?.[1];
    return /^\s*(BEGIN|START|COMMIT)(\s+(WORK|TRANSACTION))?\s*;\s*$/i.test(l) || (role && !made.has(role.toLowerCase())) ? "" : l;
  }).concat(";");
};
export const asSql = (files: string[], read: (file: string) => string) => `${files.flatMap((f) => linesOf(read(f), files.map(read).join("\n"))).join("\n")}\n`;
/** What psql `said`, each line it names said by its file. */
export const whereIn = (files: string[], read: (file: string) => string, said: string) => said.replace(/psql:<stdin>:(\d+)/g, (is, at: string) => {
  let n = Number(at);
  for (const f of files) { const its = linesOf(read(f)).length; if (n <= its) return `${f}:${n}`; n -= its; }
  return is;
});

/** How a project's own Prisma, Drizzle or Payload makes its tables what its code says: `run`, in the folder `at` that holds `file`; `names` are the addresses its
 * settings read. What is written down is applied, at each `up`. Where nothing is, or its own script says push, the code itself is, `once`: a push takes
 * away each empty table, column and index its code does not name, so it runs in a database that has no table at all. `again` is
 * how its owner has it run later: Postgres 18 lists each NOT NULL as a constraint, which a drizzle-kit before 0.31 tries to drop, and stops at. */
export type Tables = { at: string; file: string; run: string; again: string; names: string[]; once: boolean };
/** Whether a database has none, for `postgres.query`. */
export const BARE = "select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p') and n.nspname !~ '^pg_|^information_schema$' limit 1";
export function tablesOf(files: string[], read: (file: string) => string): Tables | undefined {
  const [is, at = "", file] = files.map((f) => /^((?:[\w@.-]+\/)*?)(prisma\/(?:[\w-]+\/)*[\w-]+\.prisma|(?:drizzle|prisma)\.config\.[cm]?[jt]s|(?:src\/)?payload\.config\.[cm]?[jt]s)$/.exec(f)).filter((m) => m && !ASIDE.test(m[0]) && files.includes(`${m[1]}package.json`) && (m[2]!.startsWith("drizzle") || (m[2]!.startsWith("prisma.") ? /@prisma\/orm-postgres/.test(read(m[0])) && !/"@prisma\/prisma7"/.test(read(`${m[1]}package.json`)) : /payload\.config/.test(m[2]!) ? /"@payloadcms\/db-(vercel-)?postgres"/.test(read(`${m[1]}package.json`)) : /^\s*datasource\s/m.test(read(m[0])))))
    .sort((a, b) => a![1]!.split("/").length - b![1]!.split("/").length)[0] ?? [];
  if (!is || !file) return undefined;
  const text = [is, ...files.filter((f) => f.startsWith(`${at}prisma.config.`))].map(read).join("\n").replace(/^\s*\/\/.*$/gm, ""), has = (path: string) => files.some((f) => f.startsWith(`${at}${path}`));
  const names = [...new Set([...text.matchAll(/\benv(?:\.|\??\.?\[\s*["']|\(\s*["'])([A-Z][A-Z0-9_]*)/g)].map(([, k]) => k!))].filter((k) => /UR[LI]|DSN|HOST|CONN/.test(k));
  const its = read(`${at}package.json`), scripts = its.replaceAll("\\n", "\n"), out = /\bout:\s*["'`](?:\.\/)?([\w./-]+?)\/?["'`]/.exec(text)?.[1] ?? "drizzle";
  if (/payload\.config/.test(file)) {
    const written = files.some((f) => f.startsWith(at) && /^(src\/)?migrations\/[^/]+\.[cm]?[jt]s$/.test(f.slice(at.length))), run = written ? "npx --no-install payload migrate" : 'sh -c "npx --no-install payload migrate:create && npx --no-install payload migrate"';
    return { at, file, run, again: `-- ${run}`, names, once: !written };
  }
  const newer = file.startsWith("prisma."), prisma = /"@prisma\/prisma7"/.test(its) ? "prisma7" : "prisma";
  const does = newer ? `prisma db ${has("migrations/app/") ? "migrate" : "init"}` : !file.startsWith("drizzle") ? `${prisma} ${has("prisma/migrations/") ? "migrate deploy" : "db push"}` : `drizzle-kit ${/drizzle-kit (push(:\w+)?)/.exec(scripts)?.[1] ?? (has(`${out}/meta/_journal.json`) ? "migrate" : "push")}`;
  const run = `npx --no-install ${does}`, older = /^drizzle-kit push/.test(does) && /"drizzle-kit"\s*:\s*"[~^>=v\s]*0\.(2\d|30)\b/.test(its);
  return { at, file, run, again: older ? `--cmd "bun add -d drizzle-kit@0.31 && ${run}"` : `-- ${run}`, names, once: /push|init/.test(does) };
}

/** The framework's own command, where its file is highest: the first line of what this prints is that command. */
const MAKES = ({ file, run }: Pick<Tables, "file" | "run"> = { file: "prisma/migrations", run: "npx --no-install prisma migrate deploy" }) => String.raw`f=$(find . -maxdepth 5 \( -name node_modules -o -name site-packages -o -name vendor -o -name .venv \) -prune -o \( -name manage.py -o -name artisan -o -path '*/bin/rails' -o -path '*/${file}' \) -print 2> /dev/null | awk -F/ '!n || NF < n { n = NF; f = $0 } END { print f }')
of=$PWD; run() { echo "$*"; exec "$@" 2>&1; }
case $f in
*/manage.py) for p in "$of/.venv/bin/python" "$of/venv/bin/python" python python3; do "$p" -c 'import django' > /dev/null 2>&1 && run "$p" "$f" migrate --noinput; done;;
*/rails) cd "$(dirname "$f")/.." && run ruby bin/rails db:prepare;;
*/artisan) cd "$(dirname "$f")" && run php artisan migrate --force;;
*/${file}) cd "$(dirname "$f")${"/..".repeat(file.split("/").length - 1)}" && run ${run};;
esac; exit 3`;

/** Run on the stack's machine, in its folder, with the page's service and the name of the database `up` made it, if one: prints made, left or none; then the command, and what it said. Where the page's
 * service lacks the command, as a web server before the program does, each other service is asked in turn, and the one that had it is named after the first word. */
export const TABLES = String.raw`import json, os, re, socket, subprocess, sys, threading, time
service, makes, made = sys.argv[1:4]
def docker(*args, most=60):
    try: ran = subprocess.run(["docker", *args], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace", timeout=most)
    except subprocess.TimeoutExpired: return 124, ""
    return ran.returncode, ran.stdout
def look():
    ids = subprocess.run(["docker", "compose", "ps", "-q"], capture_output=True, text=True).stdout.split()
    return json.loads(docker("inspect", *ids)[1]) if ids else []
named = lambda c: c["Config"]["Labels"].get("com.docker.compose.service", "")
# A service that makes them itself, and ends, is let end.
making = lambda c: c["HostConfig"]["RestartPolicy"]["Name"] in ("", "no", "on-failure") and re.search(r"migrat|prepare|seed|setup|(?<!dumb-)\binit", " ".join([named(c), *(c["Config"]["Entrypoint"] or []), *(c["Config"]["Cmd"] or [])]), re.I)
until = time.time() + 60
while True:
    its = look()
    app = next((c for c in its if named(c) == service), None)
    if not any(making(c) and c is not app for c in its) or time.time() > until: break
    time.sleep(1)
def barred(c):
    if c["HostConfig"]["NetworkMode"] == "host": return True
    for m in c["Mounts"]:
        try: found = subprocess.run(["find", "-L", m["Source"], "-type", "s", "-print", "-quit"], capture_output=True, text=True, timeout=20).stdout
        except (subprocess.TimeoutExpired, KeyError): found = "unread"
        if found: return True
STORES = r"(^|/)(postgres(ql)?|postgis|pgvector|timescaledb(-ha)?|mysql(-server)?|mariadb|percona(-server)?|redis|valkey|memcached)(:[^/]*)?(@.*)?$"
# One of its author's own, built from such an image (Postgres with an extension), is known by the program it runs.
RUNS = {"postgres", "mysqld", "mariadbd", "redis-server", "valkey-server", "memcached"}
stores = [c for c in its if c is not app and (re.search(STORES, c["Config"]["Image"]) or RUNS & {os.path.basename(w) for w in [*(c["Config"]["Entrypoint"] or []), *(c["Config"]["Cmd"] or [])]})]
asked = [c for c in [app, *[c for c in its if c is not app and c not in stores and not making(c)]] if c and not barred(c)]
if not app or app not in asked: print("none"); sys.exit()
net = "runtime-tables-%d" % os.getpid()
try:
    # Nor is the machine itself there, unless it passes on what is said to the database made for this stack.
    code, said = docker("network", "create", "--internal", *([] if made else ["-o", "com.docker.network.bridge.inhibit_ipv4=true"]), net)
    if code: print("none"); sys.exit()
    if made:
        here = json.loads(docker("network", "inspect", net)[1])[0]["IPAM"]["Config"][0]["Gateway"]
        door = socket.create_server((here, 5432))
        def passed(a, b):
            try:
                while said := a.recv(65536): b.sendall(said)
            except OSError: pass
            for s in (a, b):
                try: s.shutdown(socket.SHUT_RDWR)
                except OSError: pass
        def opened():
            while True:
                a, _ = door.accept()
                try: b = socket.create_connection((made, 5432), 30)
                except OSError: a.close(); continue
                b.settimeout(None)
                for pair in ((a, b), (b, a)): threading.Thread(target=passed, args=pair, daemon=True).start()
        threading.Thread(target=opened, daemon=True).start()
    for c in stores:
        names = {named(c), c["Name"].strip("/")} | {a for n in c["NetworkSettings"]["Networks"].values() for a in n.get("Aliases") or []}
        docker("network", "connect", *[w for a in sorted(names) if a for w in ("--alias", a)], net, c["Id"])
    first = None
    for c in asked:
        of = c["Config"]
        code, said = docker("run", "--rm", "--name", net, "--network", net, "--volumes-from", c["Id"], *(["--add-host", "%s:%s" % (made, here)] if made else []), "--workdir", of.get("WorkingDir") or "/", *(["--user", of["User"]] if of.get("User") else []),
            *[w for e in of.get("Env") or [] for w in ("--env", e)], "--entrypoint", "/bin/sh", c["Image"], "-c", makes, most=300)
        if code not in (3, 126, 127) and said: break
        first = first or (code, said)
    else: (code, said), c = first, app
    print("none" if code == 3 or not said else ("made" if code == 0 else "left") + ("" if c is app else " " + named(c)))
    print(said)
finally:
    docker("rm", "-f", net)
    for c in stores: docker("network", "disconnect", "-f", net, c["Id"])
    docker("network", "rm", net)
`;
export const MAKE_TABLES = (its: string, service: string, made = "", by?: Tables): string[] => ["bash", "-c", 'cd "$0" && exec python3 -I -c "$@"', its, TABLES, service, MAKES(by), made];
