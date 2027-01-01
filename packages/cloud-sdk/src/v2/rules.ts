/** Run on the site's machine, where Python reads TOML, in the project's folder: `python3 -I -c "$RULES" FOLDER-TO-PUBLISH FOLDER-OF-THE-SITE [FUNCTIONS]`. Prints each it
 * cannot say. A rule that asks for a cookie, a country or a header is one; so is one that goes to a function of that cloud's. */
export const RULES = `import json, os, re, sys, tomllib
out, its, runs = sys.argv[1], [*dict.fromkeys([sys.argv[2] or ".", "."])], " ".join(sys.argv[3:])
MARK = "# From here, what this project's other files say of its addresses, written by up."
goes, heads, named = [], [], None
def no(what, why): print(f"{named}: {json.dumps(what)[:200]} was not applied: {why}.", flush=True)
def file(name, reads):
    global named
    at = next((f"{d}/{name}" for d in its if os.path.isfile(f"{d}/{name}")), None)
    if not at: return None, None
    named = name
    try:
        with open(at, encoding="utf-8-sig") as f: said = reads(f.read())
        return (said if isinstance(said, dict) else {}), os.path.dirname(at)
    except (ValueError, OSError) as e: print(f"{name} is not read: {e}", flush=True)
    return None, None
word = lambda s: re.sub(r"\\s", "%20", str(s).strip())
def held(top, ends):
    for d, ds, fs in os.walk(top):
        ds[:] = [x for x in ds if x != "node_modules"]
        yield from (os.path.join(d, f) for f in fs if re.search(ends, f))
rules = lambda x: [r for r in x if isinstance(r, dict)] if isinstance(x, list) else []
v, at = file("vercel.json", json.loads)
if v is not None:
    def host(r):
        """The address a rule's one condition on its host puts before its path; None where it asks for more."""
        asks = [*rules(r.get("has")), *rules(r.get("missing"))]
        if not asks: return ""
        its = asks[0]
        if len(asks) == 1 and not r.get("missing") and its.get("type") == "host" and re.fullmatch(r"[\\w-]+(\\.[\\w-]+)+", str(its.get("value"))): return f"https://{its['value']}"
        return None
    to = lambda s: re.sub(r"\\$(\\d)", r":_\\1", re.sub(r":(\\w+)(?:[*+]|\\?(?=/|$))", r":\\1", word(s)))
    for r in rules(v.get("redirects")):
        code = r.get("statusCode") or (307 if r.get("permanent") is False else 308)
        if host(r) is None: no(r.get("source"), "it depends on a header, a cookie or a query string")
        else: goes.append(f"{host(r)}{word(r.get('source'))} {to(r.get('destination'))} {code}!")
    for r in rules(v.get("rewrites")):
        d = r.get("destination")
        if isinstance(d, str) and "vercel" in runs and re.match(r"/api/", d) and os.path.isfile(f"{at}{d.split('?')[0]}"): d = re.sub(r"\\.\\w+(?=\\?|$)", "", d, count=1)
        if not isinstance(d, str) or (re.match(r"/api(/|$)", d) and os.path.isdir(f"{at}/api") and "vercel" not in runs): no(r.get("source"), "it points to a Vercel function or service, and a static site can't run one")
        elif host(r) is None: no(r.get("source"), "it depends on a header, a cookie or a query string")
        else: goes.append(f"{host(r)}{word(r.get('source'))} {to(d)} 200")
    if v.get("cleanUrls") is True: goes += ["/index.html / 308!", "/(.*)/index.html /:_1 308!", "/(.*).html /:_1 308!"]
    for r in rules(v.get("headers")):
        if host(r) is None: no(r.get("source"), "it depends on a header, a cookie or a query string")
        else: heads.append((f"{host(r)}{word(r.get('source'))}", [(h.get("key"), h.get("value")) for h in rules(r.get("headers"))]))
    if rules(v.get("routes")): no("routes", "write them as redirects, rewrites and headers")
n, at = file("netlify.toml", tomllib.loads)
if n is not None:
    for r in rules(n.get("redirects")):
        d, asked = str(r.get("to", "")), {**(r.get("query") if isinstance(r.get("query"), dict) else {}), **(r.get("params") if isinstance(r.get("params"), dict) else {})}
        if d.startswith("/.netlify/") and "netlify" not in runs: no(r.get("from"), "it points to a Netlify function, and a static site can't run one"); continue
        if r.get("headers") or r.get("signed"): no(r.get("from"), "it is signed, or sends its own headers to the destination"); continue
        asks = [f"{k}={','.join(map(str, x)) if isinstance(x, list) else x}" for k, x in (r.get("conditions") if isinstance(r.get("conditions"), dict) else {}).items()]
        goes.append(" ".join([word(r.get("from")), *(f"{k}={word(x)}" for k, x in asked.items()), word(d), f"{r.get('status', 301)}{'!' if r.get('force') is True else ''}", *map(word, asks)]))
    for r in rules(n.get("headers")):
        heads.append((word(r.get("for")), [(k, x) for k, xs in (r.get("values") if isinstance(r.get("values"), dict) else {}).items() for x in (xs if isinstance(xs, list) else [xs])]))
    edge = (n.get("build") if isinstance(n.get("build"), dict) else {}).get("edge_functions") or "netlify/edge-functions"
    for f in sorted(held(f"{at}/{edge}", r"\\.[cm]?[jt]sx?$")): print(f"{os.path.relpath(f)} is not run: it is an edge function. Move what it does to a function, or to a redirect or a header.", flush=True)
    for f in sorted(held(out, r"\\.html$")):
        with open(f, "rb") as page: has = re.search(rb"<form\\b[^>]*\\s(?:data-)?netlify(?=[\\s=>])", page.read())
        if has: print(f"{os.path.relpath(f, out)} has a Netlify form, and nothing receives what it sends: send it to a function of your own.", flush=True); break
# A redirect of Cloudflare's comes before a file of the same address, and is a 302 unless it says.
first = not os.path.isfile("netlify.toml") and any(os.path.isfile(f"{d}/{x}") for d in its for x in ("wrangler.toml", "wrangler.json", "wrangler.jsonc", "cloudflare.config.ts", "cloudflare.config.js", "cloudflare.config.mjs"))
def cloudflares(line):
    if not first or not line.strip() or line.lstrip().startswith("#"): return line
    m = re.fullmatch(r"\\s*(\\S+\\s+\\S+)(?:\\s+(30[12378]))?\\s*", line)
    return f"{m[1]} {m[2] or 302}!" if m else line
def write(name, more, line=lambda x: x):
    path = f"{out}/{name}"
    try:
        with open(path, encoding="utf-8", errors="surrogateescape") as f: was = f.read()
    except OSError: was = ""
    own, new = was.split(MARK)[0], "\\n".join(more)
    now = "\\n".join(map(line, own.split("\\n"))) + (("" if not own or own.endswith("\\n") else "\\n") + MARK + "\\n" + new + "\\n" if more else "")
    if now == was: return
    if os.path.lexists(path): os.unlink(path)
    if now.strip():
        with open(path, "w", encoding="utf-8", errors="surrogateescape") as f: f.write(now)
write("_redirects", goes, cloudflares)
write("_headers", [x for path, its in heads for x in [path, *(f"  {k}: {' '.join(str(v).split())}" for k, v in its)]])
`;

