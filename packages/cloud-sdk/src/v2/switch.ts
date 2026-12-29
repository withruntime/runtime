import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Transport, keySafe } from "../generated/runtime.js";
import { obj, str } from "./json.js";
import { save, switchFile } from "./login.js";

type Sdk = {
  name: string;
  guide: string;
  is: RegExp;
  set: (api: string, key: string) => Record<string, string>;
  unset?: string[];
  // Harm: a package before `from` calls its maker whatever address it is given, and would hand it the Runtime key.
  least?: { package: string; from: [number, number] };
};

export const SDKS: Sdk[] = [
  {
    name: "E2B",
    guide: "switch-from-e2b",
    is: /e2b/,
    unset: ["E2B_ACCESS_TOKEN", "E2B_API_URL", "E2B_SANDBOX_URL"],
    set: (api, key) => ({ E2B_DOMAIN: new URL(api).host.replace(/^api\./, ""), E2B_API_KEY: key, E2B_VALIDATE_API_KEY: "false" }),
  },
  {
    name: "Daytona",
    guide: "switch-from-daytona",
    is: /daytona/,
    unset: ["DAYTONA_JWT_TOKEN", "DAYTONA_LEGACY_API_URL", "DAYTONA_ORGANIZATION_ID", "DAYTONA_SERVER_URL", "DAYTONA_TARGET"],
    set: (api, key) => ({ DAYTONA_API_URL: `${api}/daytona`, DAYTONA_V0_API_URL: `${api}/daytona`, DAYTONA_V2_API_URL: `${api}/daytona/v2`, DAYTONA_API_KEY: key }),
  },
  {
    name: "Browserbase",
    guide: "switch-from-browserbase",
    is: /browserbase|stagehand/,
    set: (api, key) => ({ BROWSERBASE_BASE_URL: `${api}/browserbase`, BROWSERBASE_API_KEY: key }),
  },
  {
    name: "Kernel",
    guide: "switch-from-kernel",
    is: /^@onkernel\/|^\W*kernel($|[^\w-])/,
    set: (api, key) => ({ KERNEL_BASE_URL: `${api}/kernel`, KERNEL_API_KEY: key }),
  },
  {
    name: "Modal Sandboxes",
    guide: "switch-from-modal",
    is: /^\W*modal($|[^\w-])|^@(langchain|mastra|computesdk)\/modal$|langchain-modal|\[modal\]/,
    unset: ["MODAL_ENVIRONMENT", "MODAL_PROFILE"],
    set: (api, key) => ({ MODAL_SERVER_URL: api, MODAL_TOKEN_ID: "runtime", MODAL_TOKEN_SECRET: key }),
  },
  {
    name: "Vercel Sandbox",
    guide: "switch-from-vercel",
    is: /^@vercel\/sandbox$/,
    unset: ["VERCEL_OIDC_TOKEN"],
    set: (api, key) => ({ VERCEL_SANDBOX_API_URL: `${api}/vercel`, VERCEL_TOKEN: key, VERCEL_TEAM_ID: "runtime", VERCEL_PROJECT_ID: "runtime" }),
    least: { package: "@vercel/sandbox", from: [5, 4] },
  },
];

export const ACTIONS = ["sandboxes:*", "browsers:*", "desktops:*", "images:*", "volumes:*", "snapshots:*", "sessions:create", "sessions:delete", "previews:*", "builds:*", "secrets:read"];
const SIGNALS: Record<string, number> = { SIGHUP: 1, SIGINT: 2, SIGQUIT: 3, SIGKILL: 9, SIGTERM: 15 };

const read = (file: string) => (existsSync(file) ? readFileSync(file, "utf8") : "");
const json = (file: string) => {
  try {
    return obj(JSON.parse(read(file) || "{}"));
  } catch {
    return {};
  }
};

