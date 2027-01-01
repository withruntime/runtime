import { kept } from "./images.js";
import { ASIDE, FALLS, exampleOf, needsOf, DOTENVS } from "./needs.js";
import { storesFor } from "./stores.js";
import { APART, BACK, BUILT, FRONT, beginsOf, heldOf, movedTo, nodeImage, programOf, projectOf, readsAbove, storedOf, type Project, type Way } from "./project.js";
import { KEPT } from "./rules.js";
import { STORE } from "./stores.js";

/** What serves the parts of a project at one address, each path by the part it is of: pages' files, and the programs behind them ([`Front`]). Beside it stand
 * its plan (`.json`) and the pages it was given (in a folder of its name). Told words, it makes that plan of the pages a build just wrote: which calls go to
 * the program behind them, and how each is changed on its way, is asked of the pages' own dev server's settings, by Vite itself, or of what Next.js's build
 * says it answers. The program's address on its author's computer, written in the pages, is the one they were asked at. The program is asked as there: by
 * the name `localhost`, and from the address of the author's own page where the page is its own; what another's page asks says so still. */
export const PAGE = String.raw`import { execSync, spawn } from "node:child_process";
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { createRequire } from "node:module";
import { connect } from "node:net";
import { basename, dirname, join, posix, resolve } from "node:path";
import { Transform, pipeline } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";
import { constants, createGzip } from "node:zlib";

// Beside this file: its plan, and the pages a build wrote where that folder was not known before.
const self = fileURLToPath(import.meta.url), here = dirname(self), out = self.replace(/\.mjs$/, ""), plan = existsSync(out + ".json") ? JSON.parse(readFileSync(out + ".json", "utf8")) : {};

/** Asked in the pages' folder once they are built: "BACK[:AT] PORT DIR..." of pages that are files, "BACK PORT FRONT" of Next.js's own server at FRONT. */
async function planned([told, port, ...rest]) {
  const sh = (c) => execSync(c, { shell: "/bin/bash", encoding: "utf8" }).trim(), [back, at = back] = told.split(":"), behind = { to: Number(at), home: true };
  const names = (where) => Boolean(sh("grep -rlE '(localhost|127\\.0\\.0\\.1):" + back + "' " + where + " --include='*.js' --include='*.mjs' --include='*.html' --include='*.json' 2> /dev/null | head -1 || true")) && Number(back);
  let dev = 3000, parts;
  sh("rm -rf '" + out + "' && mkdir -p '" + out + "'");
  if (/^\d+$/.test(rest[0])) {
    // Its own: its routes, what it sends on, its public files and the calls of its own router. Any other call is the back end's, as that one's own address was.
    const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), r = read(".next/routes-manifest.json"), its = [...(r.staticRoutes ?? []), ...(r.dynamicRoutes ?? [])], plain = (s) => s.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
    const handlers = [...Object.entries(read(".next/app-path-routes-manifest.json")).filter(([k]) => k.endsWith("/route")).map(([, to]) => to), ...Object.keys(read(".next/server/pages-manifest.json")).filter((k) => /^\/api(\/|$)/.test(k))];
    const own = [...handlers.map((p) => its.find((x) => x.page === p)?.regex ?? "^" + p.split("/").map((s) => (/^\[\[?\.\.\./.test(s) ? ".*" : s.startsWith("[") ? "[^/]+" : plain(s))).join("/") + "/?$"), ...(Array.isArray(r.rewrites) ? r.rewrites : Object.values(r.rewrites ?? {}).flat()).map((x) => x.regex).filter(Boolean)];
    const front = { to: Number(rest[0]), swap: names(".next/static .next/server") };
    sh("if [ -d public ]; then cp -a public/. '" + out + "/'; fi; if [ -d .next/static ]; then mkdir -p '" + out + "/_next' && cp -a .next/static '" + out + "/_next/'; fi");
    parts = [{ on: ["/_next/static/"], dir: basename(out) + "/_next/static", exact: true, bare: true, swap: front.swap, forever: true, other: front }, { on: ["/_next/", ...new Set(own)], ...front }, { on: ["/"], dir: basename(out), exact: true, visit: front, pages: (r.staticRoutes ?? []).filter((x) => !handlers.includes(x.page)).map((x) => x.regex), other: behind }];
  } else {
    const top = here === "/" ? "/app" : here, at = sh("for d in " + rest.join(" ") + "; do [ ! -f $d/index.html ] || { echo $d; exit; }; done; find " + top + " -name node_modules -prune -o -name index.html -newer '" + out + ".began' -printf '%d %h\\n' | sort -n | head -1 | cut -d' ' -f2-");
    if (!at) { console.error("The build wrote no index.html (looked in " + rest.join(" ") + ")."); process.exit(1); }
    sh("cp -a '" + at + "'/. '" + out + "/'");
    // One built for a folder of its program's address asks its files there: they are there too.
    const base = /(?:src|href)=["']?(\/[^"'<> ?#]+)\/[^/"'<> ?#]+\.(?:m?js|css)\b/.exec(readFileSync(out + "/index.html", "utf8"))?.[1]?.split("/").slice(1) ?? [];
    for (let n = 1; n <= base.length && !existsSync(out + "/" + base.join("/")); n++) if (existsSync(out + "/" + base.slice(n).join("/"))) { const to = out + "/" + base.slice(0, n).join("/"); sh("mkdir -p '" + to + "' && cp -a '" + at + "'/. '" + to + "/'"); break; }
    let proxy = {};
    dev = existsSync("angular.json") ? 4200 : 3000;
    try {
      const vite = await import(pathToFileURL(createRequire(process.cwd() + "/x.js").resolve("vite")).href), its = await (vite.resolveConfig ?? vite.default.resolveConfig)({ logLevel: "silent" }, "serve", "development");
      [proxy, dev] = [its.server.proxy ?? {}, its.server.port ?? 5173];
    } catch (e) { if (["ts", "js", "mjs"].some((k) => existsSync("vite.config." + k))) console.error("Its Vite settings were not read: " + e); }
    for (const f of ["proxy.conf.json", "src/proxy.conf.json"]) if (existsSync(f)) proxy = JSON.parse(readFileSync(f, "utf8"));
    const its = Object.entries(proxy).flatMap(([on, o]) => {
      const { target, rewrite, pathRewrite } = typeof o === "string" ? { target: o } : o;
      let to; try { to = new URL(String(target?.href ?? target)); } catch { return []; }
      // Another company's server is asked with what its author's computer holds, a key among it: never sent on for whoever asks.
      if (!/^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(to.hostname)) return console.error("Its dev server sends " + on + " to " + to.host + ", which is not part of this project: not forwarded here."), [];
      return [{ on: on.replace(/\/\*+$/, ""), port: to.port || "80", rewrite: rewrite ?? (pathRewrite && ((p) => Object.entries(pathRewrite).reduce((x, [a, b]) => x.replace(new RegExp(a), b), p))) }];
    });
    // Those of another program of its author's own are none of this one's.
    const mine = its.some((p) => p.port === back) ? its.filter((p) => p.port === back) : its;
    parts = [...mine.map(({ on, rewrite }) => {
      const top = on.replace(/\/$/, ""), is = rewrite && !on.startsWith("^") ? rewrite(top + "/its-path") : top + "/its-path", known = is.endsWith("/its-path");
      if (!known) console.error("What its dev server makes of " + on + " is not supported here: forwarded unchanged.");
      return { on: [on], ...behind, ...(known && is !== top + "/its-path" && { from: top, as: is.slice(0, -"/its-path".length) }) };
    }), { on: ["/"], dir: basename(out), swap: names("'" + out + "'"), other: behind }];
  }
  writeFileSync(out + ".json", JSON.stringify({ ...plan, port: Number(port), dev, parts }));
}

const HOP = new Set(["connection", "keep-alive", "proxy-connection", "te", "trailer", "upgrade", "expect", "http2-settings"]), TEXT = /^(text\/(html|css|javascript|x-component)|application\/(javascript|json))\b/, ZIPS = /^(text\/(?!event-stream)|application\/(javascript|json|xml|manifest\+json|wasm)|image\/svg)/;
const TYPES = Object.fromEntries("html htm:text/html|css:text/css|js mjs cjs:text/javascript|json map:application/json|webmanifest:application/manifest+json|txt:text/plain|md:text/markdown|xml:application/xml|csv:text/csv|svg:image/svg+xml|png:image/png|jpg jpeg:image/jpeg|gif:image/gif|webp:image/webp|avif:image/avif|ico:image/x-icon|woff:font/woff|woff2:font/woff2|ttf:font/ttf|otf:font/otf|mp4:video/mp4|webm:video/webm|mov:video/quicktime|mp3:audio/mpeg|ogg:audio/ogg|wav:audio/wav|m4a:audio/mp4|pdf:application/pdf|wasm:application/wasm|zip:application/zip|gz:application/gzip|glb:model/gltf-binary".split("|").flatMap((s) => { const [k, v] = s.split(":"); return k.split(" ").map((x) => [x, /^text|json$|javascript|xml$/.test(v) ? v + "; charset=utf-8" : v]); }));
const at = {}, hostOf = (port) => at[port] ?? "127.0.0.1", one = (v) => (v.length > 1 ? v : v[0]);
const askerOf = ({ remoteAddress: at, remotePort: port }, told) => (/^(::ffff:)?(100\.(11[2-9]|12[0-7])\.)/.test(at) || (/^(::ffff:)?(127\.0\.0\.1|10\.250\.\d+\.1)$/.test(at) && port >= 49152 && port < 53248) ? at : told ?? at);
const whose = (req) => ({ host: req.headers.host ?? "localhost", proto: String(req.headers["x-forwarded-proto"] ?? "http").split(",")[0].trim() });

/** The part that answers a path: the longest that begins it, before the one for all; else the first whose pattern has it. */
function partOf(path) {
  let best, long = 0;
  for (const p of plan.parts) for (const on of p.on) {
    const n = on[0] === "=" ? (path === on.slice(1) ? on.length : 0) : on[0] !== "^" && path.startsWith(on) ? on.length : 0;
    if (n > long) [best, long] = [{ ...p, off: on.replace(/^=/, "").replace(/\/$/, "").length }, n];
  }
  return long > 1 ? best : plan.parts.find((p) => p.on.some((on) => on[0] === "^" && new RegExp(on).test(path))) ?? best;
}

/** Where the files of pages open before the last deploy are, for those of the folder dir. */
const oldOf = (dir) => join(out + "-old", dir);

/** Who answers: a program, to, or a file. A visit is a page's: any other call that is no file of it goes behind. */
function answerOf(req, path, upgrade) {
  const part = partOf(path);
  if (!part) return { status: 404 };
  if (part.to) return part;
  const get = /^(GET|HEAD)$/.test(req.method) && !upgrade, { "sec-fetch-mode": mode, accept = "" } = req.headers;
  let its;
  try { its = posix.normalize("/" + decodeURIComponent(path).slice(part.off)); } catch { return { status: 400 }; }
  const is = (f, dir = resolve(here, part.dir)) => { try { const s = statSync(join(dir, f), { throwIfNoEntry: false }); return s?.isFile() && { file: join(dir, f), stat: s, swap: part.swap, forever: part.forever }; } catch { return undefined; } };
  // What a build left there for its author alone.
  if (/\/\.(?!well-known(\/|$))|\0/.test(its)) return { status: 404 };
  const file = get && (part.exact ? is(its) : is(its) || is(its + ".html") || is(its + "/index.html")) || (get && is(its, oldOf(part.dir)));
  if (file) return file;
  const visit = part.visit ? mode === "navigate" || ["rsc", "next-action", "next-router-prefetch", "next-router-state-tree"].some((h) => req.headers[h]) || /[?&]_rsc=/.test(req.url) || (get && !mode && (/text\/html/.test(accept) || part.pages?.some((r) => new RegExp(r).test(path)))) : get && (!mode || mode === "navigate") && /text\/html/.test(accept);
  if (visit && part.visit) return part.visit;
  if ((visit || (get && !part.other && !/\.\w+$/.test(its))) && !part.bare) return is("/index.html") || { status: 404 };
  return part.other ?? { status: get ? 404 : 405 };
}

/** What a page built on its author's computer calls its program by, as the address it is asked at here. What may begin one more is held for the next piece. */
function swapped(port, { host, proto }) {
  const all = ["localhost", "127.0.0.1"].flatMap((h) => [["http://" + h + ":" + port, proto + "://" + host], ["ws://" + h + ":" + port, (proto === "https" ? "wss" : "ws") + "://" + host]]);
  let held = "";
  return new Transform({
    transform(piece, _, done) {
      let text = held + piece.toString("latin1"), keep = 0;
      for (const [a, b] of all) text = text.replaceAll(a, b);
      for (const [a] of all) for (let n = Math.min(a.length - 1, text.length); n > keep; n--) if (text.endsWith(a.slice(0, n))) keep = n;
      held = keep ? text.slice(-keep) : "";
      done(null, Buffer.from(keep ? text.slice(0, -keep) : text, "latin1"));
    },
    flush(done) { done(null, Buffer.from(held, "latin1")); },
  });
}

function send(req, res, status, head, body, swap) {
  const through = [], type = String(head["content-type"] ?? ""), bare = !body || req.method === "HEAD" || status === 204 || status === 304, changed = () => { delete head["content-length"]; delete head["accept-ranges"]; if (head.etag && !String(head.etag).startsWith("W/")) head.etag = "W/" + head.etag; };
  if (swap && TEXT.test(type) && !head["content-encoding"] && !bare) through.push(swapped(swap, whose(req))), changed(), delete head["last-modified"];
  if (ZIPS.test(type) && !head["content-encoding"] && status !== 206 && !(Number(head["content-length"]) < 256) && !/no-transform/.test(head["cache-control"] ?? "")) {
    head.vary = [head.vary ?? [], "Accept-Encoding"].flat().join(", ");
    if (!bare && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) through.push(createGzip({ level: 4, ...(body.path === undefined && { flush: constants.Z_SYNC_FLUSH }) })), changed(), (head["content-encoding"] = "gzip");
  }
  res.writeHead(status, head);
  if (bare) return body?.destroy(), res.end();
  res.flushHeaders();
  pipeline(body, ...through, res, () => {});
}

function hand(req, res, { file, stat, swap: its, forever }) {
  const type = TYPES[/\.(\w+)$/.exec(file)?.[1].toLowerCase()] ?? "application/octet-stream", swap = TEXT.test(type) && its;
  const tag = '"' + Math.floor(stat.mtimeMs / 1000).toString(16) + "-" + stat.size.toString(16) + '"', since = Date.parse(req.headers["if-modified-since"] ?? ""), same = req.headers["if-none-match"];
  const head = { "content-type": type, etag: tag, "last-modified": stat.mtime.toUTCString(), "accept-ranges": "bytes", ...(forever && { "cache-control": "public, max-age=31536000, immutable" }) };
  if ((same ? same.split(",").some((t) => t.trim().replace(/^W\//, "") === tag || t.trim() === "*") : !swap && since >= Math.floor(stat.mtimeMs / 1000) * 1000)) return send(req, res, 304, { etag: tag, "last-modified": head["last-modified"] });
  const [, a, b] = (!swap && (!req.headers["if-range"] || req.headers["if-range"] === tag || req.headers["if-range"] === head["last-modified"]) && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "")) || [];
  let [from, to] = [0, stat.size - 1], status = 200;
  if (a || b) {
    [from, to] = a ? [Number(a), Math.min(b ? Number(b) : to, to)] : [Math.max(0, stat.size - Number(b)), to];
    if (from > to || (!a && !Number(b))) return send(req, res, 416, { "content-range": "bytes */" + stat.size });
    (status = 206), (head["content-range"] = "bytes " + from + "-" + to + "/" + stat.size);
  }
  head["content-length"] = String(stat.size && to - from + 1);
  send(req, res, status, head, stat.size && req.method !== "HEAD" ? createReadStream(file, { start: from, end: to, highWaterMark: 1 << 18 }) : undefined, swap);
}

/** What a program is told: as its author's own computer would ask it where it is home, else as the visitor does. */
function toldOf(req, it, path) {
  const h = {}, { host, proto } = whose(req);
  for (const [k, v] of Object.entries(req.headersDistinct)) if (!HOP.has(k)) h[k] = k === "cookie" ? v.join("; ") : one(v);
  Object.assign(h, { host, "x-forwarded-host": host, "x-forwarded-proto": proto, "x-forwarded-for": askerOf(req.socket, h["x-forwarded-for"]) ?? "" });
  if (it.home) h.host = "localhost:" + it.to, h.origin?.replace(/^https?:\/\//, "") === host && (h.origin = "http://localhost:" + (plan.dev ?? 3000));
  if (it.swap) delete h["accept-encoding"];
  const query = req.url.slice(path.length);
  return { host: hostOf(it.to), port: it.to, method: req.method, path: it.from !== undefined ? (it.as + "/" + path.slice(it.from.length).replace(/^\/+/, "") + query) : req.url, headers: h, agent: false };
}
function heardOf(req, it, ans) {
  const head = {}, { host, proto } = whose(req);
  for (const [k, v] of Object.entries(ans.headersDistinct)) if (!HOP.has(k) && k !== "transfer-encoding") head[k] = one(v);
  if (it.home) {
    if (head.location) for (const p of [it.to, plan.dev ?? 3000]) head.location = String(head.location).replace(new RegExp("^https?://localhost:" + p + "(?=/|$)"), proto + "://" + host);
    if (head["set-cookie"]) head["set-cookie"] = [head["set-cookie"]].flat().map((c) => c.replace(/(;\s*domain=)\.?localhost(?=\s*(;|$))/i, "$1" + host.replace(/:\d+$/, "")));
  }
  return head;
}

function serve() {
  const pathOf = (req) => req.url.replace(/^https?:\/\/[^/?]*/, "").split("?")[0] || "/";
  const server = createServer({ maxHeaderSize: 1 << 16, requestTimeout: 0, keepAliveTimeout: 75_000, noDelay: true }, (req, res) => {
    const path = pathOf(req), it = answerOf(req, path);
    if (it.file) return hand(req, res, it);
    if (!it.to) return send(req, res, it.status, { "content-type": "text/plain; charset=utf-8" }, undefined);
    const up = request(toldOf(req, it, path), (ans) => send(req, res, ans.statusCode, heardOf(req, it, ans), ans, it.swap));
    up.on("error", (e) => (res.headersSent || res.destroyed ? res.destroy() : (console.error("No answer for " + path + " at port " + it.to + ": " + e.message), send(req, res, 502, { "content-type": "text/plain; charset=utf-8" }, undefined))));
    res.on("close", () => up.destroy());
    req.pipe(up);
  });
  server.on("upgrade", (req, socket, first) => {
    const path = pathOf(req), it = answerOf(req, path, true), line = (status, head) => socket.write("HTTP/1.1 " + status + "\r\n" + Object.entries(head).flatMap(([k, v]) => [v].flat().map((x) => k + ": " + x + "\r\n")).join("") + "\r\n");
    socket.on("error", () => socket.destroy());
    if (!it.to) return line("404 Not Found", { connection: "close", "content-length": 0 }), socket.end();
    const told = toldOf(req, it, path), up = request({ ...told, headers: { ...told.headers, connection: "Upgrade", upgrade: req.headers.upgrade } });
    up.on("upgrade", (ans, its, more) => {
      line("101 Switching Protocols", { ...heardOf(req, it, ans), connection: "Upgrade", upgrade: ans.headers.upgrade ?? "websocket" });
      for (const [a, b] of [[its, socket], [socket, its]]) a.setTimeout(0), a.setNoDelay(true), a.on("error", () => b.destroy()), a.on("close", () => b.destroy());
      if (more.length) socket.write(more);
      if (first.length) its.write(first);
      its.pipe(socket), socket.pipe(its);
    });
    up.on("response", (ans) => { const { "content-length": _, ...head } = heardOf(req, it, ans); line(ans.statusCode + " " + ans.statusMessage, { ...head, connection: "close" }), ans.pipe(socket); });
    up.on("error", () => (line("502 Bad Gateway", { connection: "close", "content-length": 0 }), socket.end()));
    socket.on("close", () => up.destroy());
    up.end();
  });
  if (!plan.run) process.on("SIGTERM", () => (server.close(() => process.exit(0)), setTimeout(() => process.exit(0), 3000)));
  server.listen(Number(process.env.PORT || plan.port), "0.0.0.0");
}

/** The programs of the plan, each begun as it says at a port of its own. One that ends takes the others with it: what runs this begins all of it again. */
async function begun() {
  const all = plan.run.map(({ run, at: its, env, port }) => {
    const child = spawn("bash", ["-c", run], { cwd: resolve(here, its), env: { ...env, ...process.env, PORT: String(port) }, stdio: "inherit", detached: true });
    return child.on("exit", (code, signal) => (console.error((its || "Its program") + " ended (" + (signal ?? code) + ")."), end(code || 1)));
  });
  const end = (code) => { for (const c of all) try { process.kill(-c.pid, "SIGTERM"); } catch {} process.exit(code); };
  for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => end(0));
  // A visitor is let in once each of them listens.
  await Promise.all(plan.run.map(async ({ port }) => {
    for (;;) for (const host of ["127.0.0.1", "::1"]) {
      if (await new Promise((ok) => { const s = connect(port, host, () => (s.destroy(), ok(true))); s.on("error", () => ok(false)); })) return (at[port] = host);
      await new Promise((ok) => setTimeout(ok, 20));
    }
  }));
}

if (process.argv[2]) await planned(process.argv.slice(2)), process.exit(0);
const dirs = plan.parts.flatMap((p) => p.dir ?? []);
for (const dir of dirs) if (!dirs.some((d) => dir.startsWith(d + "/")) && existsSync(resolve(here, dir))) try {
  execSync(${JSON.stringify(KEPT)}, { shell: "/bin/bash", env: { ...process.env, d: resolve(here, dir), to: oldOf(dir) }, stdio: "inherit" });
} catch (e) { console.error("Files of the version before are not kept: " + e.message); }
if (plan.run) await begun();
serve();`;

