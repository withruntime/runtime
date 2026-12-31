/** The schedules a project declares for the cloud it was made for, each as a cron job beside its app: what is asked of the app at each of its times. */
import { NO_UNDO, callRoute, endsWith, routesOf, type Transport } from "../generated/runtime.js";
import { railwayOf } from "./hosts.js";

type Thing = Record<string, unknown>;
type Read = (file: string) => string;
type Host = "vercel" | "cloudflare" | "netlify";
export type Declared = { host: Host; key: string; name: string; cron: string; said: string; path: string; file: string; zone?: string; method?: "GET" | "POST"; event?: string };
export type Schedules = { runs: Declared[]; not: string[]; unread: { host: Host; file: string }[] };
/** On a cron job, which of its project's schedules it is, and of which app; on the app, that it has some. */
export const SCHEDULE = "compose.schedule", OF = "compose.app";

const NAMED = { vercel: "Vercel", cloudflare: "Cloudflare", netlify: "Netlify" };
const slug = (s: string) => s.toLowerCase().replace(/^\/?(api\/)?/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/, "") || "cron";
/** `text`, JSON with comments and commas at its ends, as Cloudflare and TypeScript read it. */
const jsonc = (text: string): unknown => JSON.parse(text.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[^]*?\*\//g, (_, s: string | undefined) => s ?? "").replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (_, s: string | undefined) => s ?? ""));
const lists = (text: string, table: string, key: string) => new RegExp(`^[ \\t]*\\[${table}\\][ \\t]*(?:#.*)?\\n(?:(?![ \\t]*\\[)[^\\n]*\\n)*?[ \\t]*${key}[ \\t]*=[ \\t]*\\[([^\\]]*)\\]`, "m").exec(text)?.[1] ?? "";
const texts = (list: string) => [...list.replace(/^\s*#.*$/gm, "").matchAll(/(["'])(.*?)\1/g)].map(([, , t]) => t!);

const PART = /^(\*|(\d+|[a-z]{3})(-(\d+|[a-z]{3}))?)(\/\d+)?$/i;
/** `said` as a cron job here says it, none where it asks for more, such as the last weekday of a month. Cloudflare's weekdays are 1, Sunday, to 7. */
function cronOf(said: string, sundayIs1 = false): string | undefined {
  if (/^@(hourly|daily|midnight|weekly|monthly|yearly)$/i.test(said.trim())) return said.trim();
  const fields = said.trim().split(/\s+/);
  if (fields.length !== 5 || !fields.every((f) => f.split(",").every((x) => PART.test(x)))) return undefined;
  if (!sundayIs1) return fields.join(" ");
  if ([...fields[4]!.replace(/\/\d+/g, "").matchAll(/\d+/g)].some(([d]) => Number(d) < 1 || Number(d) > 7)) return undefined;
  const day = (d: string) => (/^\d+$/.test(d) ? String(Number(d) - 1) : d);
  fields[4] = fields[4]!.split(",").map((x) => { const [range, step] = x.split("/") as [string, string?]; return `${range.split("-").map(day).join("-")}${step ? `${/^(\d+|[a-z]{3})$/i.test(range) ? "-6" : ""}/${step}` : ""}`; }).join(",");
  return fields.join(" ");
}

/** `folders`: where Netlify's functions are. */
export function schedulesOf(files: string[], read: Read, folders: string[] = []): Schedules {
  const runs: Declared[] = [], not: string[] = [], unread: Schedules["unread"] = [], text = (f: string) => (files.includes(f) ? read(f).replace(/\r/g, "") : "");
  const add = (host: Host, file: string, key: string, said: string, name: string, path: string, more: Pick<Declared, "zone" | "method" | "event"> = {}) => {
    const cron = cronOf(said, host === "cloudflare"), its = slug(name);
    if (!cron) return void not.push(`${name} is scheduled at "${said}" in ${file}, which a cron job cannot express. Create one at a time it can: npx withruntime cron-jobs --help`);
    const again = runs.filter((r) => r.key.split("#")[0] === `${host}:${key}`).length + 1, named = runs.filter((r) => r.name.replace(/-\d+$/, "") === its).length + 1;
    runs.push({ host, file, said, cron, path, key: `${host}:${key}${again > 1 ? `#${again}` : ""}`, name: `${its}${named > 1 ? `-${named}` : ""}`, ...more });
  };
  try {
    const its = JSON.parse(text("vercel.json") || "{}") as { crons?: unknown; schedules?: unknown };
    for (const c of Array.isArray(its.crons) ? (its.crons as { path?: unknown; schedule?: unknown }[]) : []) if (typeof c?.path === "string" && c.path.startsWith("/") && typeof c.schedule === "string") add("vercel", "vercel.json", c.path, c.schedule, c.path.split("?")[0]!, c.path);
    for (const [name, s] of Object.entries((its.schedules ?? {}) as Record<string, { [k in "schedule" | "timezone" | "path" | "function" | "service" | "topic" | "requestMethod"]?: string }>)) {
      const path = s.path ?? (s.function && !s.service ? `/${s.function.replace(/^\//, "")}` : undefined);
      if (!s.schedule) continue;
      if (!path) { not.push(`${name} of vercel.json ${s.topic ? `sends a message to the queue ${s.topic}` : "runs a program of its own"}, not an address of this app: npx withruntime cron-jobs create --name ${slug(name)} --schedule "${s.schedule}" --run "COMMAND"`); continue; }
      add("vercel", "vercel.json", `schedules/${name}`, s.schedule, name, path, { event: name, method: s.requestMethod === "GET" ? "GET" : "POST", ...(s.timezone && { zone: s.timezone }) });
      if (s.function) not.push(`${path} could be called only by its schedule at Vercel. Here anyone with the app's URL can call it: set CRON_SECRET, and answer only a request whose authorization header is "Bearer " and that secret.`);
    }
  } catch { unread.push({ host: "vercel", file: "vercel.json" }); }
  const wrangler = ["wrangler.json", "wrangler.jsonc", "wrangler.toml"].find((f) => files.includes(f));
  if (wrangler) {
    let crons: unknown = [];
    try { crons = wrangler.endsWith(".toml") ? texts(lists(text(wrangler), "triggers", "crons")) : (jsonc(text(wrangler)) as { triggers?: { crons?: unknown } }).triggers?.crons; } catch { unread.push({ host: "cloudflare", file: wrangler }); }
    if (wrangler.endsWith(".toml") && /^[ \t]*triggers[ \t]*[.=]/m.test(text(wrangler))) unread.push({ host: "cloudflare", file: wrangler });
    for (const [i, c] of (Array.isArray(crons) ? crons : []).entries()) if (typeof c === "string") add("cloudflare", wrangler, String(i), c, "cron", c);
  }
  const own = files.find((f) => /^cloudflare\.config\.[cm]?[jt]s$/.test(f));
  if (own && !wrangler) {
    const code = text(own).replace(/^[ \t]*\/\/.*$/gm, ""), its = [...code.matchAll(/\btriggers\.scheduled\(\s*\{\s*schedule:\s*(["'`])(.*?)\1/g)];
    for (const [i, [, , c]] of its.entries()) add("cloudflare", own, String(i), c!, "cron", c!);
    if (code.split(/\btriggers\.scheduled\(/).length - 1 > its.length) unread.push({ host: "cloudflare", file: own });
  }
  const toml = text("netlify.toml"), told = new Map([...toml.matchAll(/^[ \t]*\[functions\.(?:"([^"]+)"|'([^']+)'|([\w-]+))\][^\n]*\n((?:(?![ \t]*\[)[^\n]*\n?)*)/gm)].flatMap(([, a, b, c, its]) => { const s = /^[ \t]*schedule[ \t]*=[ \t]*(["'])(.*?)\1/m.exec(its!)?.[2]; return s ? [[(a ?? b ?? c)!, s] as [string, string]] : []; }));
  for (const at of folders) for (const f of files.filter((x) => x.startsWith(`${at}/`) && /\.[cm]?[jt]sx?$/.test(x) && !/\.(test|spec|d)\./.test(x))) {
    const [top, ...rest] = f.slice(at.length + 1).split("/"), name = rest.length ? top! : top!.replace(/\.[^.]+$/, "");
    if (rest.length > 1 || (rest.length && !["index", name].includes(rest[0]!.replace(/\.[^.]+$/, "")))) continue;
    const code = read(f), its = told.get(name) ?? /\bexport\s+const\s+config\b[^=]*=\s*\{[^]*?\bschedule\s*:\s*(["'`])(.*?)\1/.exec(code)?.[2] ?? /\bschedule\(\s*(["'`])(.*?)\1/.exec(code)?.[2];
    if (its) add("netlify", told.has(name) ? "netlify.toml" : f, name, its, name, `/.netlify/functions/${name}`);
  }
  const render = text("render.yaml").replace(/^\s*#.*$/gm, "");
  for (const [its] of render.matchAll(/^([ \t]*)-[ \t]*type:[ \t]*["']?cron\b[^]*?(?=^\1-[ \t]|(?![^]))/gm)) {
    const of = (k: string) => new RegExp(`^[ \\t]*${k}:[ \\t]*(["']?)(.*?)\\1[ \\t]*$`, "m").exec(its)?.[2];
    if (of("schedule")) not.push(`${of("name") ?? "A cron job"} of render.yaml runs a command of its own, not an address of this app: npx withruntime cron-jobs create --name ${of("name") ?? "NAME"} --schedule "${of("schedule")}" --run "${of("startCommand") ?? "COMMAND"}"`);
  }
  for (const f of ["railway.json", "railway.toml"]) {
    const s = /["']?cronSchedule["']?\s*[:=]\s*["'](.*?)["']/.exec(text(f))?.[1];
    if (s) not.push(`${f} runs this project's start command at "${s}" and lets it end. To run it so here: npx withruntime cron-jobs create --name NAME --schedule "${s}" --run "COMMAND"`);
  }
  for (const f of files.filter((x) => /^\.railway\/railway\.[cm]?[jt]s$/.test(x))) for (const its of railwayOf(text(f))) {
    const cron = its("cronSchedule"), name = slug(its("name")!);
    if (cron) not.push(`${its("name")} of ${f} runs its own command at "${cron}" and ends: npx withruntime cron-jobs create --name ${name} --schedule "${cron}" --run "${its("start(?:Command)?|command") || "COMMAND"}"`);
  }
  return { runs, not, unread };
}

/** Asks the app once at its private name, as its own cloud asks it, and ends well where it answers 2xx. Only a connection it refused, as one that is starting does, is asked again. */
export const ASKS = `a=(); o=$(mktemp); while IFS= read -r h; do [ -z "$h" ] || { h=\${h//RUN_ID/$(cat /proc/sys/kernel/random/uuid)}; a+=(-H "\${h//RUN_AT/$(date -u +%FT%H:%M:00.000Z)}"); }; done <<< "$HEADERS"; [ "$METHOD" = GET ] || a+=(-d '{}'); for i in 1 2 3 4 5; do said=$(curl -sS -m 900 -X "$METHOD" "\${a[@]}" -o "$o" -w '%{http_code}' "$AT"); e=$?; [ $e = 7 ] || break; sleep 3; done; cat "$o"; [ $e = 0 ] && [[ $said == 2* ]] || { echo "$AT answered \${said:-nothing}" >&2; exit 1; }`;
/** What names a run to the handlers of Vercel's own package, by its schedule and minute. */
const EVENT = (name: string, said: string) => ["content-type: application/json", "ce-specversion: 1.0", "ce-type: com.vercel.schedule.v1beta", "ce-source: /schedules", "ce-id: RUN_ID", "ce-vssscheduledat: RUN_AT", `ce-vssscheduleid: ${name}`, `ce-vssschedulename: ${name}`, "ce-vssnamespace: default", "ce-vssschedulesource: static", `ce-vssexpression: ${said}`];
/** The command of `its` cron job: its secrets are in `env`, whose values no one is shown. */
export function asking(its: Declared, app: string, port: number, { host, secret, local }: { host?: string; secret?: string; local?: string }): { cmd: string[]; env: Record<string, string> } {
  const headers = its.host === "cloudflare" ? ["host: localhost"] : [host && `host: ${host}`, "x-forwarded-proto: https", ...(its.host === "vercel" ? ["user-agent: vercel-cron/1.0", `x-vercel-cron-schedule: ${its.said}`, secret && `authorization: Bearer ${secret}`, ...(its.event ? EVENT(its.event, its.said) : [])] : ["content-type: application/json", `x-runtime-schedule: ${secret ?? ""}`])];
  const path = its.host === "cloudflare" ? `${local}?cron=${encodeURIComponent(its.said).replace(/\*/g, "%2A")}` : its.path;
  return { cmd: ["bash", "-c", ASKS], env: { AT: `http://${app}:${port}${path}`, METHOD: its.method ?? (its.host === "netlify" ? "POST" : "GET"), HEADERS: headers.filter(Boolean).join("\n") } };
}
/** Where a Worker's own runtime takes a schedule's call, printed of the first it knows; nothing where it knows none. */
export const TAKES = `cd /app; f=$(node -p 'require.resolve("miniflare", { paths: [require.resolve("wrangler/package.json")] })' 2> /dev/null); for p in /cdn-cgi/local/scheduled /cdn-cgi/handler/scheduled /cdn-cgi/mf/scheduled; do if grep -rqF "$p" "$(dirname "$f")" 2> /dev/null; then echo "$p"; break; fi; done`;
/** The key a site's scheduled functions are asked with, none on a site made before they ran. */
const KEYED = "cat /functions/.schedule-key 2> /dev/null; true";

/** Each schedule of the project as a cron job beside its app `id`, which ends with it. A new one is paused, since the cloud it comes from may still run it; its owner's pause or start is
 * never changed after. Whether the app has any. */
export async function scheduled(t: Transport, routes: ReturnType<typeof routesOf>, { id, name, host, port, product, files, read, functions, labels, networks, copy, had, pages }: { id: string; name: string; host: string; port?: number; product: string; files: string[]; read: Read; functions: string[]; labels: Thing; networks?: () => Promise<string>; copy: boolean; had: boolean; pages: boolean }, say: (line: string) => void): Promise<boolean> {
  const { runs, not, unread } = schedulesOf(files, read, functions.filter((f) => f.startsWith("netlify=")).map((f) => f.slice("netlify=".length)));
  if (copy) return runs.length > 0 && say("Its schedules run on the app it is a copy of, and not here."), false;
  for (const line of not) say(line);
  if (!runs.length && !had) return false;
  if (had) for (const { file } of unread) say(`${file} can't be read, so the cron jobs made from it stay as they are.`);
  const ask = (verb: string, args: Thing, options?: ReturnType<typeof endsWith>) => callRoute(t, routes[`cronJobs.${verb}`]!, args, options) as Promise<Thing>;
  const inside = async (script: string) => String(((await callRoute(t, routes[`${product}.exec`]!, { id, cwd: "/", cmd: ["bash", "-c", script] })) as Thing)["stdout"] ?? "").trim();
  const there = new Map((((await ask("list", { label: [`${OF}:${id}`], limit: 100 }))["items"] ?? []) as Thing[]).map((j) => [String((j["labels"] as Thing)[SCHEDULE]), j]));
  const hosts = new Set(runs.map((r) => r.host)), local = hosts.has("cloudflare") ? await inside(TAKES) : "";
  const secrets = { cloudflare: "", vercel: hosts.has("vercel") ? await inside('printf %s "$CRON_SECRET"') || dotenv(files, read) : "", netlify: hosts.has("netlify") ? await inside(KEYED) : "" };
  const lacks = (r: Declared) => (r.host === "vercel" && pages && !functions.includes("vercel") ? "a static site has no function at that path" : port === undefined ? `${name} has no one port to ask` : r.host === "cloudflare" && !local ? "its version of wrangler can't run one: update wrangler, and run this again" : r.host === "netlify" && !secrets.netlify ? "this site was created before sites ran scheduled functions. A new one does: npx withruntime up --name NEW-NAME" : undefined);
  const waits: [job: string, r: Declared][] = [], paused = (j: Thing | undefined) => (j?.["schedule"] as Thing | undefined)?.["paused"] === true;
  for (const r of runs) {
    const why = lacks(r), is = there.get(r.key), job = String(is?.["name"] ?? `${name}-${r.name}`);
    there.delete(r.key);
    if (why) { say(`${r.name} is scheduled at "${r.said}" in ${r.file} and does not run: ${why}`); continue; }
    const its = { schedule: { cron: r.cron, timezone: r.zone ?? "UTC" }, run: { ...asking(r, name, port!, { host, local, secret: secrets[r.host] }), timeoutSeconds: 900 } };
    if (is) { await ask("update", { id: is["id"], ...its }); if (paused(is)) waits.push([job, r]); continue; }
    const own = networks && [await networks()];
    const made = await ask("create", { ...its, name: job, vcpu: 1, memoryGB: 1, labels: { ...labels, [OF]: id, [SCHEDULE]: r.key }, schedule: { ...its.schedule, paused: true }, ...(own && { networks: own, secrets: [] }) }, endsWith(id)).catch((e: Error) => void say(`${r.name} is scheduled at "${r.said}" in ${r.file} and does not run: ${e.message}`));
    if (!made) continue;
    say(`${job}: a new cron job that calls ${r.host === "cloudflare" ? "its scheduled handler" : r.path} at "${r.cron}" ${r.zone ?? "UTC"}, as ${r.file} says.`);
    if (Array.isArray(made["networks"]) && !made["networks"].length) say(`${job} can't reach ${name}: this key's machines join no private network. Create it with a key of the whole project.`);
    waits.push([job, r]);
  }
  for (const [key, j] of there) if (!unread.some(({ host }) => key.startsWith(`${host}:`))) await ask("delete", { id: j["id"] }, NO_UNDO), say(`${String(j["name"])}: deleted, because the project no longer has its schedule.`);
  if (waits.length) say(`Paused until you start ${waits.length > 1 ? "them" : "it"}, so nothing runs twice: ${waits.map(([job]) => job).join(", ")}. Once ${[...new Set(waits.map(([, r]) => NAMED[r.host]))].join(" and ")} no longer runs ${waits.length > 1 ? "them" : "it"}: ${waits.map(([job]) => `npx withruntime cron-jobs resume ${job}`).join(" && ")}`);
  return runs.length > 0 || unread.length > 0;
}
const dotenv = (files: string[], read: Read) => [".env.production.local", ".env.local", ".env.production", ".env"].filter((f) => files.includes(f)).map((f) => /^[ \t]*(?:export[ \t]+)?CRON_SECRET[ \t]*=[ \t]*(["']?)(.*?)\1[ \t]*$/m.exec(read(f))?.[2]).find(Boolean) ?? "";
