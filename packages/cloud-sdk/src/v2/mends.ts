import type { Project } from "./project.js";
import { decoupledOf } from "./needs.js";
import { handedOf } from "./settings.js";
import { NAMED, KNOWN } from "./project.js";
import { NEEDS_CARD } from "./torch.js";

export const UNSET = "The Compose file needs a value for ";

/** One mend: what is changed of how it runs, by its `key`, or the settings made up for it, and what its owner is told. */
export type Mend = { key?: string; env?: Record<string, string>; said: string };
/** What is known of the project: its files' text, the settings it was given, its address, a new random value, and the day of its last commit. */
export type Knows = { files: string[]; there?: (file: string) => boolean; read: (file: string) => string; given: (name: string) => boolean; holds?: (name: string) => boolean; origin: string; draw: () => string; day?: string; moved?: "any" | "only"; changed?: string[] };

const NAME = "[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+";
const LACKS = [
  new RegExp(`(?<![\\w$])(${NAME})(?!\\w)["'\`)\\]]*(?:\\s+(?:environment|env|variable|var|is|are|was|has|must|not|been|be|and|or|config\\w*|value|setting|to|a|["'\`]?${NAME}["'\`]?)\\b,?)*[\\s:]+(?:(?:is|are|was|must)\\s+)?["'\`]?(?:[Rr]equired|[Mm]issing|not set|not defined|not configured|not provided|not found|undefined|unset|empty|be set|be provided|be defined|be configured)`, "g"),
  new RegExp(`(?<![\\w$])(${NAME})["'\`]?:\\s*(?:Too (?:small|short)|Required|Invalid (?:input|type|url|string)|String must contain (?:at least|exactly)|[Ee]xpected \\w+, received undefined)|(?<![\\w$])(${NAME}) must (?:be|have|contain) (?:at least |exactly |precisely |an? )?\\d+[- ](?:char|byte|hex)`, "g"),
  new RegExp(`(?:[Mm]issing|[Rr]equired?s?|[Ss]et|[Pp]rovide|[Dd]efine|[Cc]onfigure|[Nn]eeds?)\\b[^\\n]{0,60}?(?<![\\w$])(${NAME})(?!\\w)`, "g"),
];
/** A line that lacks nothing: it goes on without. */
const ASIDE_LINE = /\b(warn(ing)?|optional|default(s|ing)?|deprecated|disabled|skipp(ed|ing)|fall(s|ing)? back)\b/i;
/** `value`, 32 random bytes in hex, as the line that asks for `name` says its shape. */
const shapedFor = (said: string, name: string, value: string | undefined) => {
  if (name === "APP_KEY" && /\bartisan\b|\blaravel\b/i.test(said) && value && /^[0-9a-f]{64}$/.test(value)) return `base64:${Buffer.from(value, "hex").toString("base64")}`;
  const line = said.split("\n").find((l) => l.includes(name) && /\b(fernet|base-?64)\b/i.test(l));
  const long = Number(said.split("\n").filter((l) => l.includes(name) && !/\bat least\b|minimum|decode|\bor more\b/i.test(l)).map((l) => /\b(\d+)[- ](?:hex(?:adecimal)? )?(?:char|byte)/i.exec(l.slice(l.indexOf(name)))?.[1]).find(Boolean));
  if (!line && value && long >= 16 && long < value.length && /^[0-9a-f]{64}$/.test(value)) return value.slice(0, long);
  return line && value && /^[0-9a-f]{64}$/.test(value) ? Buffer.from(value, "hex").toString("base64").replace(/[+/]/g, (c) => (/fernet|url/i.test(line) ? (c === "+" ? "-" : "_") : c)) : value;
};
/** Settings no value made here stands in for: a store's address, with the store behind it, and what its machine or `up` says itself. */
const NOT_MADE = /(^|_)(DATABASE|DB|POSTGRES|PG|MYSQL|MARIADB|MONGO(DB)?|REDIS|SQL)(_\w+)?_?(URL|URI|DSN|HOST|PORT)$|^RUNTIME_/;

