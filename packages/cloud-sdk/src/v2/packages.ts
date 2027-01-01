const quoted = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;
const OWN = String.raw`def own(at, but=()):
    """A file that an app wrote in a volume since it was filled: Docker keeps the image's times when it fills one, which takes no minute. Where no time can be read, any."""
    its = subprocess.run(["bash", "-o", "pipefail", "-c", 'cd "$0" && stat -c "%.9W %.9Y %n" . && find . -mindepth 1 ! -type d -print0 | xargs -0r stat -c "%.9W %.9Y %n" --', at], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, errors="replace")
    files = [l.split(" ", 2) for l in its.stdout.split("\n") if l.count(" ") > 1]
    if its.returncode: return "a file"
    since = float(files[0][0])
    return next((n[2:] for born, wrote, n in files[1:] if (since <= 0 or float(wrote) > since or float(born) > since + 60) and not any((n[2:] + "/").startswith(b + "/") for b in but)), "")`;

/**
 * The packages that a mount of the project hides: a Compose file that puts the folder over the one its image was built in (`.:/app`) runs on its author's
 * computer, whose folder has node_modules or vendor, and ends here at its first import, since those are never sent. Each such folder gets a volume, filled
 * from the image as Docker fills one, else once by the project's own lock file in a service that has the tool. The Compose file as it lies on the
 * machine, never the author's, says so below its own text, so that a boot finds it too. A volume is named by what it was made of: an unchanged deploy
 * installs nothing, a changed one never runs on the last one's packages, as it would on a volume without a name. What the image built (.next, dist) is hidden
 * the same way, or kept from the first deploy, and comes from the image alone. An app may keep files of its own in dist and build: a volume with one stays.
 *
 * Run in the stack's folder once its images are built, with `docker compose config` of every profile on its input and the folder's record ({@link PUT}) and path as arguments.
 */
