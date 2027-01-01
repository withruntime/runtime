/**
 * The packages that a mount of the project hides: a Compose file that puts the folder over the one its image was built in (`.:/app`) runs on its author's
 * computer, whose folder has node_modules or vendor, and ends here at its first import, since those are never sent. Each such folder gets a volume, filled
 * from the image as Docker fills one, else once by the project's own lock file in a service that has the tool. The Compose file as it lies on the
 * machine, never the author's, says so below its own text, so that a boot finds it too. A volume is named by what it was made of: an unchanged deploy
 * installs nothing, a changed one never runs on the last one's packages, as it would on a volume without a name.
 *
 * Run in the stack's folder once its images are built, with `docker compose config` of every profile on its input and the folder's record ({@link PUT}) and path as arguments.
 */
export const PACKAGES = String.raw`import hashlib, json, os, re, subprocess, sys
record, srv, OPEN = sys.argv[1], sys.argv[2], "\n---\n# Put here by up: the packages that a mount of this folder hides.\n"
KINDS = {"node_modules": ("package.json", ("package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb")), "vendor": ("composer.json", ("composer.lock",)), ".venv": ("pyproject.toml", ("uv.lock", "poetry.lock"))}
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
        ds[:] = [] if d[len(top):].count("/") > 2 else sorted(x for x in ds if x not in KINDS and not x.startswith("."))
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
for s, x in services.items():
    for v in x.get("volumes") or []:
        top = v.get("source") or ""
        if v.get("type") != "bind" or not (top + "/").startswith(cwd + "/") and not (top + "/").startswith(srv + "/") or not os.path.isdir(top) or os.path.realpath(top) != top: continue
        for rel, kind, of in projects(top):
            at = os.path.normpath(os.path.join(v["target"], rel, kind))
            # A volume or a folder its author named there is theirs; one without a name holds what the first deploy put there.
            if not any(m.get("source") and os.path.normpath(m["target"]) == at for m in x["volumes"]): hidden.setdefault((top, rel, kind), (of, []))[1].append((s, v["target"], at))
if not hidden:
    if os.path.exists(ready): open(ready, "w").close()
    sys.exit()
made = set(read(ready).decode().split())
mounts, uses = {}, {}
def volume(*of):
    return "up-packages-" + hashlib.sha256("\0".join([srv, *of]).encode()).hexdigest()[:24]
def data(name): return (asked(name) or {}).get("Mountpoint") or ""
def begin(name):
    docker("volume", "rm", name)
    docker("volume", "create", "--label", "com.withruntime.up=packages", name)
def give(name, s, at): mounts.setdefault(s, []).append((name, at)); uses[name] = 1
for (top, rel, kind), (of, by) in sorted(hidden.items()):
    where, lock = os.path.normpath(os.path.join(os.path.relpath(top, srv), rel, kind)), [hashlib.sha256(read(f)).hexdigest() for f in of]
    active = [(s, t, at) for s, t, at in by if not services[s].get("profiles")]
    first, lacks = None, []
    for s, t, at in active:
        i = image(s)
        if not i: continue
        name = volume(where, i["Id"], *lock)
        if name not in made or not data(name):
            begin(name)
            c = docker("create", "-v", f"{name}:{at}", "--entrypoint", "true", i["Id"]).stdout.strip()
            docker("rm", c)
            if not filled(data(name)): docker("volume", "rm", name)
            else: made.add(name)
        if name in made: give(name, s, at); first = first or name
        # A program looks for its packages where it runs, and above.
        elif (os.path.normpath(services[s].get("working_dir") or i["Config"].get("WorkingDir") or "/") + "/").startswith(os.path.dirname(at).rstrip("/") + "/"): lacks.append((s, at))
    if first is None and lacks and kind in INSTALLS:
        name = volume(where, *lock)
        if name not in made or not data(name):
            for s, t, at in active + ([b for b in by if b not in active] if kind == "vendor" else []):
                begin(name)
                user = (services[s].get("user") or ((image(s) or {}).get("Config") or {}).get("User") or "0").split(":")[0]
                ran = docker("compose", "--profile", "*", "run", "--rm", "--no-deps", "-T", "-u", "0", "-v", f"{name}:{at}", "-w", os.path.dirname(at), "--entrypoint", "sh", s, "-c", "{ " + INSTALLS[kind] + "; } && chown -R " + user + " " + kind)
                if ran.returncode == 0 and filled(data(name)):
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
        if not os.path.exists(d): os.mkdir(d); os.chown(d, os.stat(top).st_uid, os.stat(top).st_gid)
    text = json.dumps({"services": {s: {"volumes": [{"type": "volume", "source": n, "target": at} for n, at in m]} for s, m in mounts.items()}, "volumes": {n: {"external": True, "name": n} for n in uses}}, indent=2)
    plain, was = read(file), os.lstat(file)
    open(file, "ab").write((OPEN + text + "\n").encode())
    if docker("compose", "config", "-q").returncode: open(file, "wb").write(plain)
    # The record says what up put: with these lines too it is up's own, unless it was not before.
    line = lambda s: "%d %d.%09d0 " % (s.st_size, s.st_mtime_ns // 10**9, s.st_mtime_ns % 10**9) + os.path.relpath(file, srv) + "\n"
    lines = read(record).decode(errors="surrogateescape")
    if line(was) in lines: open(record, "w", errors="surrogateescape").write(lines.replace(line(was), line(os.lstat(file))))
open(ready, "w").write("\n".join(sorted(uses)) + "\n")`;
/** Once the new version runs: what an earlier one had and no container uses. Docker keeps one in use, and the list says what this one has. */
export const UNUSED = (srv: string): string => `docker volume ls -q --filter label=com.withruntime.up=packages | grep -vxFf ${srv}.packages 2> /dev/null | xargs -r docker volume rm > /dev/null 2>&1; true`;
