/* `up --copy-of NAME`: this folder's project, begun as a copy of the machine that runs it already, with its packages, its builds and its data: a copy for each
   agent and each branch, each its own. A fork wakes with its source's programs running, on its source's data and with its source's keys; so the copy is born on
   a network of its own, beside a copy of the database, and reaches nothing else until each of those programs has ended and what its owner gave the source by
   hand is taken out of it. Then this folder is deployed to it, as to any other. */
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
const NOWHERE = { allowOutbound: [] };

/** Ends each program a copy woke with, its containers too: what its start begins again is a page of nothing. */
const ENDS = { containers: "touch /run/up; docker ps -q | xargs -r docker stop -t 5 > /dev/null; [ -z \"$(docker ps -q)\" ]", webServices: "kill -KILL -1" };
const BLANK = "web: cd \"$(mktemp -d)\" && exec python3 -m http.server $PORT\n";

/** The machine `source` of `product` copied to `name`, cut short or not begun: `made` what holds that name already. */
export async function copied(t: Transport, routes: ReturnType<typeof routesOf>, { product, source, name, made, labels, folder, files, read, say }: { product: string; source: string; name: string; made: Thing | undefined; labels: { folder: string; product: string; keys: string }; folder: string; files: string[]; read: (file: string) => string; say: (line: string) => void }): Promise<Thing> {
  const ask = (route: string, args: Thing) => callRoute(t, routes[route]!, args) as Promise<Thing>, get = (route: string, id: unknown) => ask(route, { id }).catch((e: { status?: number }) => { if (e.status !== 404) throw e; return undefined; });
  if (product !== "webServices" && product !== "containers") throw new Error(`this folder runs as a ${product === "workers" ? "worker, whose copy would do its work a second time" : "site, which is built anew in a moment"}: run up with no --copy-of.`);
  if (source === name) throw new Error(`a copy of ${source} needs a name of its own: --name ${source}-copy`);
  const theirs = await get(`${product}.get`, source), marks = (theirs?.["labels"] as Thing | undefined) ?? {};
  if (!theirs) throw new Error(`nothing named ${source} runs here as this folder does. List what does: npx withruntime ${product} list`);
  if (marks[labels.folder] === undefined) throw new Error(`${source} was not made by up, which copies only what it made.`);
  const begun = copyOf(made?.["labels"]), db = await get("postgres.get", `${name}-db`), own = copyOf(db?.["labels"]);
  if (made && !begun) throw new Error(`${name} is there already, and is no copy: run up with no --copy-of, or give the copy another name.`);
  if (db && own?.of !== source) throw new Error(`${name}-db is there already, and is no copy of ${source}'s: give the copy another name.`);
  const network = begun?.network ?? own?.network ?? String((await ask("networks.create", { name: `${name}-${randomBytes(3).toString("hex")}`, members: [] }))["id"]);
  const one = async (route: string, args: Thing) => ((await ask(route, args))["sandboxes"] as Thing[])[0]!, copy: Copy = { of: source, network, closed: true };
  // Its database first, so what the copy is told is there when it is told.
  const its = await get("postgres.get", `${source}-db`), kept = (its?.["labels"] as Thing | undefined)?.[labels.folder] === marks[labels.folder] ? its : undefined;
  if (kept) copy.database = String((db ?? (await one("postgres.fork", { id: kept["id"], name: `${name}-db`, networks: [network], idlePauseSeconds: 300, labels: { [labels.folder]: folder, [COPY]: JSON.stringify(copy) } })))["id"]);
  // The keys its source holds itself by its owner's word, the copy does too; any other is hidden, as in each new app, and a stored secret named by hand is not carried.
  const keys = labelOf({ ...choiceOf(marks[labels.keys]), hides: true, named: [] });
  let is = made ?? (await one(`${product}.fork`, { id: theirs["id"], name, networks: [network], network: NOWHERE, secrets: [], idlePauseSeconds: 300, labels: { [labels.folder]: folder, [COPY]: JSON.stringify(copy), [labels.keys]: keys } }).catch(async (e: { status?: number }) => {
    // Refused, so there is no copy: what was made for it now goes too.
    if (e.status !== undefined && e.status >= 400 && e.status < 500) {
      if (copy.database && !db) await ask("postgres.delete", { id: copy.database }).catch(() => ({}));
      if (!own) await ask("networks.delete", { id: network }).catch(() => ({}));
    }
    throw e;
  }));
  const id = is["id"], user = product === "containers" ? { user: "root" } : {};
  if (!made) say(`${name}: a copy of ${source} as it is now, its packages${kept ? ", its database" : ""} and its files, on a network of its own. It sleeps while nobody uses it. What it costs: https://withruntime.com/pricing`);
  // What nothing sets is given anew by the deploy after this: its own address, its own database. A secret that seals the copied data stays.
  const there = String((await ask(`${product}.exec`, { id, ...user, cwd: "/", cmd: ["bash", "-c", `sed -nE 's/^(export )?(\\w+)=.*/-\\2/p' /etc/environment /etc/default/locale 2> /dev/null; env -0 | while IFS= read -r -d "" v; do echo "\${v%%=*}"; done`] }))["stdout"]).split("\n");
  const machines = new Set(there.filter((l) => l.startsWith("-")).map((l) => l.slice(1))), names = there.filter((l) => /^[A-Za-z_]\w*$/.test(l) && !machines.has(l) && !MACHINES.test(l));
  const needs = needsOf(files, read), seals = new Set(needs.secrets), made_ = new Set([...Object.keys(needs.addresses), ...Object.keys(needs.database)]);
  const out = names.filter((k) => !seals.has(k)), byHand = out.filter((k) => !made_.has(k));
  const late = () => new Error(`${name} is a copy whose programs did not end, so it reaches nothing yet: run this again.`);
  if (product === "webServices") {
    const now = await ask("webServices.update", { id, removeEnv: out, files: { Procfile: BLANK } }), state = (now["ready"] as Thing | undefined)?.["state"];
    if (state !== undefined && state !== "ready") throw late();
  }
  else if (out.length) await ask(`${product}.update`, { id, removeEnv: out });
  await ask(`${product}.exec`, { id, ...user, cwd: "/", cmd: ["bash", "-c", ENDS[product]] }).catch(() => ({}));
  if (product === "containers" && Number((await ask("containers.exec", { id, user: "root", cwd: "/", cmd: ["bash", "-c", '[ -z "$(docker ps -q)" ]'] }))["exitCode"]) !== 0) throw late();
  if (byHand.length) say(`Not carried from ${source}, as you gave ${byHand.length > 1 ? "them" : "it"} by hand and the copy is its own: ${byHand.join(", ")}. To give the copy one: --env ${byHand[0]}=...`);
  // Only now does it reach what its source may.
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
  const its = copy.database === undefined ? undefined : await ask("postgres.get", copy.database), own = copyOf(its?.["labels"]);
  if (its && own?.network === copy.network && own.of === copy.of && (await ask("postgres.delete", copy.database!))) process.stderr.write(`${String(its["name"] ?? copy.database)}, the copy's own database, is deleted with it.\n`);
  await ask("networks.delete", copy.network);
  return answer;
}
/** A machine's own variables, beside those its `/etc/environment` holds: none of what it was given. */
export const MACHINES = /^(PATH|HOME|USER|LOGNAME|SHELL|SHLVL|PWD|OLDPWD|LANG|LC_\w+|TERM|HOSTNAME|_|__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS|RAILS_DEVELOPMENT_HOSTS|RUNTIME_(ADDR|ID|MEMBERS|ID_TOKEN_REQUEST_(TOKEN|URL)))$/;
