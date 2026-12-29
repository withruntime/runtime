/* A project whose top says nothing and which is two programs: pages in one folder (`frontend`) and what answers them in another (`backend`). Both run
   on one machine at one address ([`wholeOf`]), as on their author's computer, where the pages' own dev server sends each call on. Run alone, the pages
   would come, and every call they make would fail. 24 of 450 strangers' projects are so. */

import { ASIDE, exampleOf, needsOf, storesFor } from "./needs.js";
import { APART, BACK, BUILT, FRONT, heldOf, movedTo, programOf, projectOf, readsAbove, storedOf, type Way } from "./project.js";

/** Writes, once the pages are built in the folder it runs in, what serves them ([`wholeOf`]): `/page`, their files, and `/page.conf`, nginx's settings.
 * Which calls go to the program behind them, and how each is changed on its way, is asked of the pages' own dev server's settings, by Vite itself.
 * Any other path is a file of theirs, or else their page, whose router knows it; a call that is no visit goes to the program. The program's address
 * on its author's computer, written in the pages, is the one they were asked at. The program is asked as there: by the name `localhost`, and from
 * the address of the author's own page where the page is its own; what another's page asks says so still. */
export const PAGE = String.raw`import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const [back, port, ...dirs] = process.argv.slice(2), sh = (c) => execSync(c, { shell: "/bin/bash", encoding: "utf8" }).trim();
const at = sh("for d in " + dirs.join(" ") + "; do [ ! -f $d/index.html ] || { echo $d; exit; }; done; find /app -name node_modules -prune -o -name index.html -newer /began -printf '%d %h\\n' | sort -n | head -1 | cut -d' ' -f2-");
if (!at) { console.error("The build wrote no index.html (looked in " + dirs.join(" ") + ")."); process.exit(1); }
sh("mkdir -p /page && cp -a '" + at + "'/. /page/");
// One built for a folder of its program's address asks its files there: they are there too.
const base = /(?:src|href)=["']?(\/[^"'<> ?#]+)\/[^/"'<> ?#]+\.(?:m?js|css)\b/.exec(readFileSync("/page/index.html", "utf8"))?.[1]?.split("/").slice(1) ?? [];
for (let n = 1; n <= base.length && !existsSync("/page/" + base.join("/")); n++) if (existsSync("/page/" + base.slice(n).join("/"))) { const to = "/page/" + base.slice(0, n).join("/"); sh("mkdir -p '" + to + "' && cp -a '" + at + "'/. '" + to + "/'"); break; }
let proxy = {}, dev = existsSync("angular.json") ? 4200 : 3000;
try {
  const vite = await import(pathToFileURL(createRequire(process.cwd() + "/x.js").resolve("vite")).href);
  const its = await (vite.resolveConfig ?? vite.default.resolveConfig)({ logLevel: "silent" }, "serve", "development");
  [proxy, dev] = [its.server.proxy ?? {}, its.server.port ?? 5173];
} catch (e) { if (["ts", "js", "mjs"].some((k) => existsSync("vite.config." + k))) console.error("Its Vite settings were not read: " + e); }
for (const f of ["proxy.conf.json", "src/proxy.conf.json"]) if (existsSync(f)) proxy = JSON.parse(readFileSync(f, "utf8"));
const its = Object.entries(proxy).flatMap(([on, o]) => {
  const { target, rewrite, pathRewrite } = typeof o === "string" ? { target: o } : o;
  let to; try { to = new URL(String(target?.href ?? target)); } catch { return []; }
  // Another company's server is asked with what its author's computer holds, a key among it: never sent on for whoever asks.
  if (!/^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(to.hostname)) return console.error("Its dev server sends " + on + " to " + to.host + ", which is not this project's: not sent on here."), [];
  return [{ on: on.replace(/\/\*+$/, ""), port: to.port || "80", rewrite: rewrite ?? (pathRewrite && ((p) => Object.entries(pathRewrite).reduce((x, [a, b]) => x.replace(new RegExp(a), b), p))) }];
});
// Those of another program of its author's own are none of this one's.
const mine = its.some((p) => p.port === back) ? its.filter((p) => p.port === back) : its;
const quoted = (s) => '"' + s.replace(/[\\"]/g, "\\$&") + '"', plain = (s) => s.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
const calls = mine.map(({ on, rewrite }) => {
  let more = "";
  if (rewrite && !on.startsWith("^")) {
    const top = on.replace(/\/$/, ""), is = rewrite(top + "/its-path");
    if (!is.endsWith("/its-path")) console.error("What its dev server makes of " + on + " is not known here: sent on as it is.");
    else if (is !== top + "/its-path") more = "rewrite " + quoted("^" + plain(top) + "/*(.*)$") + " " + quoted(is.slice(0, -"its-path".length) + "$1") + " break; ";
  }
  return "  location " + (on.startsWith("^") ? "~ " : "^~ ") + quoted(on) + " { " + more + "proxy_pass http://127.0.0.1:" + back + "; }";
});
const named = sh("grep -rlE '(localhost|127\\.0\\.0\\.1):" + back + "' /page --include='*.js' --include='*.mjs' --include='*.html' --include='*.json' | head -1 || true");
const own = named ? ["    sub_filter_once off;", "    sub_filter_types application/javascript text/javascript application/json;", ...["localhost", "127.0.0.1"].flatMap((h) => [["http", "$proto"], ["ws", "$sockets"]].map(([p, now]) => "    sub_filter '" + p + "://" + h + ":" + back + "' '" + now + "://$http_host';"))] : [];
writeFileSync("/page.conf", [
  "map $http_x_forwarded_proto $proto { default $http_x_forwarded_proto; '' $scheme; }",
  "map $proto $sockets { default ws; https wss; }",
  "map $http_upgrade $connection_now { default upgrade; '' ''; }",
  'map "$request_method $http_sec_fetch_mode $http_accept" $to { default back; "~^(GET|HEAD) (navigate)? .*text/html" visit; }',
  'map "$http_origin $http_host" $from { default $http_origin; "~^https?://(?<its_own>[^ ]+) (?P=its_own)$" http://localhost:' + dev + "; }",
  "server {", "  listen " + port + ";", "  root /page;", "  client_max_body_size 0;", "  absolute_redirect off;",
  "  gzip on;", "  gzip_proxied any;", "  gzip_types text/css application/javascript text/javascript application/json image/svg+xml;",
  "  proxy_http_version 1.1;", "  proxy_buffering off;", "  proxy_read_timeout 3600s;", "  proxy_send_timeout 3600s;",
  "  proxy_set_header Host localhost:" + back + ";", "  proxy_set_header Origin $from;", "  proxy_set_header X-Forwarded-Host $http_host;", "  proxy_set_header X-Forwarded-Proto $proto;",
  "  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;", "  proxy_set_header Upgrade $http_upgrade;", "  proxy_set_header Connection $connection_now;",
  "  proxy_redirect http://localhost:" + back + "/ $proto://$http_host/;", "  proxy_redirect http://localhost:" + dev + "/ $proto://$http_host/;", "  proxy_cookie_domain localhost $host;",
  ...calls,
  "  location / {", ...own, "    try_files $uri $uri.html $uri/index.html @$to;", "  }",
  "  location @back { proxy_pass http://127.0.0.1:" + back + "; }",
  "  location @visit {", ...own, "    rewrite ^ /index.html break;", "  }", "}", ""].join("\n"));
process.exit(0);`;

