import { posix } from "node:path";

type Read = (file: string) => string;
/** `env` (`NAME=value`), for each image that a step `where` holds for is run in; `key`: what the project is told it by. */
export type Setting = { key: string; env: string; where: (line: string) => boolean };
const OURS = /(^|\/)([\w.-]*dockerfile[\w.-]*|containerfile)$/i;

/** The stages of a Dockerfile's `lines`: `at` its FROM, `end` past its last line, its `steps` with no comment, where its shell `runs` and where it is root's again, and what it is `made` of, itself first. */
function stagesOf(lines: string[]) {
  const stages: { at: number; end: number; from: string; as?: string; steps: string[]; runs: number[]; roots: number[]; made: number[] }[] = [];
  let within: string | undefined;
  for (const [at, line] of lines.entries()) {
    const [, from, as] = (within !== undefined || (at && /\\\s*$/.test(lines[at - 1]!)) ? null : /^\s*FROM\s+(?:--platform=\S+\s+)?(\S+)(?:\s+AS\s+(\S+))?\s*$/i.exec(line)) ?? [], stage = stages.at(-1);
    if (from) {
      const of = stages.map((s) => s.as).lastIndexOf(from.toLowerCase());
      stages.push({ at, end: lines.length, from: from.toLowerCase(), ...(as && { as: as.toLowerCase() }), steps: [], runs: [], roots: [], made: [stages.length, ...(stages[of]?.made ?? [])] });
      if (stage) stage.end = at;
    } else if (stage && !/^\s*#/.test(line)) {
      stage.steps.push(line);
      if (within === undefined && !/\\\s*$/.test(lines[at - 1]!)) /^\s*RUN\s+(?:--\S+\s+)*(?!\[|--)\S/i.test(line) ? stage.runs.push(at) : /^\s*USER\s+["']?(root|0)["']?(:\S+)?\s*$/i.test(line) && stage.roots.push(at);
    }
    if (within === undefined) within = /^\s*(?:RUN|COPY|ADD)\b.*<<-?\s*["']?(\w+)/i.exec(line)?.[1];
    else if (line.trim() === within) within = undefined;
  }
  return stages;
}

/** What each tool keeps on its machine for the next build: what it downloads, or compiles by content, and never a folder that a running program reads (Deno's,
 * installed gems, a virtual store of pnpm's). `set` is what it needs to be told for that. Yarn 1 breaks its own where two installs write it at once. */
const KEPT: [of: RegExp, at: string[], set?: string][] = [
  [/\b(npm|npx)\b/, ["/root/.npm/_cacache"]],
  [/\bbunx?\b/, ["/root/.bun/install/cache"]],
  [/\bpnpm\b/, ["/root/.local/share/pnpm/store"], "npm_config_enable_global_virtual_store=false pnpm_config_enable_global_virtual_store=false"],
  [/\byarn\b/, ["/usr/local/share/.cache/yarn,sharing=locked"]],
  [/\buv\b/, ["/root/.cache/uv"], "UV_LINK_MODE=copy"],
  [/\bpip[\d.]* install\b/, ["/root/.cache/pip"]],
  [/\bbundle install\b/, ["/usr/local/bundle/cache"]],
  [/\bcomposer install\b/, ["/tmp/cache"]],
  [/\bgo (build|mod|install|get)\b/, ["/go/pkg/mod", "/root/.cache/go-build"]],
  [/\bcargo\b/, ["/usr/local/cargo/registry", "/usr/local/cargo/git"]],
  [/\b(mvnw?|lein|clojure -T:build)\b/, ["/root/.m2"]],
  [/\bgradlew?\b/, ["/home/gradle/.gradle", "/root/.gradle"]],
  [/\bsbt\b/, ["/root/.cache/coursier", "/root/.ivy2", "/root/.sbt"]],
  [/\bdotnet\b/, ["/root/.nuget/packages"]],
  [/\bmix (local|deps)\b/, ["/root/.hex/packages"]],
  [/\bswift build\b/, ["/root/.cache/org.swift.swiftpm"]],
  [/\b(dart|flutter) pub\b/, ["/root/.pub-cache"]],
  [/\b(cabal|stack) (install|update)\b/, ["/root/.cache/cabal/packages", "/root/.stack/pantry"]],
  [/\b(shards|crystal)\b/, ["/root/.cache/shards", "/root/.cache/crystal"]],
  [/\bziglang build\b/, ["/root/.cache/zig"]],
  [/\bgleam\b/, ["/root/.cache/gleam"]],
];
/** Takes out what Next.js fetched for the build before, which the next one would write into its pages again. */
export const REFETCHES = "find . -name node_modules -prune -o -type d -path '*/.next/cache/fetch-cache' -prune -exec rm -rf {} +";
/** Puts back what Next.js compiled, before a build, and keeps it after one that succeeded: by its folder and its name, as a file of its own, since a build may
 * take away its whole `.next`. No name of a variable stands in it: Docker Compose warns of each when a build fails. */
const NEXT_CACHE = String.raw`#!/bin/sh
set -- "$1" "/kept/$({ pwd; grep -m1 '"name"' package.json; } 2> /dev/null | md5sum | cut -c1-32)"
if [ "$1" = restore ]; then
  git init -q /app 2> /dev/null
  [ ! -s "$2" ] || tar xf "$2" 2> /dev/null
  ${REFETCHES}
else
  find . -name node_modules -prune -o -type d -path '*/.next/cache' -prune -print > /tmp/next-cache
  [ ! -s /tmp/next-cache ] || { rm -f "$2".*; set -- "$2" "$(mktemp "$2.XXXXXX")" && tar cf "$2" -T /tmp/next-cache && mv "$2" "$1"; }
  rm -rf /app/.git
fi
exit 0`.split("\n");
/** TypeScript's own check goes on past what it finds, writing what it compiles all the same: the bundler after it needs no more. NestJS's
 * own start compiles again, so what its build wrote is what starts. */
const SOFT = `{ for b in $(find . -maxdepth 6 -path '*/node_modules/.bin/*' \\( -name tsc -o -name vue-tsc -o -name svelte-check -o -name nest \\)); do grep -q '^"$0.own"' "$b" || { mv "$b" "$b.own" && printf '#!/bin/sh\\n[ "$1" != start ] || for m in dist/main.js dist/src/main.js; do [ ! -f $m ] || exec node $m; done\\n"$0.own" "$@" || [ "$1" != start ]\\n' > "$b" && chmod +x "$b"; }; done; }`;
export const soft = (build: string, dollar = "$") => build.replace(/((?:\b\w+=\S* )*)npm run build/g, (_, env: string) => `${SOFT.replaceAll("$", () => dollar)} && ${env}npm run build`);
/** `lines` of an image that `up` writes, each step after the project's files are in it with what its tools keep ([`KEPT`], [`NEXT_CACHE`]). */
export function kept(lines: string[]): string[] {
  const from = lines.findIndex((l) => l.startsWith("COPY "));
  return lines.flatMap((line, n) => {
    const [, mounts, does] = (n > from && /^RUN ((?:--\S+ )*)([^]*)$/.exec(line)) || [];
    if (!does) return [line];
    const its = KEPT.filter(([of]) => of.test(does)), pages = /\b(npm|npx|pnpm|bunx?|yarn)\b/.test(does) && /\bbuild\b/.test(does), set = its.flatMap(([, , s]) => s ?? []);
    const at = [...its.flatMap(([, folders]) => folders), ...(pages ? ["/kept"] : [])].map((f) => `--mount=type=cache,target=${f} `).join(""), first = `RUN ${at}${mounts}${set.length ? `export ${set.join(" ")}; ` : ""}`;
    const git = /\b(npm|npx|pnpm|bunx?|yarn)\b/.test(does) ? ["git init -q /app 2> /dev/null; ", " && rm -rf /app/.git"] : undefined;
    return pages ? ["COPY --chmod=755 <<'KEPT' /bin/next-cache", ...NEXT_CACHE, "KEPT", `${first}next-cache restore; ( ${does} ) && next-cache save`] : [`${first}${git ? `${git[0]}( ${does} )${git[1]}` : does}`];
  });
}

/** The Compose file `text` without what [`kept`] puts around the steps of its images: what builds the program, and nothing else. */
export const unkept = (text: string): string =>
  text
    .replace(/^ +COPY --chmod=755 <<'KEPT' [^]*?\n +KEPT\n/gm, "")
    .replace(/^( +RUN )(?:--mount=type=cache,target=(?!\/app\/)\S+ )+(?:export (?:(?:UV_LINK_MODE|p?npm_config_enable_global_virtual_store)=\w+ ?)+; )?/gm, "$1")
    .replace(/(?:next-cache restore; )?(?:git init -q \/app 2> \/dev\/null; )?\( (.*) \)(?: && next-cache save)?(?: && rm -rf \/app\/\.git)?$/gm, (all, does: string) => (/^(next-cache|git init)/.test(all) ? does : all));

/** `text` as its owner is shown it: what builds and starts the project, and no code of `up`'s own. */
export const shownText = (text: string): string =>
  unkept(text)
    .replace(/^ +COPY --chmod=644 <<'HTTPS' [^]*?\n +HTTPS\n +ENV NODE_OPTIONS=.*\n/gm, "")
    .replace(/^( +)(?:FROM build AS said\n +)?COPY <<'PAGE' [^]*?\n +CMD \["node", "\/page\.mjs"\]\n/gm, "$1# Then up's own server shows these pages, and hands every other path on to the program.\n");

/** The steps by which a Node program in an image knows its visitors came by https, last of all, so that what the image sets itself is kept. */
export const HTTPS = ["COPY --chmod=644 <<'HTTPS' /https.cjs", ...String.raw`const { IncomingMessage, Server } = require("http"), { isIP, Socket } = require("net"), { emit } = Server.prototype, NEXT = Symbol.for("NextInternalRequestMeta"), FROM = Symbol("from");
const peerOf = Object.getOwnPropertyDescriptor(Socket.prototype, "remoteAddress").get, MEMBER = /^(::ffff:)?100\.(11[2-9]|12[0-7])\./, ROUTER = /^(::ffff:)?(127\.0\.0\.1|10\.250\.\d+\.1)$/, HERE = /^(::ffff:)?127\.|^::1$/;
const visited = (host, url) => ({ get initURL() { return host && this.invokePath ? url?.replace(/^(\w+:\/\/)[^/]*/, (_, scheme) => scheme + host) : url; }, set initURL(its) { url = its; } });
const kept = (req, value) => Object.defineProperty(req, NEXT, { value, writable: true, enumerable: true, configurable: true });
Object.defineProperty(IncomingMessage.prototype, NEXT, { configurable: true, get() { return this.socket?.[FROM] === undefined ? undefined : kept(this, visited(this.headers["x-forwarded-host"]))[NEXT]; }, set(its) { kept(this, its); } });
const visitedBy = (socket, told) => {
  const peer = peerOf.call(socket), first = told.split(",")[0].trim(), raw = ROUTER.test(peer) && socket.remotePort >= 49152 && socket.remotePort < 53248, value = peer && !raw && !MEMBER.test(peer) && isIP(first) && !HERE.test(first) ? first : peer;
  if (socket.remoteAddress !== value) Object.defineProperties(socket, { remoteAddress: { value, configurable: true }, remoteFamily: { value: value && "IPv" + isIP(value), configurable: true } });
};
Server.prototype.emit = function (name, req) {
  if (name === "request" || name === "upgrade" || name === "checkContinue" || name === "connect") {
    const { socket, headers } = req, told = headers["x-forwarded-for"] ?? "";
    socket.encrypted = headers["x-forwarded-proto"]?.startsWith("https") ?? false;
    if (socket[FROM] !== told) (socket[FROM] = told), socket instanceof Socket && visitedBy(socket, told);
  }
  return emit.apply(this, arguments);
};
const TOLD = '"allowedDomains":[]', built = /\/server\/.*\.mjs$/;
if (/\/server\/entry\.mjs$/.test(process.argv[1]) || require("fs").existsSync("dist/server/entry.mjs"))
  require("module").registerHooks?.({
    load(url, its, next) {
      const file = next(url, its), text = built.test(url) && file.source && String(file.source);
      return text && text.includes(TOLD) ? { ...file, source: text.replace(TOLD, '"allowedDomains":[{"protocol":"https"}]') } : file;
    },
  });`.split("\n"), "HTTPS", 'ENV NODE_OPTIONS="${NODE_OPTIONS:-} --require /https.cjs"'];
/** What tells a framework to take its visitor's scheme and address of the headers Runtime sends, which no visitor can write: each its own setting, at which an
 * author's own value stays. From whom is not named: a container is asked by its network's own address or by its caller's. */
export const BELIEVES = { ASPNETCORE_FORWARDEDHEADERS_ENABLED: "true", SERVER_FORWARD_HEADERS_STRATEGY: "native", QUARKUS_HTTP_PROXY_PROXY_ADDRESS_FORWARDING: "true", FORWARDED_ALLOW_IPS: "*" };
export const BELIEVED = `ENV ${Object.entries(BELIEVES).map(([k, v]) => `${k}="\${${k}:-${v}}"`).join(" ")}`;
/** `text`, Compose's or a Dockerfile's, with Spring Boot's setting of [`BELIEVES`] left out where the project of `files` names its own by either name: it ends at once with both. */
export const springs = (text: string, files: string[], read: Read): string =>
  text.includes("SERVER_FORWARD_HEADERS_STRATEGY") && files.some((f) => /\.(java|kt|groovy|properties|ya?ml)$|(^|\/)(\.env|[\w.-]*Dockerfile)[\w.-]*$/.test(f) && !/(^|\/)(test|node_modules|target|build)\//.test(f) && /forward(ed|[-_]?headers)["']?\s*[._:-]\s*["']?strategy/i.test(read(f)))
    ? text.replace(/^ +SERVER_FORWARD_HEADERS_STRATEGY: .*\n/gm, "").replace(/ SERVER_FORWARD_HEADERS_STRATEGY="[^"]*"/g, "")
    : text;
/** `text`, the Dockerfile `file`, with [`HTTPS`] at the end of each stage that a Node program starts in, unless it names a syntax older than files in it, and
 * [`BELIEVED`] at the end of each that one of Python, Java or .NET does; undefined where it has none. */
export function withHttps(file: string, text: string, files: string[] = [], read: Read = () => ""): string | undefined {
  if (!OURS.test(file)) return undefined;
  const lines = text.split("\n"), stages = stagesOf(lines), believed = springs(BELIEVED, files, read);
  const old = /^#\s*syntax\s*=\s*\S*:(1\.[0-3](?!\d)|experimental)/im.test(text), HAS = [[/\b(node|nodejs|npm|npx|pnpm|yarn)\b/i, old ? [] : HTTPS], [/\b(python3?|pip3?|uv|poetry|uvicorn|gunicorn|dotnet|aspnet|java|jre|jdk|openjdk\d*|\w*temurin|maven|gradle)\b/i, [believed]]] as const;
  const its = stages.filter((s, n) => n === stages.length - 1 || s.steps.some((l) => /^\s*(CMD|ENTRYPOINT)\b/i.test(l))).map((s) => {
    const how = s.made.flatMap((m) => [stages[m]!.from, ...stages[m]!.steps]).map((l) => l.replace(/--from=\S+|node_modules/g, ""));
    return { end: s.end, more: HAS.flatMap(([is, put]) => (how.some((l) => is.test(l)) ? put : [])) };
  }).filter((s) => s.more.length);
  if (!its.length) return undefined;
  for (let n = 0; /^\s*(#|$)/.test(lines[n] ?? "x"); n++) lines[n] = lines[n]!.replace(/^(#\s*check\s*=.*\berror\s*=\s*)true\b/i, "$1false");
  for (const { end, more } of its.reverse()) lines.splice(end, 0, ...(end === lines.length && lines.at(-1) === "" ? (lines.pop(), [...more, ""]) : more));
  return lines.join("\n");
}

/** What keeps each empty `public` of a Next.js app that its Dockerfile copies: git keeps no empty folder, so the author's image builds only on the author's computer. */
export function emptied(files: string[], read: Read): string[] {
  return [...new Set(files.filter((f) => OURS.test(f)).flatMap((f) => {
    const text = read(f).replace(/\\\r?\n/g, " "), homes = [...text.matchAll(/^\s*WORKDIR\s+(\/\S*)/gim)].map(([, h]) => `${h!.replace(/\/$/, "")}/`).sort((a, b) => b.length - a.length);
    return [...text.matchAll(/^\s*COPY\s+(?=[^\n]*--from=)(?:--\S+\s+)*(\/\S*\/public)\/?\s/gim)].flatMap(([, path]) => {
      const its = path!.slice(homes.find((h) => path!.startsWith(h))?.length ?? path!.length), app = its.replace(/public$/, "");
      const above = f.split("/").slice(0, -1).map((_, n, all) => `${all.slice(0, all.length - n).join("/")}/`).concat(""), base = its && above.find((a) => files.includes(`${a}${app}package.json`));
      return typeof base !== "string" || !its || !/"next"\s*:/.test(read(`${base}${app}package.json`)) || files.some((x) => x.startsWith(`${base}${its}/`)) ? [] : [`${base}${its}/.gitkeep`];
    });
  }))];
}

const COPIES = /^\s*(?:COPY|ADD)\s+((?:--\S+\s+)*)(.+)$/i, STARTS = /^\s*(?:CMD|ENTRYPOINT)\s+(.+)$/i, ON_PATH = ["/usr/local/sbin", "/usr/local/bin", "/usr/sbin", "/usr/bin", "/sbin", "/bin"];
const wordsOf = (text: string) => text.split(/[\s"'`,;&|()[\]]+/).filter(Boolean);

/** The scripts of a folder that its Dockerfiles or its Compose `stacks` start by their own path: Docker on Windows sends every file as one that may be, so an author there never
 * learns that git says this one may not, and here it could only end in "Permission denied". No other script is named: Postgres and MySQL read one put where they set up, and run it instead if it may be. */
export function startedBy(files: string[], stacks: string[], read: Read): string[] {
  const images = files.filter((f) => OURS.test(f)), named = new Set([...images, ...stacks].flatMap((f) => wordsOf(read(f)).map((w) => posix.basename(w)))), scripts = files.filter((f) => named.has(posix.basename(f)) && !images.includes(f)), out = new Set<string>();
  const told: string[] = [], held = new Map<string, string>();
  for (const stack of stacks) {
    let deep = -1;
    for (const line of read(stack).split(/\r?\n/)) {
      const [, pad, key, rest] = /^(\s*)(?:- )?(?:(command|entrypoint):)?(.*)$/.exec(line)!, at = pad!.length;
      if (key) deep = at, told.push(...wordsOf(rest!));
      else if (deep >= 0 && line.trim() && (at > deep || (at === deep && /^\s*- /.test(line)))) told.push(...wordsOf(rest!));
      else if (line.trim()) deep = -1;
      const mount = /^\s*- ["']?(\.{1,2}\/[^:\s]+):(\/[^:"'\s]+)/.exec(line);
      if (mount) held.set(mount[2]!, posix.join(posix.dirname(stack), mount[1]!));
    }
  }
  for (const word of told) if (held.has(word)) out.add(held.get(word)!);
  for (const f of images) for (const base of f.split("/").slice(0, -1).map((_, n, all) => `${all.slice(0, all.length - n).join("/")}/`).concat("")) {
    const its = new Map<string, string>(), homes: string[] = [], started = (words: string[], home: string) => {
      for (const w of words) for (const at of w.includes("/") ? [posix.resolve(home, w)] : ON_PATH.map((p) => `${p}/${w}`)) if (its.has(at)) out.add(its.get(at)!);
    };
    const stages = stagesOf(read(f).replace(/\\\r?\n/g, " ").split(/\r?\n/));
    for (const [n, { steps, made }] of stages.entries()) {
      let home = homes[made[1] ?? -1] ?? "/";
      for (const step of steps) {
        const [, flags, what] = COPIES.exec(step) ?? [], starts = STARTS.exec(step)?.[1], runs = /^\s*RUN\s+(?:--\S+\s+)*(.+)$/i.exec(step)?.[1];
        home = posix.resolve(home, /^\s*WORKDIR\s+["']?([^\s"']+)/i.exec(step)?.[1] ?? ".");
        if (starts) started(wordsOf(starts), home);
        if (runs) started(runs.split(/&&|\|\|?|;/).flatMap((c) => wordsOf(c).find((w) => !/^\w+=/.test(w)) ?? []), home);
        const paths = what && !what.startsWith("<<") ? wordsOf(what) : [], to = paths.pop();
        if (!to || /--chmod=/.test(flags!)) continue;
        const there = posix.resolve(home, to), from = /--from=/.test(flags!), known: [string, string][] = from ? [...its] : scripts.filter((s) => s.startsWith(base)).map((s) => [`/${s.slice(base.length)}`, s]);
        for (const path of paths) {
          const src = posix.resolve("/", path), like = /[*?]/.test(src) ? new RegExp(`^${src.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]")}$`) : undefined;
          for (const [at, s] of known) {
            if (at === src || like?.test(at)) its.set(posix.join(there, posix.basename(at)), s), its.set(there, s);
            else if (at.startsWith(src === "/" ? src : `${src}/`)) its.set(posix.join(there, at.slice(src.length)), s);
          }
        }
      }
      homes[n] = home;
      if (n === stages.length - 1) started(told, home);
    }
  }
  return [...out].filter((f) => files.includes(f) && /^#!/.test(read(f)));
}

/** `text`, the Dockerfile `file`, with those of `settings` that it has a step for, and their keys; undefined where it has none. */
export function withSettings(file: string, text: string, settings: Setting[]): { text: string; keys: string[] } | undefined {
  if (!OURS.test(file) || !settings.length) return undefined;
  const lines = text.split("\n"), stages = stagesOf(lines), root = new Map<number, Set<Setting>>();
  for (const { steps, made } of stages) for (const s of settings) if (steps.some(s.where)) {
    const of = made.at(-1)!, its = root.get(stages[of]!.at) ?? new Set<Setting>();
    root.set(stages[of]!.at, its.add(s));
  }
  const keys = settings.filter((s) => [...root.values()].some((its) => its.has(s))).map((s) => s.key);
  return keys.length ? { text: lines.flatMap((l, at) => { const its = root.get(at); return its ? [l, `ENV ${settings.filter((s) => its.has(s)).map((s) => s.env).join(" ")}${l.endsWith("\r") ? "\r" : ""}`] : [l]; }).join("\n"), keys } : undefined;
}

/** pnpm told to warn, as the one a Dockerfile was written for did, where today's ends. */
export const PNPM: Setting = { key: "pnpm", env: "pnpm_config_strict_dep_builds=false", where: (line) => /\bpnpm\b/.test(line) };

/** A release of Debian or Ubuntu that has ended has its packages at another address, which its image does not know: asked whether this one's are there, and if so read
 * from there. Of a release that has not ended, and in any other image, it changes nothing; and run twice it is as run once. */
export const ARCHIVE = `RUN u=; if [ -d /etc/apt ] && . /etc/os-release; then c=\${VERSION_CODENAME:-$(echo "$VERSION" | sed 's/.*(\\(.*\\)).*/\\1/')}; case $ID in debian) u=archive.debian.org/debian s="s,(deb|security)\\.debian\\.org,archive.debian.org,g; /^deb.* $c-updates /d; /^Suites:/s, $c-updates,,";; ubuntu) u=old-releases.ubuntu.com/ubuntu s="s,(archive|security)\\.ubuntu\\.com,old-releases.ubuntu.com,g";; esac; fi; if [ -n "$u" ] && /usr/lib/apt/apt-helper download-file http://$u/dists/$c/Release /tmp/ended; then find /etc/apt -name '*.list' -o -name '*.sources' | xargs sed -i -E "$s"; fi; rm -f /tmp/ended`;
/** `text`, the Dockerfile `file`, with [`ARCHIVE`] in each outside image that a shell step is run in, and again where such an image is made root's; undefined where none is. */
export function withArchive(file: string, text: string): string | undefined {
  if (!OURS.test(file)) return undefined;
  const lines = text.split("\n"), stages = stagesOf(lines), runs = (n: number, past: number) => stages.some((s, m) => s.made.includes(n) && s.runs.some((at) => m !== n || at > past));
  const puts = new Set(stages.flatMap((s, n) => [...(s.made.length === 1 && s.from !== "scratch" ? [s.at] : []), ...(stages[s.made.at(-1)!]!.from === "scratch" ? [] : s.roots)].filter((at) => runs(n, at))));
  return puts.size ? lines.flatMap((l, at) => (puts.has(at) ? [l, `${ARCHIVE}${l.endsWith("\r") ? "\r" : ""}`] : [l])).join("\n") : undefined;
}

/** `text`, the Dockerfile `file`, with what Ruby's `openssl` gem is built with where the lock beside it names that gem, and its image has a compiler alone: each app
 * that `rails new` made from 18 December 2026 on (Kamal 2.13, by net-ssh 8.3) ended so, in the Dockerfile Rails itself writes. Undefined where it changes nothing. */
export function withHeaders(file: string, text: string, files: string[], read: Read): string | undefined {
  const lock = file.replace(/[^/]*$/, "Gemfile.lock");
  return OURS.test(file) && files.includes(lock) && /\bbuild-essential\b/.test(text) && !/\blibssl-dev\b/.test(text) && /^ {4}openssl \(/m.test(read(lock)) ? text.replace(/\bbuild-essential\b/, "$& libssl-dev") : undefined;
}

const AUDITED = /\bnpm\b(?:\s+--?[\w-]+(?:[= ][\w./-]+)?)*?\s+(?:ci|cit|install|i|install-ci-test|install-test|add)\b([^&;|\\]*)/g;
/** npm's report of known weaknesses left out of an image's build, which waits for it: npm reads all that was ever said of each such package first (29 Dec:
 * 58 and 50 s for two projects of strangers on a machine that is new, and of 106 such steps recorded 13 stood still for 40 s and more). It changes nothing of
 * what is installed, and `npm audit` gives it. */
export const AUDIT: Setting = { key: "audit", env: "NPM_CONFIG_AUDIT=false", where: (line) => [...line.matchAll(AUDITED)].some(([, rest]) => !/\s(-g|--global|--location[= ]global)\b/.test(` ${rest}`)) };
/** Whether the project says itself what npm is to do about that report. */
export const saysAudit = (files: string[], read: Read) => files.some((f) => (/(^|\/)\.npmrc$/.test(f) ? /^\s*audit/m.test(read(f)) : (OURS.test(f) || /(^|\/)[\w.-]*compose[\w.-]*\.ya?ml$/i.test(f)) && /npm[^\n]*\baudit\b|npm_config_audit|\baudit(-level)?\s*=/i.test(read(f))));
