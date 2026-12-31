/* What `up` does with a project's own words when it did not come online: a program most often ends by saying what it lacks, and what mends that is
   known. Each rule here reads that text and changes one thing, and the same way is run again on the same machine (28 Dec: of 339 strangers' projects
   that did not come online, about 40 named their own mend). The text only ever chooses among these rules: nothing in it is run, and no package is
   fetched by a name it alone gives. What is changed is kept with the machine by its `key`, so each later `up` of the project begins with it. */
import type { Project } from "./project.js";
import { decoupledOf, exampleOf } from "./needs.js";
import { NAMED, KNOWN } from "./project.js";
import { NEEDS_CARD } from "./torch.js";

/** One mend: what is changed of how it runs, by its `key`, or the settings made up for it, and what its owner is told. */
export type Mend = { key?: string; env?: Record<string, string>; said: string };
/** What is known of the project: its files' text, the settings it was given, its address, a new random value, and the day of its last commit. */
export type Knows = { files: string[]; read: (file: string) => string; given: (name: string) => boolean; holds?: (name: string) => boolean; origin: string; draw: () => string; day?: string; moved?: "any" | "only"; changed?: string[] };

const NAME = "[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+";
const LACKS = [
  new RegExp(`(?<![\\w$])(${NAME})(?!\\w)["'\`)\\]]*(?:\\s+(?:environment|env|variable|var|is|are|was|has|must|not|been|be|and|or|config\\w*|value|setting|to|a|["'\`]?${NAME}["'\`]?)\\b,?)*[\\s:]+["'\`]?(?:[Rr]equired|[Mm]issing|not set|not defined|not configured|not provided|not found|undefined|unset|empty|be set|be provided|be defined|be configured)`, "g"),
  // As a schema says it (zod), after the name.
  new RegExp(`(?<![\\w$])(${NAME})["'\`]?:\\s*(?:Too (?:small|short)|Required|Invalid (?:input|type|url|string)|String must contain (?:at least|exactly)|[Ee]xpected \\w+, received undefined)|(?<![\\w$])(${NAME}) must (?:be|have|contain) (?:at least |exactly |precisely |an? )?\\d+[- ](?:char|byte|hex)`, "g"),
  new RegExp(`(?:[Mm]issing|[Rr]equired?s?|[Ss]et|[Pp]rovide|[Dd]efine|[Cc]onfigure|[Nn]eeds?)\\b[^\\n]{0,60}?(?<![\\w$])(${NAME})(?!\\w)`, "g"),
];
/** A line that lacks nothing: it goes on without. */
const ASIDE_LINE = /\b(warn(ing)?|optional|default(s|ing)?|deprecated|disabled|skipp(ed|ing)|fall(s|ing)? back)\b/i;
/** `value`, 32 random bytes in hex, as the line that asks for `name` says its shape. */
const shapedFor = (said: string, name: string, value: string | undefined) => {
  // Laravel's own key says its shape before it.
  if (name === "APP_KEY" && /\bartisan\b|\blaravel\b/i.test(said) && value && /^[0-9a-f]{64}$/.test(value)) return `base64:${Buffer.from(value, "hex").toString("base64")}`;
  const line = said.split("\n").find((l) => l.includes(name) && /\b(fernet|base-?64)\b/i.test(l));
  // As long as it says it must be, no longer: a cipher's key of 32 characters is not one of 64.
  const long = Number(said.split("\n").filter((l) => l.includes(name) && !/\bat least\b|minimum|decode|\bor more\b/i.test(l)).map((l) => /\b(\d+)[- ](?:hex(?:adecimal)? )?(?:char|byte)/i.exec(l.slice(l.indexOf(name)))?.[1]).find(Boolean));
  if (!line && value && long >= 16 && long < value.length && /^[0-9a-f]{64}$/.test(value)) return value.slice(0, long);
  return line && value && /^[0-9a-f]{64}$/.test(value) ? Buffer.from(value, "hex").toString("base64").replace(/[+/]/g, (c) => (/fernet|url/i.test(line) ? (c === "+" ? "-" : "_") : c)) : value;
};
/** Settings no value made here stands in for: a store's address, with the store behind it, and what its machine or `up` says itself. */
const NOT_MADE = /(^|_)(DATABASE|DB|POSTGRES|PG|MYSQL|MARIADB|MONGO(DB)?|REDIS|SQL)(_\w+)?_?(URL|URI|DSN|HOST|PORT)$|^RUNTIME_/;

