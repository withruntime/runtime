import { HARMS, AFAR, PIP, quiet, runsOf } from "./authors.js";
import { managers } from "./clouds.js";
import { storesFor } from "./stores.js";
import { imageOf, projectOf, storedOf, tabledOf, type Way } from "./project.js";
import { PAGE_AT, type Front } from "./whole.js";

type Read = (file: string) => string;
type Said = { start?: string; build?: string; root?: string; dockerfile?: string; context?: string; release?: string; python?: string };

/** The value of `key` in the YAML `text`: quoted, plain, or a block of lines below it. */
function yaml(text: string, key: string): string | undefined {
  const m = new RegExp(`^([ \\t]*(?:-[ \\t]+)?)${key}:[ \\t]*(.*)$`, "m").exec(text);
  if (!m) return undefined;
  const head = m[2]!.trim(), lines: string[] = [];
  if (/^[|>][-+\d]*\s*(#.*)?$/.test(head)) {
    for (const l of text.slice(m.index + m[0].length + 1).split("\n")) if (!l.trim() || /^[ \t]*/.exec(l)![0].length > m[1]!.length) lines.push(l.trim()); else break;
    return lines.join(head[0] === "|" ? "\n" : " ").trim() || undefined;
  }
  return (/^(["'])(.*?)(?<!\\)\1\s*(?:#.*)?$/.exec(head)?.[2]?.replace(/\\"/g, '"') ?? head.replace(/(^|\s+)#.*$/, "")).trim() || undefined;
}
/** The lines of the table `[name]` of the TOML `text`. */
const tableOf = (text: string, name: string): string =>
  new RegExp(`^[ \\t]*\\[${name.replaceAll(".", "\\.")}\\][ \\t]*(?:#.*)?\\n((?:(?![ \\t]*\\[[\\w".-]+\\]|[ \\t]*\\[\\[)[^\\n]*\\n?)*)`, "m").exec(text)?.[1] ?? "";
/** The value of `key` in the table `[name]` of the TOML `text`, a list's as commands one after another. */
function toml(text: string, name: string, key: string): string | undefined {
  const [, long, , plain, list] = new RegExp(`^[ \\t]*${key}[ \\t]*=[ \\t]*(?:(?:"""|''')([^]*?)(?:"""|''')|(["'])(.*?)(?<!\\\\)\\2|\\[([^\\]]*)\\])`, "m").exec(tableOf(text, name)) ?? [];
  return (long ?? plain?.replace(/\\"/g, '"') ?? (list && [...list.matchAll(/(["'])(.*?)(?<!\\)\1/g)].map(([, , c]) => c!).filter((c) => c !== "...").join("\n")))?.trim() || undefined;
}
/** The first of the `services` of the YAML `text` that visitors reach, by `web`. */
function serviceOf(text: string, web: (its: string) => boolean): string {
  const under = /^([ \t]*)services:[ \t]*\n((?:\1(?:[ \t]+|-).*\n?|[ \t]*\n)*)/m.exec(text)?.[2] ?? "", depth = /^([ \t]*)-/m.exec(under)?.[1];
  return depth === undefined ? "" : (`\n${under}`.split(`\n${depth}-`).slice(1).map((s) => `${depth} ${s}`).find(web) ?? "");
}
const plainly = (text: string) => text.replace(/\r/g, "").replace(/^\s*#.*$/gm, "");
const trimmed = (path: string | undefined) => path?.replace(/^\.\//, "").replace(/\/$/, "");

/** What a Render blueprint, `text`, says of its first web service: its Dockerfile and the folder it is built in, or its
 * start and the folder that is run from, each path from the repository's top. */
export function renderOf(text: string): { dockerfile?: string; context?: string; start?: string; root?: string } {
  const first = /^\s*-\s*type:\s*web\b[^]*?(?=^\s*-\s*type:|(?![^]))/m.exec(plainly(text))?.[0] ?? "";
  const [dockerfile, context, start, root] = [trimmed(yaml(first, "dockerfilePath")), trimmed(yaml(first, "dockerContext")), lineOf(yaml(first, "startCommand")), trimmed(yaml(first, "rootDir"))];
  return { ...(dockerfile && { dockerfile }), ...(context && { context }), ...(start && { start }), ...(root && root !== "." && { root }) };
}

/** The services of Railway's own settings in TypeScript, `text`, each by what it says at a key: a text, a list's as lines, "" where it says another thing there. */
export function railwayOf(text: string): ((key: string) => string | undefined)[] {
  const code = text.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[^]*?\*\//g, (_, s: string | undefined) => s ?? "");
  return [...code.matchAll(/\bservice\(\s*(["'`])(.*?)\1\s*,\s*(?=\{)/g)].map((m) => {
    const from = m.index + m[0].length;
    let deep = 0, to = from;
    for (const [c] of code.slice(from).matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|[^"'`]/g)) if (to += c.length, c === "{") deep++; else if (c === "}" && !--deep) break;
    const its = code.slice(from, to), texts = (list: string) => [...list.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map(([, , v]) => v!.replace(/\\(["'`$\\])/g, "$1"));
    return (key) => {
      if (key === "name") return m[2];
      if (key === "image") return /\bsource:\s*image\(/.test(its) ? "" : undefined;
      const said = new RegExp(`(?:^|[{,\\s])["']?(?:${key})["']?\\s*:\\s*(\\[[^\\]]*\\]|(["'\`])(?:\\\\.|(?!\\2)[^\\\\])*\\2)?`).exec(its);
      return said ? texts(said[1] ?? "").join("\n") : undefined;
    };
  });
}

/** Each file by its host, in the order they are asked. */
const HOSTS: [file: RegExp, said: (text: string) => Said][] = [
  [/^render\.ya?ml$/, (t) => {
    const its = serviceOf(plainly(t), (s) => /^\s*type:\s*["']?web\b/m.test(s) && !/^\s*(runtime|env):\s*["']?static\b/m.test(s)), of = (k: string) => yaml(its, k);
    return { start: of("startCommand"), build: of("buildCommand"), root: of("rootDir"), dockerfile: of("dockerfilePath"), context: of("dockerContext"), release: of("preDeployCommand"), python: /-\s*key:\s*["']?PYTHON_VERSION["']?\s*\n\s*value:\s*["']?(\d+\.\d+)/.exec(its)?.[1] };
  }],
  [/^\.railway\/railway\.[cm]?[jt]s$/, (t) => {
    const its = railwayOf(t).filter((s) => !s("cronSchedule") && s("image") === undefined), one = its.find((s) => s("healthcheck(?:Path)?") || s("domains") !== undefined) ?? its[0];
    return one ? { start: one("start(?:Command)?|command"), build: one("build(?:Command)?"), root: one("root(?:Directory)?"), dockerfile: one("dockerfilePath"), release: one("preDeploy(?:Command)?") } : {};
  }],
  [/^railway\.json$/, (t) => {
    let its: { build?: Record<string, unknown>; deploy?: Record<string, unknown> };
    try { its = JSON.parse(t) as typeof its; } catch { return {}; }
    const of = (x: unknown) => (typeof x === "string" ? x : Array.isArray(x) ? x.join("\n") : undefined);
    return { start: of(its.deploy?.["startCommand"]), build: of(its.build?.["buildCommand"]), dockerfile: of(its.build?.["dockerfilePath"]), release: of(its.deploy?.["preDeployCommand"]) };
  }],
  [/^railway\.toml$/, (t) => ({ start: toml(t, "deploy", "startCommand"), build: toml(t, "build", "buildCommand"), dockerfile: toml(t, "build", "dockerfilePath"), release: toml(t, "deploy", "preDeployCommand") })],
  [/^\.do\/(app|deploy\.template)\.ya?ml$/, (t) => {
    const its = serviceOf(plainly(t), () => true), of = (k: string) => yaml(its, k);
    return { start: of("run_command"), build: of("build_command"), root: of("source_dir"), dockerfile: of("dockerfile_path") };
  }],
  [/^fly\.toml$/, (t) => ({ start: toml(t, "processes", "(?:app|web)"), dockerfile: toml(t, "build", "dockerfile"), release: toml(t, "deploy", "release_command") })],
  [/^nixpacks\.toml$/, (t) => ({ start: toml(t, "start", "cmd"), build: toml(t, "phases.build", "cmds") })],
  [/^zbpack(\.[\w-]+)?\.json$/, (t) => {
    let its: Record<string, unknown>;
    try { its = JSON.parse(t) as typeof its; } catch { return {}; }
    const of = (k: string) => (typeof its?.[k] === "string" ? its[k] : undefined);
    return { start: of("start_command"), build: of("build_command"), root: of("app_dir") };
  }],
  [/^app\.ya?ml$/, (t) => (/^runtime:\s*["']?(python|nodejs|ruby|php)/m.test(t) ? { start: yaml(plainly(t), "entrypoint"), python: /^runtime:\s*["']?python3(\d+)/m.exec(t)?.[1]?.replace(/^/, "3.") } : {})],
];

/** Commands on lines of their own as one line, each begun where the one before it ended well; none of a script with a shape of its own. */
function lineOf(text: string | undefined): string | undefined {
  const lines = text?.replace(/\\\n\s*/g, " ").replace(/(&&|\|\||;)\s*\n\s*/g, "$1 ").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  return !lines?.length || (lines.length > 1 && lines.some((l) => /^(if|for|while|case|function)\b|<<|\{$/.test(l))) ? undefined : lines.join(" && ");
}

const MACHINE = /^((docker-)?compose(\.override)?\.ya?ml|Dockerfile|Procfile)$/;
/** Pages alone, handed out by a program: a site is that with no machine to pay for. */
const STATIC = /^(npx (-y |--yes )?)?(serve|http-server)\s|\bvite preview\b/m;
/** What its own `package.json` says is what is read there already. */
const OWN_START = /^(npm|pnpm|yarn|bun) (run )?start$/;
const INSTALLS = /^((npm|pnpm|yarn|bun) (i|install|ci)( --?[\w=-]+)*|yarn|corepack enable|uv sync\b.*|poetry install\b.*|pipenv install\b.*|bundle install\b.*|composer install\b.*)$/;
/** Steps on a database's rows or tables: its owner's to run ([`Way.release`]). */
const ROWS = /migrat|\bdb[: ]|seed|loaddata|createsuperuser|alembic|prisma db/i;

/** The ways that the project's files for other hosts say, the first the one to try. None where a file made for a machine is at its top, which says all of it.
 * `first`: the way of its other files. They stand beside those ways and never among them: what is online is found by those as ever. */
export function waysThere(files: string[], read: Read, given: string[] = [], first?: Way): Way[] {
  if (files.some((f) => MACHINE.test(f)) || (first?.project.kind === "app" && first.project.worker)) return [];
  const parts = partsOf(files, read);
  return [...(parts ? [parts] : []), ...HOSTS.flatMap(([like, of]) => files.filter((f) => like.test(f)).flatMap((by) => { const way = wayOf(of(read(by).replace(/\r/g, "")), files, read, given, first); return way && (!first || way.at !== first.at || JSON.stringify(way.project) !== JSON.stringify(first.project)) ? [{ ...way, host: by }] : []; }))];
}

/** A project of several parts, each of which says in a file of its own, Replit's, which paths are its, how it is built, and once it is published how it
 * begins or which folder of files it is: all of them at one address, as there. What such a file leaves out, the part's own scripts say. A part that says
 * nothing of being published is its author's alone. */
function partsOf(files: string[], read: Read): Way | undefined {
  const front: Front = { run: [], parts: [] }, builds: string[] = [], scripts: string[] = [], folders: string[] = [], MINE = /^((?:[\w@.-]+\/)*[\w@.-]+)\/\.replit-artifact\/artifact\.toml$/;
  type Package = { name?: string; scripts?: Record<string, string> };
  const listOf = (at: string): Package => (files.includes(`${at}/package.json`) ? (JSON.parse(read(`${at}/package.json`)) as Package) : {}), quoted = (w: string) => (/^[\w@%+=:,./-]+$/.test(w) ? w : `'${w.replaceAll("'", `'\\''`)}'`);
  for (const f of files.filter((f) => MINE.test(f)).sort()) for (const text of plainly(read(f)).split(/^[ \t]*\[\[services\]\][ \t]*$/m).slice(1)) {
    if (!/^[ \t]*\[services\.production\b/m.test(text)) continue;
    const at = MINE.exec(f)![1]!, p = listOf(at), top = `[it]\n${text}`, said = (table: string, key: string) => toml(table === "it" ? top : text, table, key);
    const command = (table: string, key: string) => {
      const its = said(table, key), list = its !== undefined && new RegExp(`^[ \\t]*${key}[ \\t]*=[ \\t]*\\[`, "m").test(tableOf(text, table)), line = list ? its.split("\n").map(quoted).join(" ") : its;
      const [, name, script] = /^(?:pnpm|yarn|npm)\s+(?:--filter|-F|workspace|-w|--workspace)[ =](\S+)\s+(?:run\s+)?([\w:-]+)$/.exec(line ?? "") ?? [], of = name && files.flatMap((x) => /^(.+)\/package\.json$/.exec(x)?.[1] ?? []).find((d) => listOf(d).name === name);
      return of ? { at: of, run: `npm run ${script}` } : line ? { at: "", run: line } : undefined;
    };
    const env = (...tables: string[]) => Object.assign({}, ...tables.map((x) => Object.fromEntries([...tableOf(text, x).matchAll(/^[ \t]*"?([A-Za-z_]\w*)"?[ \t]*=[ \t]*"([^"\n]*)"/gm)].map(([, k, v]) => [k!, v!])))) as Record<string, string>;
    const paths = (said("it", "paths") ?? toml(`[it]\n${plainly(read(f))}`, "it", "previewPath"))?.split("\n"), dir = trimmed(said("services.production", "publicDir")), local = /^[ \t]*localPort[ \t]*=[ \t]*(\d+)/m.exec(text)?.[1] ?? "8080";
    const build = command("services.production", "build") ?? command("services.production.build", "args") ?? (p.scripts?.["build"] ? { at, run: "npm run build" } : undefined);
    const start = dir ? undefined : command("services.production", "run") ?? command("services.production.run", "args") ?? (p.scripts?.["start"] ? { at, run: "npm start" } : undefined);
    const its = [build, start].flatMap((c) => (c ? [runsOf(c.run, c.at, files, read)] : [])).join("\n");
    if (!paths?.length || (!dir && !start) || (dir && /^\/|(^|\/)\.\.(\/|$)/.test(dir)) || HARMS.test(its) || AFAR.test(its)) return undefined;
    const on = paths.flatMap((x) => { const bare = x.replace(/\/?\**$/, ""); return bare ? [`=${bare}`, `${bare}/`] : ["/"]; });
    if (build) builds.push(`(${Object.entries({ PORT: local, BASE_PATH: paths[0]!, ...env("services.env", "services.production.env", "services.production.build.env") }).map(([k, v]) => `[ -n "\${${k}+x}" ] || export ${k}=${quoted(v)}; `).join("")}${build.at && `cd ${build.at} && `}${build.run})`);
    if (dir) front.parts.push({ on, dir: dir.startsWith(`${at}/`) ? dir : `${at}/${dir}`, ...(!/^[ \t]*\[\[services\.production\.rewrites\]\]/m.test(text) && { bare: true as const }) });
    else { const port = 8081 + front.run.length; front.run.push({ ...start!, port, env: env("services.env", "services.production.env", "services.production.run.env") }), front.parts.push({ on, to: port }); }
    scripts.push(its), folders.push(at);
  }
  if (!front.parts.length || storesFor(files, read)) return undefined;
  const pnpm = files.includes("pnpm-workspace.yaml"), build = [managers(files, read), `${pnpm ? "pnpm install --no-frozen-lockfile" : files.includes("package.json") ? "bun install" : "true"} && ${[...builds, "rm -f package.json"].join(" && ")}`].join("; "), host = "artifact.toml";
  if (!front.run.length) return front.parts.length === 1 && front.parts[0]!.on[0] === "/" ? { at: "", host, project: { kind: "site", build, from: folders[0]! } } : undefined;
  return { at: "", host, project: { kind: "app", build, web: `node ${PAGE_AT}`, front, ...tabledOf(files, read, scripts.join("\n")) } };
}

function wayOf(said: Said, files: string[], read: Read, given: string[], first?: Way): Way | undefined {
  const clean = (p: string | undefined) => trimmed(p?.replace(/^\/+(app\/)?/, ""))?.replace(/^\.$/, "") ?? "", under = (at: string) => (at ? files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)) : files);
  let at = clean(said.root);
  if (/(^|\/)\.\.(\/|$)/.test(at) || !under(at).length) return undefined;
  const release = lineOf(said.release), its = (f: string) => read(at ? `${at}/${f}` : f), also = release ? { release } : {};
  if (said.dockerfile) {
    const file = clean(said.dockerfile), held = at && files.includes(`${at}/${file}`) ? `${at}/${file}` : files.includes(file) ? file : undefined;
    if (!held) return undefined;
    const context = clean(said.context) || (held.startsWith(`${at}/`) ? at : "");
    if (context && held === `${context}/Dockerfile`) { const project = projectOf(under(context), (f) => read(`${context}/${f}`)); return project && { at: context, project, ...also }; }
    return { at: "", project: imageOf(held, context, read), ...also };
  }
  let run = lineOf(said.start)?.replace(/^(?:ba|z)?sh\s+-l?c\s+(["'])((?:(?!\1).)*)\1$/, "$2");
  for (let to: RegExpExecArray | null; run && (to = /^cd\s+["']?([\w./@-]+)["']?\s*(?:&&|;)\s*([^]+)$/.exec(run)); run = to[2]) {
    const down = clean(to[1]), next = [at, down].filter(Boolean).join("/");
    if (!down) continue;
    if (/(^|\/)\.\.(\/|$)/.test(next) || !under(next).some((f) => /^(package\.json|requirements\.txt|pyproject\.toml|Pipfile|Gemfile|composer\.json)$/.test(f))) break;
    at = next;
  }
  const own = under(at).filter((f) => !MACHINE.test(f) && !HOSTS.some(([like]) => like.test(f)));
  if (!run || !own.length || /^echo\b|\bheroku-php-|\bcd\s+["']?(\/|\S*\.\.)|<[\w -]+>|\{\{/.test(run)) return undefined;
  const all = runsOf(run, at, files, read);
  if (HARMS.test(all) || AFAR.test(all) || (first?.project.kind === "site" && STATIC.test(all))) return undefined;
  const own_ = OWN_START.test(run) ? own : [...own, "Procfile"], reads = (f: string) => (f === "Procfile" ? `web: ${run}\n` : its(f)), made = projectOf(own_, reads);
  if (!made || made.kind === "site" || (made.kind === "compose" && (!made.text || !made.text.includes(run.replaceAll("$", "$$$$"))))) return undefined;
  const project = made.kind === "app" && !OWN_START.test(run) ? { ...made, web: made.web ?? run } : made;
  if (project.kind === "app") {
    const { worker: _, ...rest } = project, { steps, away } = stepsOf(said.build, at, files, read), python = !own.includes("package.json");
    const from = clean(said.root), line = away && !python && from !== at ? lineOf(said.build)!.split(/\s*&&\s*/).filter((s) => !ROWS.test(s)).join(" && ") : undefined, every = under(from).filter((f) => !MACHINE.test(f)), of = (f: string) => read(from ? `${from}/${f}` : f);
    if (line && !HARMS.test(runsOf(line, from, files, read)) && !AFAR.test(line)) {
      const whole = { kind: "app" as const, build: line, web: lineOf(said.start)! };
      return { at: from, project: { ...whole, build: `${managers(every, of)} && ${line}` }, ...storedOf(whole, every, of, given, undefined, false, whole), says: whole, view: [every, of], ...also };
    }
    const list = steps.map((s) => /\s(?:-r|--requirement)[ =]?(\S+)/.exec(s)?.[1]?.replace(/^\.\//, "")).find((f) => f && f !== "requirements.txt" && own.includes(f)), more = steps.filter((s) => !INSTALLS.test(s) && !PIP.test(s) && !ROWS.test(s) && !/\bcollectstatic\b|\bpip[\d.]* install\b/.test(s) && !(rest.build ?? "").includes(s.replace(/^(pnpm|yarn|bun) (run )?/, "npm run ")));
    const lists = list && !own.some((f) => /^(requirements\.txt|uv\.lock|pyproject\.toml)$/.test(f)) ? `cp ${list} requirements.txt` : undefined;
    const version = python && /^3\.(8|9|1[0-4])$/.test(said.python ?? "") && !own.some((f) => /^(\.python-version|runtime\.txt|pyproject\.toml|Pipfile)$/.test(f)) ? `echo ${said.python} > .python-version` : undefined;
    const adds = python || !more.length ? [] : rest.build ? more : [...(steps.some((s) => INSTALLS.test(s)) ? [] : ["bun install"]), ...steps.filter((s) => INSTALLS.test(s) || more.includes(s))];
    const build = [version, lists, rest.build, ...(adds.length ? [managers(own, its), ...adds] : [])].filter(Boolean).join(" && "), says_ = [version, lists, rest.build, ...adds].filter(Boolean).join(" && "), once = python && more.length ? [...(lists || own.includes("requirements.txt") ? ["uv pip install -r requirements.txt"] : []), ...more].map(quiet).join("; ") : undefined;
    const says = { ...rest, ...(says_ && { build: says_ }), ...(once && { once }) };
    return { at, project: { ...says, ...(build && { build }) }, ...storedOf(says, own_, reads, given, undefined, false, says), says, view: [own_, reads], ...also };
  }
  return { at, project, ...storedOf(project, own_, reads, given), view: [own_, reads], ...also };
}

/** The steps of a build, those of a script of the project's among them, as they are run in the folder `at`: what is done in another within it is one step,
 * whole; `away`, whether some is done in one beside it. */
function stepsOf(build: string | undefined, at: string, files: string[], read: Read): { steps: string[]; away: boolean } {
  const parts = (text: string | undefined): string[] => (lineOf(text) ?? "").split(/\s*(?:&&|;)\s*/).filter(Boolean), before = at ? `${at}/` : "", steps: string[] = [];
  let away = "", over = false;
  for (const p of parts(build).flatMap((p) => { const sh = /^(?:(?:ba)?sh\s+)?(?:\.\/)?([\w./-]+\.sh)$/.exec(p)?.[1], f = sh && [`${before}${sh}`, sh].find((x) => files.includes(x)); return f ? parts(read(f).replace(/\r/g, "")) : [p]; })) {
    const to = /^cd\s+["']?(?:\.\/)?([\w./@-]+?)\/?["']?$/.exec(p)?.[1];
    if (to) { away = to === at || to === "." || to === ".." || at.endsWith(`/${to}`) ? "" : to; continue; }
    if (/^(set -|echo\b|chmod\b|rm -rf node_modules|export\b)/.test(p) || HARMS.test(p) || AFAR.test(p)) continue;
    const within = away && files.some((f) => f.startsWith(`${before}${away}/`)) ? `cd ${away} && ` : "";
    if (away && !within) { over ||= files.some((f) => f.startsWith(`${away}/`)); continue; }
    const last = steps.at(-1);
    if (within && last?.startsWith(`(${within}`)) steps[steps.length - 1] = `${last.slice(0, -1)} && ${p})`;
    else steps.push(within ? `(${within}${p})` : p);
  }
  return { steps, away: over };
}
