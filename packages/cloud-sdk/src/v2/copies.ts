import { randomBytes } from "node:crypto";
import { type Transport, callRoute, type routesOf } from "../generated/runtime.js";
import { choiceOf, labelOf } from "./keys.js";
import { needsOf } from "./needs.js";

type Thing = Record<string, unknown>;
/** The label of a copy: what it was made of, the ids of what was made for it, and whether it is still cut off. */
export const COPY = "compose.copy";
export type Copy = { of: string; network: string; database?: string; closed?: true };
export const copyOf = (labels: unknown): Copy | undefined => {
  try { return JSON.parse(String((labels as Thing | undefined)?.[COPY])) as Copy; } catch { return undefined; }
};
export const isMadeFor = (copy: Copy, labels: unknown): boolean => { const own = copyOf(labels); return own?.network === copy.network && own.of === copy.of; };
const NOWHERE = { allowOutbound: [] };

/** Ends each program a copy woke with, its containers too: what its start begins again is a page of nothing. */
const ENDS = { containers: "touch /run/up; docker ps -q | xargs -r docker stop -t 5 > /dev/null; [ -z \"$(docker ps -q)\" ]", webServices: "kill -KILL -1" };
const BLANK = "web: cd \"$(mktemp -d)\" && exec python3 -m http.server $PORT\n";

