import { answers, projectOf, type Project } from "./project.js";

type Read = (file: string) => string;
export type Step = { at: string; run: string; does: "install" | "build" | "once" | "serve" };
/** What the author's page says, run as `project` in the folder `at`; `by` that page. */
export type Told = { at: string; project: Project; by: string };

const PAGES = [/^readme(\.en|\.us)?\.(md|mdx|rst|txt|markdown)$/i, /^readme[^/]*$/i, /^(agents|claude|contributing|development|install(ation)?|setup|quick-?start|getting-?started)\.md$/i, /^docs?\/(install(ation)?|setup|quick-?start|getting-?started|development|local[\w-]*|self-?host\w*)\.md$/i];
/** Parts of a page that say how to use it elsewhere, or how to work on it. */
const APART = /\b(tests?|testing|lint\w*|deploy\w*|publish\w*|releas\w*|benchmark\w*|troubleshoot\w*|uninstall\w*|upgrad\w*|windows|powershell|desktop|electron|mobile|android|ios|examples?|api reference|docker( compose)?|kubernetes|helm)\b/i;
/** A file its author made for a machine: it says all of how the project runs there. */
const MACHINE = /^((docker-)?compose(\.override)?\.ya?ml|Dockerfile|Procfile)$/;
const VENV = /^(python[\d.]*|py|uv)\s+(-m\s+)?venv\b|^(source|\.)\s+\S*activate\b|^(nvm|fnm|corepack|conda|mamba|pyenv|direnv|volta)\b/;
/** A command no program of the author's own begins: it is said by a word this reads. */
const words = (run: string) => run.replace(/^(\w+=("[^"]*"|'[^']*'|\S*)\s+)+/, "").trim();

/** The scripts and targets a folder's commands go by, each with what it runs. */
export function runsOf(run: string, at: string, files: string[], read: Read, seen = new Set<string>()): string {
  if (seen.has(`${at}\n${run}`)) return run;
  seen.add(`${at}\n${run}`);
  const of = (f: string) => (at ? `${at}/${f}` : f), has = (f: string) => files.includes(of(f)), said = words(run);
  const [, script] = /^(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?([\w:.-]+)/.exec(said) ?? [], target = /^(?:make|just|task)\s+([\w:.-]+)/.exec(said)?.[1];
  const parts = (text: string, to = at) => text.split(/\s*(?:&&|\|\||;|\n)\s*/).filter(Boolean).map((r) => runsOf(r.replace(/^[@-]+/, ""), to, files, read, seen)).join("\n");
  if (script && has("package.json")) {
    const all = scriptsOf(read(of("package.json"))), its = all[script === "start" || script === "test" || !/^(i|install|ci|add|exec|dlx|create|init|x)$/.test(script) ? script : ""];
    if (its) return `${run}\n${parts([all[`pre${script}`], its].filter(Boolean).join(" && "))}`;
  }
  if (target) for (const f of ["Makefile", "makefile", "GNUmakefile", "justfile", "Justfile"]) if (has(f)) {
    const text = read(of(f)).replace(/\r/g, ""), rule = new RegExp(`^@?${target.replace(/[.]/g, "\\.")}(?:\\s[^:\\n]*)?:(?!=)([^\\n=]*)\\n((?:[ \\t]+[^\\n]*\\n|\\n)*)`, "m").exec(`${text}\n`);
    if (rule) return [run, ...rule[1]!.replace(/#.*/, "").trim().split(/\s+/).filter((t) => t && t !== target).map((t) => runsOf(`make ${t}`, at, files, read, seen)), parts(rule[2]!.replace(/^\s+/gm, ""))].join("\n");
  }
  const sh = /^(?:(?:ba|z)?sh\s+)?(\.?\/?[\w./-]+\.sh)\b/.exec(said)?.[1]?.replace(/^\.\//, "");
  if (!sh || seen.has(of(sh))) return run;
  seen.add(of(sh));
  return has(sh) ? `${run}\n${parts(read(of(sh)).replace(/^\s*#.*$/gm, "").replace(/\\\n/g, " "))}` : run;
}
const scriptsOf = (text: string): Record<string, string> => { try { return (JSON.parse(text) as { scripts?: Record<string, string> }).scripts ?? {}; } catch { return {}; } };

/** What takes rows or files away, or acts elsewhere: a start that holds one is no start. */
export const HARMS = /\b(reset|drop(db)?|wipe|destroy|truncate|flushall|push --force|down -v|rm -rf (?!(\.\/)?(dist|build|out|\.next|node_modules)\b))\b|--(force-reset|accept-data-loss)\b/;
export const AFAR = /\b(terraform|vercel|netlify|wrangler (deploy|publish|secret)|flyctl|fly (deploy|launch)|heroku|kubectl|helm|aws|gcloud|az|gh|git (push|commit|tag)|npm publish|docker (push|login)|ssh|scp|rsync)\b/;
const SERVES = /(^|[\s;&|/])(vite( dev| preview| serve)?(?=\s|$)(?! build)|next (dev|start)|nuxt (dev|start|preview)|nuxi (dev|preview)|astro (dev|preview)|remix\S* (dev|vite:dev)|react-router dev|react-scripts start|ng serve|vue-cli-service serve|webpack(-dev-server| serve)|parcel (?!build)|rsbuild (dev|preview)|nest start|nodemon|ts-node-dev|gatsby develop|eleventy --serve|docusaurus start|vitepress dev|svelte-kit dev|expo start --web|wrangler (dev|pages dev)|uvicorn|gunicorn|hypercorn|daphne|granian|waitress-serve|flask\s(.*\s)?run|fastapi (run|dev)|(streamlit|chainlit|marimo|shiny|solara|reflex) run|(panel|bokeh) serve|gradio|manage\.py runserver|mkdocs serve|php -S|artisan serve|rails s(erver)?|puma|rackup|bin\/dev|mix phx\.server|spring-boot:run|quarkus:dev|bootRun|dotnet (run|watch)|cargo run|go run|air|deno (serve|task (dev|start|serve))|http-server|serve -s|concurrently|turbo (run )?dev)(?=\s|$)/;

/** A command as it is on a machine that has the project's own packages before all others. */
const plain = (run: string) => run.replace(/^\.?\/?(?:\.venv|venv|env)\/bin\//, "").replace(/^python3\.\d+\b/, "python3");

/** Whether `run` begins by a command the project itself installs (`[project.scripts]`). */
const isOwn = (run: string, files: string[], read: Read) => files.includes("pyproject.toml") && new RegExp(`^\\s*"?${words(run).replace(/^uv run (?:--\S+ )*/, "").split(/\s/)[0]!.replace(/[^\w-]/g, "")}"?\\s*=`, "m").test(/\[project\.scripts\]([^[]*)/.exec(read("pyproject.toml"))?.[1] ?? "");

/** What `run` does in the folder `at`; undefined where it is no step of these, or cannot run there. */
export function doesOf(run: string, at: string, files: string[], read: Read): Step["does"] | undefined {
  const said = words(run), all = runsOf(run, at, files, read), of = (f: string) => (at ? `${at}/${f}` : f), has = (f: string) => files.includes(of(f));
  if (!said || AFAR.test(all) || /<[\w -]+>|\.\.\.|your[-_]|[{}\\]|^[^\w.\/~]|[^\x00-\x7f]|https?:\/\/(?!localhost)|\bsudo\b|\|\s*(ba|z)?sh\b/i.test(said)) return undefined;
  const [first = "", second = ""] = said.split(/\s+/), script = /^(npm|pnpm|yarn|bun)$/.test(first) && !(has("package.json") && (scriptsOf(read(of("package.json")))[second === "run" ? said.split(/\s+/)[2] ?? "" : second])) ? undefined : /^(npm|pnpm|yarn|bun)$/.test(first);
  if (/^(npm|pnpm|yarn|bun)$/.test(first)) {
    if (/^(i|install|ci)$/.test(second) || said === "yarn") return has("package.json") && !said.split(/\s+/).slice(2).some((w) => !w.startsWith("-")) ? "install" : undefined;
    if (!script) return undefined;
  }
  if (/^(pip[\d.]*|uv pip|python[\d.]* -m pip) install\b/.test(said)) return /\s(-r|--requirement|-e|\.)(\s|$|\[)/.test(said) || files.length > 0 ? (/-r\s+(\S+)/.exec(said)?.[1] ?? "") && !has(/-r\s+(\S+)/.exec(said)![1]!) ? undefined : "install" : undefined;
  if (/^(uv sync|poetry install|pipenv install|pdm install|bundle install|composer install|mix deps\.get|go mod download|dotnet restore|cargo fetch)\b/.test(said)) return "install";
  if (/^cp\s+(-\w+\s+)?[\w./-]+\s+[\w./-]+$/.test(said)) return has(said.split(/\s+/).at(-2)!.replace(/^\.\//, "")) ? "once" : undefined;
  if (HARMS.test(all)) return undefined;
  const python = /^(?:uv run (?:--\S+ )*|poetry run |pipenv run )?python[\d.]* (?:-\w )*([\w./-]+\.py)\b/.exec(said)?.[1]?.replace(/^\.\//, ""), module = /^(?:uv run (?:--\S+ )*|poetry run )?python[\d.]* -m ([\w.]+)/.exec(said)?.[1]?.replaceAll(".", "/");
  const node = /^(?:node|bun|tsx|deno run)\s(?:--?\S+\s)*(\.?[\w./-]+\.[cm]?[jt]s)\b/.exec(said)?.[1]?.replace(/^\.\//, "");
  const file = python ?? node ?? (module && [`${module}.py`, `${module}/__main__.py`, `src/${module}/__main__.py`].find(has));
  if ((python || node) && !has(file!)) return undefined;
  const managed = /\bmanage\.py(?:\s+(\S+))?/.exec(said);
  if (managed) return managed[1] === "runserver" ? "serve" : /^(migrate|loaddata|seed\w*|createcachetable|compilemessages)$/.test(managed[1] ?? "") ? "once" : undefined;
  const [, page, app] = /\b(?:(?:streamlit|chainlit|marimo|shiny|solara) run|(?:panel|bokeh) serve|fastapi (?:run|dev))\s+([\w./-]+)|\b(?:uvicorn|gunicorn|hypercorn|daphne|granian)\s(?:.*\s)?([\w.]+):\w+/.exec(said) ?? [];
  if ((page && !has(page.replace(/^\.\//, ""))) || (app && !files.some((f) => new RegExp(`(^|/)${app.replaceAll(".", "/")}(\\.py|/__init__\\.py)$`).test(f)))) return undefined;
  if (SERVES.test(all)) return "serve";
  if (file) return answers(read(of(file))) || (module && answers(files.filter((f) => f.startsWith(of(file.replace(/[^/]*$/, ""))) && f.endsWith(".py")).map(read).join("\n"))) ? "serve" : /\b(create|init|seed|setup|migrat|load|prepare|generate|download)\w*/i.test(file) ? "once" : undefined;
  if (/^(?:uv run (?:--\S+ )*)?[\w-]+ (serve|server|web|ui)\b/.test(said) && isOwn(said, at ? files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)) : files, (f) => read(of(f)))) return "serve";
  if (/^(cargo build|go build|dotnet build|dotnet publish|mvn\S*|\.\/mvnw|\.\/gradlew|gradle)\b/.test(said)) return /\b(package|install|build|assemble)\b/.test(said) ? "build" : undefined;
  if (/\balembic upgrade\b|\bflask\b.*\bdb upgrade\b/.test(said)) return "once";
  if (script || /^(make|just|task|bash|sh|\.\/)/.test(said)) {
    const name = said.replace(/^(npm|pnpm|yarn|bun|make|just|task)\s+(run\s+)?/, "").split(/\s/)[0]!;
    if (all === run || /\b(tests?|lint|format|check|typecheck|e2e|storybook|bench\w*|release|desktop|electron|android|ios|tauri|publish)\b/i.test(name) || /\b(electron|tauri|expo|react-native)\b/.test(all)) return undefined;
    if (/^build(:(?!.*(android|ios|electron|desktop|win|mac|linux))[\w-]+)?$/.test(name)) return "build";
    if (/^(dev|start|serve|preview|web|up|run)(:[\w-]+)?$/.test(name)) return answers(all) || /\.listen\(|\b(node|bun|tsx|ts-node) \S/.test(all) ? "serve" : undefined;
    return name.split(/[^a-z]+/i).some((w) => /^(setup|init|initialize|migrate|migration|migrations|seed|generate|gen|prepare|bootstrap|download|fetch|db|codegen|env)$/i.test(w)) ? "once" : undefined;
  }
  return undefined;
}

/** The folder `path` leads to from `at`, both as `files` have them; undefined where it leads to none of theirs. */
const pathFrom = (at: string, path: string) => path.replace(/^["']|["']$/g, "").replace(/\/$/, "").split("/").reduce<string[] | undefined>((p, d) => (!p || (d === ".." && !p.length) ? undefined : d === ".." ? p.slice(0, -1) : d === "." || !d ? p : [...p, d]), at ? at.split("/") : [])?.join("/");

/** Each command a page says to run here, with the folder it is run in, in its order; `docker`: those of its parts on Docker too. */
function linesOf(page: string, files: string[], docker = false): { at: string; run: string }[] {
  const folders = new Set(files.flatMap((f) => f.split("/").slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join("/"))));
  const lines: { at: string; run: string }[] = [], text = page.replace(/\r/g, "");
  const cloned = new Set([...text.matchAll(/\bgit clone (?:\S+ +)*?\S*[/:]([\w.-]+?)(?:\.git)?\/?(?: +([\w][\w.-]*))?(?= *(?:$|&&|;|#))/gm)].map(([, name, into]) => into ?? name!));
  const inside = (path: string) => { const [, top, rest] = /^(?:\.\/)?([^/]+)\/(.+)$/.exec(path) ?? []; return top && cloned.has(top) ? rest! : path; };
  const to = (at: string, path: string): string | undefined => [pathFrom(at, path) ?? "", pathFrom("", path) ?? "", pathFrom("", inside(path)) ?? ""].find((d, i) => (d === "" && !i) || folders.has(d));
  let at = "", apart = 0;
  for (const m of text.matchAll(/^(#{1,6})\s+(.*)$|^([ \t]*)(`{3,}|~{3,})[ \t]*([\w-]*)[^\n]*\n([^]*?)^[ \t]*\4[ \t]*$/gm)) {
    if (m[1]) {
      if (apart && m[1].length > apart) continue;
      const title = docker ? m[2]!.replace(/\bdocker([ -]compose)?\b/gi, "") : m[2]!;
      apart = APART.test(title) && !/\b(run|start|install|setup|quick|develop|local)/i.test(title) ? m[1].length : 0;
      if (m[1].length <= 2) at = "";
      continue;
    }
    if (apart || !/^(sh|bash|shell|zsh|console|shell-session|shellscript|terminal|text|)$/i.test(m[5]!)) continue;
    const said = m[6]!.replace(/\\\n\s*/g, " ").split("\n").map((l) => l.trim().replace(/^(\$|%|>|❯|➜)\s+/, "").replace(/\s+#\s.*$|\s{2,}#.*$/, "")).filter((l) => l && !l.startsWith("#"));
    for (const line of said) for (const part of line.split(/\s*(?:&&|;)\s*/)) {
      const run = plain(part.trim()), cd = /^(?:cd|pushd)\s+(\S+)$/.exec(run)?.[1];
      if (/^git clone\b/.test(run)) at = "";
      else if (cd) at = to(at, cd) ?? at;
      else if (run) lines.push({ at, run });
    }
  }
  return lines;
}

/** The commands of a page that this can follow, each in the folder it is run in, in its order. */
export function stepsOf(page: string, files: string[], read: Read): Step[] {
  const steps: Step[] = [];
  for (const { at, run } of linesOf(page, files)) if (!VENV.test(run)) {
    const place = [at, ""].find((d) => doesOf(run, d, files, read)), does = place === undefined ? undefined : doesOf(run, place, files, read);
    if (does && !steps.some((s) => s.at === place && s.run === run)) steps.push({ at: place!, run, does });
  }
  return steps;
}

/** Each file of settings that a page of the project has made by copying another of its files (`cp .env.example api/.env`), with that other: nothing is run, and neither is outside its folder. */
export function copiesOf(files: string[], read: Read): Map<string, string> {
  const copies = new Map<string, string>(), is = (f: string | undefined): f is string => f !== undefined && (files.includes(f) || copies.has(f) || /(^|\/)\.env$/.test(f));
  for (const page of PAGES.flatMap((like) => files.filter((f) => like.test(f)))) for (const { at, run } of linesOf(read(page), files, true)) {
    const [, a, b] = /^cp\s+(?:-\w+\s+)*([\w./@-]+)\s+([\w./@-]+)$/.exec(run) ?? [];
    for (const d of a && b && !/^\//.test(a) && !/^\//.test(b) ? new Set([at, ""]) : []) {
      const from = pathFrom(d, a!), into = pathFrom(d, b!), to = into !== undefined && /(^|\/)\.{0,2}$/.test(b!) ? [into, a!.replace(/.*\//, "")].filter(Boolean).join("/") : into;
      if (!is(from) || !to || !/(^|\/|\.)env(\.[\w-]+)*$/.test(to)) continue;
      let first: string | undefined = from;
      while (first && first !== to) first = copies.get(first);
      if (!first && !copies.has(to)) copies.set(to, from);
      break;
    }
  }
  return copies;
}

/** A page's address its author opens, whose port says which of two programs is the page. */
const under = (at: string, files: string[]) => (at ? files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)) : files);
const within = (at: string, run: string) => (at ? `(cd ${at} && ${run})` : run);
export const quiet = (run: string) => `{ ${run}; } < /dev/null || echo ${JSON.stringify(`Its own step did not end well, and is passed over: ${run.replace(/["$`\\]/g, "")}`)} && bad=1; }`.replace("} < /dev/null || echo", "} < /dev/null || { echo");
export const PIP = /^(?:uv pip|pip[\d.]*|python[\d.]* -m pip) install\b/;
/** What a Python program is begun by. */
const PYTHONS = /^(python3?|uv run|poetry run|pipenv run|uvicorn|gunicorn|hypercorn|daphne|granian|waitress-serve|flask|fastapi|streamlit|chainlit|marimo|shiny|solara|panel|bokeh|reflex)\b/;
/** The Python its author makes its packages' folder by. */
const PYTHON = /(?:^|&&|;)\s*(?:\$ )?(?:uv venv\b.*--python[ =](3\.\d+)|uv python install (3\.\d+)|python(3\.\d+) -m venv)/m;

/** The folder whose own script a start comes to in the end: a workspace's top begins the one that serves (`pnpm --filter web dev`, `cd apps/web && vite`). */
function endsIn(run: string, at: string, files: string[], read: Read): string {
  const said = runsOf(run, at, files, read), prefix = at ? `${at}/` : "";
  const named = [...said.matchAll(/(?:--filter[ =]|-F |--workspace[ =]|-w |\bworkspace )["']?(@?[\w./-]+)/g)].map(([, n]) => n!), cds = [...said.matchAll(/(?:\bcd |--prefix[ =]|--cwd[ =]|-C )(?:\.\/)?([\w-]+(?:\/[\w-]+)*)/g)].map(([, d]) => prefix + d!);
  const folders = files.filter((f) => f.startsWith(prefix) && /\/package\.json$/.test(f) && !/(^|\/)node_modules\//.test(f)).map((f) => f.slice(0, -"/package.json".length));
  const its = [...new Set([...cds.filter((d) => folders.includes(d)), ...folders.filter((d) => named.some((n) => d === prefix + n.replace(/^\.\//, "") || new RegExp(`"name"\\s*:\\s*"${n.replace(/[.]/g, "\\.")}"`).test(read(`${d}/package.json`))))])];
  return its.length === 1 ? its[0]! : at;
}

/** How the author says the project of `files` is run: the program that serves as its files make it for a machine, with what the author does first. Where
 * the page says what comes before and no start this can follow, the start its files say (`guess`) comes after it. */
export function authorsOf(files: string[], read: Read, guess?: { at: string; project: Project }, kept?: string): Told | undefined {
  if (files.some((f) => MACHINE.test(f))) return undefined;
  const pages = PAGES.flatMap((like) => files.filter((f) => like.test(f))).map((page) => ({ page, steps: stepsOf(read(page), files, read) })).filter(({ steps }) => steps.length);
  const by = pages.find(({ steps }) => steps.some((s) => s.does === "serve")) ?? (guess && pages.find(({ steps }) => steps.some((s) => s.does !== "install")));
  if (!by) return undefined;
  const { steps, page } = by, starts = steps.filter((s) => s.does === "serve" && !/(^|[\s/])(examples?|tests?|playground)\//.test(`${s.at}/ ${s.run}`)).map((s) => ({ ...s, to: guess?.at === s.at ? s.at : endsIn(s.run, s.at, files, read) }));
  const start = starts.find((s) => s.to === guess?.at) ?? starts.find((s) => s.to === "") ?? starts[0], at = start?.to ?? guess?.at;
  if (at === undefined || (guess && (at !== guess.at ? guess.at === "" : guess.project.kind === "compose" && !guess.project.text))) return undefined;
  const own = under(at, files), its = (f: string) => read(at ? `${at}/${f}` : f), made = guess?.at === at ? guess.project : projectOf(own, its);
  if (made?.kind === "compose" && !made.text) return undefined;
  const run = words(start?.run ?? ""), python = own.some((f) => /\.py$/.test(f)) && (made?.kind === "app" || !made) && !own.includes("package.json"), by_ = PYTHONS.test(run) || isOwn(run, own, its);
  const web = made?.kind === "app" ? made.web ?? (own.includes("package.json") ? "npm start" : "python3 app.py") : undefined, program = (r: string) => /(?:(?:streamlit|chainlit|marimo|shiny|solara) run|(?:panel|bokeh) serve) (\S+?)(?:\.py)?(?=\s|$)|([\w.]+):\w+/.exec(r)?.slice(1).find(Boolean)?.replaceAll("/", ".");
  const says = python && start && start.at === at && by_ && (!web || (web !== run.replace(/^python /, "python3 ") && (made?.kind === "app" && !made.web ? true : program(run) !== undefined && program(web) !== undefined && program(run) !== program(web))));
  const first = pages[0]!.page === page ? steps : [...pages[0]!.steps, ...steps], before = start && first.some((s) => s.at === start.at && s.run === start.run) ? first.slice(0, first.findIndex((s) => s.at === start.at && s.run === start.run)) : first;
  const beside = at ? [] : before.filter((s) => s.at !== at && (s.does === "build" || (s.does === "install" && before.some((b) => b.at === s.at && b.does === "build"))));
  const once = [...new Set(before.filter((s) => s.does === "once" && s.at === at).map((s) => s.run))], version = python && !own.includes(".python-version") ? PYTHON.exec(read(page))?.slice(1).find(Boolean) : undefined;
  const begins = kept && doesOf(kept, at, files, read) === "serve" ? kept : start?.run;
  const list = python ? before.flatMap((s) => (s.at === at && s.does === "install" ? /\s-r\s+(\S+)/.exec(s.run)?.[1] ?? [] : [])).at(0) : undefined, itself = says && !own.includes("uv.lock") && isOwn(begins!, own, its);
  const packages = [list && !own.includes("requirements.txt") && !own.includes("uv.lock") && `cp ${list} requirements.txt`, itself && "printf '\\n-e .\\n' >> requirements.txt"].filter(Boolean).join(" && ");
  let project: Project | undefined = made?.kind === "app" && says ? { ...made, web: made.django ? made.web : begins } : made ?? (says ? { kind: "app", web: begins } : undefined);
  const php = /^php -S \S+(.*)$/.exec(run)?.[1];
  if (project?.kind === "compose") return php !== undefined && project.text ? { at, by: page, project: { ...project, text: project.text.replace(/^( +CMD ).*$/m, (_, c: string) => `${c}php -S 0.0.0.0:8080${php}`) } } : undefined;
  if (!project || (project.kind === "app" && project.worker)) return undefined;
  const build = [...beside.map((s) => within(s.at, s.run)), version && `echo ${version} > .python-version`, project.build, packages].filter(Boolean).join(" && ");
  const lists = python ? before.filter((s) => s.at === at && s.does === "install").map((s) => s.run.replace(PIP, "uv pip install")).concat(own.includes("requirements.txt") && !before.some((s) => s.at === at && s.does === "install") ? ["uv pip install -r requirements.txt"] : []) : own.includes("package.json") ? ["bun install"] : [];
  const copied = once.flatMap((r): [string, string][] => { const [, from, to] = /^cp (?:-\w+ )?(?:\.\/)?([\w./-]+) (?:\.\/)?((?:[\w-]+\/)*\.(?:env|dev\.vars)[\w.-]*)$/.exec(r) ?? []; return from && to ? [[from, to]] : []; }), settings = copied.filter(([, to]) => !own.includes(to));
  for (const r of [...once]) if (/^cp .*\s\S*\.(env|dev\.vars)[\w.-]*$/.test(r)) once.splice(once.indexOf(r), 1);
  const does = once.length ? [...(once.some((r) => !r.startsWith("cp ")) ? lists : []), ...once].map(quiet).join("; ") : undefined;
  return { at, by: page, project: { ...project, ...(build && { build }), ...(does && { once: does }), ...(settings.length && { settings }) } };
}
