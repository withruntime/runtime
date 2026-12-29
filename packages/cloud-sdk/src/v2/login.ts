/* `runtime login` and `logout`: a key for this computer by OAuth 2.0's
   device flow (RFC 8628), which the API's front serves (engines/front,
   oauth.rs). The CLI asks for a device code, shows its user code and opens
   the page that approves it; the person approves there (`keys:create` with
   that `userCode`), and the CLI collects the key from `/v2/oauth/token` on
   its first poll after the approval. The key comes back over TLS to the
   holder of the device code alone and is collected once, so nothing is
   sealed to this computer. It is saved under the API's origin, read whenever
   RUNTIME_API_KEY is unset, and only ever sent over https (or to this
   computer itself). */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { byProxy } from "../generated/kept.js";
import { keyFile as keyFileOf, keySafe, savedKey } from "../generated/runtime.js";

const DEVICE_GRANT = "urn:ietf:params:oauth:grant-type:device_code";
/** RFC 8628 3.5: a `slow_down` adds 5 seconds to every later poll. */
const SLOW_DOWN_MS = 5000;

// Where a login keeps its key, and which API it may go to, are the client's one home: every client reads it there.
export { keySafe, savedKey };

/** Where the key a login saved for the API at `baseUrl` is kept ([`keyFileOf`]); this CLI runs where a file system
 * is. */
export function keyFile(baseUrl: string, env: NodeJS.ProcessEnv = process.env): string {
  return keyFileOf(baseUrl, env)!;
}

/** Where the key `runtime switch` gives another cloud's SDK is kept, beside the login's. */
export const switchFile = (baseUrl: string, env?: NodeJS.ProcessEnv): string => `${keyFile(baseUrl, env)}.switch`;

export function save(file: string, key: string): void {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  // Written whole under a new name, then moved over: never a half-written key, always mode 600.
  const part = `${file}.${process.pid}`;
  try {
    writeFileSync(part, `${key}\n`, { mode: 0o600 });
    renameSync(part, file);
  } catch (e) {
    // No copy of the key is left behind under the part's name.
    rmSync(part, { force: true });
    throw e;
  }
}

/** A login begun and not yet collected, kept beside the key it will be (mode 600): a login cut before its approval, as
 * an agent's shell cuts a command after a minute or two, is taken up again by the next login, command or MCP server on
 * this computer, the link already shown still the one to approve. A code that lived in the cut process alone would
 * leave an approval after the cut reaching no one. */
type Begun = { code: string; userCode: string; link: string; interval: number; until: number };
const begunFile = (baseUrl: string, env?: NodeJS.ProcessEnv): string => `${keyFile(baseUrl, env)}.login`;

/** The login begun is over. A file that stays is a code already used or past its end, which the next login lets go. */
function forget(baseUrl: string, env?: NodeJS.ProcessEnv): void {
  try {
    rmSync(begunFile(baseUrl, env), { force: true });
  } catch {
    // never in the way of the key
  }
}

/** The login begun for `baseUrl` and still open at `now`, if any: the link its person has. */
export function begun(baseUrl: string, env: NodeJS.ProcessEnv | undefined, now: number): Begun | undefined {
  try {
    const b = JSON.parse(readFileSync(begunFile(baseUrl, env), "utf8")) as Begun;
    return b.code && b.link && b.userCode && b.interval > 0 && b.until > now ? b : undefined;
  } catch {
    return undefined;
  }
}

/** `link` as a page to open, when it is one of the API's own site: https,
 * with no user or password, on the API's own host, its site's (the API's
 * host less its first name when it has three or more, so
 * api.withruntime.com's is withruntime.com) or the site's www. A host
 * further under the site is not one: under a shared parent (x.fly.dev's
 * fly.dev, which itself and its www are the parent's owner's), the other
 * hosts are anyone's. Any other scheme or host is the answer of
 * something that is not the API, and is printed but never opened. */
export function sitePage(link: string, baseUrl: string): string | undefined {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return undefined;
  }
  const api = new URL(baseUrl).hostname;
  const names = api.split(".");
  const site = (names.length > 2 ? names.slice(1) : names).join(".");
  const ours = [api, site, `www.${site}`].includes(url.hostname);
  return url.protocol === "https:" && ours && !url.username && !url.password ? url.href : undefined;
}

/** Opens `url`, a checked https page ([`sitePage`]), in this computer's
 * browser, as one argument and never through a shell; a computer without a
 * browser has the link printed. */
export function openBrowser(url: string): void {
  const [cmd, args]: [string, string[]] =
    process.platform === "darwin"
      ? ["open", ["--", url]]
      : process.platform === "win32"
        ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
        : ["xdg-open", [url]];
  try {
    const child = spawn(cmd, args, { stdio: "ignore", detached: true, shell: false });
    child.on("error", () => undefined);
    child.unref();
  } catch {
    // no browser: the link is printed
  }
}