/** The machine `source` of `product` copied to `name`, cut short or not begun: `made` what holds that name already. */
export async function copied(t: Transport, routes: ReturnType<typeof routesOf>, { product, source, name, made, labels, folder, files, read, say }: { product: string; source: string; name: string; made: Thing | undefined; labels: { folder: string; product: string; keys: string }; folder: string; files: string[]; read: (file: string) => string; say: (line: string) => void }): Promise<Thing> {
  const ask = (route: string, args: Thing) => callRoute(t, routes[route]!, args) as Promise<Thing>, get = (route: string, id: unknown) => ask(route, { id }).catch((e: { status?: number }) => { if (e.status !== 404) throw e; return undefined; });
  if (product !== "webServices" && product !== "containers") throw new Error(`this folder runs as a ${product === "workers" ? "worker, and a copy would do its work twice" : "site, which is quick to build again"}: run up without --copy-of.`);
  if (source === name) throw new Error(`a copy of ${source} needs its own name: --name ${source}-copy`);
  const theirs = await get(`${product}.get`, source), marks = (theirs?.["labels"] as Thing | undefined) ?? {};
  if (!theirs) throw new Error(`nothing named ${source} runs here as this folder does. List what does: npx withruntime ${product} list`);
  if (marks[labels.folder] === undefined) throw new Error(`${source} was not created by up, which can copy only what it created.`);
  const begun = copyOf(made?.["labels"]), db = await get("postgres.get", `${name}-db`), own = copyOf(db?.["labels"]);
  if (made && !begun) throw new Error(`${name} already exists and is not a copy: run up without --copy-of, or give the copy another name.`);
  if (db && own?.of !== source) throw new Error(`${name}-db already exists and is not a copy of ${source}'s: give the copy another name.`);
  const network = begun?.network ?? own?.network ?? String((await ask("networks.create", { name: `${name}-${randomBytes(3).toString("hex")}`, members: [] }))["id"]);
  const one = async (route: string, args: Thing) => ((await ask(route, args))["sandboxes"] as Thing[])[0]!, copy: Copy = { of: source, network, closed: true };
  const its = await get("postgres.get", `${source}-db`), kept = (its?.["labels"] as Thing | undefined)?.[labels.folder] === marks[labels.folder] ? its : undefined;
  if (kept) copy.database = String((db ?? (await one("postgres.fork", { id: kept["id"], name: `${name}-db`, networks: [network], idlePauseSeconds: 300, labels: { [labels.folder]: folder, [COPY]: JSON.stringify(copy) } })))["id"]);
  const keys = labelOf({ ...choiceOf(marks[labels.keys]), hides: true, named: [] });
  let is = made ?? (await one(`${product}.fork`, { id: theirs["id"], name, networks: [network], network: NOWHERE, secrets: [], idlePauseSeconds: 300, labels: { [labels.folder]: folder, [COPY]: JSON.stringify(copy), [labels.keys]: keys } }).catch(async (e: { status?: number }) => {
    if (e.status !== undefined && e.status >= 400 && e.status < 500) {
      if (copy.database && !db) await ask("postgres.delete", { id: copy.database }).catch(() => ({}));
      if (!own) await ask("networks.delete", { id: network }).catch(() => ({}));
    }
    throw e;
  }));
  const id = is["id"], user = product === "containers" ? { user: "root" } : {};
  if (!made) say(`${name}: a copy of ${source} as it is now, with its packages${kept ? ", its database" : ""} and its files, on its own network. It sleeps while nobody uses it. What it costs: https://withruntime.com/pricing`);
  const there = String((await ask(`${product}.exec`, { id, ...user, cwd: "/", cmd: ["bash", "-c", `sed -nE 's/^(export )?(\\w+)=.*/-\\2/p' /etc/environment /etc/default/locale 2> /dev/null; env -0 | while IFS= read -r -d "" v; do echo "\${v%%=*}"; done`] }))["stdout"]).split("\n");
  const machines = new Set(there.filter((l) => l.startsWith("-")).map((l) => l.slice(1))), names = there.filter((l) => /^[A-Za-z_]\w*$/.test(l) && !machines.has(l) && !MACHINES.test(l));
  const needs = needsOf(files, read), seals = new Set(needs.secrets), made_ = new Set([...Object.keys(needs.addresses), ...Object.keys(needs.database), ...Object.keys(needs.store ?? {})]);
  const out = names.filter((k) => !seals.has(k)), byHand = out.filter((k) => !made_.has(k));
  const late = () => new Error(`${name} is a copy whose programs have not stopped, so it has no network access yet: run this again.`);
  if (product === "webServices") {
    const now = await ask("webServices.update", { id, removeEnv: out, files: { Procfile: BLANK } }), state = (now["ready"] as Thing | undefined)?.["state"];
    if (state !== undefined && state !== "ready") throw late();
  }
  else if (out.length) await ask(`${product}.update`, { id, removeEnv: out });
  await ask(`${product}.exec`, { id, ...user, cwd: "/", cmd: ["bash", "-c", ENDS[product]] }).catch(() => ({}));
  if (product === "containers" && Number((await ask("containers.exec", { id, user: "root", cwd: "/", cmd: ["bash", "-c", '[ -z "$(docker ps -q)" ]'] }))["exitCode"]) !== 0) throw late();
  if (byHand.length) say(`Not copied from ${source}, because you set ${byHand.length > 1 ? "them" : "it"} by hand: ${byHand.join(", ")}. To set one on the copy: --env ${byHand[0]}=...`);
  const { allowOutbound, denyOutbound } = (theirs["network"] as Thing | undefined) ?? {};
  await ask(`${product}.setNetwork`, { id, ...(allowOutbound !== undefined && { allowOutbound }), ...(denyOutbound !== undefined && { denyOutbound }) });
  const { closed: _, ...open } = copy;
  is = await ask(`${product}.update`, { id, labels: { ...(is["labels"] as Thing), [COPY]: JSON.stringify(open) } });
  return is;
}
/** The answer of a deleted machine; where it was a copy, the database and the network made for it are deleted too: by the ids it kept, and only what says so itself. */
export async function ended(t: Transport, routes: ReturnType<typeof routesOf>, answer: unknown): Promise<unknown> {
  const copy = copyOf((answer as Thing | undefined)?.["labels"]);
  if (!copy) return answer;
  const ask = (route: string, id: string) => (callRoute(t, routes[route]!, { id }) as Promise<Thing>).catch(() => undefined);
  for (const [of, noun, id] of [["postgres", "database", copy.database], ["keyValueStores", "key-value store", `${String((answer as Thing)["name"])}-kv`]] as const) {
    const its = id === undefined ? undefined : await ask(`${of}.get`, id);
    if (its && isMadeFor(copy, its["labels"]) && (await ask(`${of}.delete`, String(its["id"])))) process.stderr.write(`${String(its["name"] ?? id)}, the copy's ${noun}, is deleted with it.\n`);
  }
  await ask("networks.delete", copy.network);
  return answer;
}
/** A machine's own variables, beside those its `/etc/environment` holds: none of what it was given. */
export const MACHINES = /^(PATH|HOME|USER|LOGNAME|SHELL|SHLVL|PWD|OLDPWD|LANG|LC_\w+|TERM|HOSTNAME|_|__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS|RAILS_DEVELOPMENT_HOSTS|RUNTIME_(ADDR|ID|MEMBERS|ID_TOKEN_REQUEST_(TOKEN|URL)))$/;
