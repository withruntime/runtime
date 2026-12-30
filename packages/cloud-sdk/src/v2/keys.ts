/* Which of a project's keys its app never holds. A key of a vendor whose name says where it goes (`OWN_HOSTS`: OPENAI_API_KEY to api.openai.com)
   is given to a new app as a secret of its own: the app has a placeholder in its place, in its environment and in every .env sent, and the key goes in on
   the way to that vendor alone. A key whose own code would break so is known first, by what the code says ([`keptPlain`]), and stays as it is. */
import { OWN_HOSTS } from "../generated/runtime.js";
import { ASIDE, exampleOf } from "./needs.js";

/** What a build for browsers puts before a name whose value its pages may show. */
export const SHOWN = /^(NEXT_PUBLIC|NUXT_PUBLIC|EXPO_PUBLIC|PUBLIC|VITE|REACT_APP|VUE_APP|GATSBY)_/;
/** What a machine holds in a hidden key's place. */
export const PLACEHOLDER = /^rtsec_[\w-]+$/;
/** Text that may be a key: long, plain, and neither an address nor another name's value (`$MY_KEY`). */
const KEY = /^(?!.*(?:\$[({]|:\/\/))[!-#%-~][!-~]{11,8191}$/;
/** The hosts a key of this name goes to; none for a name no vendor's client reads. */
export const hostsOf = (name: string) => OWN_HOSTS.flatMap(([its, host]) => (its === name ? [host] : []));
const safe = (text: string) => text.replace(/[^\w]/g, "\\$&");

/** Whether `file` is one of a project's files of settings, an example among them. */
export const holdsSettings = (file: string) => /(^|\/)(\.env(\.[\w-]+)*|\.envrc|\.dev\.vars(\.[\w-]+)*|[\w-]+\.env)$/.test(file);
const exampled = (file: string) => exampleOf(file) !== undefined || /\.(example|sample|template|dist)$/.test(file);
/** Each line that sets `name` in a file of settings: what is before its value, then the value as written. */
const lines = (name: string, off = false) => new RegExp(`^((?:\ufeff|\xef\xbb\xbf)?[ \\t]*${off ? "(?:#[ \\t]*)*" : ""}(?:export[ \\t]+)?${name}[ \\t]*(?:=|:[ \\t])[ \\t]*)(.*)$`, "gm");
const valueOf = (written: string) => /^(["'`])(.*?)\1/.exec(written)?.[2] ?? written.replace(/(^|\s+)#.*$/, "").trim();

/** What an app keeps of its owner's choice, in its label: whether its keys are hidden (one put online before they were says nothing), those that stay
 * plain, and those that are a stored secret its owner named (`=NAME`). */
export type Choice = { hides: boolean; plain: string[]; named: string[] };
export const choiceOf = (label: unknown): Choice => {
  const words = String(label ?? "").split(" ").filter(Boolean);
  return { hides: words.includes("hidden"), plain: words.filter((w) => w !== "hidden" && !w.startsWith("=")), named: words.flatMap((w) => (w.startsWith("=") ? [w.slice(1)] : [])) };
};
export const labelOf = ({ hides, plain, named }: Choice) => [...(hides ? ["hidden"] : []), ...plain, ...named.map((k) => `=${k}`)].join(" ");

/** The names `--plain` gives, taken out of `argv`: `none` for all hidden. */
export function plainIn(argv: string[]): { rest: string[]; plain: string[] } {
  const [rest, plain] = [[] as string[], [] as string[]];
  for (let i = 0; i < argv.length; i++) {
    const [is, inline] = /^--plain(?:=(.*))?$/.exec(argv[i]!) ?? [];
    if (is === undefined) { rest.push(argv[i]!); continue; }
    const names = (inline ?? argv[++i] ?? "").split(",").filter(Boolean);
    if (!names.length || !names.every((n) => n === "none" || /^[A-Z_][A-Z0-9_]*$/.test(n))) throw new Error("--plain takes a key's name, such as --plain OPENAI_API_KEY, which your app then holds itself; none for no key.");
    plain.push(...names);
  }
  return { rest, plain };
}

/** Each key of a known vendor that `files`, a project's, or `env`, what its owner gives beside them, holds: by name, its one value; none where two files a
 * running app reads say two, since no one here knows which it takes (`two`: those files). */
export function keysIn(files: string[], read: (file: string) => string, env: Record<string, unknown>): Map<string, { value?: string; two?: string[] }> {
  const its = files.filter((f) => holdsSettings(f) && !exampled(f)).sort(), found = new Map<string, { value?: string; two?: string[] }>();
  for (const name of new Set(OWN_HOSTS.map(([n]) => n))) {
    if (Object.hasOwn(env, name)) {
      if (KEY.test(String(env[name]))) found.set(name, { value: String(env[name]) });
      continue;
    }
    const all = its.flatMap((f) => { const v = valueOf([...read(f).matchAll(lines(name))].at(-1)?.[2] ?? ""); return v ? [[f, v] as const] : []; });
    const run = all.filter(([f]) => !/\.(dev|development|test|testing|ci)\b/.test(f.replace(/^.*\//, "").replace(/^\.dev\.vars/, ""))), held = run.length ? run : all;
    const values = new Map(held.map(([f, v]) => [v, f]));
    if (values.size > 1) found.set(name, { two: [...values.values()] });
    else for (const v of values.keys()) if (KEY.test(v)) found.set(name, { value: v });
  }
  return found;
}

/** A file of settings, `text`, with each of `keys` told as its placeholder, wherever its value stands (none: its own lines alone). An example's own words stay. */
export function without(file: string, text: string, keys: { name: string; value: string; placeholder: string }[]): string {
  for (const { name, value, placeholder } of keys) {
    if (!exampled(file)) text = text.replace(lines(name, true), (line, before: string, written: string) => (KEY.test(valueOf(written)) ? `${before}${placeholder}` : line));
    if (value) text = text.replaceAll(value, placeholder);
  }
  return text;
}

/** Why a key stays as it is, and where the code says so. */
export type Why = { at: string; why: string };
/** Of a key its own code puts in the page: whoever opens it has it. */
export const IN_PAGE = "puts it in the page every visitor gets";

/** What sets where a client sends what it is given. */
const BASE = /(?<![\w$])(["']?)(\w*?(?:base_?(?:url|uri)|api_?base(?:_?url)?|base_?path|end_?point|api_?(?:host|url)))["']?\]?(?:\s*:\s*[A-Za-z][\w.[\]| ]*(?==))?\s*([:=](?![=>])|(?=[,}]))/gi;
/** A client given certificates of its own choice, in whose list ours is not. */
const CERTS = /certifi\.where\(|\bcafile\s*[=:]|\bca_(?:certs?|bundle)\s*=|\bverify=(?!True\b|False\b)["'\w]|(?<![\w$.-])ca\s*:\s*\[?\s*(?:await\s+)?(?:fs\b|readFile|ca\b|cert|process\.env)/;
/** Google's own client that speaks gRPC, which is never filled in, unless told to speak REST. */
const GRPC = /google\.generativeai|google import generativeai|langchain_google_genai|google\.ai\.generativelanguage/;
/** xAI's own Python client, which speaks gRPC alone. */
const XAI = /^[ \t]*(?:import|from) xai_sdk\b/m;
/** A key given to a mail server as its password: SMTP is no HTTPS request. */
const SMTP = /(?<![a-z])smtp(?:s|lib)?(?![a-z])|\bcreateTransport\s*\(/i, MAIL = "gives it to a mail server as its password, where it is never filled in";
/** Code that starts machines of its own: what it gives them of its environment is read there, where this app's placeholder is worth nothing. */
const MAKES = /\bSandbox(?:es)?\b|\bsandboxes\b|withruntime|\be2b\b|daytona|\bdockerode\b/i;
/** A bundler's own settings, whose every name goes into the page. */
const BUNDLER = /(^|\/)((electron\.)?vite|webpack|rspack|rsbuild|rollup|craco|vue|esbuild|config-overrides)[\w.-]*\.[cm]?[jt]s$/;

/** The text of one value in code from `from` on: to the comma, the bracket or the line's end that closes it. */
function valueAt(text: string, from: number): string {
  let [deep, quote, i] = [0, "", from];
  for (; i < text.length && i < from + 400; i++) {
    const c = text[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
    } else if (/["'`]/.test(c)) quote = c;
    else if (/[([{]/.test(c)) deep++;
    else if (/[)\]}]/.test(c)) { if (!deep--) break; }
    else if (!deep && /[,;]/.test(c)) break;
    else if (!deep && c === "\n" && text.slice(from, i).trim() && !/(\|\||\?\?|[?:&+(]|\bor|\belse|\bif)\s*$/.test(text.slice(from, i)) && !/^\s*(\|\||\?\?|[?:&+.])/.test(text.slice(i))) break;
  }
  return text.slice(from, i).trim();
}

/** The call that what stands at `at` is given to, its name first; the line it is on where it is in none. */
function callAt(text: string, at: number): string {
  for (let i = at - 1, deep = 0; i >= 0 && i > at - 1500; i--) {
    const c = text[i]!;
    if (c === ")") deep++;
    else if (c === ";" && !deep) break;
    else if (c === "(" && deep-- === 0) {
      let [end, open] = [i + 1, 1];
      for (; end < text.length && end < i + 3000 && open; end++) open += text[end] === "(" ? 1 : text[end] === ")" ? -1 : 0;
      return (/[\w.$]+\s*$/.exec(text.slice(Math.max(0, i - 80), i))?.[0] ?? "") + text.slice(i, end);
    }
  }
  return text.slice(text.lastIndexOf("\n", at - 1) + 1, (text.indexOf("\n", at) + 1 || text.length + 1) - 1);
}

/** The `keys` of a project that its own code or settings would break if its app held a placeholder, each by name: where, and what it does. `env`, what its
 * owner gives beside its files. What it does not see, `--plain` says. */
export function keptPlain(files: string[], read: (file: string) => string, env: Record<string, unknown>, keys: { name: string; value: string }[]): Map<string, Why> {
  const found = new Map<string, Why>(), tell = (its: { name: string }[], at: string, why: (name: string) => string) => { for (const { name } of its) if (!found.has(name) || (found.get(name)!.why === IN_PAGE && why(name) !== IN_PAGE)) found.set(name, { at, why: why(name) }); };
  if (!keys.length) return found;
  const to = (name: string) => hostsOf(name).join(" and ");
  const words = new Map(keys.map(({ name }) => {
    const its = [name.replace(/_API_\w+$/, ""), ...hostsOf(name).map((h) => h.split(".").at(-2)!.replace(/apis$/, ""))].filter((w) => w.length > 2);
    return [name, new RegExp(its.map((w) => (w.length < 4 ? `(?<![a-z])${w}(?![a-z])` : w)).join("|"), "i")] as const;
  }));
  const elsewhere = (name: string) => `sends it to an address of its own, not to ${to(name)}`, inPage = () => IN_PAGE;
  const foreign = (host: string, name: string) => !hostsOf(name).includes(host.toLowerCase());
  const hostIn = (value: string) => /^\w+:\/\/(?:[^@/]*@)?([^/:?#]+)/.exec(value)?.[1];
  // Its settings: another address for a vendor's client, and a name of the page's that holds the key too.
  const settings = new Map<string, string>(), said = [...files.filter((f) => holdsSettings(f) && !exampled(f)).flatMap((f) => read(f).split("\n").map((l, i) => [`${f}:${i + 1}`, l] as const)), ...Object.entries(env).map(([k, v]) => [`--env ${k}`, `${k}=${String(v)}`] as const)];
  for (const [at, line] of said) {
    const [, k, written] = /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*)$/.exec(line) ?? [], v = valueOf(written ?? "");
    if (!k || !v) continue;
    settings.set(k, v);
    if (/BASE|END_?POINT|API_?(HOST|URL)/.test(k)) tell(keys.filter(({ name }) => words.get(name)!.test(k) && foreign(hostIn(v) ?? v, name)), at, elsewhere);
    if (SHOWN.test(k)) tell(keys.filter(({ name, value }) => v.includes(value) || new RegExp(`\\$\\{?${name}\\b`).test(v)), at, inPage);
    if (/SMTP|MAIL|PASS/i.test(k)) tell(keys.filter(({ name, value }) => k !== name && (v.includes(value) || new RegExp(`\\$\\{?${name}\\b`).test(v))), at, () => MAIL);
    if (at.startsWith("--env") && /^(NODE_EXTRA_CA_CERTS|SSL_CERT_(FILE|DIR)|REQUESTS_CA_BUNDLE)$/.test(k)) tell(keys, at, () => "names certificates of its own, without Runtime's");
  }
  const code = files.filter((f) => !ASIDE.test(f) && /(?<!\.(?:test|spec|min|d))\.([cm]?[jt]sx?|py|rb|vue|svelte|astro|ya?ml|toml|ipynb)$|(^|\/)package\.json$/.test(f) && !/(^|\/)(dist|build|out|\.next|\.output)\/|(^|\/)(pnpm-lock\.yaml|(docker-)?compose[\w.-]*\.ya?ml)$/.test(f)).sort()
    .flatMap((f) => { const text = read(f); return text.length < 512 * 1024 ? [[f, text.replace(/^[ \t]*(?:\/\/|#|\*|\/\*).*$/gm, (l) => " ".repeat(l.length))] as const] : []; });
  /** Whether `value`, code that says an address, may be another's than `name`'s own. What it reads and nothing sets is no address. */
  const strays = (value: string, name: string, text: string, own: number, deep = 0): boolean => {
    const hosts = [...value.matchAll(/\b(?:https?|wss?):\/\/([^\s"'`/:?#]+)/g)].map(([, h]) => h!), names = [...value.matchAll(/\b[A-Z][A-Z0-9_]{3,}\b/g)].map(([n]) => n);
    if ([...hosts, ...names.flatMap((n) => { const v = settings.get(n); return v ? [hostIn(v) ?? v] : []; })].some((h) => foreign(h, name))) return true;
    if (hosts.length || names.length || /^(?:None|null|undefined|["'`]{2}|string|str|String|URL|Optional\[str\]|[\s|])*$/.test(value)) return false;
    // A name of its own code: what that is set to, in this file or, one that says the vendor, in another.
    const last = /^[\w$.?!]*?([\w$]+)!?$/.exec(value)?.[1];
    if (!last || deep > 2) return true;
    if (settings.has(last.toUpperCase())) return foreign(hostIn(settings.get(last.toUpperCase())!) ?? "", name);
    for (const its of [text, ...(words.get(name)!.test(last) ? code.map(([, t]) => t) : [])]) {
      const at = [...its.matchAll(new RegExp(`(?<![\\w$.])["']?${safe(last)}["']?(?:\\s*:\\s*[\\w.[\\]| ]+(?==))?\\s*[:=](?![=>])`, "g"))].filter((m) => its !== text || m.index + m[0].length !== own);
      if (at.length) return at.some((m) => strays(valueAt(its, m.index + m[0].length), name, its, m.index + m[0].length, deep + 1));
    }
    return true;
  };
  for (const [f, text] of code) {
    const at = (i: number) => `${f}:${text.slice(0, i).split("\n").length}`, has = (name: string, of = text) => new RegExp(`\\b${name}\\b`).test(of);
    for (const m of text.matchAll(BASE)) {
      const end = m.index + m[0].length, call = callAt(text, m.index), shorthand = !m[3];
      // One word alone is a field only in a call's own braces (`{ apiKey, baseURL }`), and never a name that is read.
      if (shorthand && (m[1] || text[m.index - 1] === "." || !/[{,]\s*$/.test(text.slice(0, m.index)))) continue;
      if (/api_?key["']?\s*[:=]\s*["'`][^"'`$]+["'`]/i.test(call)) continue;
      const named = keys.filter(({ name }) => has(name, call)), others = [...call.matchAll(/\b[A-Z][A-Z0-9_]*(?:KEY|TOKEN)\b/g)].length > 0;
      // A setting's own name, where a program says which it reads, is no address; its value, where it has one, was read above.
      const value = shorthand ? m[2]! : `${/^[A-Z][A-Z0-9_]*$/.test(m[2]!) ? `${m[2]} ` : ""}${valueAt(text, end)}`;
      tell((named.length ? named : others ? [] : keys.filter(({ name }) => words.get(name)!.test(call))).filter(({ name }) => strays(value, name, text, end)), at(m.index), elsewhere);
    }
    const inUrl = "puts it in the address it asks for, where it is never filled in";
    for (const key of keys) {
      const { name, value } = key, one = (i: number | undefined, why: string) => i !== undefined && i >= 0 && tell([key], at(i), () => why);
      for (const host of hostsOf(name)) one(text.search(new RegExp(`${safe(host)}[^\\s"'\`]*[?&][\\w-]*(?:key|token)=`, "i")), inUrl);
      if (has(name)) {
        const terms = [name, ...[...text.matchAll(new RegExp(`(?<![\\w$.])([A-Za-z_$][\\w$]*)["']?(?:\\s*:\\s*[\\w.<>| ]+(?==))?\\s*[:=](?![=>])[\\s\\w.!?$[\\]"'\`]{0,60}?(?:\\(\\s*["'\`])?\\b${name}\\b`, "g"))].map(([, k]) => k!)].filter((t) => !/^(const|let|var|headers|Authorization)$/.test(t)).map(safe).join("|");
        one(new RegExp(`[?&][\\w-]*(?:key|token)=[^&\\n]{0,40}?(?<![\\w$])(?:${terms})(?![\\w$])|\\b(?:params|searchParams|URLSearchParams|query|qs)\\b\\s*(?:[:=]|\\(|\\.(?:set|append)\\()\\s*[({\\[]*[^;{}()]{0,120}?["']?\\w*(?:key|token)["']?\\s*[:,]\\s*(?:[\\w.$]+[.[(]["'\`]?)?(?:${terms})(?![\\w$])`, "i").exec(text)?.index, inUrl);
        one(new RegExp(`${SHOWN.source.slice(1)}\\w*["']?\\s*[:=][^\\n,]{0,80}\\b${name}\\b`).exec(text)?.index, inPage());
        one(SMTP.exec(text)?.index, MAIL);
        if (MAKES.test(text)) one(new RegExp(`\\b(?:env|envs|env_?vars|environment|secrets)["']?\\s*(?:[:=]|\\()\\s*(?:dict\\()?[{[(]?[^{}]{0,400}?(?<![\\w$])(?:${terms})(?![\\w$])(?!\\s*[:=]\\s*["'\`])`, "i").exec(text)?.index, "hands it to a machine it starts, where the placeholder is worth nothing");
        if (BUNDLER.test(f)) one(text.search(new RegExp(`\\b${name}\\b`)), inPage());
        else if (/\.config\.[cm]?[jt]s$/.test(f)) one(new RegExp(`\\b(?:define${/(^|\/)next\./.test(f) ? "|env" : /(^|\/)nuxt\./.test(f) ? "|public" : ""})\\s*:\\s*\\{[^}]*\\b${name}\\b`).exec(text)?.index, inPage());
      }
      if (/\.config\.[cm]?[jt]s$/.test(f)) {
        one(/["']process\.env["']\s*:(?!\s*\{\s*\})/.exec(text)?.index, inPage());
        const open = /envPrefix\s*:\s*([^\n]*)/.exec(text);
        if (open && [...open[1]!.matchAll(/["'`]([^"'`]*)["'`]/g)].some(([, p]) => name.startsWith(p!))) one(open.index, inPage());
      }
      // What the key begins with, looked for.
      for (const m of text.matchAll(/starts_?with\s*\(\s*\(?\w?["'`]([^"'`]{3,})["'`]|["'`/]\^\(?(?:\?:)?([A-Za-z][\w-]{2,20})|[!=]==?\s*["'`]([\w-]{3,12})["'`]/gi)) if (value.startsWith((m[1] ?? m[2] ?? m[3])!)) one(m.index, "checks what it begins with");
      if (has(name) || words.get(name)!.test(text)) {
        one(CERTS.exec(text)?.index, "asks by a client that trusts certificates of its own choice alone");
        if (hostsOf(name).includes("api.x.ai")) one(XAI.exec(text)?.index, "asks by gRPC, where it is never filled in");
        if (hostsOf(name).includes("api.sendgrid.com")) one(/data_?residency/i.exec(text)?.index, elsewhere(name));
        if (hostsOf(name).some((h) => h.endsWith(".googleapis.com"))) {
          if (!/transport\s*=\s*["']rest["']/.test(text)) one(GRPC.exec(text)?.index, "asks by gRPC, where it is never filled in (transport=\"rest\" is)");
          // Its clients open a live session by an address that ends in the key.
          if (/@google\/genai|\bgoogle(?:\.| import )genai\b/.test(text)) one(/\.live\.connect\(/.exec(text)?.index, inUrl);
        }
      }
    }
  }
  return found;
}

/** `asked`, the secrets a create or an update already gives, and `keys` with them: added, so that they never narrow what else it gets; but beside a
 * list, which is all it gets, one of that list. */
export function withKeys(asked: unknown, keys: { name: string; value: string }[]): unknown {
  if (!keys.length) return asked;
  const pairs = Object.fromEntries(keys.map(({ name, value }) => [name, value]));
  if (asked === undefined || asked === null) return pairs;
  if (!Array.isArray(asked)) return typeof (asked as Record<string, unknown>)["name"] === "string" ? withKeys([asked], keys) : { ...pairs, ...(asked as Record<string, unknown>) };
  const has = (name: string) => asked.some((a) => (typeof a === "string" ? a.split("=")[0] === name : (a as Record<string, unknown> | null)?.["name"] === name));
  // Texts NAME=value alone are added too, and one of these beside them is as they are.
  const text = asked.length > 0 && asked.every((a) => typeof a === "string");
  return [...asked, ...keys.filter(({ name }) => !has(name)).map(({ name, value }) => (text ? `${name}=${value}` : { name, value }))];
}