/** The agent this login runs in, by the mark it leaves in the environment of the commands it runs, each proven one by
 * one: Claude Code sets CLAUDECODE=1. Any other agent's mark names nothing until it is proven the same way, so the
 * approval page never names an agent wrongly. */
export function agentOf(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env["CLAUDECODE"] === "1" ? "Claude Code" : undefined;
}

export type LoginOptions = {
  /** What to run once it is approved, for a command that began this login itself. */
  again?: string;
  /** Whether standard output is a terminal: a key that cannot be saved is shown only there. */
  tty?: () => boolean;
  fetch?: typeof fetch;
  env?: NodeJS.ProcessEnv;
  open?: (url: string) => void;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  say?: (line: string) => void;
  /** How long this call waits for the approval, then answers [`NOT_YET`] and says what to run. When unset: at a terminal,
   * which a person watches, until the code ends; in an agent's shell, which shows nothing until the command ends and
   * cuts it after a minute or two, [`SHELL_MS`] where a browser opened the page here, else not at all. */
  waitMs?: number;
  /** Told the link and code once the API has given them, before the wait for the approval. */
  started?: (link: string, userCode: string) => void;
};

type OAuthAnswer = {
  device_code?: string;
  user_code?: string;
  verification_uri?: string;
  verification_uri_complete?: string;
  expires_in?: number;
  interval?: number;
  access_token?: string;
  error?: string;
  error_description?: string;
};

/** A login's exit code when it ended before the approval: no key yet, so `login && next` never runs the next. */
export const NOT_YET = 3;
/** What a login says when its approval made a key this computer would not keep: another login ends the same way. */
export const UNSAVED = "the key could not be saved in";
/** Under the two minutes Claude Code gives a command. */
const SHELL_MS = 90_000;

/** Whether this computer has a browser the person at it would see: not over ssh, nor a Linux with no display. */
export function seesBrowser(env: NodeJS.ProcessEnv = process.env, platform: string = process.platform): boolean {
  if (env["SSH_CONNECTION"] || env["CI"]) return false;
  return platform === "darwin" || platform === "win32" || Boolean(env["DISPLAY"] || env["WAYLAND_DISPLAY"]);
}

/** How long a command waits for the card that `message` asks for, whose page is opened as a login's is: for a person at a terminal, 15 minutes; in an agent's
 * shell, which shows nothing until the command ends, as long as one lets it, since the start page its person has open shows the card by itself; then the
 * agent has the link to pass on (December: of 7 newcomers asked for a card as a command waited, 1 added it). */