export function used(dir: string): Sdk[] {
  const names = new Set<string>(), p = json(join(dir, "package.json"));
  for (const k of ["dependencies", "devDependencies", "optionalDependencies"]) for (const n of Object.keys(obj(p[k]))) names.add(n);
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^(requirements.*\.(txt|in)|pyproject\.toml|Pipfile|setup\.py|environment\.ya?ml)$/.test(f)) : [];
  for (const line of files.flatMap((f) => read(join(dir, f)).split("\n"))) names.add(line.replace(/(^|\s)#.*/, "").toLowerCase());
  return SDKS.filter((s) => [...names].some((n) => s.is.test(n)));
}

export function tooOld(s: Sdk, dir: string): string | undefined {
  if (!s.least) return undefined;
  const { package: name, from } = s.least;
  let at = resolve(dir);
  while (!existsSync(join(at, "node_modules", name, "package.json")) && dirname(at) !== at) at = dirname(at);
  const has = str(json(join(at, "node_modules", name, "package.json"))["version"]);
  const [major = 0, minor = 0] = (has ?? "").split(".").map(Number);
  if (major > from[0] || (major === from[0] && minor >= from[1])) return undefined;
  return `${has ? `${name} ${has} calls` : `${name} is not installed here, and before ${from.join(".")} it calls`} its own maker whatever address it is given. Run npm install ${name}@latest, then this again.`;
}

export const lines = (sdks: Sdk[], api: string): string =>
  sdks.flatMap((s) => [...Object.entries(s.set(api, "$RUNTIME_API_KEY")).map(([k, v]) => `export ${k}=${v}`), ...(s.least ? (s.unset ?? []).map((k) => `unset ${k}`) : [])]).join("\n");

export function pointed(env: NodeJS.ProcessEnv, sdks: Sdk[], api: string, key: string): NodeJS.ProcessEnv {
  const gone = sdks.flatMap((s) => s.unset ?? []);
  return { ...Object.fromEntries(Object.entries(env).filter(([k]) => !gone.includes(k))), ...Object.assign({}, ...sdks.map((s) => s.set(api, key))) };
}

const ran = (command: string[], env: NodeJS.ProcessEnv, cwd: string) =>
  new Promise<number>((done) => {
    const child = spawn(command[0]!, command.slice(1), { stdio: "inherit", env, cwd, shell: process.platform === "win32" });
    const pass = (s: NodeJS.Signals) => void child.kill(s);
    const held = () => {};
    process.on("SIGINT", held).on("SIGTERM", pass).on("SIGHUP", pass);
    const end = (code: number) => {
      process.off("SIGINT", held).off("SIGTERM", pass).off("SIGHUP", pass);
      done(code);
    };
    child.on("error", (e) => {
      process.stderr.write(`runtime: ${command[0]} did not start: ${e.message}\n`);
      end(127);
    });
    child.on("exit", (code, signal) => end(code ?? 128 + (SIGNALS[signal ?? ""] ?? 1)));
  });

// Harm: a sandbox's links end with the key that made them, so this key lasts past the command, as what it left running does.
async function keyOf(t: Transport, api: string, env: NodeJS.ProcessEnv): Promise<string> {
  const file = switchFile(api, env), saved = read(file).trim();
  if (saved) {
    const works = await new Transport({ baseUrl: api, apiKey: saved }).request("GET", "/v2/me").then(() => true, (e: { status?: unknown }) => e.status !== 401);
    if (works) return saved;
  }
  const secret = str(obj(await t.request("POST", "/v2/keys", { body: { name: "switch", actions: ACTIONS } }))["secret"]);
  if (!secret) throw new Error("no key was made for this program");
  save(file, secret);
  return secret;
}

export async function switched(t: Transport, api: string, argv: string[], dir = process.cwd(), env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const say = (line: string) => process.stderr.write(`${line}\n`);
  const command = argv[0] === "--" ? argv.slice(1) : argv, found = used(dir);
  if (!command.length) {
    if (!found.length) {
      say(`This folder names no SDK that runs on Runtime Cloud unchanged: ${SDKS.map((s) => s.name).join(", ")}. For another cloud's: https://withruntime.com/docs/sdks`);
      return 2;
    }
    say(`This project uses ${found.map((s) => s.name).join(" and ")}, and runs on Runtime Cloud as it is. Try it, with the command you start it by:\n\n  npx withruntime switch -- <command>\n\nTo keep it there, set these where it runs:\n`);
    process.stdout.write(`${lines(found, api)}\n`);
    return 0;
  }
  const its = found.length ? found : SDKS.filter((s) => !s.least), old = its.map((s) => tooOld(s, dir)).find(Boolean);
  if (old || !keySafe(api)) {
    say(`runtime: ${old ?? `no key is sent to ${api}, which is not https.`}`);
    return 2;
  }
  const own = env["RUNTIME_API_KEY"], key = own ?? (await keyOf(t, api, env));
  say(`runtime: this command's ${its.map((s) => s.name).join(", ")} calls run on Runtime Cloud.`);
  const code = await ran(command, pointed(env, its, api, key), dir);
  if (code === 0) say(`To keep it there, set where it runs${own ? "" : ` (RUNTIME_API_KEY is the key in ${switchFile(api, env)})`}:\n${lines(its, api)}`);
  return code;
}
