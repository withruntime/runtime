/** The step many a project leaves to its README: a stack that never served, whose page fails as its database has no tables, has them made by its own
 * framework's command, once. A new machine says nothing of whose the database is: its settings may name its owner's live one, in a file no search of
 * them finds, and a migration waiting there may drop what is in it. So nothing is looked up: the command runs in a container of its own, with the
 * service's image, settings and volumes, on a network with no way out, where nothing is but the databases this stack runs and the one `up` made it
 * (whose bytes are passed on, by name). Any other is not there. A socket in a volume could lead out past that (a cloud database's proxy), so with one nothing runs. */

/** What a page's error says where its database has no tables. */
export const TABLELESS = /relation "[^"\n]+" does not exist|UndefinedTable|no such table\b|Table '[^'\n]+' doesn't exist|SQLSTATE\[42S02\]|\bP2021\b|PendingMigrationError|Migrations are pending/i;

/** The framework's own command, where its file is highest: the first line of what this prints is that command. */
const MAKES = String.raw`f=$(find . -maxdepth 5 \( -name node_modules -o -name site-packages -o -name vendor -o -name .venv \) -prune -o \( -name manage.py -o -name artisan -o -path '*/bin/rails' -o -path '*/prisma/migrations' \) -print 2> /dev/null | awk -F/ '!n || NF < n { n = NF; f = $0 } END { print f }')
of=$PWD; run() { echo "$*"; exec "$@" 2>&1; }
case $f in
*/manage.py) for p in "$of/.venv/bin/python" "$of/venv/bin/python" python python3; do "$p" -c 'import django' > /dev/null 2>&1 && run "$p" "$f" migrate --noinput; done;;
*/rails) cd "$(dirname "$f")/.." && run ruby bin/rails db:prepare;;
*/artisan) cd "$(dirname "$f")" && run php artisan migrate --force;;
*/migrations) cd "$(dirname "$f")/.." && run npx --no-install prisma migrate deploy;;
esac; exit 3`;

/** Run on the stack's machine, in its folder, with the page's service and the name of the database `up` made it, if one: prints made, left or none; then the command, and what it said. */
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
if not app or app["HostConfig"]["NetworkMode"] == "host": print("none"); sys.exit()
for m in app["Mounts"]:
    try: found = subprocess.run(["find", "-L", m["Source"], "-type", "s", "-print", "-quit"], capture_output=True, text=True, timeout=20).stdout
    except (subprocess.TimeoutExpired, KeyError): found = "unread"
    if found: print("none"); sys.exit()
STORES = r"(^|/)(postgres(ql)?|postgis|pgvector|timescaledb(-ha)?|mysql(-server)?|mariadb|percona(-server)?|redis|valkey|memcached)(:[^/]*)?(@.*)?$"
stores = [c for c in its if re.search(STORES, c["Config"]["Image"]) and c is not app]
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
    of = app["Config"]
    code, said = docker("run", "--rm", "--name", net, "--network", net, "--volumes-from", app["Id"], *(["--add-host", "%s:%s" % (made, here)] if made else []), "--workdir", of.get("WorkingDir") or "/", *(["--user", of["User"]] if of.get("User") else []),
        *[w for e in of.get("Env") or [] for w in ("--env", e)], "--entrypoint", "/bin/sh", app["Image"], "-c", makes, most=300)
    print("none" if code == 3 or not said else "made" if code == 0 else "left")
    print(said)
finally:
    docker("rm", "-f", net)
    for c in stores: docker("network", "disconnect", "-f", net, c["Id"])
    docker("network", "rm", net)
`;
export const MAKE_TABLES = (its: string, service: string, made = ""): string[] => ["bash", "-c", 'cd "$0" && exec python3 -I -c "$@"', its, TABLES, service, MAKES, made];