/** The same for pages that are a program of their own, Next.js's, which listens at `front`. A visit is its own, and what its build says it answers: its
 * routes, what it sends on, its public files and the calls of its own router. Any other call is the back end's, as that one's own address was. */
export const NEXT = String.raw`import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [back, port, front] = process.argv.slice(2), sh = (c) => execSync(c, { shell: "/bin/bash", encoding: "utf8" }).trim(), read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
sh("mkdir -p /page && if [ -d public ]; then cp -a public/. /page/; fi");
const r = read(".next/routes-manifest.json"), quoted = (s) => '"' + s.replace(/[\\"]/g, "\\$&") + '"';
const handlers = [...Object.entries(read(".next/app-path-routes-manifest.json")).filter(([k]) => k.endsWith("/route")).map(([, at]) => at), ...Object.keys(read(".next/server/pages-manifest.json")).filter((k) => /^\/api(\/|$)/.test(k))];
const its = [...(r.staticRoutes ?? []), ...(r.dynamicRoutes ?? [])], plain = (s) => s.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
const sent = Array.isArray(r.rewrites) ? r.rewrites : Object.values(r.rewrites ?? {}).flat();
const own = [...new Set([...handlers.map((at) => its.find((x) => x.page === at)?.regex ?? "^" + at.split("/").map((p) => (/^\[\[?\.\.\./.test(p) ? ".*" : p.startsWith("[") ? "[^/]+" : plain(p))).join("/") + "/?$"), ...sent.map((x) => x.regex).filter(Boolean)])];
const named = sh("grep -rlE '(localhost|127\\.0\\.0\\.1):" + back + "' .next/static .next/server | head -1 || true");
const heard = ["    proxy_set_header Host $http_host;", "    proxy_set_header X-Forwarded-Host $http_host;", "    proxy_set_header X-Forwarded-Proto $proto;", "    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;", "    proxy_set_header Upgrade $http_upgrade;", "    proxy_set_header Connection $connection_now;", '    proxy_set_header Accept-Encoding "";',
  ...(named ? ["    sub_filter_once off;", "    sub_filter_types application/javascript text/javascript application/json text/x-component;", ...["localhost", "127.0.0.1"].flatMap((h) => [["http", "$proto"], ["ws", "$sockets"]].map(([p, now]) => "    sub_filter '" + p + "://" + h + ":" + back + "' '" + now + "://$http_host';"))] : []),
  "    proxy_pass http://127.0.0.1:" + front + ";"];
writeFileSync("/page.conf", [
  "map $http_x_forwarded_proto $proto { default $http_x_forwarded_proto; '' $scheme; }",
  "map $proto $sockets { default ws; https wss; }",
  "map $http_upgrade $connection_now { default upgrade; '' ''; }",
  'map "$http_rsc$http_next_action$http_next_router_prefetch$http_next_router_state_tree$arg__rsc" $routed { default 1; "" 0; }',
  'map "$routed $request_method $http_sec_fetch_mode $http_accept" $to { default back; "~^1 " front; "~^0 [A-Z]+ navigate " front; "~^0 (GET|HEAD)  .*text/html" front; }',
  'map "$http_origin $http_host" $from { default $http_origin; "~^https?://(?<its_own>[^ ]+) (?P=its_own)$" http://localhost:3000; }',
  "server {", "  listen " + port + ";", "  root /page;", "  client_max_body_size 0;", "  absolute_redirect off;", "  proxy_redirect off;",
  "  gzip on;", "  gzip_proxied any;", "  gzip_types text/css application/javascript text/javascript application/json text/x-component image/svg+xml;",
  "  proxy_http_version 1.1;", "  proxy_buffering off;", "  proxy_read_timeout 3600s;", "  proxy_send_timeout 3600s;", "  large_client_header_buffers 4 64k;",
  ...["^~ /_next/", ...own.map((x) => "~ " + quoted(x))].flatMap((at) => ["  location " + at + " {", ...heard, "  }"]),
  "  location / { try_files $uri @$to; }",
  "  location @front {", ...heard, "  }",
  "  location @back {", "    proxy_set_header Host localhost:" + back + ";", "    proxy_set_header Origin $from;", "    proxy_set_header X-Forwarded-Host $http_host;", "    proxy_set_header X-Forwarded-Proto $proto;",
  "    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;", "    proxy_set_header Upgrade $http_upgrade;", "    proxy_set_header Connection $connection_now;",
  "    proxy_redirect http://localhost:" + back + "/ $proto://$http_host/;", "    proxy_redirect http://localhost:3000/ $proto://$http_host/;", "    proxy_cookie_domain localhost $host;", "    proxy_pass http://127.0.0.1:" + back + ";", "  }",
  "}", ""].join("\n"));`;