/** What T3's check of a project's settings names, in either shape it prints: a list for each name, or a path in a list of all. */
const checkedOf = (said: string): string[] => (/Invalid environment variables/.test(said) ? [...said.matchAll(new RegExp(`^\\s*["']?(${NAME})["']?: \\[|\\bpath["']?: \\[\\s*["'](${NAME})["']\\s*\\]`, "gm"))].map(([, one, other]) => one ?? other!) : []);
/** What a program says that ends because its tables are behind, and the switch of its own that updates them as it starts. */
const BEHIND = /\b(?:schema|migrations?|tables?)\b[^\n]{0,40}\b(?:not up[- ]to[- ]date|out[- ]of[- ]date|outdated|not (?:yet )?(?:been )?(?:applied|run|migrated))\b|\b(?:pending|unapplied|missing) migrations?\b/i;
const UPDATES = /(?<!\w)(?:[A-Z]+_)*(?:(?:RUN|AUTO|APPLY)_(?:DB_|DATABASE_)?MIGRAT(?:E|IONS?)|MIGRAT(?:E|IONS?)_ON_(?:START(?:UP)?|BOOT))(?!\w)/g;
const updatesOf = (said: string, { files, read, given }: Knows): string | undefined => {
  if (!BEHIND.test(said) || given("DATABASE_URL")) return undefined;
  const names = new Set(files.filter((f) => /\.(go|rs|[cm]?[jt]s|py|rb|java|kt|cs|php|ex|exs|sh)$/.test(f) && !/(^|\/)(node_modules|vendor|tests?)\//.test(f)).flatMap((f) => read(f).match(UPDATES) ?? []));
  return names.size === 1 && !given([...names][0]!) ? [...names][0] : undefined;
};
/** The settings `said` names as lacking, that the project's own files read. */
export function lacksOf(said: string, { files, read, given, holds }: Pick<Knows, "files" | "read" | "given" | "holds">): string[] {
  const names = new Set<string>(checkedOf(said));
  for (const line of said.split("\n")) if (!ASIDE_LINE.test(line)) {
    for (const how of LACKS) for (const [all, one, other] of line.matchAll(how)) for (const n of new Set([one ?? other!, ...(all.match(new RegExp(`(?<![\\w$])${NAME}(?!\\w)`, "g")) ?? [])])) names.add(n);
  }
  for (const [, k] of said.matchAll(/^(\w+)\n\s+(?:Field required \[type=missing|Input should be a valid \w+[^\n]*input_value='')/gm)) names.add(k!.toUpperCase());
  for (const [, k] of said.matchAll(new RegExp(`^(?:\\w*Error|[Ee]rror|[Ff]atal|panic): ["'\`]?(?!ERR_)(${NAME})(?!\\w)`, "gm"))) names.add(k!);
  for (const [, k] of said.matchAll(/\bSet the ([A-Z]\w*) environment variable\b/g)) names.add(k!);
  if (/\bnot found\. Declare it as envvar\b/.test(said)) for (const k of decoupledOf(files, read, (n) => given(n) || (holds?.(n) ?? false)).insists) names.add(k);
  if (/\$?env\/static\/(public|private)/.test(said) && /missing export|is not exported/i.test(said)) for (const f of files) if (/(?<!\.(test|spec))\.([cm]?[jt]s|svelte)$/.test(f)) {
    for (const [, of] of read(f).matchAll(/import\s*\{([^}]*)\}\s*from\s*["']\$env\/static\/(?:public|private)["']/g)) for (const [k] of of!.matchAll(/(?<!\bas\s+)\b[A-Z][A-Z0-9_]*\b/g)) names.add(k);
  }
  const its = [...names].filter((n) => !given(n) && !NOT_MADE.test(n));
  if (!its.length) return [];
  const code = files.filter((f) => !/(^|\/)(node_modules|dist|build)\/|\.(md|mdx|lock)$|lock\.(json|yaml)$/.test(f)).map(read).join("\n");
  return its.filter((n) => new RegExp(`(?<!\\w)${n}(?!\\w)`, "i").test(code));
}

/** A value a program starts with, by its setting's name: random where it guards something, else plain. None for a name no rule here knows, nor for a
 * switch, which may be one that lets more in. */
export function madeUpFor(name: string, origin: string, draw: () => string): string | undefined {
  if (name === "DEBUG") return "false";
  if (/(^|_)(E?MAIL|SMTP)(_\w+)?_PORT$/.test(name)) return "587";
  if (name === "NODE_ENV" || /(^|_)(APP|GO|RAILS|RACK|MIX)_ENV$/.test(name)) return "production";
  if (/(EXPIR\w*|TTL|SECONDS|MINUTES|TIMEOUT|LIMIT|COUNT|SIZE|MAX|ROUNDS)$/.test(name)) return "3600";
  if (/(^|_)(ENABLED?|DEBUG|DISABLED?|ALLOW(ED)?|SKIP|INSECURE|TRUST(ED)?|BYPASS|PORT)(_|$)/.test(name) && !/(ORIGINS?|HOSTS?)$/.test(name)) return undefined;
  if (/(URL|URI|ENDPOINT|ORIGINS?|WEBHOOK|SITE|(URL|API)_BASE)$/.test(name)) return origin;
  if (/(HOST|HOSTNAME|DOMAIN)S?$/.test(name)) return new URL(origin).hostname;
  if (/(SECRET|TOKENS?|KEYS?|PASS|PASSWORD|PASSPHRASE|SALT|PEPPER|HASH|CREDENTIALS?)(_|$)/.test(name)) return draw();
  if (/(EMAIL|MAIL|FROM|SENDER)(_|$)/.test(name)) return "admin@example.com";
  if (/(USER|USERNAME|LOGIN|ADMIN|OWNER)$/.test(name)) return "admin";
  if (/REGION$/.test(name)) return "us-east-1";
  if (/(^|_)MODEL$/.test(name)) return "default";
  if (/_NAME(SPACE)?$/.test(name) && !/BUCKET|DB|DATABASE|POSTGRES|MYSQL|MONGO|ACCOUNT|CONTAINER|QUEUE|TABLE|INDEX/.test(name)) return "app";
  if (/_(ID|TEMPLATE)$/.test(name)) return "0";
  return /PREFIX$/.test(name) ? "api" : undefined;
}

/** The text `up` itself wrote of a program: its image and start. */
const textOf = (p: Project) => (p.kind === "compose" ? p.beside?.text ?? p.text : undefined);
const withText = (p: Project, text: string): Project => (p.kind !== "compose" ? p : p.beside ? { ...p, beside: { ...p.beside, text } } : { ...p, text });

/** The names a page's builder puts in the pages themselves, for every visitor to read: no secret is called so. */
const SHOWN = /^(NEXT_PUBLIC|NUXT_PUBLIC|VITE|PUBLIC|REACT_APP|GATSBY|EXPO_PUBLIC|VUE_APP)_/;
/** A step that runs the project's own code, which may read its settings: its pages' build, what Composer calls once its packages are there, Rails' assets. */
const OWN_STEP = /^ {8}RUN .*(?:\bnpm run build\b|\bcomposer install (?!--no-scripts)|\bassets:precompile\b)/m;
/** `text`, a program `up` wrote the image of, with settings of `names` given to the step that builds it: those made to be in its pages, or, `asked` for by name by
 * the build itself, any. No other: what a build is given stands in its image, and each package it installs may read it. */
export function builtWith(text: string, names: string[], asked = false): string {
  const its = names.filter((k) => new RegExp(`^${NAME}$|^[A-Z]+$`).test(k) && !/^(PORT|HOST|HOSTNAME|PATH|HOME)$|(^|_)ENV$/.test(k) && (asked || SHOWN.test(k)) && !new RegExp(`^ {8}ARG ${k}$`, "m").test(text));
  if (!OWN_STEP.test(text) || !its.length) return text;
  const more = text.split(/^(?= {8}FROM )/m).map((stage) => stage.replace(OWN_STEP, (l) => `${its.map((k) => `        ARG ${k}\n`).join("")}${l}`)).join(""), lines = its.map((k) => `        ${k}:${new RegExp(`^ {6}${k}:( .*)$`, "m").exec(text)?.[1] ?? ""}\n`).join("");
  return /^ {6}args:\n/m.test(more) ? more.replace(/^ {6}args:\n/m, (l) => l + lines) : more.replace(/^ {6}dockerfile_inline: \|\n/m, (l) => `      args:\n${lines}${l}`);
}
const OWN_IMAGE = /(^|\/)(Dockerfile[\w.-]*|[\w.-]+\.Dockerfile)$/;
/** The settings that the build of an image, by what it `said`, does not find. */
const unbuiltFor = (said: string): string[] => (/failed to solve|did not complete successfully/.test(said) ? [...new Set([...checkedOf(said), ...said.split("\n").flatMap((l) => LACKS.flatMap((how) => [...l.matchAll(how)].map(([, one, other]) => one ?? other!)))])].filter((k) => !k.startsWith("RUNTIME_")).sort() : []);

/** TypeScript's own check goes on past what it finds, writing what it compiles all the same: the bundler after it needs no more. NestJS's
 * own start compiles again, so what its build wrote is what starts. */
const SOFT = `{ for b in $(find . -maxdepth 6 -path '*/node_modules/.bin/*' \\( -name tsc -o -name vue-tsc -o -name svelte-check -o -name nest \\)); do grep -q '^"$0.own"' "$b" || { mv "$b" "$b.own" && printf '#!/bin/sh\\n[ "$1" != start ] || for m in dist/main.js dist/src/main.js; do [ ! -f $m ] || exec node $m; done\\n"$0.own" "$@" || [ "$1" != start ]\\n' > "$b" && chmod +x "$b"; }; done; }`;
const soft = (build: string, dollar = "$") => build.replace(/((?:\b\w+=\S* )*)npm run build/g, (_, env: string) => `${SOFT.replaceAll("$", () => dollar)} && ${env}npm run build`);

const SERVES = "serve|server|web|start|ui|dashboard|runserver|http|daemon|up";
/** The command that serves, of those a program lists where it was begun with none. */
export function serveOf(said: string): string | undefined {
  const told = new RegExp(`\\buse ['"\`]?[\\w./-]+ (${SERVES})['"\`]? instead\\b`, "i").exec(said)?.[1];
  if (told) return told.toLowerCase();
  if (!/\b(usage|commands?|subcommands?)\b.*:|^\s*usage\b/im.test(said)) return undefined;
  const listed = [...said.matchAll(new RegExp(`^\\s{1,8}(${SERVES})(?=\\s{2,}\\S|\\s*[([<]|,|\\s*$)|^\\s*(?:[Uu]sage:\\s*|USAGE:\\s*)?[\\w./-]+ (${SERVES})(?=\\s+[[<-]|\\s*$)|[{,](${SERVES})(?=[,}])`, "gm"))].map((m) => m[1] ?? m[2] ?? m[3]!);
  return SERVES.split("|").find((c) => listed.includes(c));
}

/** Whether a package it named with no version has moved on from what its code asks of it: a name, a part or an argument that is there no more. */
const MOVED_ON = /ImportError: cannot import name|ModuleNotFoundError: No module named '\w+\.[\w.]+'|AttributeError: (?:module|type object|partially initialized module) .* has no attribute|TypeError: .* got an unexpected keyword argument/;

/** The newest Python that every package it names is made for, where the one here is not, by uv's own words. */
export function pythonFor(said: string): string | undefined {
  if (/longintrepr\.h: No such file/.test(said)) return "3.10";
  if (/has no member named .?(ob_digit|curexc_\w+|use_tracing)\b/.test(said)) return "3.11";
  if (/No module named '?(distutils|imp)\b|`distutils` was removed/.test(said)) return "3.11";
  const tags = /only found wheels for `[^`]+` [^\n]*Python ABI tags?: ([`cp\d, ]+)/.exec(said)?.[1], [, least] = /does not satisfy Python>=3\.(\d+)/.exec(said) ?? [], [, under] = /does not satisfy Python(?:>=[\d.]+,)?<3\.(\d+)/.exec(said) ?? [];
  const minor = tags ? Math.max(...[...tags.matchAll(/cp3(\d+)/g)].map(([, m]) => Number(m)), 0) : under ? Number(under) - 1 : Number(least ?? 0);
  return minor >= 8 && minor <= 14 ? `3.${minor}` : undefined;
}

const TOOLS = "streamlit|gunicorn|uvicorn|gradio|hypercorn|chainlit|marimo|shiny|solara|panel|bokeh|reflex|sanic|flet", START = /^( +CMD (?:exec )?\/bin\/(?:app|program))$/m;
/** The package that a list of the project's own names for `module`, in a group its start is not installed with (`debug_toolbar` is its `django-debug-toolbar`). */
export function listedFor(module: string, { files, read }: Pick<Knows, "files" | "read">): string | undefined {
  const its = module.toLowerCase().replaceAll("_", "-"), names = files.filter((f) => /^(pyproject\.toml|Pipfile|requirements[\w.-]*\.txt|requirements\/[\w.-]+\.txt)$/.test(f)).flatMap((f) => [...read(f).matchAll(/^\s*["']?([A-Za-z][\w.-]*)["']?\s*(?:\[[\w, -]*\])?\s*(?:[=<>~!]|["',]|$)/gm)].map(([, n]) => n!));
  const same = (n: string) => n.toLowerCase().replace(/[_.]/g, "-");
  return names.find((n) => same(n) === its) ?? names.find((n) => its.length > 3 && (same(n).endsWith(`-${its}`) || same(n) === `python-${its}` || same(n) === `py${its}`));
}
const packageOf = (module: string) => NAMED[module] ?? module.replaceAll("_", "-");
/** The module of a well-known package that a program ends for and names itself, as FastAPI does (`requires "python-multipart" to be installed`). */
const askedFor = (said: string) => {
  const its = /\brequires? (?:that the Python )?["'`]?([A-Za-z][\w.-]*)["'`]? (?:to be|library is) installed\b/.exec(said)?.[1]?.toLowerCase();
  return its && [...Object.keys(NAMED), ...KNOWN].find((m) => packageOf(m).toLowerCase() === its);
};
/** The port a program listens at in place of the one it is told, as its machine saw: the one most like a page's, where it has more. */
export function portOf(said: string): string | undefined {
  const line = /^It listens on (.+?)(?: alone, which only its own machine reaches)?, and nothing answers on port \d+: have it listen/m.exec(said)?.[1];
  const ports = [...(line ?? "").matchAll(/:(\d{2,5})\b/g)].map(([, p]) => p!).filter((p) => !/^(22|53|5432|3306|6379|27017|11211)$/.test(p));
  return ports.find((p) => /^(3|5|7|8)\d{3}$/.test(p)) ?? ports[0];
}

/** Hands what comes to a web service's port on to the one its program chose, once that answers. */
export const RELAY = `# Put here by \`npx withruntime up\`: hands what comes to port 8080 on to the port this project's own program chose.
import asyncio, sys

async def pipe(r, w):
    try:
        while b := await r.read(65536):
            w.write(b)
            await w.drain()
    except OSError:
        pass
    finally:
        w.close()

async def each(r, w):
    try:
        a, b = await asyncio.open_connection("localhost", int(sys.argv[1]))
    except OSError:
        return w.close()
    await asyncio.gather(pipe(r, b), pipe(a, w))

async def main():
    while True:
        try:
            (await asyncio.open_connection("localhost", int(sys.argv[1])))[1].close()
            break
        except OSError:
            await asyncio.sleep(0.2)
    await (await asyncio.start_server(each, "0.0.0.0", 8080)).serve_forever()

asyncio.run(main())
`;
export const RELAYED = /^python3 \.runtime-relay\.py \d+ & /;
/** Rust, where a build of another language's calls it, kept in its home folder: with what makes WebAssembly, which is what such a build asks it for. */
const RUST = `{ command -v cargo > /dev/null || curl -fsSL https://sh.rustup.rs | sh -s -- -y -q --profile minimal -t wasm32-unknown-unknown; }`, RUST_AT = `export PATH="$HOME/.cargo/bin:$PATH"`;
/** How the project of `files` makes the image `name` of its own Compose file, which no registry has: by another of its Compose files, by the \`docker build\` its own words
 * or scripts say, or of the Dockerfile at its top. */
export function imageMadeBy(name: string, files: string[], read: (file: string) => string): { file: string; at: string } | undefined {
  const plain = name.replace(/:latest$/, ""), its = (to: string) => to.replace(/["']/g, "").replace(/\$\{\w+:?-([^}]*)\}/g, "$1").replace(/:latest$/, "") === plain, clean = (p: string) => p.replace(/["']/g, "").replace(/^\.\//, "").replace(/\/$/, "") || ".", held = (file: string, at: string) => (files.includes(file) ? { file, at } : undefined);
  for (const f of files.filter((f) => /^(docker-)?compose[.-][\w.-]+\.ya?ml$/.test(f))) for (const [, of] of read(f).replace(/^\s*#.*\n/gm, "").matchAll(/^  [\w.-]+:[ \t]*\n((?:    .*\n?|\n)*)/gm)) {
    if (!its(/^    image:\s*(\S+)/m.exec(of!)?.[1] ?? "")) continue;
    const at = clean(/^    build:[ \t]*(\S+)[ \t]*$/m.exec(of!)?.[1] ?? /^      context:[ \t]*(\S+)/m.exec(of!)?.[1] ?? "."), file = clean(/^      dockerfile:[ \t]*(\S+)/m.exec(of!)?.[1] ?? "Dockerfile"), made = held(at === "." ? file : `${at}/${file}`, at);
    if (made) return made;
  }
  for (const f of files.filter((f) => /\.(md|sh)$|(^|\/)(Makefile|justfile|package\.json|Taskfile\.ya?ml)$/i.test(f) && !/(^|\/)node_modules\//.test(f))) for (const [, said] of read(f).replace(/\\\n\s*/g, " ").matchAll(/\bdocker (?:buildx )?build((?:\s+[^\s`&|;]+)+)/g)) {
    if (!its(/(?:^|\s)(?:-t|--tag)[ =](\S+)/.exec(said!)?.[1] ?? "")) continue;
    const file = /(?:^|\s)(?:-f|--file)[ =](\S+)/.exec(said!)?.[1], at = clean(said!.trim().split(/\s+/).at(-1)!), made = held(clean(file ?? `${at === "." ? "" : `${at}/`}Dockerfile`), at);
    if (made && (at === "." || files.some((x) => x.startsWith(`${at}/`)))) return made;
  }
  return plain.includes("/") ? undefined : held("Dockerfile", ".");
}
/** The image that Docker, by what it `said`, found neither on its machine nor in a registry. */
const unfoundOf = (said: string) => /(?:pull access denied for|No such image:|manifest for) ([\w./:-]+?)(?:,| not found|:?\s*$)/m.exec(said)?.[1];

/** Finds what an import of a program's own files names as its bundler does and Node.js does not: with no ending, as a folder, or from the top of its files by \`@/\`. */
const FINDS = `import{registerHooks as h}from"node:module";h({resolve(s,c,n){try{return n(s,c)}catch(e){const r=/^\\.{1,2}(\\/|$)/.test(s),p=c.parentURL;if(p&&!p.includes("/node_modules/")&&(r||/^[@~]\\//.test(s)))for(let i=0,b="./";i<(r?1:8);b=i++?"../"+b:"../")for(const t of["",".js","/index.js",".mjs",".cjs"])try{return n((r?s:b+s.slice(2)).replace(/\\/$/,"")+t,c)}catch{}throw e}}})`;
const FINDING = `export NODE_OPTIONS="$NODE_OPTIONS --import=data:text/javascript,${encodeURIComponent(FINDS)}"; `;
const UNFOUND = /Cannot find (?:module|package) '(?:\/app\/(?!node_modules\/)[^']*(?<!\.[cm]?js)' imported from|[@~]\/[^']*')|Directory import '\/app\/(?!node_modules\/)[^']*' is not supported/;

/** `project` changed as `key` says, a mend it was given now or at an `up` before; undefined where it is not a project that takes it (its owner has said since how it runs). */
export function mended(project: Project, key: string, files: string[]): Project | undefined {
  const [rule, of = ""] = key.split(":"), text = textOf(project), build = project.kind === "compose" ? undefined : project.build;
  if (rule === "types") {
    const its = build ? soft(build) : text && soft(text, "$$");
    return !its || its === (build ?? text) ? undefined : build ? ({ ...project, build: its } as Project) : withText(project, its);
  }
  if (rule === "built") { const its = text && /^[A-Z][A-Z0-9_]*$/.test(of) ? builtWith(text, [of], true) : text; return its && its !== text ? withText(project, its) : undefined; }
  if (rule === "mirrors") return project;
  if (rule === "image") return project.kind === "compose" && !text ? project : undefined;
  if (rule === "rust") return build && project.kind === "app" ? { ...project, build: `${RUST} && ${RUST_AT} && ${build}`, web: `${RUST_AT}; ${project.web ?? "npm start"}` } : text?.includes("        RUN npm i -g bun pnpm@10\n") ? withText(project, text.replaceAll("        RUN npm i -g bun pnpm@10\n", `$&        RUN ${RUST}\n        ENV PATH=/root/.cargo/bin:$$$$PATH\n`)) : undefined;
  if (rule === "torch") return project.kind === "compose" ? project : undefined;
  if (rule === "pnpm" || rule === "archive") return project.kind === "compose" && !text?.includes("dockerfile_inline") && files.some((f) => OWN_IMAGE.test(f)) ? project : undefined;
  if (rule === "serve") return text && START.test(text) && SERVES.split("|").includes(of) ? withText(project, text.replace(START, `$1 ${of}`)) : undefined;
  if (project.kind !== "app") return undefined;
  if (rule === "port") return /^\d{2,5}$/.test(of) ? { ...project, web: `python3 .runtime-relay.py ${of} & ${project.web ?? (files.includes("package.json") ? "npm start" : "python3 app.py")}` } : undefined;
  if (rule === "finds") return files.includes("package.json") ? { ...project, web: `${FINDING}${project.web ?? "npm start"}` } : undefined;
  if (rule === "runs") return /^3\.(8|9|1[0-4])$/.test(of) ? ({ ...project, build: [build, `echo ${of} > .python-version`, `{ [ "$(cat /app/.python-version 2> /dev/null)" = ${of} ] || rm -rf /app/.venv; }`].filter(Boolean).join(" && ") }) : undefined;
  if (rule === "tool") return project.web && new RegExp(`^(${TOOLS}) `).exec(project.web)?.[1] === of ? { ...project, web: `uv run --no-project --python python3 --with ${of} ${project.web}` } : undefined;
  if (!files.includes("requirements.txt") && !/> requirements\.txt/.test(build ?? "")) return undefined;
  const lists = (line: string): Project => ({ ...project, build: [build, line].filter(Boolean).join(" && ") });
  if (rule === "asof") return /^20\d\d-\d\d-\d\d$/.test(of) && !files.includes("uv.toml") ? lists(`printf 'exclude-newer = "%s"\\n' ${of} > uv.toml && { cmp -s uv.toml /app/uv.toml || rm -rf /app/.venv; }`) : undefined;
  if (rule === "cv2") return lists(`sed -i -E 's/^(opencv(-contrib)?-python)([^-]|$)/\\1-headless\\3/' requirements.txt`);
  if (rule === "listed") return /^[A-Za-z][\w.-]*$/.test(of) ? lists(`printf '\\n%s\\n' ${of} >> requirements.txt`) : undefined;
  return rule === "python" && (KNOWN.has(of) || Object.hasOwn(NAMED, of)) ? lists(`printf '\\n%s\\n' ${packageOf(of)} >> requirements.txt`) : undefined;
}

/** What a package's manager says of one it could not fetch, or whose bytes are not its lock's. */
const UNFETCHED = /\b(404|403|410)\b|not found in (?:the )?(?:package )?(?:registry|index)|no matching (?:version|distribution)|no version (?:is )?matching|could not (?:find|resolve|fetch|transfer)|failed to (?:fetch|download|resolve)|unable to (?:locate|fetch|resolve)|integrity|(?:hash|checksum)(?:es)?\b.{0,20}\b(?:mismatch|do not match|failed)|EINTEGRITY|ETARGET/i;

/** What apt says of packages that Debian or Ubuntu has no more at the address an image knows: those of a release that has ended, moved to its archive. */
const MOVED_APT = /^E: Failed to fetch https?:\/\/(?:[\w-]+\.)*(?:debian\.org|ubuntu\.com)\/\S* +404\b|The repository 'https?:\/\/(?:[\w-]+\.)*(?:debian\.org|ubuntu\.com)\/[^'\n]*' (?:does not have|no longer has) a Release file/m;

/** All that mends `project`, which said `said` and did not come online, that `had` holds not yet: none where no rule knows. */
export function mendsOf(project: Project, said: string, knows: Knows, had: Set<string>): Mend[] {
  const plain = said.replace(/\x1b\[[0-9;]*m/g, "").replace(/^#\d+ [\d.]+ /gm, "");
  const changed = (k: string) => knows.changed?.includes(k) && !had.has(k);
  if (changed("torch") && (NEEDS_CARD.test(plain) || (knows.moved === "only" && !changed("mirrors")))) return [{ key: "torch", said: "It did not start with PyTorch's CPU build: rebuilding with the one its files specify." }];
  if (MOVED_APT.test(plain) && !had.has("archive") && mended(project, "archive", knows.files)) return [{ key: "archive", said: "" }];
  const as: Mend[] = knows.moved && changed("mirrors") ? [{ key: "mirrors", said: "Its build failed with packages from their original sources: rebuilding with the mirrors its files specify." }] : [];
  if (knows.moved === "only" || (as.length && UNFETCHED.test(plain))) return as;
  const own = project.kind === "compose" && textOf(project) === undefined, { files } = knows;
  const stacks = files.filter((f) => /(^|\/)(docker-)?compose[\w.-]*\.ya?ml$/.test(f)), stack = own ? stacks.map(knows.read).join("\n") : "",
    handed = own ? stacks.flatMap((c) => handedOf(knows.read(c)).map((f) => c.replace(/[^/]*$/, "") + f)) : [],
    takes = (k: string) => new RegExp(`\\$\\{?${k}(?!\\w)`).test(stack) || handed.some((f) => !(knows.there?.(f) ?? files.includes(f)));
  const from = (k: string) => { const all = [...stack.matchAll(new RegExp(`^\\s*(?:-\\s*)?["']?${k}["']?\\s*[:=]\\s*["']?\\$\\{(\\w+)(?::?-)?\\}["']?\\s*$`, "gm"))].map(([, name]) => name!); return all.length ? [...new Set(all)].filter((n) => !knows.given(n)) : [k]; };
  const unset = own ? (new RegExp(`^${UNSET}([\\w, ]+):`, "m").exec(plain)?.[1]?.split(", ") ?? []).filter((k) => !knows.given(k) && !NOT_MADE.test(k)) : [];
  const lacks = [...new Set([...unset, ...lacksOf(plain, knows).filter((k) => !own || takes(k) || !from(k).includes(k))])];
  const env = Object.fromEntries(lacks.flatMap((k) => { const v = shapedFor(files.includes("artisan") ? `${plain}\nlaravel` : plain, k, madeUpFor(k, knows.origin, knows.draw)); return v === undefined ? [] : from(k).map((n) => [n, v]); })), names = Object.keys(env);
  const module = [...plain.matchAll(/ModuleNotFoundError: No module named '([A-Za-z_]\w*)'/g)].at(-1)?.[1], tool = new RegExp(`\\b(${TOOLS}): (?:command )?not found`).exec(plain)?.[1], serve = serveOf(plain), python = pythonFor(plain), port = portOf(plain), listed = module && listedFor(module, knows), asked = askedFor(plain);
  const updates = own ? undefined : updatesOf(plain, knows);
  const unbuilt = unbuiltFor(plain).filter((k) => (k in env || knows.holds?.(k) || new RegExp(`^ {6}${k}: ."?`, "m").test(textOf(project) ?? "")) && !had.has(`built:${k}`) && mended(project, `built:${k}`, files) !== undefined);
  const unfound = own ? unfoundOf(plain) : undefined, tagged = unfound && (new RegExp(`(?<![\\w./]|(?<!:)-)${unfound.replace(/[^\w/-]/g, "\\$&")}(?::[\\w.-]+)?(?![\\w./-])`).exec(stack)?.[0] ?? unfound), makes = tagged && imageMadeBy(tagged, files, knows.read);
  const all: (Mend | "" | false | undefined)[] = [
    makes && { key: `image:${tagged}`, said: `Its Compose file runs the image ${tagged}, which no registry has: building it from its ${makes.file}.` },
    /\bcargo(?:: command)?(?:: not found| not found| ENOENT)|\brustup (?:toolchain install|target add)\b/.test(plain) && { key: "rust", said: "Its build needs Rust, which it does not install: installing it." },
    port && { key: `port:${port}`, said: `It listens on port ${port}, on localhost only: requests to its URL are forwarded there.` },
    names.length > 0 && { env, said: `It does not start without ${names.join(", ")}: generated, so that it starts. Whatever needs your real value works once you set it: --env ${names[0]}=...` },
    updates && { env: { [updates]: "true" }, said: `Its database has no tables yet, and it creates them only when told to: started with ${updates}=true.` },
    ...unbuilt.map((k, i) => ({ key: `built:${k}`, said: i ? "" : `Its build reads ${unbuilt.join(", ")}, which only its program had: now given to its build too.` })),
    /ERR_PNPM_IGNORED_BUILDS/.test(plain) && { key: "pnpm", said: "Its Dockerfile uses the latest pnpm, which now fails where older versions only warned that a package's script was not run: set to warn." },
    /\berror TS\d+/.test(plain) && { key: "types", said: "Its type check fails, which its pages do not need: building anyway." },
    /libGL\.so|libgthread|libglib-2/.test(plain) && /\bcv2\b/.test(plain) && { key: "cv2", said: "Its OpenCV build needs a display, which a server does not have: using the headless build instead." },
    knows.day && MOVED_ON.test(plain) && { key: `asof:${knows.day}`, said: `A package it does not pin has changed since it was written: installing its packages as of ${knows.day}, the day of its last commit.` },
    UNFOUND.test(plain) && { key: "finds", said: "Its compiled files import each other without the .js that Node.js asks for: started so that Node.js finds them." },
    python && { key: `runs:${python}`, said: `Its packages do not support the default Python: using Python ${python}, which they do.` },
    tool && { key: `tool:${tool}`, said: `It starts with ${tool}, which is missing from its dependencies: installing it.` },
    listed && { key: `listed:${listed}`, said: `It imports ${module}, which it lists only as a development dependency: installing ${listed} here too.` },
    !listed && module && !files.some((f) => f.split("/").some((d) => d.replace(/\.py$/, "") === module)) && { key: `python:${module}`, said: `It imports ${module}, which is missing from its dependencies: installing ${packageOf(module)}.` },
    asked && { key: `python:${asked}`, said: `It needs ${packageOf(asked)}, which is missing from its dependencies: installing it.` },
    serve && { key: `serve:${serve}`, said: `Started without a command, it lists them and exits: starting it with ${serve}.` },
  ];
  return all.flatMap((m) => (m && (!m.key || (!had.has(m.key) && mended(project, m.key, files) !== undefined)) ? [m] : []));
}

/** What a program says that ends because of another that may only be late: a server not up yet, a table not made yet. A trace of Java's or .NET's may hold it above
 * what is read of it. */
const LATE = /refused|ECONN|EHOSTUNREACH|ENOTFOUND|EAI_AGAIN|no such host|name or service|name resolution|could not translate|unreachable|time(?:d)?[ _-]?out|not (?:yet )?(?:ready|available|accepting)|starting up|shutting down|recovery mode|connect(?:ion|ing)?\b|reach|access denied for user|password authentication|does not exist|doesn't exist|no such table|unknown database|migrat|\bdial\b|broker|leader|quorum|retry|waiting|database|datasource|redis|mongo|postgres|mysql|\.java:\d|\bat \S+\(.*\)|frames omitted|Spring|\.cs:line|SqlException/i;
/** Whether a program begun again and again, whose last words are `now` and were `before` them, ends for a cause of its own, which no wait mends (28 Dec: 203 of the
 * 233 loops recorded, each waited for a minute). */
export const endsForGood = (times: number, before: string | undefined, now: string): boolean => {
  const last = (text: string) => text.trim().split("\n").at(-1)!.replace(/\d+/g, "0");
  return times >= 7 && before !== undefined && last(now) !== "" && last(before) === last(now) && !LATE.test(now);
};