/** The same rules told to its server before its pages are there, so none that they keep closed is open for a moment. */
export const TOLD = `for f in _redirects _headers; do if [ -f "$d/$f" ]; then cp --remove-destination "$d/$f" "/site/$f"; else rm -f "/site/$f"; fi; done; if [ -x /usr/local/bin/runtime-site-rules ]; then sudo -n /usr/local/bin/runtime-site-rules || true; elif [ -e /site/_redirects ] || [ -e /site/_headers ]; then echo "Its redirects and headers are not applied, because this site was created before sites supported them. A new one does: npx withruntime up --name NEW-NAME"; fi`;

export const BESIDES = (kinds: string[]) => kinds.filter((k) => !k.startsWith("scheduled=")).map((k) => (k === "vercel" ? "api" : k.slice("netlify=".length)));
/** The functions of the project here (`$1`...) begun beside its pages, before anything of the new version is shown; and the pages with none of what makes them. One that
 * is its functions alone (`bare`) is not online where they do not run. */
export const BESIDE = (at: string, kinds: string[], url: string, bare = false) => {
  const folders = BESIDES(kinds), said = kinds.map((k) => `'${k}'`).join(" ");
  return `if [ -x /usr/local/bin/runtime-site-functions ]; then SITE_URL=${url} runtime-site-functions release ${at} ${said} || exit 1; else echo "Its functions (${folders.join(", ")}) do not run, because this site was created before sites supported them. A new one does: npx withruntime up --name NEW-NAME";${bare ? " exit 1;" : ""} fi`;
};
/** What visitors are shown, with none of the `keys` of the project's own files: its published folder may be the very folder they lie in, or hold one of them. Hidden files and what
 * runs `beside` the pages stay out of a project's whole folder too. */