/** An address on a page's author's computer, and its port. */
const HERE = /\b(?:https?|wss?):\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0):(\d+)/g;
/** A name that a page's build writes into it. */
const OPEN = /^(VITE|REACT_APP|VUE_APP|PUBLIC|NG|NEXT_PUBLIC)_\w+$/;

/** The pages and the program of `files`, whose top says nothing, as one: the program as one that runs beside its databases does, and `page`, what serves
 * the pages before it. `ways`: each folder that runs by itself. None unless one folder is pages that a build writes, one the program behind them, and
 * the pages say where it is. `given`: the names the command gives a value. `there`: the two files an `up` before wrote.
 * `hosted`: its Compose file runs its databases, and they are what the program runs beside. */
export function wholeOf(ways: Way[], files: string[], read: (file: string) => string, given: string[] = [], there?: [stores: string, program: string], hosted = false): Way | undefined {
  // Next.js's own server is pages too, where nothing it reads is its owner's to give: that one is a program for itself.
  const next = (w: Way) => {
    const its = files.filter((f) => f.startsWith(`${w.at}/`)).map((f) => f.slice(w.at.length + 1)), its_ = (f: string) => read(`${w.at}/${f}`);
    if (w.project.kind !== "app" || !w.project.build || w.project.worker || !its.includes("package.json") || !/"next"\s*:/.test(its_("package.json")) || !/\bnext start\b/.test(its_("package.json"))) return false;
    const needs = needsOf(its, its_);
    return !Object.keys(needs.database).length && !needs.secrets.length && !storesFor(its, its_);
  };
  const fronts = ways.filter((w) => ((w.project.kind === "site" && w.project.build) || next(w)) && FRONT.test(w.at)), backs = ways.filter((w) => w.project.kind !== "site" && !w.project.worker && (!w.at || BACK.test(w.at)));
  if (fronts.length !== 1 || backs.length !== 1) return undefined;
  const [front, back] = [fronts[0]!, backs[0]!], under = (at: string) => (at ? files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)) : files.filter((f) => !f.startsWith(`${front.at}/`)));
  const pages = under(front.at).filter((f) => !/(^|\/)(tests?|e2e|__tests__|node_modules)\/|\.(test|spec|stories)\.|playwright|cypress/.test(f)), its = under(back.at);
  const [pageOf, itsOf] = [(f: string) => read(`${front.at}/${f}`), (f: string) => read(back.at ? `${back.at}/${f}` : f)];
  const said = (r: RegExp) => pages.filter((f) => r.test(f)).flatMap((f) => [...pageOf(f).replace(/^\s*(\/\/|#).*$/gm, "").matchAll(HERE)].map(([, port]) => port!));
  // Its dev server's settings first, then its example's, then its code's: never a model's or a database's own port.
  const tells = [/^(next\.config\.[cm]?[jt]s|vite\.config\.[cm]?[jt]s|(src\/)?proxy\.conf\.js(on)?|package\.json|vue\.config\.js|src\/setupProxy\.js)$/, /^\.env(\.(example|sample|development|local|production))?$/, /^(?!.*locales?\/).*\.([cm]?[jt]sx?|vue|svelte)$/].map((r) => said(r).filter((p) => !/^(5173|4173|11434|1234|5432|6379|27017)$/.test(p)));
  const proxies = pages.some((f) => /^vite\.config\./.test(f) && /\bproxy\s*:/.test(pageOf(f)));
  const program = (hosted ? undefined : storedOf(back.project, its, itsOf, given, there, true).stored) ?? programOf(its, itsOf, true);
  if (program?.kind !== "compose" || !program.beside) return undefined;
  const told = tells.find((ports) => ports.length)?.[0] ?? (proxies ? (its.some((f) => /^(pom\.xml|build\.gradle)/.test(f)) ? "8080" : its.some((f) => f.endsWith(".py")) ? "8000" : "3000") : undefined);
  if (!told) return undefined;
  // An image that says its port is asked there.
  const port = program.beside.port === 8080 ? told : String(program.beside.port), at = port === "8080" ? 3000 : 8080, server = front.project.kind === "app";
  // Its own server's port: the one its start says, else its author's, where the program behind it has not that one.
  const own_ = server && /next start[^"&|;]*\s(?:-p|--port)[ =](\d+)/.exec(pageOf("package.json"))?.[1], serves = own_ || ([port, String(at)].includes("3000") ? "3001" : "3000");
  if (server && [port, String(at)].includes(serves)) return undefined;
  const text = (back.at ? movedTo(program.beside.text, back.at) : program.beside.text).replace(/^      PORT: .*$/m, `      PORT: "${port}"`);
  // A name given to the command is the pages' build's too, now and at each later deploy.
  const args = [...new Set([...given.filter((k) => OPEN.test(k)), ...(/^      args: \[(.*)\]$/m.exec(there?.[0] ?? "")?.[1]?.split(", ").filter(Boolean) ?? [])])];
  // What its example says of its author's computer is so here: a page built without it would not know the program's address.
  const own = new Set(pages.filter((f) => /^\.env(\.(local|production))?$/.test(f)).flatMap((f) => [...pageOf(f).matchAll(/^(\w+)=/gm)].map(([, k]) => k!)));
  const says = pages.filter((f) => !f.includes("/") && exampleOf(f)).flatMap((f) => [...pageOf(f).matchAll(/^(\w+)=\s*["']?((?:https?|wss?):\/\/(?:localhost|127\.0\.0\.1):\d+[\w/.-]*)["']?\s*$/gm)]).filter(([, k]) => (server || OPEN.test(k!)) && !own.has(k!) && !args.includes(k!)).map(([, k, v]) => `ENV ${k}=${v}`);
  // Pages that read a file over their folder are built there all the same: the whole project is.
  const made = (front.project as { build: string }).build, cd = `(cd ${front.at} && `, building = made.startsWith(cd) ? made.slice(cd.length, -1) : made;
  // Beside a program at the top, whose .dockerignore may leave its pages out, they are built of their own folder.
  const alone = !back.at && !readsAbove(front.at, files, read), lines = ["FROM node:22 AS build", "RUN npm i -g bun pnpm@10", ...(alone ? [`WORKDIR /app/${front.at}`, "COPY . ."] : ["WORKDIR /app", "COPY . .", `WORKDIR /app/${front.at}`]), ...args.flatMap((k) => [`ARG ${k}`, `ENV ${k}=$${k}`]), ...says, `RUN touch /began && ${building}`,
    ...(server ? [`CMD ${front.project.kind === "app" && front.project.web ? front.project.web : "npm start"}`, "FROM build AS said"] : []),
    "COPY <<'PAGE' /page.mjs", ...(server ? NEXT : PAGE).split("\n"), "PAGE", server ? `RUN node /page.mjs ${port} ${at} ${serves}` : `RUN node /page.mjs ${port} ${at} ${BUILT.filter((d) => d !== "public" || !pages.includes("public/index.html")).join(" ")}`,
    "FROM nginx:1-alpine", `COPY --from=${server ? "said" : "build"} /page.conf /etc/nginx/conf.d/default.conf`, `COPY --from=${server ? "said" : "build"} /page /page`];
  const service = (name: string, of: string, more: string) => `  ${name}:\n    build:\n      context: ${alone ? `./${front.at}` : "."}\n${of}${args.length ? `      args: [${args.join(", ")}]\n` : ""}      dockerfile_inline: |\n${lines.map((l) => `        ${l.replaceAll("$", "$$$$")}`.trimEnd()).join("\n")}\n    restart: unless-stopped\n    network_mode: host\n${more}`;
  const page = `${server ? service("front", "      target: build\n", `    environment:\n      PORT: "${serves}"\n`) : ""}${service("page", "", "")}`;
  const whole = { front: front.at, back: back.at, port: Number(port), ...(server && { serves: Number(serves) }) }, more = { ...(program.needs && { needs: program.needs }), ...(program.works && { works: true as const }), whole };
  if (hosted) return { at: "", of: `${front.at} and ${back.at}`, project: { kind: "compose", beside: { text: `${text}${page}`, port: at }, ...more } };
  const stores = program.stores?.replace(/^services: \{\}$/m, "services:").replaceAll('"./', back.at ? `"./${back.at}/` : '"./') ?? "services:\n";
  return { at: "", of: `${front.at} and ${back.at}`, project: { kind: "compose", beside: { text, port: at }, stores: stores.includes("\nvolumes:") ? stores.replace(/^volumes:/m, () => `${page}volumes:`) : `${stores}${page}`, ...more } };
}

/** The program at the top of `files` and the pages in a folder of it (`pom.xml` over `frontend/`) as one: 43 of 1,879 strangers' projects, whose visitors else have the
 * program's bare answers and no page. `top`: how the top runs alone. None where the program is another's Compose file, or itself holds or builds those pages. */
export function toppedOf(top: Way | undefined, files: string[], read: (file: string) => string, given: string[] = [], there?: [stores: string, program: string]): Way | undefined {
  if (!top || top.at || top.of || top.cloud || top.deploy || top.under || top.project.kind === "site" || (top.project.kind === "compose" && !top.project.text)) return undefined;
  const fronts = files.flatMap((f) => /^([\w-]+)\/package\.json$/.exec(f)?.[1] ?? []).filter((d) => FRONT.test(d) && !APART.test(d) && !/^(docs|site|website|www)/i.test(d)), [at] = fronts;
  if (!at || fronts.length !== 1) return undefined;
  const pages = projectOf(files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)), (f) => read(`${at}/${f}`));
  if (!pages || heldOf(files, read) || files.some((f) => f.startsWith(`${at}/`) && /\.(go|rs)$/.test(f))) return undefined;
  const code = files.filter((f) => !f.startsWith(`${at}/`) && !ASIDE.test(f) && /\.(py|go|rs|java|kt|[cm]?[jt]s|xml|gradle|kts|properties|ya?ml)$|^(package\.json|Dockerfile|Makefile|Procfile)$/.test(f)).map(read).join("\n");
  if (new RegExp(`frontend-maven-plugin|\\b${at}["'\\s,)/]+(dist|build|out)\\b|(--prefix|-C|cd|--cwd|--filter|COPY)\\s+(\\./)?${at}\\b|\\b(StaticFiles|express\\.static|serveStatic|send_from_directory)\\(`).test(code)) return undefined;
  const its = wholeOf([{ at, project: pages }, { at: "", project: top.project }], files, read, given, there);
  return its && { ...its, of: `${at} and the program at its top`, topped: true };
}