/** The settings `said` names as lacking, that the project's own files read. */
export function lacksOf(said: string, { files, read, given, holds }: Pick<Knows, "files" | "read" | "given" | "holds">): string[] {
  const names = new Set<string>();
  for (const line of said.split("\n")) if (!ASIDE_LINE.test(line)) {
    for (const how of LACKS) for (const [all, one, other] of line.matchAll(how)) for (const n of new Set([one ?? other!, ...(all.match(new RegExp(`(?<![\\w$])${NAME}(?!\\w)`, "g")) ?? [])])) names.add(n);
  }
  // Pydantic's own words, on two lines: a field's name, then that it is required.
  for (const [, k] of said.matchAll(/^(\w+)\n\s+(?:Field required \[type=missing|Input should be a valid \w+[^\n]*input_value='')/gm)) names.add(k!.toUpperCase());
  // Django's own reader of settings, by its whole sentence. And decouple, which ends at the first name nothing sets: all it insists on at once,
  // but what `up` has given its machine by then: a database's own user is never made up over.
  for (const [, k] of said.matchAll(/\bSet the ([A-Z]\w*) environment variable\b/g)) names.add(k!);
  if (/\bnot found\. Declare it as envvar\b/.test(said)) for (const k of decoupledOf(files, read, (n) => given(n) || (holds?.(n) ?? false)).insists) names.add(k);
  // A SvelteKit build ends at each name its code takes from its settings at build time and nothing sets, one file at a time: all of them at once.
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
  return /PREFIX$/.test(name) ? "api" : undefined;
}

/** The text `up` itself wrote of a program: its image and start. */
const textOf = (p: Project) => (p.kind === "compose" ? p.beside?.text ?? p.text : undefined);
const withText = (p: Project, text: string): Project => (p.kind !== "compose" ? p : p.beside ? { ...p, beside: { ...p.beside, text } } : { ...p, text });

/** The names a page's builder puts in the pages themselves, for every visitor to read: no secret is called so. */
const SHOWN = /^(NEXT_PUBLIC|NUXT_PUBLIC|VITE|PUBLIC|REACT_APP|GATSBY|EXPO_PUBLIC|VUE_APP)_/;
/** `text`, a program `up` wrote the image of, with settings of `names` given to the step that builds it: those made to be in its pages, or, `asked` for by name by
 * the build itself, any. No other: what a build is given stands in its image, and each package it installs may read it. */
export function builtWith(text: string, names: string[], asked = false): string {
  const at = text.search(/^ {8}RUN .*\bnpm run build\b/m), its = names.filter((k) => new RegExp(`^${NAME}$|^[A-Z]+$`).test(k) && !/^(PORT|HOST|HOSTNAME|PATH|HOME)$|(^|_)ENV$/.test(k) && (asked || SHOWN.test(k)) && !new RegExp(`^ {8}ARG ${k}$`, "m").test(text));
  if (at < 0 || !its.length) return text;
  const more = `${text.slice(0, at)}${its.map((k) => `        ARG ${k}\n`).join("")}${text.slice(at)}`, lines = its.map((k) => `        ${k}:${new RegExp(`^ {6}${k}:( .*)$`, "m").exec(text)?.[1] ?? ""}\n`).join("");
  return /^ {6}args:\n/m.test(more) ? more.replace(/^ {6}args:\n/m, (l) => l + lines) : more.replace(/^ {6}dockerfile_inline: \|\n/m, (l) => `      args:\n${lines}${l}`);
}
const OWN_IMAGE = /(^|\/)(Dockerfile[\w.-]*|[\w.-]+\.Dockerfile)$/;
/** The settings that the build of an image, by what it `said`, does not find. */
const unbuiltFor = (said: string): string[] => (/failed to solve|did not complete successfully/.test(said) ? [...new Set(said.split("\n").flatMap((l) => LACKS.flatMap((how) => [...l.matchAll(how)].map(([, one, other]) => one ?? other!))))].filter((k) => !k.startsWith("RUNTIME_")).sort() : []);

/** TypeScript's own check goes on past what it finds, writing what it compiles all the same: the bundler after it needs no more. */
const SOFT = `{ for b in $(find . -maxdepth 6 -path '*/node_modules/.bin/*' \\( -name tsc -o -name vue-tsc -o -name svelte-check \\)); do grep -q '^"$0.own"' "$b" || { mv "$b" "$b.own" && printf '#!/bin/sh\\n"$0.own" "$@" || true\\n' > "$b" && chmod +x "$b"; }; done; }`;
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
  // Packages of an older day build by what Python itself held until 3.12, and by its insides until 3.11.
  // Those built from C read inside Python's own numbers, which 3.11 and then 3.12 moved.
  if (/longintrepr\.h: No such file/.test(said)) return "3.10";
  if (/has no member named .?(ob_digit|curexc_\w+|use_tracing)\b/.test(said)) return "3.11";
  if (/No module named '?(distutils|imp)\b|`distutils` was removed/.test(said)) return "3.11";
  const tags = /only found wheels for `[^`]+` [^\n]*Python ABI tags?: ([`cp\d, ]+)/.exec(said)?.[1], [, least] = /does not satisfy Python>=3\.(\d+)/.exec(said) ?? [], [, under] = /does not satisfy Python(?:>=[\d.]+,)?<3\.(\d+)/.exec(said) ?? [];
  const minor = tags ? Math.max(...[...tags.matchAll(/cp3(\d+)/g)].map(([, m]) => Number(m)), 0) : under ? Number(under) - 1 : Number(least ?? 0);
  return minor >= 8 && minor <= 14 ? `3.${minor}` : undefined;
}

