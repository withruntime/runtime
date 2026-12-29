/* What a project's files tell another cloud of its pages, `up` does as it is told there: Vercel's and Netlify's install, build and folder, and the steps
   by which GitHub's own workflow builds what its Pages shows (28 Dec: of 339 strangers' projects that did not come online, 41 held such a file). */
import type { Project } from "./project.js";

type Read = (file: string) => string;
/** Pages as another cloud is told to build them. `first`: before what `up` makes of the project's other files; else only where no program of it serves. */
export type Told = { project: Project & { kind: "site" }; first: boolean; by: string };

/** Programs those steps begin that a site's machine does not hold, where the steps mean nothing. */
const LACKED = /(?:^|&&|\|\||[;|(]|\bcommand)\s*(?:sudo\s+)?(nix|docker|hugo|cargo|rustup|wasm-pack|dotnet|flutter|dart|(?:\.\/)?gradlew?|mvn|bundle|rake|gem|jekyll|mdbook|zola|sudo|apt|apt-get|brew|gh|pwsh|go|zig|swift|mix|just|task|mise)\b/m;
/** A check of the code, whose end says nothing of its pages. */
const CHECKS = /^(npm|pnpm|yarn|bun)( run)? ?(test|lint|check|typecheck|type-check|format)\b[^&|;\n]*$|\bplaywright (install|test)\b/;
/** The managers those steps name, where the machine has them under no name of their own. */
export const managers = (files: string[], read: Read) => {
  const its = /"packageManager"\s*:\s*"(pnpm@[\d.]+)/.exec(files.includes("package.json") ? read("package.json") : "")?.[1] ?? "pnpm@10";
  return `export CI=1 PIP_BREAK_SYSTEM_PACKAGES=1 PATH="$HOME/.local/bin:$PATH"; pnpm() { npx -y ${its} "$@"; }; yarn() { npx -y yarn@1 "$@"; }; export -f pnpm yarn`;
};
const inFolder = (at: string | undefined) => (at ?? "").replace(/^\.?\/|\/$/g, "").replace(/^\.$/, "");
const under = (at: string, path: string) => [at, inFolder(path)].filter(Boolean).join("/") || ".";
/** A folder of the project's own, by a name that no shell reads otherwise. */
const OWN = /^(?!.*(^|\/)\.\.(\/|$))[\w@.][\w@./-]*$/;
const site = (files: string[], read: Read, steps: string[], out: string): (Project & { kind: "site" }) | undefined =>
  !OWN.test(out) || /(^|\/)\.(next|netlify|vercel)(\/|$)/.test(out) || steps.some((s) => LACKED.test(s)) ? undefined : { kind: "site", build: [managers(files, read), ...steps.map((s) => `(set -e\n${s}\n)`)].join(" && "), out };

function vercelOf(files: string[], read: Read): Told | undefined {
  let its: { installCommand?: unknown; buildCommand?: unknown; outputDirectory?: unknown };
  try { its = JSON.parse(read("vercel.json")) as typeof its; } catch { return undefined; }
  if (typeof its.outputDirectory !== "string") return undefined;
  const say = (x: unknown, or: string | undefined) => (typeof x === "string" && x ? [x] : x === undefined && or ? [or] : []), scripts = files.includes("package.json") ? (JSON.parse(read("package.json")) as { scripts?: Record<string, string> }).scripts ?? {} : undefined;
  const install = scripts && (files.includes("pnpm-lock.yaml") ? "pnpm install" : files.includes("yarn.lock") ? "yarn install" : "bun install");
  const project = site(files, read, [...say(its.installCommand, install), ...say(its.buildCommand, scripts?.["vercel-build"] ? "npm run vercel-build" : scripts?.["build"] && "npm run build")], inFolder(its.outputDirectory) || ".");
  return project && { project, first: true, by: "vercel.json" };
}

function netlifyOf(files: string[], read: Read): Told | undefined {
  const build = /^\[build\][ \t]*\n((?:(?!\[).*\n?)*)/m.exec(read("netlify.toml"))?.[1] ?? "", of = (k: string) => new RegExp(`^\\s*${k}\\s*=\\s*(["'])(.*?)\\1\\s*(#.*)?$`, "m").exec(build)?.[2];
  const [base, command, publish] = [inFolder(of("base")), of("command"), of("publish")];
  if (!publish || (base && !OWN.test(base))) return undefined;
  const to = base ? `cd ${base} && ` : "", at = base ? `${base}/` : "", install = files.includes(`${at}package.json`) && command ? [`${to}${files.includes(`${at}pnpm-lock.yaml`) ? "pnpm install" : files.includes(`${at}yarn.lock`) ? "yarn install" : "bun install"}`] : [];
  const project = site(files, read, [...install, ...(command ? [`${to}${command}`] : [])], under(base, publish));
  return project && { project, first: true, by: "netlify.toml" };
}

/** The steps of the job that ends by giving GitHub Pages a folder, as its machine would run them. */
export function pagesOf(files: string[], read: Read): Told | undefined {
  for (const f of files.filter((f) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f))) {
    const text = read(f).replace(/\r/g, ""), end = text.search(/uses:\s*["']?actions\/upload-pages-artifact/);
    if (end < 0) continue;
    const from = [...text.slice(0, end).matchAll(/^ {2}[\w-]+:[ \t]*$/gm)].at(-1)?.index ?? 0, job = text.slice(from), wd = /^ {2,6}defaults:\s*\n\s+run:\s*\n(?:\s+shell:.*\n)?\s+working-directory:\s*["']?([^\s"']+)/m.exec(`${text.slice(0, from)}\n${job}`)?.[1];
    const parts = job.split(/\n(?=\s*- (?:name|uses|run|id|if|env|shell|working-directory|with):)/), last = parts.findIndex((p) => /uses:\s*["']?actions\/upload-pages-artifact/.test(p));
    const out = /^\s+path:\s*["']?([^\s"'#]+)/m.exec(parts[last] ?? "")?.[1] ?? "_site", steps: string[] = [];
    let known = true;
    for (const p of parts.slice(1, last)) {
      const [, , inline, block] = /^(\s*(?:- )?)run:[ \t]*(?:[|>][-+]?[ \t]*\n((?:.*\n?)*)|(.+))$/m.exec(p)?.map((x, i, all) => (i === 2 ? all[3] : i === 3 ? all[2] : x)) ?? [];
      if (inline === undefined && block === undefined) continue;
      const lines = (block ?? "").split("\n"), depth = /^ */.exec(lines.find((l) => l.trim()) ?? "")![0].length, end = lines.findIndex((l) => l.trim() && /^ */.exec(l)![0].length < depth);
      const run = (inline?.trim().replace(/^(["'])(.*)\1$/, "$2") ?? (end < 0 ? lines : lines.slice(0, end)).map((l) => l.slice(depth)).join("\n")).trim(), at = inFolder(/^\s*(?:- )?working-directory:\s*["']?([^\s"']+)/m.exec(p)?.[1] ?? wd);
      if (CHECKS.test(run)) continue;
      if (run.includes("${{") || /^\s*(?:- )?shell:\s*(pwsh|powershell|cmd)/m.test(p) || (at && !OWN.test(at))) { known = false; break; }
      steps.push(at ? `cd ${at}\n${run}` : run);
    }
    const project = known ? site(files, read, steps, inFolder(out) || ".") : undefined;
    if (project) return { project, first: false, by: f };
  }
  return undefined;
}

/** Exports what a function of one of these clouds is called by. */
const SERVES = /\bexport\s+default\b|\bexport\s+(?:async\s+)?(?:function|const|let|var)\s+(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|handler|fetch)\b|\bexport\s*\{|\bmodule\.exports\b|\bexports\.\w+\s*=/, PYTHONS = /^(class\s+handler\b|(handler|app)\s*=|from\s+\S+\s+import\s+.*\b(app|handler)\b)/m;
/** What only a function of Vercel's says, where no word of the project names that cloud: a library may keep a folder `api` too. */
const ANSWERS = /(\bexport\s+default|\bmodule\.exports\s*=)\s*(async\s+)?(function\b\s*\w*\s*)?\(\s*_?(req|request)\b|\bexport\s+(async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE)\b/;
/** The functions beside the pages of `files`: Vercel's in `api/` (`vercel`), Netlify's in their folder (`netlify=FOLDER`), as the site's own program is told of them;
 * and whether Cloudflare Pages' are there, which run by its own command line. A folder `api/` that no word of the project ties to Vercel, or that is a project of
 * its own, is a program's; with no program of any kind beside it (`alone`), one that answers a request is enough. */
export function functionsOf(files: string[], read: Read, alone = false): { kinds: string[]; pages: boolean } {
  const text = (f: string) => (files.includes(f) ? read(f) : ""), code = files.filter((f) => /\.([cm]?[jt]sx?|html|vue|svelte|astro)$/.test(f) && !/(^|\/)(node_modules|dist|build)\//.test(f));
  const vercels = files.filter((f) => /^api\/(?:[^_][^/]*\/)*[^_/][^/]*\.([cm]?[jt]sx?|py)$/.test(f) && !/\.(test|spec|d)\./.test(f)).filter((f) => (f.endsWith(".py") ? PYTHONS : SERVES).test(read(f)));
  const vercel = vercels.length > 0 && (files.includes("vercel.json") || (!files.includes("api/package.json") && (/["'@]vercel\b/.test(text("package.json")) || code.some((f) => !f.startsWith("api/") && /["'`]\/api\//.test(read(f))) || (alone && vercels.some((f) => ANSWERS.test(read(f)))))));
  const toml = text("netlify.toml"), said = /^\[functions\][^[]*?^\s*directory\s*=\s*["']([^"']+)/m.exec(toml)?.[1] ?? /^\[build\][^[]*?^\s*functions\s*=\s*["']([^"']+)/m.exec(toml)?.[1], dir = inFolder(said ?? "netlify/functions");
  const netlify = OWN.test(dir) && files.some((f) => f.startsWith(`${dir}/`) && /\.[cm]?[jt]s$/.test(f) && SERVES.test(read(f)));
  return { kinds: [...(vercel ? ["vercel"] : []), ...(netlify ? [`netlify=${dir}`] : [])], pages: files.some((f) => /^functions\/.*\.[cm]?[jt]sx?$/.test(f) && /\bexport\s+(?:async\s+)?(?:function|const)\s+onRequest/.test(read(f))) };
}

/** How another cloud is told to build the pages of `files`, where one is. */
export function cloudOf(files: string[], read: Read): Told | undefined {
  return (files.includes("vercel.json") ? vercelOf(files, read) : undefined) ?? (files.includes("netlify.toml") ? netlifyOf(files, read) : undefined) ?? pagesOf(files, read);
}