/** Where it stands in a web service, and what it is told there: the programs it begins, each at a port of its own, and the parts, by the paths that are theirs. */
export const PAGE_AT = ".runtime-page.mjs";
/** `run`: none is the start the project itself has (`web`); `of`, the folder its pages are in. */
export type Front = { of?: string; run: { at: string; run?: string; port: number; env?: Record<string, string> }[]; parts: { on: string[]; dir?: string; to?: number; bare?: true }[] };

/** An address on a page's author's computer, and its port. */
const HERE = /\b(?:https?|wss?):\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0):(\d+)/g;
/** A name that a page's build writes into it. */
const OPEN = /^(VITE|REACT_APP|VUE_APP|PUBLIC|NG|NEXT_PUBLIC)_\w+$/;

/** A name that pages read their program's address by, with nothing in its place where none is given. */
const READS = new RegExp(String.raw`\b(?:process\.env|import\.meta\.env)\.((?:VITE|REACT_APP|VUE_APP|PUBLIC|NEXT_PUBLIC)_(?:\w+_)?(?:API|BACKEND|SERVER)(?:_BASE)?_(?:URL|URI|ORIGIN|ENDPOINT))\b${FALLS}`, "g");
/** The hosts that show an app while its builder makes it: an address there is the program's of before, never one its owner chose. */
const BEFORE = /^["']?https?:\/\/[\w.-]+\.(emergentagent\.com|emergent\.host|replit\.dev|repl\.co)\b/;

/** The names that `pages` are built with, each by the address of the program that is asked at `port`: what their example says of its author's computer, and what they read
 * and nothing says. A page built without them would not know where to ask. */
export function saidOf(pages: string[], pageOf: (file: string) => string, port: string, any = false): [name: string, address: string][] {
  const own = new Set(pages.filter((f) => DOTENVS.includes(f)).flatMap((f) => [...pageOf(f).matchAll(/^(\w+)=(.*)$/gm)].filter(([, , v]) => !BEFORE.test(v!)).map(([, k]) => k!)));
  const says = pages.filter((f) => !f.includes("/") && exampleOf(f)).flatMap((f) => [...pageOf(f).matchAll(/^(\w+)=\s*["']?((?:https?|wss?):\/\/(?:localhost|127\.0\.0\.1):\d+[\w/.-]*)["']?\s*$/gm)]).filter(([, k]) => any || OPEN.test(k!)).map(([, k, v]) => [k!, v!] as [string, string]);
  const reads = pages.filter((f) => /\.([cm]?[jt]sx?|vue|svelte|astro)$/.test(f)).flatMap((f) => [...pageOf(f).matchAll(READS)].map(([, k]) => k!)).filter((k) => !says.some(([is]) => is === k));
  return [...says, ...[...new Set(reads)].map((k) => [k, `http://localhost:${port}`] as [string, string])].filter(([k]) => !own.has(k));
}

/** The port at which `pages`, each read by `pageOf`, ask the program behind them; undefined where they ask none. `usual`: where they ask it and do not say. */
export function askedOf(pages: string[], pageOf: (file: string) => string, usual: string | undefined): string | undefined {
  const said = (r: RegExp) => pages.filter((f) => r.test(f)).flatMap((f) => [...pageOf(f).replace(/^\s*(\/\/|#).*$/gm, "").matchAll(HERE)].map(([, port]) => port!));
  const tells = [/^(next\.config\.[cm]?[jt]s|vite\.config\.[cm]?[jt]s|(src\/)?proxy\.conf\.js(on)?|package\.json|vue\.config\.js|src\/setupProxy\.js)$/, /^\.env(\.(example|sample|development|local|production))?$/, /^(?!.*locales?\/).*\.([cm]?[jt]sx?|vue|svelte)$/].map((r) => said(r).filter((p) => !/^(5173|4173|11434|1234|5432|6379|27017)$/.test(p)));
  const proxies = pages.some((f) => /^vite\.config\./.test(f) && /\bproxy\s*:/.test(pageOf(f)));
  const near = !pages.some((f) => /^(api|functions|netlify)\//.test(f) || (/^(vercel\.json|netlify\.toml|(public\/)?_redirects)$/.test(f) && /https?:\/\//.test(pageOf(f)))) && pages.some((f) => /\.([cm]?[jt]sx?|vue|svelte)$/.test(f) && /["'`]\/api(?=[/"'`?$])/.test(pageOf(f)));
  return tells.find((ports) => ports.length)?.[0] ?? (proxies || near || saidOf(pages, pageOf, "").length ? usual : undefined);
}

/** Whether the project shows its pages in the folder `at` by a program of its own: it builds them, or names what they are built into. */
function holds(at: string, own: string | undefined, files: string[], read: (file: string) => string): boolean {
  const others = files.filter((f) => !f.startsWith(`${at}/`) && !ASIDE.test(f));
  if (own !== undefined) return new RegExp(`(^|[\\s"'./:=])${at || "\\.[/\\\\]?"}(?=/?["'\\s:]|$)`, "m").test(own) || (at !== "" && others.filter((f) => /(^|\/)Dockerfile[^/]*$/.test(f)).some((f) => new RegExp(`^\\s*COPY\\s.*\\b${at}\\b`, "m").test(read(f))));
  if (heldOf(files, read) || files.some((f) => f.startsWith(`${at}/`) && /\.(go|rs)$/.test(f))) return true;
  const code = others.filter((f) => /\.(py|go|rs|java|kt|[cm]?[jt]s|xml|gradle|kts|properties|ya?ml)$|^(package\.json|Dockerfile|Makefile|Procfile)$/.test(f)).map(read).join("\n");
  return new RegExp(`frontend-maven-plugin|\\b${at}["'\\s,)/]+(dist|build|out)\\b|(--prefix|-C|cd|--cwd|--filter|COPY)\\s+(\\./)?${at}\\b|\\b(StaticFiles|express\\.static|serveStatic|send_from_directory)\\(`).test(code);
}

/** The ports the Compose file `text` publishes, each with the one inside. */
const publishedIn = (text: string) => [...text.replace(/(^|\s)#.*$/gm, "").replace(/\$\{\w+:?-([^}]*)\}/g, "$1").matchAll(/(?:^[ \t]*-[ \t]*|[[,][ \t]*)["']?(?:[\d.]+:)?(\d+):(\d+)(?:\/tcp)?["']?[ \t]*(?=$|#|,|\])/gm)].map(([, at, to]) => [at!, to!] as const);

/** A project's pages before its program, at one address: `ways` with the program among them run just as that way runs it (its author's Compose file, `up`'s own
 * container beside its databases, a workspace, `host`: another host's file; a web service stays one), and the one folder of pages that none of it builds,
 * serves or names, which `up` builds and serves in front, if those pages ask at a port the program answers. None else. Before, a visitor of such
 * a project had the program's bare answers and no page. `given`: the names the command gives a value. `there`: the two files an `up` before wrote,
 * empty where they are not read yet: it runs as a container, as before. */
export function shownOf(all: Way[], files: string[], read: (file: string) => string, given: string[] = [], there?: [stores: string, program: string], host?: Way): Way | undefined {
  const ways = all[0]?.under && all.some((w) => w.at) ? all.filter((w) => w.at) : all, [top] = ways, members = host ? undefined : top?.project.members, runs = (w: Way) => w.project.kind !== "site" && !w.project.worker && !w.cloud && !w.deploy;
  if (!top || top.cloud || top.deploy) return undefined;
  const backs = host ? [host] : members ? [members.program] : top.at ? ways.filter((w) => runs(w) && (!w.at || BACK.test(w.at))) : [top].filter((w) => runs(w) && !w.of), [back] = backs;
  if (!back || backs.length !== 1) return undefined;
  const { project, at } = back, own = project.kind === "compose" && !project.text && !project.beside ? files.filter((f) => /^(docker-)?compose(\.override)?\.ya?ml$/.test(f)) : undefined;
  if (own && ((project as { in?: string }).in || own.some((f) => f.includes("override")))) return undefined;
  const inIt = (d: string) => (d ? files.filter((f) => f.startsWith(`${d}/`)).map((f) => f.slice(d.length + 1)) : files), of = (d: string) => (f: string) => read(d ? `${d}/${f}` : f);
  const beside = top.at || members ? [] : files.flatMap((f) => /^([\w-]+)\/package\.json$/.exec(f)?.[1] ?? []).filter((d) => FRONT.test(d) && !APART.test(d) && !/^(docs|site|website|www)/i.test(d)), atTop = own && ways.find((w) => !w.at && w.source && w.project.kind === "site");
  if (beside.length > 1) return undefined;
  const folders: Way[] = members ? [members.pages] : top.at ? ways.filter((w) => FRONT.test(w.at) && w.at !== at) : beside.flatMap((d) => { const its = projectOf(inIt(d), of(d)); return its ? [{ at: d, project: its }] : []; });
  /** Pages with a Dockerfile of their own are built as they are without it, since what builds them here has to say where they ask. */
  const plain = (w: Way): Way => { const its = inIt(w.at), of_ = w.project.kind === "compose" && w.project.text && its.includes("Dockerfile") ? projectOf(its.filter((f) => f !== "Dockerfile"), of(w.at)) : undefined; return of_ ? { ...w, project: of_ } : w; };
  const fronts = (folders.length ? folders.map(plain) : atTop ? [atTop] : []).filter(({ at: d, project: p }) => {
    if (p.kind === "site") return Boolean(p.build);
    const its = inIt(d);
    if (p.kind !== "app" || !p.build || p.worker || !its.includes("package.json") || !/"next"\s*:/.test(of(d)("package.json")) || !/\bnext start\b/.test(of(d)("package.json"))) return false;
    const needs = needsOf(its, of(d));
    return !Object.keys(needs.database).length && !needs.secrets.length && !storesFor(its, of(d));
  }), [front] = fronts, stack = own?.map((f) => read(f).replace(/(^|\s)#.*$/gm, "")).join("\n");
  if (!front || fronts.length !== 1 || (!at && !members && holds(front.at, stack, files, read))) return undefined;

  const apart = own && !front.at ? [...new Set([...stack!.matchAll(/^\s+(?:build|context):\s*["']?(?:\.\/)?([\w-]+)\/?["']?\s*$/gm)].map(([, d]) => `${d}/`))] : [], pages = inIt(front.at).filter((f) => !apart.some((d) => f.startsWith(d)) && !/(^|\/)(tests?|e2e|__tests__|node_modules)\/|\.(test|spec|stories)\.|playwright|cypress/.test(f)), pageOf = of(front.at);
  const [view, itsOf] = back.view ?? [inIt(at), of(at)], its = at || members || own ? view : view.filter((f) => !f.startsWith(`${front.at}/`)), ready = project.kind === "compose" && project.beside && !project.stores ? project : undefined, hosted = Boolean(ready || (top.under && top.at));
  const opened = stack === undefined ? [] : publishedIn(stack).filter(([, to]) => !STORE(Number(to))), told = askedOf(pages, pageOf, own ? (opened.length === 1 ? opened[0]![0] : undefined) : its.some((f) => /^(pom\.xml|build\.gradle)/.test(f)) ? "8080" : its.some((f) => f.endsWith(".py")) ? "8000" : "3000");
  if (!told) return undefined;
  const stored = own || hosted ? undefined : storedOf(project, its, itsOf, given, there, true, members && project).stored, web = !own && !hosted && !stored && !there && !at && project.kind === "app" ? project : undefined;
  const program = own || web ? undefined : ready ?? stored ?? programOf(its, itsOf, true, members && project);
  if (!own && !web && (program?.kind !== "compose" || !program.beside)) return undefined;
  const box = program as Extract<Project, { kind: "compose" }> & { beside: { text: string; port: number } }, answers = own ? (opened.find(([on]) => on === told) ?? opened.find(([, to]) => to === told))?.[0] : web ? (told === "8080" ? "8081" : told) : box.beside.port === 8080 ? told : String(box.beside.port);
  if (!answers) return undefined;
  const taken = new Set([answers, ...(web ? ["8080"] : []), ...(own ?? (hosted ? files.filter((f) => /^(docker-)?compose(\.override)?\.ya?ml$/.test(f)) : [])).flatMap((f) => publishedIn(read(f)).map(([on]) => on))]);
  const free = (...ports: string[]) => { const one = ports.find((p) => !taken.has(p))!; return taken.add(one), one; };
  const page = web ? "8080" : free("8080", "3000", "8081", "8082", "8083"), server = front.project.kind === "app", asks = told === answers ? told : `${told}:${answers}`;
  const own_ = server && /next start[^"&|;]*\s(?:-p|--port)[ =](\d+)/.exec(pageOf("package.json"))?.[1];
  if (own_ && taken.has(own_)) return undefined;
  const serves = own_ || free("3000", "3001", "3002", "3003"), made = (front.project as { build: string }).build, cd = `(cd ${front.at} && `, building = made.startsWith(cd) ? made.slice(cd.length, -1) : made;
  const begins = (server && (front.project as { web?: string }).web?.replace(`cd ${front.at} && `, "")) || "npm start";
  const args = [...new Set([...given.filter((k) => OPEN.test(k)), ...(/^      args: \[(.*)\]$/m.exec(there?.[0] ?? "")?.[1]?.split(", ").filter(Boolean) ?? [])])], says = saidOf(pages, pageOf, told, server).filter(([k]) => !args.includes(k)), looks = server ? serves : BUILT.filter((d) => d !== "public" || !pages.includes("public/index.html")).join(" ");
  const name = members ? `${front.at} and ${at || members.program.of}` : top.at ? `${front.at} and ${at || "the program at its top"}` : `${front.at || "the pages at its top"} and the program ${own ? "in its Compose file" : at ? `in ${at}` : "at its top"}`;
  const way = { at: "", of: name, ...(!top.at && { topped: true as const }), ...(host && { host: host.host!, ...(host.release && { release: host.release }) }), ...(top.under && { under: top.under }) };
  if (web) {
    const last = " && rm -f package.json", steps = (build: string | undefined) => (build?.endsWith(last) ? build.slice(0, -last.length) : build ?? "").split(/ && (?=\(cd )/).filter(Boolean), first = steps(web.build), up = front.at.split("/").map(() => "..").join("/");
    const build = [`${says.map(([k, v]) => `export ${k}="\${${k}-${v}}"; `).join("")}touch ${PAGE_AT.replace("mjs", "began")}`, ...first, ...(members ? steps(made).filter((s) => !first.includes(s)) : [`(cd ${front.at} && ${building})`]), `(cd ${front.at} && node ${up}/${PAGE_AT} ${told}:${answers} 8080 ${looks})`].join(" && ");
    const { django, ...more } = web;
    return { ...way, project: { ...more, build: `${build}${members ? last : ""}`, web: beginsOf(web, its, itsOf, true), front: { of: front.at, run: [{ at: "", port: Number(answers) }, ...(server ? [{ at: front.at, run: begins, port: Number(serves) }] : [])], parts: [] } } };
  }

  const alone = front.at !== "" && !members && !at && !readsAbove(front.at, files, read), root = members || !front.at;
  const lines = [...nodeImage([...(alone ? [`WORKDIR /app/${front.at}`, "COPY . ."] : ["WORKDIR /app", "COPY . .", ...(root ? [] : [`WORKDIR /app/${front.at}`])]), ...args.flatMap((k) => [`ARG ${k}`, `ENV ${k}=$${k}`]), ...says.map(([k, v]) => `ENV ${k}=${v}`), `RUN touch /page.began && ${building}`, ...(members ? [`WORKDIR /app/${front.at}`] : [])], server ? begins : undefined, " AS build"),
    ...(server ? ["FROM build AS said"] : []),
    "COPY <<'PAGE' /page.mjs", ...PAGE.split("\n"), "PAGE", `RUN node /page.mjs ${asks} ${page} ${looks}`,
    "FROM node:22", `COPY --from=${server ? "said" : "build"} /page.mjs /page.json /`, `COPY --from=${server ? "said" : "build"} /page /page`, "VOLUME /page-old", "CMD [\"node\", \"/page.mjs\"]"];
  const service = (name: string, of: string, more: string) => `  ${name}:\n    build:\n      context: ${alone ? `./${front.at}` : "."}\n${of}${args.length ? `      args: [${args.join(", ")}]\n` : ""}      dockerfile_inline: |\n${kept(lines).map((l) => `        ${l.replaceAll("$", "$$$$")}`.trimEnd()).join("\n")}\n    restart: unless-stopped\n    network_mode: host\n${more}`;
  const shows = `${server ? service("front", "      target: build\n", `    environment:\n      PORT: "${serves}"\n      HOSTNAME: "0.0.0.0"\n`) : ""}${service("page", "", "")}`, whole = { front: front.at, back: at, port: Number(answers), ...(server && { serves: Number(serves) }) };
  if (own) return { ...way, project: { ...(project as Extract<Project, { kind: "compose" }>), whole: { ...whole, page: { text: shows, port: Number(page) } } } };
  const text = (at ? movedTo(box.beside.text, at) : box.beside.text).replace(/^      PORT: .*$/m, `      PORT: "${answers}"`), more = { ...(box.needs && { needs: box.needs }), ...(box.works && { works: true as const }), whole };
  if (hosted) return { ...way, project: { kind: "compose", beside: { text: `${text}${shows}`, port: Number(page) }, ...more } };
  const stores = box.stores?.replace(/^services: \{\}$/m, "services:").replaceAll('"./', at ? `"./${at}/` : '"./') ?? "services:\n";
  return { ...way, project: { kind: "compose", beside: { text, port: Number(page) }, stores: stores.includes("\nvolumes:") ? stores.replace(/^volumes:/m, () => `${shows}volumes:`) : `${stores}${shows}`, ...more } };
}
