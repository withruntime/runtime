type Read = (file: string) => string;
/** `env` (`NAME=value`), for each image that a step `where` holds for is run in; `key`: what the project is told it by. */
export type Setting = { key: string; env: string; where: (line: string) => boolean };
const OURS = /(^|\/)([\w.-]*dockerfile[\w.-]*|containerfile)$/i;

/** The stages of a Dockerfile's `lines`: `at` its FROM, `end` past its last line, its `steps` with no comment, and what it is `made` of, itself first. */
function stagesOf(lines: string[]) {
  const stages: { at: number; end: number; from: string; as?: string; steps: string[]; made: number[] }[] = [];
  let within: string | undefined;
  for (const [at, line] of lines.entries()) {
    const [, from, as] = (within !== undefined || (at && /\\\s*$/.test(lines[at - 1]!)) ? null : /^\s*FROM\s+(?:--platform=\S+\s+)?(\S+)(?:\s+AS\s+(\S+))?\s*$/i.exec(line)) ?? [], stage = stages.at(-1);
    if (from) {
      const of = stages.map((s) => s.as).lastIndexOf(from.toLowerCase());
      stages.push({ at, end: lines.length, from: from.toLowerCase(), ...(as && { as: as.toLowerCase() }), steps: [], made: [stages.length, ...(stages[of]?.made ?? [])] });
      if (stage) stage.end = at;
    } else if (stage && !/^\s*#/.test(line)) stage.steps.push(line);
    if (within === undefined) within = /^\s*(?:RUN|COPY|ADD)\b.*<<-?\s*["']?(\w+)/i.exec(line)?.[1];
    else if (line.trim() === within) within = undefined;
  }
  return stages;
}

/** The steps by which a Node program in an image knows its visitors came by https, last of all, so that what the image sets itself is kept. */
export const HTTPS = ["COPY --chmod=644 <<'HTTPS' /https.cjs", ...String.raw`const { IncomingMessage, Server } = require("http"), { isIP, Socket } = require("net"), { emit } = Server.prototype, NEXT = Symbol.for("NextInternalRequestMeta"), FROM = Symbol("from");
const peerOf = Object.getOwnPropertyDescriptor(Socket.prototype, "remoteAddress").get, MEMBER = /^(::ffff:)?100\.(11[2-9]|12[0-7])\./, ROUTER = /^(::ffff:)?(127\.0\.0\.1|10\.250\.\d+\.1)$/, HERE = /^(::ffff:)?127\.|^::1$/;
const visited = (host, url) => ({ get initURL() { return host && this.invokePath ? url?.replace(/^(\w+:\/\/)[^/]*/, (_, scheme) => scheme + host) : url; }, set initURL(its) { url = its; } });
const kept = (req, value) => Object.defineProperty(req, NEXT, { value, writable: true, enumerable: true, configurable: true });
Object.defineProperty(IncomingMessage.prototype, NEXT, { configurable: true, get() { return this.socket?.[FROM] === undefined ? undefined : kept(this, visited(this.headers["x-forwarded-host"]))[NEXT]; }, set(its) { kept(this, its); } });
const visitedBy = (socket, told) => {
  const peer = peerOf.call(socket), first = told.split(",")[0].trim(), raw = ROUTER.test(peer) && socket.remotePort >= 49152 && socket.remotePort < 53248, value = peer && !raw && !MEMBER.test(peer) && isIP(first) && !HERE.test(first) ? first : peer;
  if (socket.remoteAddress !== value) Object.defineProperties(socket, { remoteAddress: { value, configurable: true }, remoteFamily: { value: value && "IPv" + isIP(value), configurable: true } });
};
Server.prototype.emit = function (name, req) {
  if (name === "request" || name === "upgrade" || name === "checkContinue" || name === "connect") {
    const { socket, headers } = req, told = headers["x-forwarded-for"] ?? "";
    socket.encrypted = headers["x-forwarded-proto"]?.startsWith("https") ?? false;
    if (socket[FROM] !== told) (socket[FROM] = told), socket instanceof Socket && visitedBy(socket, told);
  }
  return emit.apply(this, arguments);
};
const TOLD = '"allowedDomains":[]', built = /\/server\/.*\.mjs$/;
if (/\/server\/entry\.mjs$/.test(process.argv[1]) || require("fs").existsSync("dist/server/entry.mjs"))
  require("module").registerHooks?.({
    load(url, its, next) {
      const file = next(url, its), text = built.test(url) && file.source && String(file.source);
      return text && text.includes(TOLD) ? { ...file, source: text.replace(TOLD, '"allowedDomains":[{"protocol":"https"}]') } : file;
    },
  });`.split("\n"), "HTTPS", 'ENV NODE_OPTIONS="${NODE_OPTIONS:-} --require /https.cjs"'];
/** `text`, the Dockerfile `file`, with [`HTTPS`] at the end of each stage that a Node program starts in; undefined where it has none, or names a syntax older than files in it. */
export function withHttps(file: string, text: string): string | undefined {
  if (!OURS.test(file) || /^#\s*syntax\s*=\s*\S*:(1\.[0-3](?!\d)|experimental)/im.test(text)) return undefined;
  const lines = text.split("\n"), stages = stagesOf(lines);
  const its = stages.filter((s, n) => (n === stages.length - 1 || s.steps.some((l) => /^\s*(CMD|ENTRYPOINT)\b/i.test(l))) && s.made.some((m) => [stages[m]!.from, ...stages[m]!.steps].some((l) => /\b(node|nodejs|npm|npx|pnpm|yarn)\b/i.test(l.replace(/--from=\S+|node_modules/g, "")))));
  if (!its.length) return undefined;
  for (const { end } of its.reverse()) lines.splice(end, 0, ...(end === lines.length && lines.at(-1) === "" ? (lines.pop(), [...HTTPS, ""]) : HTTPS));
  return lines.join("\n");
}

/** `text`, the Dockerfile `file`, with those of `settings` that it has a step for, and their keys; undefined where it has none. */
export function withSettings(file: string, text: string, settings: Setting[]): { text: string; keys: string[] } | undefined {
  if (!OURS.test(file) || !settings.length) return undefined;
  const lines = text.split("\n"), stages = stagesOf(lines), root = new Map<number, Set<Setting>>();
  for (const { steps, made } of stages) for (const s of settings) if (steps.some(s.where)) {
    const of = made.at(-1)!, its = root.get(stages[of]!.at) ?? new Set<Setting>();
    root.set(stages[of]!.at, its.add(s));
  }
  const keys = settings.filter((s) => [...root.values()].some((its) => its.has(s))).map((s) => s.key);
  return keys.length ? { text: lines.flatMap((l, at) => { const its = root.get(at); return its ? [l, `ENV ${settings.filter((s) => its.has(s)).map((s) => s.env).join(" ")}${l.endsWith("\r") ? "\r" : ""}`] : [l]; }).join("\n"), keys } : undefined;
}

/** pnpm told to warn, as the one a Dockerfile was written for did, where today's ends. */
export const PNPM: Setting = { key: "pnpm", env: "pnpm_config_strict_dep_builds=false", where: (line) => /\bpnpm\b/.test(line) };

const AUDITED = /\bnpm\b(?:\s+--?[\w-]+(?:[= ][\w./-]+)?)*?\s+(?:ci|cit|install|i|install-ci-test|install-test|add)\b([^&;|\\]*)/g;
/** npm's report of known weaknesses left out of an image's build, which waits for it: npm reads all that was ever said of each such package first (29 Dec:
 * 58 and 50 s for two projects of strangers on a machine that is new, and of 106 such steps recorded 13 stood still for 40 s and more). It changes nothing of
 * what is installed, and `npm audit` gives it. */
export const AUDIT: Setting = { key: "audit", env: "NPM_CONFIG_AUDIT=false", where: (line) => [...line.matchAll(AUDITED)].some(([, rest]) => !/\s(-g|--global|--location[= ]global)\b/.test(` ${rest}`)) };
/** Whether the project says itself what npm is to do about that report. */
export const saysAudit = (files: string[], read: Read) => files.some((f) => (/(^|\/)\.npmrc$/.test(f) ? /^\s*audit/m.test(read(f)) : (OURS.test(f) || /(^|\/)[\w.-]*compose[\w.-]*\.ya?ml$/i.test(f)) && /npm[^\n]*\baudit\b|npm_config_audit|\baudit(-level)?\s*=/i.test(read(f))));
