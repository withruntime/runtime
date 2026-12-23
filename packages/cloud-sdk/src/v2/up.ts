/* `runtime up [folder]`: a folder's Docker Compose file run as it is, by Docker's own Compose, on one container of its
   own (`oneup`). Public calls alone: the container found by its name or made, the folder sent as a tar, `docker compose
   up` run in it with its output here, each port it publishes shared. Run again it is the deploy: Compose replaces what
   changed and nothing else. The container's start brings the stack back at a fresh boot, building nothing. */

import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, realpathSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { Transport, callRoute, routesOf } from "../generated/runtime.js";
import { called, parse } from "./cli.js";
import { commandsOf, document } from "./table.js";

type Thing = Record<string, unknown>;

/** The container's label saying which folder it runs, so another folder of the same name never takes it. */
const FOLDER = "compose.folder";
/** What a stack's container is made with when its flags say nothing: the peak of the public stacks it was raced on fits. */
const MADE = { image: "runtime/standard", vcpu: 4, memoryGB: 8, diskGB: 32, idlePauseSeconds: 0, restoreHistoryDays: 7 };

const git = (dir: string, ...args: string[]): string | undefined => {
  try {
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 2 ** 30 });
  } catch {
    return undefined;
  }
};

/** What `dir` is, for [`FOLDER`]: its repository's `origin` (no login in it) and its folder there; with none, its path. */
export function folderOf(dir: string): string {
  const origin = git(dir, "remote", "get-url", "origin")?.trim().replace(/^(https?:\/\/)[^@/]*@/, "$1");
  return origin ? `${origin}#${git(dir, "rev-parse", "--show-prefix")?.trim() ?? ""}` : realpathSync(dir);
}

/** The files of `dir` an `up` sends, and what it leaves: in a repository, what git does not ignore and a `.env`; else all. */
export function filesOf(dir: string): { sent: string[]; left: string[] } {
  const listed = (...how: string[]) => git(dir, "ls-files", "-z", "-o", "--exclude-standard", ...how)?.split("\0").filter(Boolean);
  const own = listed("-c");
  if (!own) {
    const all = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => !f.isDirectory());
    return { sent: all.map((f) => relative(dir, join(f.parentPath, f.name)).replaceAll("\\", "/")), left: [] };
  }
  const env = existsSync(join(dir, ".env")) ? [".env"] : [];
  // One git still lists but the folder no longer has is not sent.
  const sent = [...new Set([...own, ...env])].filter((f) => lstatSync(join(dir, f), { throwIfNoEntry: false }));
  return { sent, left: (listed("-i", "--directory") ?? []).filter((f) => f !== ".env") };
}

/** The ports a stack shares: each its files publish (`docker compose config`, on one line), and each Docker chose for one
 * they leave open (`docker compose ps`), on every address, never on this one alone. The files' word needs no container up:
 * read from `ps` alone, one that restarted itself as it was read (listmonk's first start) gave no address. */
export function portsOf(said: string): { service: string; port: number }[] {
  type Port = { host_ip?: string; published?: string; protocol?: string };
  type Line = { services?: Record<string, { ports?: Port[] }>; Service: string; Publishers?: { URL: string; PublishedPort: number; Protocol: string }[] };
  const out = new Map<number, string>();
  const take = (service: string, port: number, protocol: string, at: string) => {
    if (port && protocol === "tcp" && !/^(127\.|::1$)/.test(at)) out.set(port, service);
  };
  for (const line of said.split("\n").filter((l) => l.startsWith("{"))) {
    const c = JSON.parse(line) as Line;
    for (const p of c.Publishers ?? []) take(c.Service, p.PublishedPort, p.Protocol, p.URL);
    for (const [service, s] of Object.entries(c.services ?? {})) for (const p of s.ports ?? []) take(service, Number(p.published ?? 0), p.protocol ?? "tcp", p.host_ip ?? "");
  }
  return [...out].map(([port, service]) => ({ service, port })).sort((a, b) => a.port - b.port);
}

