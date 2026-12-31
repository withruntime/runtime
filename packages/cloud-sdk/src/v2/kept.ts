/** The one thing that begins a service `up` itself writes, at each deploy and at each boot of its machine: it lies beside the
 * service's folder, as `/srv/NAME.up`. What the app in a container wrote is put in the container that replaces it, before that
 * one starts, as a web service's folder is left alone: so no deploy, new variable or failed build loses a SQLite database, an
 * upload or a session. A container of its image alone would start without them: rows written gone, a Laravel site's whole
 * database too.
 *
 * Kept: each file it made, and each its image holds that it wrote since, but code: that is the new image's, so a start that
 * writes its settings into a page never holds an old version up. Not kept: what a system, a build or a cache writes. A file its
 * folder has too is the app's own, and named. Everything is on disk beside the folder before the old container goes, by that
 * container's ID, and there until it is in the new one: a run cut anywhere is finished by the next, and one that fails before
 * starts the old again and replaces nothing. Said in python, on Docker's own words alone. */
export const KEPT = String.raw`import calendar, glob, hashlib, http.client, json, os, re, socket, subprocess, sys, tarfile, time, urllib.parse
srv = os.path.abspath(sys.argv[0])[:-len(".up")]
os.chdir(srv)
at, names = srv + ".kept", srv + ".kept-names"
there = f"npx withruntime containers exec {os.path.basename(srv)} --user root"
# Alone its service is app; beside the databases of its folder's own Compose file, runtime-app.
stores = os.path.exists("compose.override.yaml") and "\n  runtime-app:" in open("compose.override.yaml").read()
app = "runtime-app" if stores else "app"
def run(*a, **k): return subprocess.run(a, check=True, stdout=subprocess.PIPE, **k).stdout.decode(errors="surrogateescape")
def ask(path, how="GET"):
    """Docker's own answer: each run of its command line is a tenth of a second, at every boot."""
    h = http.client.HTTPConnection("docker"); h.sock = socket.socket(socket.AF_UNIX); h.sock.connect("/var/run/docker.sock")
    h.request(how, path); r = h.getresponse(); body = r.read()
    return json.loads(body or "{}") if r.status < 400 else None
def its():
    of = {"label": ["com.docker.compose.project.working_dir=" + os.getcwd(), "com.docker.compose.service=" + app, "com.docker.compose.oneoff=False"]}
    found = ask("/containers/json?all=1&filters=" + urllib.parse.quote(json.dumps(of)))
    return ask(f"/containers/{found[0]['Id']}/json") if found else None
def put(f):
    with open(f, "rb") as tar: run("docker", "cp", "-", its()["Id"] + ":/", stdin=tar)
    os.remove(f)
def files(c, path):
    """Each entry of path in container c, by its whole path: none when it is not there, never a part of them."""
    p, n = subprocess.Popen(["docker", "cp", f"{c}:{path}", "-"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL), 0
    try:
        with tarfile.open(fileobj=p.stdout, mode="r|") as tar:
            for n, e in enumerate(tar, 1): yield os.path.normpath(os.path.join(os.path.dirname(path), e.name)), e, tar
    except tarfile.ReadError:
        if n or p.wait() == 0: raise
    finally: p.stdout.close(), p.wait()
SYSTEM = re.compile(r"/(s?bin|lib\w*|usr/(local/)?(s?bin|lib\w*|include|share)|etc|boot|proc|sys|dev|run|tmp|var/(cache|run|tmp|log|lock|lib/(apt|dpkg)))(/|$)")
MADE = re.compile(r"/(node_modules|\.next|\.output|\.svelte-kit|\.venv|__pycache__|\.cache|\.npm|tmp/(cache|pids|sockets))(/|$)|\.(pid|pyc|sock)$")
CODE = re.compile(r"\.([cm]?[jt]sx?|css|map|x?html?|vue|svelte|astro|py|rb|erb|php|go|rs|sh|conf|template)$")
def gather(c, new, f):
    home = os.path.normpath(c["Config"]["WorkingDir"] or "/")
    born = calendar.timegm(time.strptime(c["Created"][:19], "%Y-%m-%dT%H:%M:%S"))
    # Docker says a file's time by the second, so one written in the second it was made in is the app's: a start's migration is.
    def ours(p):
        its = home != "/" and p.startswith(home + "/")
        return not MADE.search(p[len(home):] if its else p) and (its or not SYSTEM.match(p))
    want = {l[2:]: l[0] for l in run("docker", "diff", c["Id"]).split("\n") if l[:2] in ("A ", "C ") and ours(l[2:])}
    # A database is one with its log: neither goes without the other.
    for p in list(want):
        if (db := re.sub("-(wal|journal)$", "", p)) != p: want[db] = "A"
    over = {os.path.dirname(p) for p in want}
    leaves = {p for p, k in want.items() if k == "C" and p not in over}
    beside = {}
    for p in [*leaves, *(p for p, k in want.items() if k == "A" and want.get(os.path.dirname(p)) != "A")]: beside.setdefault(os.path.dirname(p), []).append(p)
    tops = [r for d, of in beside.items() for r in ([d] if len(of) > 16 and d != "/" else of)]
    # What the new image holds of these; and which of its image's own files the last deploys kept, whatever their time says.
    has = {p: hashlib.sha256(t.extractfile(e).read()).digest() if e.isreg() else b"" for r in tops for p, e, t in files(new, r) if p in want and not e.isdir()}
    before = set(json.load(open(names))) if os.path.exists(names) else set()
    held, said, links = {}, [], []
    with tarfile.open(f + ".new", "w", format=tarfile.PAX_FORMAT) as out:
        def keep(root, alone=False):
            for p, e, t in files(c["Id"], root):
                k = want.get(p)
                if e.isdir() and p == root and p in leaves: return  # its owner or mode alone changed
                if e.issym() and p == root and want.get(os.path.dirname(p)) != "A": continue  # beside its image's own: its start makes it again
                if k is None or p in held or not (e.isreg() or e.issym() or e.islnk() or e.isdir() and k == "A"): continue
                if not e.isdir() and (CODE.search(p) and (k == "C" or p in has) or k == "C" and e.mtime < born and p not in before): continue
                if e.islnk() and not alone: links.append(p); continue
                held[p], e.name, sum_ = e.isdir(), p.lstrip("/"), hashlib.sha256()
                class Read:
                    def __init__(self, of): self.of = of
                    def read(self, n): b = self.of.read(n); sum_.update(b); return b
                out.addfile(e, Read(t.extractfile(e)) if e.isreg() else None)
                if e.isreg() and has.get(p, sum_.digest()) != sum_.digest(): said.append(p)
        for r in tops: keep(r)
        for p in links: keep(p, True)
    json.dump([p for p, d in held.items() if not d and (want[p] == "C" or p in has)], open(names, "w"))
    with open(f + ".new", "rb") as tar: os.fsync(tar.fileno())
    os.rename(f + ".new", f)
    top = lambda p: top(os.path.dirname(p)) if held.get(os.path.dirname(p)) else p
    all_ = sorted({top(p) for p in held})
    if all_: print("Kept what it wrote: " + ", ".join(all_[:5]) + (f" and {len(all_) - 5} more" if len(all_) > 5 else ""))
    for p in said:
        its_ = os.path.relpath(p, home)
        print(f"Kept the version changed on the server, not the one in your folder: {its_}" + (f"\n  To discard it and use your folder's version: {there} --cmd \"cd '{os.getcwd()}' && docker compose exec -T {app} rm -f '{p}'{{,-wal,-shm,-journal}}; docker compose cp -a '{its_}' {app}:'{p}' && docker compose restart\"" if os.path.isfile(its_) else ""))
def replaces():
    """Whether Compose would replace it: None when it is as its file and its image are, else as Compose itself says."""
    is_, image = c["Config"]["Labels"], ask("/images/" + urllib.parse.quote(c["Config"]["Image"], safe="") + "/json")
    if now == [is_.get("com.docker.compose.config-hash")] and image and image["Id"] == is_.get("com.docker.compose.image"): return None
    r = subprocess.run(["docker", "compose", "up", "-d", "--dry-run"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    return r.returncode != 0 or re.search(rf"{re.escape(c['Name'][1:])}\s+Recreate", r.stdout) is not None
# Pages that are a program of their own keep theirs as the program behind them does: the front of a file up wrote, never an owner's own.
ours = stores and os.path.exists("compose.yaml") and all(says in open("compose.yaml").read() for says in ("\n  front:", " /page.mjs"))
for app in [app, *(["front"] if ours else [])]:
    if app == "front": at, names = srv + ".front-kept", srv + ".front-kept-names"
    told = subprocess.Popen(["docker", "compose", "config", "--hash", app], stdout=subprocess.PIPE)
    c = its()
    now = told.communicate()[0].decode().split()[1:]
    does = replaces() if c else False
    for f in glob.glob(glob.escape(at) + ".*"):
        if f.endswith(".new") or c and f == f"{at}.{c['Id']}": os.remove(f)  # half made, or its container still here: made again
        elif c and c["State"]["Status"] == "created": put(f)
        elif c: os.rename(f, f"{at}-{f[len(at) + 1:]}"), print(f"Data written by an earlier version is not in this one, which started without it: {at}-{f[len(at) + 1:]}")
    if does:
        new = ""
        try:
            new = run("docker", "create", run("docker", "compose", "config", "--images", app).split()[0], "x").strip()
            run("docker", "stop", c["Id"])
            gather(c, new, f"{at}.{c['Id']}")
        except BaseException:
            run("docker", "start", c["Id"])
            raise
        finally:
            if new: run("docker", "rm", "-v", new)
    if left := glob.glob(glob.escape(at) + ".*"):
        run("docker", "compose", "up", "--no-start", "--no-deps", app)
        for f in left: put(f)
sys.stdout.flush()
if does is None and not stores and ask(f"/containers/{c['Id']}/start", "POST") is not None: sys.exit()
# One alone that is not replaced never is: what changes from here waits for the next. Databases beside it are as their file says.
os.execvp("docker", ["docker", "compose", "up", "-d", *([] if stores else ["--no-recreate"]), "--remove-orphans"])`;