export function waitsForCard(message: string, baseUrl: string, o: Pick<LoginOptions, "open" | "env"> & { terminal?: boolean } = {}): number {
  const env = o.env ?? process.env, link = /https:\/\/[^\s"'<>]*[^\s"'<>.,;:)]/.exec(message)?.[0], page = link && sitePage(link, baseUrl);
  if (env["CI"]) return 0;
  if (page && seesBrowser(env)) (o.open ?? openBrowser)(page);
  return (o.terminal ?? process.stderr.isTTY) ? 15 * 60_000 : SHELL_MS;
}

export async function login(baseUrl: string, o: LoginOptions = {}): Promise<number> {
  const fetcher = o.fetch ?? byProxy;
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = o.now ?? Date.now;
  const isTty = o.tty ?? (() => process.stdout.isTTY === true);
  const say = o.say ?? ((line: string) => process.stderr.write(`${line}\n`));
  if (!keySafe(baseUrl)) {
    say(`runtime login: ${baseUrl} is not https: a key is never sent over plain http but to this computer.`);
    return 1;
  }
  const post = async (path: string, form: Record<string, string>): Promise<{ status: number; body: OAuthAnswer }> => {
    const res = await fetcher(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
      body: new URLSearchParams(form).toString(),
      signal: AbortSignal.timeout(20_000),
    });
    let body: OAuthAnswer = {};
    try {
      body = (await res.json()) as OAuthAnswer;
    } catch {
      body = {};
    }
    return { status: res.status, body };
  };

  const [file, kept, before] = [keyFile(baseUrl, o.env), begunFile(baseUrl, o.env), savedKey(baseUrl, o.env)];
  let at = begun(baseUrl, o.env, now());
  const again = at !== undefined;
  if (!at) {
    try {
      // The agent it runs in, named to the approval page and the key it makes.
      const agent = agentOf(o.env);
      const { status, body } = await post("/v2/oauth/device", agent ? { agent } : {});
      if (status !== 200 || !body.device_code || !body.user_code || !body.verification_uri) {
        say(`runtime login: ${body.error_description ?? `the API returned ${status}`}`);
        return 1;
      }
      at = {
        code: body.device_code,
        userCode: body.user_code,
        link: body.verification_uri_complete ?? body.verification_uri,
        interval: Math.max(1, body.interval ?? 5) * 1000,
        until: now() + (body.expires_in ?? 900) * 1000,
      };
    } catch (e) {
      say(`runtime login: ${baseUrl} could not be reached (${(e as Error).message}).`);
      return 1;
    }
    try {
      save(kept, JSON.stringify(at));
    } catch {
      // A disk that keeps nothing: this login waits as it is, and the key's own save says what is wrong.
    }
  }
  const { link, userCode, until } = at;
  say(`Approve this computer at ${link}`);
  say(`and check that the page shows the code ${userCode}.`);
  o.started?.(link, userCode);
  const page = sitePage(link, baseUrl);
  if (!page) say(`runtime login: the link is not opened in a browser: it is not a page of ${baseUrl}'s own site.`);
  else if (!again) (o.open ?? openBrowser)(page);

  let interval = at.interval;
  const gives = now() + (o.waitMs ?? (process.stderr.isTTY ? Infinity : page && !again && seesBrowser(o.env) ? SHELL_MS : 0));
  // The front gives the key once: a poll whose answer was lost may have
  // collected it, so a login that ends without it says so.
  let lost = false;
  // Another login on this computer took this one up and has the key.
  const taken = () => ![undefined, before].includes(savedKey(baseUrl, o.env));
  const saved = () => {
    say(`Logged in. The key is saved in ${file}.`);
    return 0;
  };
  const ended = (why: string) => {
    if (taken()) return saved();
    forget(baseUrl, o.env);
    say(`runtime login: ${why}`);
    if (lost)
      say("An answer from the API was lost while waiting, so a key may have been made for this login: if it was approved, revoke that key with runtime keys delete <id> or at API keys in the console.");
    return 1;
  };
  // A login taken up again asks at once: it may have been approved since.
  for (let first = again; now() < until; first = false) {
    if (!first) {
      if (now() + interval > gives) {
        say(`Not approved yet. Once the person has approved it, run ${o.again ?? "npx withruntime login again: it saves the key"}.`);
        return NOT_YET;
      }
      await sleep(interval);
    }
    if (taken()) return saved();
    let r: { status: number; body: OAuthAnswer };
    try {
      r = await post("/v2/oauth/token", { grant_type: DEVICE_GRANT, device_code: at.code });
    } catch {
      // A lost connection: the device code holds until it expires, so the next poll asks again.
      lost = true;
      continue;
    }
    if (r.status === 200 && r.body.access_token) {
      const key = r.body.access_token;
      forget(baseUrl, o.env);
      try {
        save(file, key);
      } catch (e) {
        const why = `runtime login: ${UNSAVED} ${file} (${(e as Error).message}).`;
        // The key exists now and is held nowhere else: shown once to the person at this
        // terminal, never into a file or a log standard output may be.
        if (isTty()) {
          say(`${why} It is printed below, once: store it as RUNTIME_API_KEY, or revoke it.`);
          process.stdout.write(`${key}\n`);
        } else {
          say(`${why} It is not printed, as standard output is not a terminal: revoke it with runtime keys delete <id> or at API keys in the console.`);
        }
        return 1;
      }
      return saved();
    }
    if (r.status === 200) {
      // A 200 whose body did not read: the key went in it.
      lost = true;
      continue;
    }
    switch (r.body.error) {
      case "authorization_pending":
      case "temporarily_unavailable":
        continue;
      case "slow_down":
        interval += SLOW_DOWN_MS;
        continue;
      case "expired_token":
        return ended("the code expired before it was approved. Run runtime login again.");
      default:
        return ended(r.body.error_description ?? r.body.error ?? `the API returned ${r.status}.`);
    }
  }
  return ended("the code expired before it was approved. Run runtime login again.");
}

/** Forgets the key a login saved for `baseUrl`. The key itself works until
 * it is revoked: `runtime keys delete <id>`, or at the console's API keys. */
export function logout(baseUrl: string, o: { env?: NodeJS.ProcessEnv; say?: (line: string) => void } = {}): number {
  const say = o.say ?? ((line: string) => process.stderr.write(`${line}\n`));
  forget(baseUrl, o.env);
  const switched = switchFile(baseUrl, o.env), too = existsSync(switched) ? ` So is ${switched}: the key it held, named switch, works until it is revoked too.` : "";
  rmSync(switched, { force: true });
  if (savedKey(baseUrl, o.env) === undefined) {
    say(`runtime logout: no key is saved for this API.${too && ` ${switched} is deleted: the key it held, named switch, works until it is revoked.`}`);
    return 0;
  }
  const file = keyFile(baseUrl, o.env);
  rmSync(file, { force: true });
  say(`Logged out: ${file} is deleted. The key works until it is revoked with runtime keys delete <id>.${too}`);
  return 0;
}