const TOOLS = "streamlit|gunicorn|uvicorn|gradio|hypercorn", START = /^( +CMD (?:exec )?\/bin\/(?:app|program))$/m;
/** The package that a list of the project's own names for `module`, in a group its start is not installed with (`debug_toolbar` is its `django-debug-toolbar`). */
export function listedFor(module: string, { files, read }: Pick<Knows, "files" | "read">): string | undefined {
  const its = module.toLowerCase().replaceAll("_", "-"), names = files.filter((f) => /^(pyproject\.toml|Pipfile|requirements[\w.-]*\.txt|requirements\/[\w.-]+\.txt)$/.test(f)).flatMap((f) => [...read(f).matchAll(/^\s*["']?([A-Za-z][\w.-]*)["']?\s*(?:\[[\w, -]*\])?\s*(?:[=<>~!]|["',]|$)/gm)].map(([, n]) => n!));
  const same = (n: string) => n.toLowerCase().replace(/[_.]/g, "-");
  return names.find((n) => same(n) === its) ?? names.find((n) => its.length > 3 && (same(n).endsWith(`-${its}`) || same(n) === `python-${its}` || same(n) === `py${its}`));
}
const packageOf = (module: string) => NAMED[module] ?? module.replaceAll("_", "-");
/** The module of a well-known package that a program ends for and names itself, as FastAPI does (`requires "python-multipart" to be installed`). */
const askedFor = (said: string) => {
  const its = /\brequires? ["'`]?([A-Za-z][\w.-]*)["'`]? to be installed\b/.exec(said)?.[1]?.toLowerCase();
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
/** `project` changed as `key` says, a mend it was given now or at an `up` before; undefined where it is not a project that takes it (its owner has said since how it runs). */
export function mended(project: Project, key: string, files: string[]): Project | undefined {
  const [rule, of = ""] = key.split(":"), text = textOf(project), build = project.kind === "compose" ? undefined : project.build;
  if (rule === "types") {
    const its = build ? soft(build) : text && soft(text, "$$");
    return !its || its === (build ?? text) ? undefined : build ? ({ ...project, build: its } as Project) : withText(project, its);
  }
  if (rule === "built") { const its = text && /^[A-Z][A-Z0-9_]*$/.test(of) ? builtWith(text, [of], true) : text; return its && its !== text ? withText(project, its) : undefined; }
  // The mirrors its files name are asked as they are ([`nearer`]).
  if (rule === "mirrors") return project;
  // Its PyTorch is the one its files name as they are ([`forCpus`]).
  if (rule === "torch") return project.kind === "compose" ? project : undefined;
  if (rule === "pnpm") return project.kind === "compose" && !text?.includes("dockerfile_inline") && files.some((f) => OWN_IMAGE.test(f)) ? project : undefined;
  if (rule === "serve") return text && START.test(text) && SERVES.split("|").includes(of) ? withText(project, text.replace(START, `$1 ${of}`)) : undefined;
  if (project.kind !== "app") return undefined;
  if (rule === "port") return /^\d{2,5}$/.test(of) ? { ...project, web: `python3 .runtime-relay.py ${of} & ${project.web ?? (files.includes("package.json") ? "npm start" : "python3 app.py")}` } : undefined;
  // Its packages are installed anew by that Python, once.
  if (rule === "runs") return /^3\.(8|9|1[0-4])$/.test(of) ? ({ ...project, build: [build, `echo ${of} > .python-version`, `{ [ "$(cat /app/.python-version 2> /dev/null)" = ${of} ] || rm -rf /app/.venv; }`].filter(Boolean).join(" && ") }) : undefined;
  if (rule === "tool") return project.web && new RegExp(`^(${TOOLS}) `).exec(project.web)?.[1] === of ? { ...project, web: `uv run --no-project --python python3 --with ${of} ${project.web}` } : undefined;
  if (!files.includes("requirements.txt") && !/> requirements\.txt/.test(build ?? "")) return undefined;
  const lists = (line: string): Project => ({ ...project, build: [build, line].filter(Boolean).join(" && ") });
  // The versions its author had: the newest of the day it was last worked on, each version it names still its own.
  if (rule === "asof") return /^20\d\d-\d\d-\d\d$/.test(of) && !files.includes("uv.toml") ? lists(`printf 'exclude-newer = "%s"\\n' ${of} > uv.toml && { cmp -s uv.toml /app/uv.toml || rm -rf /app/.venv; }`) : undefined;
  if (rule === "cv2") return lists(`sed -i -E 's/^(opencv(-contrib)?-python)([^-]|$)/\\1-headless\\3/' requirements.txt`);
  if (rule === "listed") return /^[A-Za-z][\w.-]*$/.test(of) ? lists(`printf '\\n%s\\n' ${of} >> requirements.txt`) : undefined;
  return rule === "python" && (KNOWN.has(of) || Object.hasOwn(NAMED, of)) ? lists(`printf '\\n%s\\n' ${packageOf(of)} >> requirements.txt`) : undefined;
}

/** What a package's manager says of one it could not fetch, or whose bytes are not its lock's. */
const UNFETCHED = /\b(404|403|410)\b|not found in (?:the )?(?:package )?(?:registry|index)|no matching (?:version|distribution)|no version (?:is )?matching|could not (?:find|resolve|fetch|transfer)|failed to (?:fetch|download|resolve)|unable to (?:locate|fetch|resolve)|integrity|(?:hash|checksum)(?:es)?\b.{0,20}\b(?:mismatch|do not match|failed)|EINTEGRITY|ETARGET/i;

/** All that mends `project`, which said `said` and did not come online, that `had` holds not yet: none where no rule knows. */
export function mendsOf(project: Project, said: string, knows: Knows, had: Set<string>): Mend[] {
  const plain = said.replace(/\x1b\[[0-9;]*m/g, "");
  const changed = (k: string) => knows.changed?.includes(k) && !had.has(k);
  if (changed("torch") && (NEEDS_CARD.test(plain) || (knows.moved === "only" && !changed("mirrors")))) return [{ key: "torch", said: "It did not come online with PyTorch's build for CPUs: built again with the one its files name." }];
  // Its build failed with its packages fetched from their sources, and says that one was not to be had: from its author's mirrors after all. Of one online already
  // (`only`) nothing but that is changed, whatever it says.
  const as: Mend[] = knows.moved && changed("mirrors") ? [{ key: "mirrors", said: "Its build did not end well with its packages fetched from their sources: built again with the mirrors its files name." }] : [];
  if (knows.moved === "only" || (as.length && UNFETCHED.test(plain))) return as;
  const own = project.kind === "compose" && textOf(project) === undefined, { files } = knows;
  // Its own Compose file says its programs' settings itself: only one it takes from outside can be given.
  const stack = own ? files.filter((f) => /(^|\/)(docker-)?compose[\w.-]*\.ya?ml$/.test(f)).map(knows.read).join("\n") : "",
    // A settings file of another name, which `up` makes there of its example, takes one as well.
    handed = [...stack.matchAll(/^\s*env_file:([^\n]*(?:\n\s*-[^\n]*)*)/gm)].flatMap(([, its]) => its!.match(/(?<![\w.\/-])[\w.\/-]*\.env[\w.-]*/g) ?? []).map((f) => f.replace(/^\.\//, "")),
    takes = (k: string) => new RegExp(`\\$\\{?${k}(?!\\w)`).test(stack) || /^\s*env_file:[^\n]*(\n\s*-[^\n]*)*?\.env\b(?!\.)/m.test(stack) || handed.some((f) => !files.includes(f) && files.some((e) => exampleOf(e) === f));
  // One its file hands on by another name from outside (`SERVICE_TOKEN: ${MIND_TOKEN}`) is given by that.
  const from = (k: string) => { const all = [...stack.matchAll(new RegExp(`^\\s*(?:-\\s*)?["']?${k}["']?\\s*[:=]\\s*["']?\\$\\{(\\w+)(?::?-)?\\}["']?\\s*$`, "gm"))].map(([, name]) => name!); return all.length ? [...new Set(all)].filter((n) => !knows.given(n)) : [k]; };
  const unset = own ? (/^Its Compose file does not start without a value for ([\w, ]+):/m.exec(plain)?.[1]?.split(", ") ?? []).filter((k) => !knows.given(k) && !NOT_MADE.test(k)) : [];
  const lacks = [...new Set([...unset, ...lacksOf(plain, knows).filter((k) => !own || takes(k) || !from(k).includes(k))])];
  const env = Object.fromEntries(lacks.flatMap((k) => { const v = shapedFor(files.includes("artisan") ? `${plain}\nlaravel` : plain, k, madeUpFor(k, knows.origin, knows.draw)); return v === undefined ? [] : from(k).map((n) => [n, v]); })), names = Object.keys(env);
  const module = [...plain.matchAll(/ModuleNotFoundError: No module named '([A-Za-z_]\w*)'/g)].at(-1)?.[1], tool = new RegExp(`\\b(${TOOLS}): (?:command )?not found`).exec(plain)?.[1], serve = serveOf(plain), python = pythonFor(plain), port = portOf(plain), listed = module && listedFor(module, knows), asked = askedFor(plain);
  const all: (Mend | "" | false | undefined)[] = [
    port && { key: `port:${port}`, said: `It serves at port ${port} of its own choice, and only its own machine may ask there: what comes to its address is handed on to it.` },
    names.length > 0 && { env, said: `It does not start without ${names.join(", ")}: made up, so that it starts. What needs your own works once you give it: --env ${names[0]}=...` },
    ...unbuiltFor(plain).filter((k) => knows.holds?.(k) || new RegExp(`^ {6}${k}: ."?`, "m").test(textOf(project) ?? "")).map((k) => ({ key: `built:${k}`, said: `Its build reads ${k}, which its program alone was given: given to its build too.` })),
    /ERR_PNPM_IGNORED_BUILDS/.test(plain) && { key: "pnpm", said: "Its Dockerfile takes the newest pnpm, which now ends where an older one only warned that a package's own script was not run: told to warn." },
    /\berror TS\d+/.test(plain) && { key: "types", said: "Its types do not check, which its pages do not need: built all the same." },
    /libGL\.so|libgthread|libglib-2/.test(plain) && /\bcv2\b/.test(plain) && { key: "cv2", said: "Its OpenCV draws on a screen, which no server has: the one made for servers takes its place." },
    knows.day && MOVED_ON.test(plain) && { key: `asof:${knows.day}`, said: `A package it names no version of has changed since it was written: its packages are installed as they were on ${knows.day}, the day of its last commit.` },
    python && { key: `runs:${python}`, said: `Its packages are not made for the Python here: run by Python ${python}, which they are.` },
    tool && { key: `tool:${tool}`, said: `It starts by ${tool}, which its own list of packages leaves out: installed.` },
    listed && { key: `listed:${listed}`, said: `It imports ${module}, which its own list names for development alone: ${listed} is installed here too.` },
    !listed && module && !files.some((f) => f.split("/").some((d) => d.replace(/\.py$/, "") === module)) && { key: `python:${module}`, said: `It imports ${module}, which its own list of packages leaves out: ${packageOf(module)} is installed.` },
    asked && { key: `python:${asked}`, said: `It needs ${packageOf(asked)}, which its own list of packages leaves out: installed.` },
    serve && { key: `serve:${serve}`, said: `Begun with no command, it lists them and ends: begun with ${serve}.` },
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