export async function up(baseUrl: string, argv: string[]): Promise<number> {
  const say = (line: string) => process.stderr.write(`${line}\n`);
  const dir = argv[0] !== undefined && !argv[0].startsWith("--") ? argv[0] : ".";
  const doc = document();
  const asked = parse(commandsOf(doc).find((c) => c.name === "containers.create")!, dir === argv[0] ? argv.slice(1) : argv);
  const name = String(asked["name"] ?? basename(realpathSync(dir)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
  if (!name) throw new Error(`no name can be made of the folder ${basename(realpathSync(dir))}; give one with --name.`);
  const [t, routes, folder, at] = [new Transport({ baseUrl }), routesOf(doc), folderOf(dir), `/srv/${name}`];
  const call = (verb: string, args: Thing) => callRoute(t, routes[verb]!, args) as Promise<Thing>;
  const { sent, left } = filesOf(dir);
  if (!sent.some((f) => /^(docker-)?compose\.ya?ml$/.test(f) || f === ".env")) throw new Error(`${dir} has no Compose file (compose.yaml).`);
  if (left.length) say(`Not sent, as git ignores them: ${left.join(", ")}`);

  let made = await call("containers.get", { id: name }).catch((e: { status?: number }) => {
    if (e.status !== 404) throw e;
    return undefined;
  });
  const { name: named, ...settings } = asked;
  if (!made) {
    const its = { ...MADE, ...settings };
    const rests = its.idlePauseSeconds ? `sleeps after ${its.idlePauseSeconds} quiet seconds` : "never sleeps (--idle-pause-seconds 300 lets it)";
    say(`${name}: a new container of ${its.vcpu} vCPU and ${its.memoryGB} GB that ${rests}. What it costs: https://withruntime.com/pricing`);
    made = await call("containers.create", { ...its, name, labels: { ...(asked["labels"] as Thing | undefined), [FOLDER]: folder } });
  } else if (named === undefined && (made["labels"] as Thing)[FOLDER] !== folder) {
    throw new Error(`the container ${name} is not this folder's; give this one a name of its own with --name.`);
  } else if (Object.keys(settings).length) {
    await call("containers.update", { id: made["id"], ...settings });
  }
  const id = made["id"];
  const tar = execFileSync("tar", ["-czf", "-", "-C", dir, "--null", "-T", "-"], { input: sent.join("\0"), maxBuffer: 2 ** 31 - 1, env: { ...process.env, COPYFILE_DISABLE: "1" } });
  await call("containers.write", { id, path: `${at}.sent.new`, data: Buffer.from(`${sent.sort().join("\n")}\n`) });
  await call("containers.uploadFolder", { id, path: at, user: "root", data: tar });
  say(`${name}: ${sent.length} files sent`);

  // The addresses alone go to standard output, so a build's lines go to the other.
  // A build that changes nothing makes the same image, so Compose leaves its container alone: BuildKit's own note of when it built is left out.
  // What the last one sent and this one did not goes; what the stack itself wrote there is never touched.
  const gone = `if [ -f ${at}.sent ]; then LC_ALL=C comm -23 <(LC_ALL=C sort ${at}.sent) <(LC_ALL=C sort ${at}.sent.new) | tr '\\n' '\\0' | (cd ${at} && xargs -0r rm -f --); fi; mv ${at}.sent.new ${at}.sent`;
  const run = { id, user: "root", cwd: at };
  const ran = (await called(t, routes, "containers.exec", { ...run, cmd: ["bash", "-c", `${gone}; BUILDX_NO_DEFAULT_ATTESTATIONS=1 exec docker compose up -d --build --remove-orphans >&2`] })) as Thing;
  if (ran["exitCode"] !== 0) return Number(ran["exitCode"] ?? 1);
  await call("containers.update", { id, start: { cmd: ["docker", "compose", "up", "-d"], cwd: at, user: "root" } });
  const ps = await call("containers.exec", { ...run, cmd: ["bash", "-c", "docker compose ps --format json; docker compose config --format json | tr -d '\\n'"] });
  for (const { service, port } of portsOf(String(ps["stdout"]))) {
    const p = await call("previews.create", { id, port });
    process.stdout.write(`${service} ${String(p["url"])}${p["token"] ? `?runtime_preview_token=${String(p["token"])}` : ""}\n`);
  }
  return 0;
}