export const SHOWN = (keys: string[], beside: string[], always: boolean) =>
  `k=$(realpath "$d"); held=(); for f in ${keys.join(" ")}; do p=$(realpath -ms -- "$f"); case "$p" in "$k"/*) held+=("--exclude=./\${p#"$k"/}");; esac; done; if ${always ? "true" : `[ "$d" = . ] || [ \${#held[@]} != 0 ]`}; then t=$(mktemp -d); chmod 755 "$t"; tar -C "$k" --anchored --no-wildcards "\${held[@]}" ${beside.map((f) => `--exclude='./${f}'`).join(" ")} -cf - . | tar -xf - -C "$t"; [ "$d" != . ] || find "$t" -mindepth 1 -name '.*' ! -name .well-known -prune -exec rm -rf {} +; d=$t; fi`;
/** A project that has functions no more has none that run; and once the new pages are there, no release of them but its own. */
export const ALONE = "rm -f /functions/current 2> /dev/null", RETIRED = "if [ -d /functions ] && [ -x /usr/local/bin/runtime-site-functions ]; then runtime-site-functions retire; fi";

/** Whether a file's name says what is in it: a build gives the next version of that file another. */
const NAMED = `LC_ALL=C; named() { [[ $1 =~ \\.(js|mjs|css|wasm)$ ]] && { [[ $1 =~ ^(\\./)?(.*/)?(_nuxt|_app/immutable|_next/static)/ ]] || { [[ $1 =~ [-.]([A-Za-z0-9_-]{8}|[A-Za-z0-9]{8,})(\\.chunk)?\\.[a-z]+$ ]] && [[ \${BASH_REMATCH[1]} =~ [A-Z0-9] ]]; }; }; }`;
/** The files in `$to` that the version in `$d` (a whole path) has no more go. One named so is still asked for by every page open before this deploy: it stays for 7
 * days from here, when it was replaced, and its sticky bit says that those days run. A file put there anew has none. However many are held, the same few programs run. */
export const LEFT = `${NAMED}; cd "$to" || exit 1; find . -type f -perm -1000 -mmin +10080 -delete; keep=() drop=(); while IFS= read -r -d '' f; do [ -e "$d/$f" ] || if named "$f"; then keep+=("$f"); else drop+=("$f"); fi; done < <(find . -type f ! -perm -1000 -print0); [ \${#keep[@]} = 0 ] || { printf '%s\\0' "\${keep[@]}" | xargs -0 touch -- && printf '%s\\0' "\${keep[@]}" | xargs -0 chmod +t --; }; [ \${#drop[@]} = 0 ] || printf '%s\\0' "\${drop[@]}" | xargs -0 rm -f --`;
/** The same for pages whose own folder is replaced whole: `$to` holds only the files named so, this version's among them. */
export const KEPT = `${NAMED}; mkdir -p "$to" && cd "$d" && its=() && while IFS= read -r -d '' f; do ! named "$f" || its+=("$f"); done < <(find . -type f -print0) && { [ \${#its[@]} = 0 ] || printf '%s\\0' "\${its[@]}" | xargs -0 cp -a --remove-destination --parents -t "$to" --; } && ${LEFT}`;
