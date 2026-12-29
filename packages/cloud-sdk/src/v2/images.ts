/* What `up` sets in the images that a project's own Dockerfiles make, on its machine alone: each setting stands under the image its step begins from,
   once, so every stage made of that one has it, and an image with no such step is as its author wrote it. */

type Read = (file: string) => string;
/** `env` (`NAME=value`), for each image that a step `where` holds for is run in; `key`: what the project is told it by. */
export type Setting = { key: string; env: string; where: (line: string) => boolean };
const OURS = /(^|\/)([\w.-]*dockerfile[\w.-]*|containerfile)$/i;

/** `text`, the Dockerfile `file`, with those of `settings` that it has a step for, and their keys; undefined where it has none. */
export function withSettings(file: string, text: string, settings: Setting[]): { text: string; keys: string[] } | undefined {
  if (!OURS.test(file) || !settings.length) return undefined;
  const lines = text.split("\n"), stages: { at: number; from: string; as?: string; asks: Setting[] }[] = [], root = new Map<number, Set<Setting>>();
  let within: string | undefined;
  for (const [at, line] of lines.entries()) {
    const [, from, as] = (within !== undefined || (at && /\\\s*$/.test(lines[at - 1]!)) ? null : /^\s*FROM\s+(?:--platform=\S+\s+)?(\S+)(?:\s+AS\s+(\S+))?\s*$/i.exec(line)) ?? [], stage = stages.at(-1);
    if (from) stages.push({ at, from: from.toLowerCase(), ...(as && { as: as.toLowerCase() }), asks: [] });
    else if (stage && !/^\s*#/.test(line)) stage.asks.push(...settings.filter((s) => !stage.asks.includes(s) && s.where(line)));
    // What a heredoc holds may begin a line as an image's does.
    if (within === undefined) within = /^\s*(?:RUN|COPY|ADD)\b.*<<-?\s*["']?(\w+)/i.exec(line)?.[1];
    else if (line.trim() === within) within = undefined;
  }
  const above = (n: number) => stages.slice(0, n).map((s) => s.as).lastIndexOf(stages[n]!.from);
  for (const [n, { asks }] of stages.entries()) if (asks.length) {
    let of = n;
    while (above(of) >= 0) of = above(of);
    const its = root.get(stages[of]!.at) ?? new Set<Setting>();
    root.set(stages[of]!.at, its), asks.forEach((s) => its.add(s));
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
