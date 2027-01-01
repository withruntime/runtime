import { dirname, join, posix } from "node:path";
type Read = (file: string) => string;
interface Token { t: string; at: number; end: number; line: number; last: boolean }
interface Block { file: string; keys: Token[]; at: number; open: number; close: number; end: number; lines: Token[][] }

const HOMES = String.raw`/etc/(?:caddy|frankenphp)(?:/[^\s:"',\]]*)?`;
/** Options of a Caddy that has certificates to get or to give: none has, where every site is plain HTTP. */
const CERTS = /^(email|acme_\w+|cert_\w+|on_demand_tls|local_certs|skip_install_trust|key_type|auto_https|ocsp_\w+|default_sni|renew_interval|preferred_chains)$/;
/** Runtime drops the forwarded headers a visitor sends and sets its own, so what they say is so whoever hands them to Caddy. */
const TRUSTS = "trusted_proxies static 0.0.0.0/0 ::/0";

/** The words of a Caddyfile, as Caddy splits them. */
function tokensOf(text: string): Token[] {
  const out: Token[] = [], is = /\\\r?\n|(\r?\n)|[^\S\n]+|#[^\n]*|<<(\w+)\n[^]*?\n[^\S\n]*\2(?!\w)|"(?:\\[^]|[^"\\])*"|`[^`]*`|\S+/y;
  let line = 0;
  for (let m; (m = is.exec(text)); ) {
    if (m[1]) { line++, out.length && (out.at(-1)!.last = true); continue; }
    if (/^\s|^#|^\\\r?\n/.test(m[0])) continue;
    out.push({ t: m[0], at: m.index, end: is.lastIndex, line, last: false });
  }
  if (out.length) out.at(-1)!.last = true;
  return out;
}
/** The statements of `tokens`, each with the ones in its braces. */
const statementsOf = (tokens: Token[]): Token[][] => {
  const out: Token[][] = [];
  for (let n = 0; n < tokens.length; ) {
    const from = n;
    for (let depth = 0; n < tokens.length; n++) {
      const { t, last } = tokens[n]!;
      if (t === "}") depth--; else if (t === "{" && last) depth++;
      if (last && depth <= 0 && !(depth === 0 && t.endsWith(","))) { n++; break; }
    }
    out.push(tokens.slice(from, n));
  }
  return out;
};
const inside = (s: Token[]) => { const n = s.findIndex((x) => x.t === "{" && x.last); return n < 0 || s.at(-1)!.t !== "}" ? undefined : { n, lines: statementsOf(s.slice(n + 1, -1)) }; };
/** The blocks of a whole file: its options (no key), its snippets and its sites, one with no braces among them. */
function blocksOf(file: string, text: string): Block[] {
  const all = statementsOf(tokensOf(text)), out: Block[] = [];
  for (const [n, s] of all.entries()) {
    const its = inside(s), next = all[n + 1];
    if (its) { out.push({ file, keys: s.slice(0, its.n), at: s[0]!.at, open: s[its.n]!.end, close: s.at(-1)!.at, end: s.at(-1)!.end, lines: its.lines }); continue; }
    if (s[0]!.t === "import" || !next || !/^([a-z_]+|@\S+)$/.test(next[0]!.t) || next[0]!.t === "import" || out.some((b) => b.keys.length && !b.keys[0]!.t.startsWith("("))) continue;
    out.push({ file, keys: s, at: s[0]!.at, open: s.at(-1)!.end, close: text.length, end: text.length, lines: all.slice(n + 1) });
    break;
  }
  return out;
}

/** Which of `files` is at which path of a Caddy's image: those a Compose file mounts there, and those a Dockerfile copies there. */
function placed(files: string[], read: Read, composes: string[]): Map<string, string> {
  const at = new Map<string, string>(), put = (from: string, to: string) => {
    const src = join(from).replace(/\/$/, ""), dir = /\/$/.test(to);
    for (const f of files) if (f === src) at.set(dir ? to + posix.basename(f) : to, f); else if (src === "." || f.startsWith(`${src}/`)) at.set(posix.join(to, src === "." ? f : f.slice(src.length + 1)), f);
  };
  for (const c of composes) {
    const text = read(c).replace(/^\s*#.*$/gm, "").replace(/\$\{\w+:?-([^}]*)\}/g, "$1");
    for (const [, from, to] of text.matchAll(new RegExp(String.raw`["']?((?:\.|\w)[^\s:"']*):(${HOMES})(?=[\s:"',\]]|$)`, "g"))) if (from!.startsWith(".")) put(join(dirname(c), from!), to!);
    for (const [, from, to] of text.matchAll(new RegExp(String.raw`source:\s*["']?(\.[^\s"']*)["']?\s*\n\s*target:\s*["']?(${HOMES})`, "g"))) put(join(dirname(c), from!), to!);
    for (const [, from] of text.matchAll(/^\s+file:\s*["']?(\S*caddy[^\s"']*)/gim)) put(join(dirname(c), from!), "/etc/caddy/Caddyfile");
  }
  for (const d of files.filter((f) => /(^|\/)[\w.-]*dockerfile[\w.-]*$/i.test(f)))
    for (const [, flags, what] of read(d).replace(/\\\n/g, " ").matchAll(/^\s*(?:COPY|ADD)\s+((?:--\S+\s+)*)([^\[\n]+)$/gim)) {
      const names = what!.trim().split(/\s+/), to = names.pop()!;
      if (/--from/.test(flags!) || !new RegExp(`^${HOMES}$`).test(to)) continue;
      for (const n of names) for (let dir = dirname(d); ; dir = dirname(dir)) {
        const src = join(dir, n).replace(/\/$/, "");
        if (files.some((f) => f === src || f.startsWith(`${src}/`))) { put(src, names.length > 1 && !to.endsWith("/") ? `${to}/` : to); break; }
        if (dir === ".") break;
      }
    }
  return at;
}

/** What a project says a setting of its Caddy is: in a Compose file, in its own settings, in its example of them. */
const saysOf = (files: string[], read: Read, composes: string[]) => (name: string): string | undefined => {
  const kept = (k: string) => files.filter((f) => /(^|\/)\.env(\.\w+)?$/.test(f)).sort((a, b) => a.length - b.length).map((f) => new RegExp(`^\\s*${k}=[ \\t]*["']?([^"'\\n#]*)`, "m").exec(read(f))?.[1]?.trim()).find(Boolean);
  for (const c of composes) {
    const is = new RegExp(`^\\s*(?:-\\s*)?["']?${name}["']?\\s*[:=][ \\t]*["']?([^"'\\n#]+)`, "m").exec(read(c))?.[1]?.trim();
    if (is) return is.replace(/\$\{(\w+)(?::?-([^}]*))?[^}]*\}/g, (_, k: string, or?: string) => kept(k) ?? or ?? "");
  }
  return kept(name);
};

/** The files of a project's own Caddy that `up` sends otherwise than they are, with their text: every site plain HTTP, as Runtime
 * has answered its visitors' HTTPS already, its first site at any address, and the visitor's own scheme and address believed.
 * `doors`: the machine's public TCP ports. A Caddy whose own HTTPS is open at one is left as it is,
 * and so is one that asks its visitors for a certificate, which plain HTTP has none of, or that reads a file not seen here, which may. */
export function plainCaddy(files: string[], read: Read, composes: string[], doors: number[] = []): Record<string, string> {
  const at = placed(files, read, composes), mains = [...at].filter(([to]) => /\/Caddyfile$/.test(to)), says = composes.map(read).join("\n");
  if (!mains.length || /\bcaddy:v?(1|2\.[0-5])\b/.test([says, ...files.filter((f) => /dockerfile/i.test(f)).map(read)].join("\n"))) return {};
  if (doors.some((d) => d === 443 || new RegExp(`\\b${d}:443\\b`).test(says))) return {};
  const texts = [...new Set(at.values())].map((f) => read(f).replace(/^\s*#.*$/gm, ""));
  if (texts.some((t) => /client_auth|tls[._]client/.test(t))) return {};
  const snippets = new Set(texts.flatMap((t) => [...t.matchAll(/^\s*&?\(([^\s()]+)\)/gm)].map(([, name]) => name!)));
  const said = saysOf(files, read, composes), changed: Record<string, string> = {};
  for (const [to, main] of mains) if (!(main in changed)) {
    const its = sentBy(to, main, at, read, said, snippets);
    if (!its) return {};
    Object.assign(changed, its);
  }
  return changed;
}

function sentBy(to: string, main: string, at: Map<string, string>, read: Read, said: (name: string) => string | undefined, snippets: Set<string>): Record<string, string> | undefined {
  const whole = new Map<string, Block[]>(), parts = new Map<string, "site" | "options">(), cuts: { file: string; at: number; end: number; put: string }[] = [];
  const cut = (file: string, from: { at: number; end: number }, put = "") => cuts.push({ file, at: from.at, end: from.end, put });
  const span = (s: Token[]) => ({ at: s[0]!.at, end: s.at(-1)!.end });
  let unseen = false;
  const imports = (lines: Token[][], from: string): [string, string][] => lines.flatMap((s) => {
    const deeper = inside(s)?.lines ?? [];
    if (s[0]!.t !== "import" || !s[1]) return imports(deeper, from);
    const path = posix.resolve(posix.dirname(from), s[1].t.replace(/["`]/g, "")), is = new RegExp(`^${path.replace(/\{\$?[^}]*\}|\*/g, "\0").replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\0/g, "[^/]*")}$`);
    const its = [...at].filter(([p]) => is.test(p));
    unseen ||= !its.length && !snippets.has(s[1].t);
    return its;
  });
  const sites = (file: string, path: string): Block[] => {
    if (whole.has(file)) return [];
    const its = blocksOf(file, read(file)), tops = statementsOf(tokensOf(read(file))).filter((s) => !inside(s));
    whole.set(file, its);
    const part = (lines: Token[][], path: string, kind: "site" | "options") => { for (const [p, f] of imports(lines, path)) if (!whole.has(f) && !parts.has(f)) parts.set(f, kind), part(statementsOf(tokensOf(read(f))), p, kind); };
    for (const b of its) part(b.lines, path, b.keys.length ? "site" : "options");
    return [...its, ...imports(tops, path).flatMap(([p, f]) => sites(f, p))];
  };
  const all = sites(main, to);
  if (unseen) return undefined;
  const isSite = (b: Block) => b.keys.length > 0 && !/^&?\(/.test(b.keys[0]!.t);
  const plain = (lines: Token[][], file: string, options: boolean, sure = true) => {
    for (const s of lines) if (options ? CERTS.test(s[0]!.t) : s[0]!.t === "tls" && (sure || s.length > 1)) cut(file, span(s));
  };
  for (const b of all) plain(b.lines, b.file, !b.keys.length, isSite(b));
  for (const [f, kind] of parts) plain(statementsOf(tokensOf(read(f))), f, kind === "options", false);

  const homes = (b: Block) => b.keys.flatMap((k) => k.t.replace(/^"|"$/g, "").split(",")).filter(Boolean).flatMap((text) => {
    let more = false;
    const value = text.replace(/\{\$(\w+)(?::([^}]*))?\}/g, (_, k: string, or?: string) => { const v = said(k) || or || "a.setting"; more ||= /[/:,]/.test(v); return v; });
    return more ? value.split(",").map((v) => ({ text: v.trim(), value: v.trim() })) : [{ text, value }];
  }).map(({ text, value }) => {
    const [, scheme, host = "", port] = /^(https?:\/\/)?(.*?)(?::(\d+))?$/.exec(value)!, on = !port || port === "443" ? "80" : port;
    return { any: host === "" || host === "*", on, http: scheme === "http://" || port === "80" || (!scheme && (host === "" || host === "*") && port !== undefined && port !== "443"),
      as: `http://${text.replace(/^https?:\/\//, "").replace(/:\d+$/, "")}${on === "80" ? "" : `:${on}`}` };
  });
  const only = (b: Block) => b.lines.some((s) => s[0]!.t === "redir") && b.lines.every((s) => /^(redir|log|header|encode|tls)$/.test(s[0]!.t));
  const toHttps = (b: Block) => only(b) && homes(b).every((h) => h.http) && b.lines.every((s) => s[0]!.t !== "redir" || s.some((x) => /^"?https:\/\//.test(x.t)));
  const served = all.filter((b) => isSite(b) && !toHttps(b)), taken = new Set<string>(), first = new Map<string, Block>();
  if (!served.some((b) => !only(b))) return {};
  for (const b of served) if (!only(b)) for (const h of homes(b)) if (h.any && h.http && !first.has(h.on)) first.set(h.on, b);
  for (const b of served) if (!only(b)) for (const h of homes(b)) if (!first.has(h.on)) first.set(h.on, b);
  for (const b of [...first.values(), ...served]) for (const h of homes(b)) if (first.get(h.on) === b) taken.add(`http://${h.on === "80" ? "" : `:${h.on}`}`);
  for (const b of all.filter(isSite)) {
    const as = toHttps(b) ? [] : [...new Set(homes(b).map((h) => (first.get(h.on) === b ? `http://${h.on === "80" ? "" : `:${h.on}`}` : h.any ? "" : h.as)))].filter((a) => a && (first.get(/:(\d+)$/.exec(a)?.[1] ?? "80") === b || !taken.has(a)));
    as.forEach((a) => taken.add(a));
    if (!as.length) cut(b.file, b);
    else if (!homes(b).every((h) => h.http && (h.any || first.get(h.on) !== b))) cut(b.file, span(b.keys), as.join(", "));
  }

  const options = all.find((b) => b.file === main && !b.keys.length), servers = options?.lines.find((s) => s[0]!.t === "servers" && s[1]?.t === "{"), held = servers && inside(servers)!;
  const trusts = held?.lines.find((s) => s[0]!.t === "trusted_proxies");
  if (trusts) cut(main, span(trusts), TRUSTS);
  else if (held) cut(main, { at: servers[held.n]!.end, end: servers[held.n]!.end }, `\n\t\t${TRUSTS}`);
  else if (options) cut(main, { at: options.open, end: options.open }, `\n\tservers${options.lines.some((s) => s[0]!.t === "import") ? " :80" : ""} {\n\t\t${TRUSTS}\n\t}`);
  else cut(main, { at: 0, end: 0 }, `{\n\tservers {\n\t\t${TRUSTS}\n\t}\n}\n`);

  const out: Record<string, string> = {};
  for (const c of cuts.filter((x) => !cuts.some((o) => o !== x && o.file === x.file && !o.put && o.at < x.at && o.end >= x.end)).sort((a, b) => b.at - a.at || b.end - a.end)) out[c.file] = (out[c.file] ?? read(c.file)).slice(0, c.at) + c.put + (out[c.file] ?? read(c.file)).slice(c.end);
  return out;
}