export const PACKAGES = String.raw`import hashlib, json, os, re, subprocess, sys
record, srv, OPEN = sys.argv[1], sys.argv[2], "\n---\n# Put here by up: the packages that a mount of this folder hides.\n"
KINDS = {"node_modules": ("package.json", ("package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb")), "vendor": ("composer.json", ("composer.lock",)), ".venv": ("pyproject.toml", ("uv.lock", "poetry.lock"))}
BUILT, SHARED = (".next", ".output", ".nuxt", ".svelte-kit", "public/build"), ("dist", "build")
INSTALLS = {"node_modules": "if [ -f pnpm-lock.yaml ]; then command -v npx > /dev/null || exit 97; export CI=1; if command -v pnpm > /dev/null; then pnpm install; else npx -y pnpm@10 install; fi; elif [ -f bun.lock ] || [ -f bun.lockb ]; then if command -v bun > /dev/null; then bun install; else command -v npx > /dev/null || exit 97; npx -y bun install; fi; elif [ -f yarn.lock ]; then command -v npx > /dev/null || exit 97; if grep -qE '\"packageManager\": *\"yarn@[2-9]' package.json; then npx -y corepack yarn install; elif command -v yarn > /dev/null; then yarn install; else npx -y yarn@1 install; fi; else command -v npm > /dev/null || exit 97; npm install --no-audit --no-fund --no-package-lock; fi",
    "vendor": "command -v composer > /dev/null || exit 97; composer install --no-interaction --no-progress || composer install --no-interaction --no-progress --no-scripts"}
def docker(*a, **k): return subprocess.run(["docker", *a], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace", **k)
def asked(*a):
    its = docker("inspect", *a)
    return json.loads(its.stdout)[0] if its.returncode == 0 else None
def read(f):
    try: return open(f, "rb").read()
    except OSError: return b""
def filled(d): return os.path.isdir(d) and bool(os.listdir(d))
cwd, ready = os.getcwd(), srv + ".packages"
whole = json.load(sys.stdin)
services = whole.get("services") or {}
file = next((f for f in ("compose.yaml", "compose.yml", "docker-compose.yml", "docker-compose.yaml") if os.path.exists(f)), None)
if not file: sys.exit()
before = read(file)
if OPEN.encode() in before: open(file, "wb").write(before.split(OPEN.encode())[0])
def projects(top):
    """Each folder under top whose manifest names packages, and the folder they would be in, which is not there."""
    for d, ds, fs in os.walk(top):
        ds[:] = [] if d[len(top):].count("/") > 2 else sorted(x for x in ds if x not in KINDS and x not in SHARED and not x.startswith("."))
        if "package.json" in fs:
            for kind in BUILT + SHARED:
                if not filled(os.path.join(d, kind)) and not os.path.islink(os.path.join(d, kind)): yield os.path.relpath(d, top), kind, []
        for kind, (manifest, locks) in KINDS.items():
            if manifest not in fs or filled(os.path.join(d, kind)) or os.path.islink(os.path.join(d, kind)): continue
            if kind == ".venv" and "uv.lock" not in fs and "poetry.lock" not in fs or kind == "node_modules" and ".pnp.cjs" in fs: continue
            if kind != ".venv":
                try: its = json.loads(read(os.path.join(d, manifest)))
                except ValueError: continue
                if not isinstance(its, dict) or not any(its.get(k) for k in ("dependencies", "devDependencies", "require", "workspaces")): continue
            yield os.path.relpath(d, top), kind, [os.path.join(d, f) for f in (manifest, *locks) if f in fs]
hidden, images = {}, {}
def image(s):
    if s not in images: images[s] = asked(services[s].get("image") or f"{whole['name']}-{s}")
    return images[s]
binds = [(s, x, v, v["source"]) for s, x in services.items() for v in x.get("volumes") or [] if v.get("type") == "bind" and ((v["source"] + "/").startswith(cwd + "/") or (v["source"] + "/").startswith(srv + "/")) and os.path.isdir(v["source"]) and os.path.realpath(v["source"]) == v["source"]]
def hides(key, of, s, x, target, at):
    # A volume or a folder its author named there is theirs; one without a name holds what the first deploy put there.
    if not any(m.get("source") and os.path.normpath(m["target"]) == at for m in x["volumes"]): hidden.setdefault(key, (of, []))[1].append((s, target, at))
for s, x, v, top in binds:
    for rel, kind, of in projects(top):
        if kind in KINDS: hides((top, rel, kind), of, s, x, v["target"], os.path.normpath(os.path.join(v["target"], rel, kind)))
        else:
            # A web server beside the app is given them too, whatever part of the folder it mounts.
            d = os.path.normpath(os.path.join(top, rel, kind))
            key = (os.path.dirname(d[:-len(kind)]) or "/", ".", kind)
            if key not in hidden:
                for s2, x2, v2, top2 in binds:
                    if d.startswith(top2 + "/"): hides(key, of, s2, x2, v2["target"], os.path.normpath(os.path.join(v2["target"], os.path.relpath(d, top2))))
if not hidden:
    if os.path.exists(ready): open(ready, "w").close()
    sys.exit()
lines = read(ready).decode().splitlines()
made, none = {n for n in lines if n[:2] != "- "}, {n[2:] for n in lines if n[:2] == "- "}
mounts, uses = {}, {}
def volume(*of):
    return "up-packages-" + hashlib.sha256("\0".join([srv, *of]).encode()).hexdigest()[:24]
def every(*names):
    its = docker("volume", "inspect", *names) if names else None
    return {v["Name"]: v["Mountpoint"] for v in json.loads(its.stdout)} if its and its.returncode == 0 else {}
here = every(*docker("volume", "ls", "-q", "--filter", "label=com.withruntime.up=packages").stdout.split())
def begin(name):
    docker("volume", "rm", name)
    docker("volume", "create", "--label", "com.withruntime.up=packages", name)
    here.update(every(name))
def give(name, s, at): mounts.setdefault(s, []).append((name, at)); uses[name] = 1
def named(top, rel, kind, of): return os.path.normpath(os.path.join(os.path.relpath(top, srv), rel, kind)), [hashlib.sha256(read(f)).hexdigest() for f in of]
def started(by): return [(s, t, at) for s, t, at in by if not services[s].get("profiles")]
def fill(i, wants):
    """Volumes as Docker fills them from an image, all by one container that never starts; a place it cannot have one at is no reason to lack the others."""
    if not wants: return
    docker("volume", "rm", *wants)
    c = docker("create", *[a for n, (at, kind) in wants.items() for a in ("--mount", f"type=volume,src={n},dst={at},volume-label=com.withruntime.up=packages" + (",volume-label=com.withruntime.shared=1" if kind in SHARED else ""))], "--entrypoint", "true", i["Id"])
    if c.returncode:
        if len(wants) > 1:
            for n in wants: fill(i, {n: wants[n]})
        else: none.update(wants)
        return
    docker("rm", c.stdout.split()[-1])
    here.update(every(*wants))
    for n in wants: (made if filled(here.get(n, "")) else none).add(n)
    empty = [n for n in wants if n in none]
    if empty: docker("volume", "rm", *empty)
runs = None
def has(s, at):
    """The volume that the service's container of the last deploy has there."""
    global runs
    if runs is None:
        ids = docker("compose", "ps", "-a", "-q").stdout.split()
        runs = {c["Config"]["Labels"].get("com.docker.compose.service"): c["Mounts"] for c in json.loads(docker("inspect", *ids).stdout)} if ids else {}
    return next((m for m in runs.get(s) or [] if m["Type"] == "volume" and m["Destination"] == at), None)
${OWN}
wanted = {}
for (top, rel, kind), (of, by) in sorted(hidden.items()):
    where, lock = named(top, rel, kind, of)
    for s, t, at in started(by):
        i = image(s)
        if i and volume(where, i["Id"], *lock) not in none: wanted.setdefault(i["Id"], (i, {}))[1][volume(where, i["Id"], *lock)] = (at, kind)
for i, wants in wanted.values():
    places = {}
    for n, (at, kind) in wants.items():
        if n not in made or n not in here: places.setdefault(at, []).append((n, kind))
    while places:
        fill(i, {its[0][0]: (at, its[0][1]) for at, its in places.items()})
        places = {at: its[1:] for at, its in places.items() if its[1:]}
for (top, rel, kind), (of, by) in sorted(hidden.items()):
    where, lock = named(top, rel, kind, of)
    active = started(by)
    first, lacks = None, []
    for s, t, at in active:
        i = image(s)
        if not i: continue
        name = volume(where, i["Id"], *lock)
        if name in made and kind in SHARED:
            was = has(s, at)
            # What the author now mounts below it is no longer written there.
            wrote = own(was["Source"], [os.path.relpath(m["target"], at) for m in services[s]["volumes"] if os.path.normpath(m["target"]).startswith(at + "/")]) if was and was["Name"] != name else ""
            if wrote:
                print(f"{s} wrote {wrote} in {at}, so that folder stays as it is, without what this deploy built there. Mount a volume where it writes, such as uploads:{os.path.join(at, os.path.dirname(wrote) or 'uploads')}, copy or delete what it wrote, and run up again.")
                if was["Name"] not in here: continue
                name = was["Name"]
                made.add(name)
        if name in made: give(name, s, at); first = first or name
        # A program looks for its packages where it runs, and above.
        elif kind not in KINDS or (os.path.normpath(services[s].get("working_dir") or i["Config"].get("WorkingDir") or "/") + "/").startswith(os.path.dirname(at).rstrip("/") + "/"): lacks.append((s, at))
    if first is None and lacks and kind in INSTALLS:
        name = volume(where, *lock)
        if name not in made or name not in here:
            for s, t, at in active + ([b for b in by if b not in active] if kind == "vendor" else []):
                begin(name)
                user = (services[s].get("user") or ((image(s) or {}).get("Config") or {}).get("User") or "0").split(":")[0]
                ran = docker("compose", "--profile", "*", "run", "--rm", "--no-deps", "-T", "-u", "0", "-v", f"{name}:{at}", "-w", os.path.dirname(at), "--entrypoint", "sh", s, "-c", "{ " + INSTALLS[kind] + "; } && chown -R " + user + " " + kind)
                if ran.returncode == 0 and filled(here.get(name, "")):
                    made.add(name)
                    print(f"{s} mounts {os.path.relpath(top, srv)} over {t}, and your {kind} is never sent: installed it there from {os.path.basename(of[-1])}.")
                    break
                docker("volume", "rm", name)
                if ran.returncode == 97: continue
                if ran.returncode == 0: break
                print(f"{s} mounts {os.path.relpath(top, srv)} over {t}, and your {kind} is never sent. Installing it there failed:\n" + "".join(ran.stdout.splitlines(True)[-20:]))
                break
            else:
                if kind == "vendor": print(f"{lacks[0][0]} mounts {os.path.relpath(top, srv)} over its own files, your vendor folder is never sent, and no service here has Composer to install it. Copy Composer into its image: COPY --from=composer:2 /usr/bin/composer /usr/bin/composer")
        if name in made: first = name
    if first:
        for s, at in lacks: give(first, s, at)
if mounts:
    for (top, rel, kind) in hidden:
        d = os.path.join(top, rel, kind)
        for d in (os.path.dirname(d), d):
            if not os.path.exists(d): os.mkdir(d); os.chown(d, os.stat(top).st_uid, os.stat(top).st_gid)
    text = json.dumps({"services": {s: {"volumes": [{"type": "volume", "source": n, "target": at} for n, at in m]} for s, m in mounts.items()}, "volumes": {n: {"external": True, "name": n} for n in uses}}, indent=2)
    plain, was = read(file), os.lstat(file)
    open(file, "ab").write((OPEN + text + "\n").encode())
    if docker("compose", "config", "-q").returncode: open(file, "wb").write(plain)
    # The record says what up put: with these lines too it is up's own, unless it was not before.
    line = lambda s: "%d %d.%09d0 " % (s.st_size, s.st_mtime_ns // 10**9, s.st_mtime_ns % 10**9) + os.path.relpath(file, srv) + "\n"
    lines = read(record).decode(errors="surrogateescape")
    if line(was) in lines: open(record, "w", errors="surrogateescape").write(lines.replace(line(was), line(os.lstat(file))))
open(ready, "w").write("".join(n + "\n" for n in [*sorted(uses), *("- " + n for n in sorted(none))]))`;
/** Once the new version runs: what an earlier one had and no container uses. Docker keeps one in use, and the list (its argument) says what this one has.
 * A file that the app wrote in dist or build while it was replaced stays where it is. */
const LEFT = String.raw`import subprocess, sys
${OWN}
def asked(*a): return subprocess.run(["docker", "volume", *a], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True).stdout.split("\n")[:-1]
mine, use = ["ls", "-q", "--filter", "label=com.withruntime.up=packages"], open(sys.argv[1]).read().split()
shared, left = asked(*mine, "--filter", "label=com.withruntime.shared=1"), [n for n in asked(*mine, "--filter", "dangling=true") if n not in use]
kept = [n for n in left if n in shared and own(asked("inspect", "-f", "{{.Mountpoint}}", n)[0])]
for n in kept: print(f"Files your app wrote in an earlier build folder are kept in the volume {n}. To delete them, run this in the container: docker volume rm {n}")
if set(left) - set(kept): asked("rm", *(set(left) - set(kept)))`;
export const UNUSED = (srv: string): string => `python3 -I -c ${quoted(LEFT)} ${srv}.packages 2> /dev/null; true`;
