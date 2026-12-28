/* What a project reads from its environment that `up` can give it ([`needsOf`]): a Postgres of its own, random signing
   secrets, and its own address. Told by the names its code and its .env.example say, and none by a guess at a value. */

/** `database`: each name of a database's to what it holds, `host` the database's. `secrets`: names a random value fits.
 * `addresses`: names that hold the app's own address, each to the path after it. `others`: what is left for its owner. */
export type Needs = { database: Record<string, (host: string) => string>; secrets: string[]; addresses: Record<string, string>; others: string[] };

/** How code reads one, in each language `up` runs. */
const READ = /(?:process\.env\.|import\.meta\.env\.|\benv(?:iron)?(?:\.(?:get|str|db|url))?[([]\s*["'`]|\b[Gg]etenv\(\s*["']|\bENV(?:\.fetch\(|\[)\s*["']|env::var\(\s*")([A-Z][A-Z0-9_]*)(?=([^]{0,120}))/g;
const URL_OF = /^((PG|DB|DATABASE|POSTGRES|POSTGRESQL)_(PRISMA_)?UR[LI](_NON_POOLING|_UNPOOLED)?|DIRECT_(DATABASE_)?URL|SQLALCHEMY_DATABASE_URI)$/;
const PART_OF = /^(?:PG|(?:DB|DATABASE|POSTGRES|POSTGRESQL)_)(?:(HOST(?:NAME)?|SERVER)|(PORT)|(USER(?:NAME)?|PASSWORD|DATABASE|DB|NAME))$/;
/** A client of Postgres by its package's name, in any language's list; not one that speaks to its own host alone. */
const CLIENT = /["'\s/](pg|postgres|pg-promise|psycopg(?:2|2-binary)?|asyncpg|pg8000|pq|pgx|tokio-postgres)["'\s\[=~<>@/,]|provider\s*=\s*"postgres(ql)?"/;
/** What signs a session or a token, for which any random value is right: never a key that encrypts what is kept. */
const SIGNS = /^((NEXT|BETTER_)?AUTH_SECRET|(DJANGO_|FLASK_)?SECRET_KEY|SECRET_KEY_BASE|(ADMIN_)?(SESSION|COOKIE|TOKEN|PAYLOAD)_SECRET|JWT_(ACCESS_|REFRESH_)?SECRET(_KEY)?|(ACCESS|REFRESH)_TOKEN_SECRET)$/;
/** Where a project keeps what is about it, not it. */
export const ASIDE = /(^|\/)(tests?|e2e|__tests__|docs|examples?)\//;
const ADDRESS = /(^|_)(AUTH|BASE|APP|SITE|SERVER|PUBLIC|ROOT|WEB)_UR[LI]$/;
const LOCAL = /^\w+(?:\+\w+)?:\/\/(?:[^@/]*@)?(?:localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(?::\d+)?(\/.*)?$/;

/** The file of settings that `file` is its project's example of (`api/.env.example`, `env.sample`), where it is one. */
export function exampleOf(file: string): string | undefined {
  const [is, at = "", of = "", rest, more = ""] = /^(.*\/)?(?:([\w-]+)\.|\.)?env((?:\.[\w-]+)*?)[.-](?:example|sample|template|dist)(\.(?:local|production|development|docker|test))?$/.exec(file) ?? [];
  return is ? `${at}${of}.env${rest}${more}` : /(^|\/)(example|sample)\.env$/.test(file) ? file.replace(/[^/]*$/, ".env") : undefined;
}

/** The file of a program's configuration that `file` is its project's example of (`config.example.toml`, `config.yaml.sample`), where it is one. */
export function configOf(file: string): string | undefined {
  const [is, at = "", first, name, middle, kind, last] = /^(.*\/)?((?:example|sample)[.-])?(\w[\w-]*?(?:\.[\w-]+)*?)([.-](?:example|sample|template|dist))?(\.(?:jsonc?|ya?ml|toml|conf|cfg|ini|xml))(\.(?:example|sample|template|dist))?$/.exec(file) ?? [];
  return is && (first || middle || last) && !/^(docker-)?compose/.test(name!) ? `${at}${name}${kind}` : undefined;
}

/** The service of a Compose file, `text`, whose image is a name its owner is to give and nothing builds (`image: ${APP_IMAGE:?}`): the project's
 * own, where it has a Dockerfile. */
export function unbuiltOf(text: string): { service: string; name: string } | undefined {
  const services = /^services:[ \t]*\n((?:[ \t]+.*\n?|\n)*)/m.exec(text.replace(/^\s*#.*\n/gm, ""))?.[1] ?? "";
  const its = [...services.matchAll(/^  ([\w.-]+):[ \t]*\n((?:    .*\n?|\n)*)/gm)].flatMap(([, service, of]) => {
    const name = /^    image:\s*["']?\$\{(\w+):?\?[^}]*\}["']?\s*$/m.exec(of!)?.[1];
    return name && !/^    build:/m.test(of!) ? [{ service: service!, name }] : [];
  });
  return its.length === 1 ? its[0] : undefined;
}

/** The names and values an environment's file holds. */
const pairs = (text: string) => [...text.matchAll(/^(?:export\s+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(.*)$/gm)].map(([, k, v]) => [k!, v!.replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2")] as const);

/** The names a project's own settings, `text`, give a value: any but an address on its author's computer. */
export const ownOf = (text: string) => pairs(text).filter(([, v]) => v && !LOCAL.test(v)).map(([k]) => k);

/** A value its author left for whoever runs it to fill: none, or a word that says so. */
const BLANK = /^$|change|your|replace|example|secret|password|xxx|todo|<.*>|\*\*\*/i;
/** A name whose value only has to be the same wherever the project reads it: a password between its own services, a key it seals with.
 * Never another server's password, nor half of a pair of keys (28 Dec: a random one in place of none hid that it was never set). */
const SEALS = /^(?!.*(MAIL|SMTP|LDAP|KEYCHAIN|PROXY|PEM$|PUBLIC_KEY|PRIVATE_KEY|_PATH$|_FILE$|_URL$|EXPIR|_TTL|ALGORITHM|ISSUER|AUDIENCE|_NAME$)).*(PASSWORD|PASSWD|_KEK|SALT|ENCRYPTION_KEY|JWT|SESSION|COOKIE)/;

/** What says only that an address is a project's own, before or after what it is called by. */
const OWN = /^(PUBLIC|APP|SITE|BASE|WEB|WEBSITE|ROOT|SERVER|EXTERNAL)$/;

/** Which of `insists` (what a Compose file, `stack`, will not start without) a plain value fits: `host` and `origin`, the machine's own
 * address as a domain and as a URL, where the name is generic (`DOMAIN`, `APP_URL`), or one of the project's own `names`, or the file itself
 * makes its public address of it; `admin`, the name of its first user (28 Dec: two of eight strangers' projects that ended here).
 * None for a name of anything else: a person, a place, a mail server, an account or a key at another company is its owner's to say. */
export function plainOf(stack: string, insists: string[], names: string[]): Record<string, "host" | "origin" | "admin"> {
  const word = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, ""), own = new Set(names.map(word));
  return Object.fromEntries(insists.flatMap((k): [string, "host" | "origin" | "admin"][] => {
    if (/MAIL|SMTP|LDAP|GITHUB|GITLAB|GOOGLE|AWS|AZURE|SLACK|DISCORD|TELEGRAM|ATLASSIAN|JIRA|OAUTH|OIDC|SAML|SSO/.test(k)) return [];
    if (/(^|_)(ADMIN|SUPERUSER|ROOT)_(USER(NAME)?|LOGIN)$/.test(k)) return [[k, "admin"]];
    const [, of, kind] = /^(?:(.*)_)?(DOMAIN|DOMAIN_NAME|FQDN|UR[LI]|ORIGIN)$/.exec(k) ?? [];
    if (!kind) return [];
    const left = (of ?? "").split("_").filter((w) => w && !OWN.test(w)).join("_");
    const made = new RegExp(`(PUBLIC|SITE|EXTERNAL)_UR[LI]["']?\\s*[:=]\\s*["']?(https?://)?\\$\\{${k}\\b`).test(stack);
    return !left || own.has(left) || made ? [[k, /^(UR|OR)/.test(kind) ? "origin" : "host"]] : [];
  }));
}

/** The file of settings a Compose folder lacks, made of its own `example` as its README says to (`cp .env.example .env`): each
 * line as its author wrote it, but a password or a signing secret left to fill, which gets a value of `random`, and so does one
 * of `insists` (what its Compose file will not start without) that no line sets. `held`, the one made at an `up` before, keeps
 * each value it has: a database in a volume keeps the password it was first made with. A password its Compose file, `stack`, has
 * written in it, or has as its own default, stays as both say it. `plain`: values for some of `insists` that are not random ([`plainOf`]).
 * `given`: the names made here, `told`, those of them that are plain. */
export function envOf(example: string, insists: string[], held: string, random: (name: string) => string, stack = "", plain: Record<string, string> = {}): { text: string; given: string[]; told?: string[] } {
  const [was, given, seen] = [new Map(pairs(held)), [] as string[], new Set<string>()];
  // What it will not start without: any value but one that names a place or a person.
  const must = new Set(insists.filter((k) => !/URL|URI|HOST|DOMAIN|MAIL|PATH|DIR|PORT|NAME|USER|REGION|ENDPOINT|ADDR|VERSION|TAG|IMAGE/.test(k)));
  // One placeholder is one value: what two names have, and an address between them, stays one.
  const same = new Map<string, string>(), make = (k: string, old = "") => {
    const its = (old && same.get(old)) || random(k);
    given.push(k), old && same.set(old, its);
    return its;
  };
  const told: string[] = [], put = (k: string) => (told.push(k), `${k}=${plain[k]}`), fits = (k: string) => Object.hasOwn(plain, k);
  const lines = example.replace(/\n+$/, "").split("\n").map((line) => {
    const [, k, v = ""] = /^(?:export\s+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(.*)$/.exec(line) ?? [];
    if (!k) return line;
    seen.add(k);
    const value = v.replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");
    return was.has(k) ? `${k}=${was.get(k)}` : fits(k) && BLANK.test(value) ? put(k) : (SIGNS.test(k) || SEALS.test(k) || must.has(k)) && BLANK.test(value) && !(value && new RegExp(`[:=-]\\s*["']?${value.replace(/[^\w]/g, "\\$&")}["'}]*\\s*$`, "m").test(stack)) ? `${k}=${make(k, value)}` : line;
  }).map((line) => [...same].reduce((l, [old, its]) => l.replace(`:${old}@`, `:${its}@`).replace(new RegExp(`(?<==)${old.length < 16 ? "(?!)" : old.replace(/[^\w]/g, "\\$&")}$`), its), line));
  const more = insists.filter((k) => !seen.has(k) && (was.has(k) || must.has(k) || fits(k))).map((k) => (!was.has(k) && fits(k) ? put(k) : `${k}=${was.get(k) ?? make(k)}`));
  return { text: `${[...lines, ...more].join("\n").replace(/\n+$/, "")}\n`, given, ...(told.length && { told }) };
}

/** The names a Compose file, `text`, will not start without a value of (`${X:?why}`). */
export const insistsOf = (text: string) => [...new Set([...text.replace(/^\s*#.*$/gm, "").matchAll(/(?<!\$)(?:\$\$)*\$\{(\w+):?\?/g)].map(([, k]) => k!))];

/** The random value a Compose file's name is given, of `hex`: as long as the file says it must be (`${KEY:?32 characters}`), else whole. */
export const drawnOf = (text: string, name: string, hex: string) => {
  const n = Number(new RegExp(`\\$\\{${name}:?\\?[^}]*?\\b(\\d+) characters`).exec(text)?.[1]);
  return n >= 16 && n <= hex.length ? hex.slice(0, n) : hex;
};

/** The databases a Rails `database.yml` names for production beside its first. */
const railsOf = (yml: string) => [...(/^production:[ \t]*\n((?:[ \t]+.*\n?|#.*\n?|[ \t]*\n)*)/m.exec(yml)?.[1] ?? "").matchAll(/^  (\w+):[ \t]*(?:&\w+[ \t]*)?$/gm)].map(([, name]) => name!).filter((name) => name !== "primary");

/** What the project in `files` reads and nothing sets: `set` names what its machine's own environment holds. */
export function needsOf(files: string[], read: (file: string) => string, set: string[] = []): Needs {
  const its = (r: RegExp) => files.filter((f) => r.test(f)).map(read).join("\n");
  const code = files.filter((f) => !ASIDE.test(f) && /(?<!\.(test|spec))\.([cm]?[jt]sx?|py|rb|go|rs|prisma)$/.test(f)).map(read).join("\n");
  const example = new Map(pairs(files.filter((f) => !f.includes("/") && exampleOf(f)).map(read).join("\n")));
  const packages = its(/^([\w-]+\/)?(package\.json|requirements[\w./-]*\.txt|pyproject\.toml|Gemfile|go\.mod|Cargo\.toml)$/);
  // One that falls back on SQLite runs without.
  const reads = new Set([...code.matchAll(READ)].filter(([, name, after]) => !(URL_OF.test(name!) && /sqlite/i.test(after!))).map(([, name]) => name!));
  // What the script that starts its image will not go on without (`: "${SITE_URL:?}"`).
  const insisted = new Set(insistsOf(files.filter((f) => !ASIDE.test(f) && /(^|\/)(start|entry-?point|docker-entrypoint|run|init)[\w-]*\.sh$/.test(f)).map(read).join("\n")));
  for (const k of insisted) reads.add(k);
  // And each value it has Render make for it.
  const makes = [...its(/^render\.yaml$/).matchAll(/-\s*key:\s*["']?(\w+)["']?\s*\n\s*generateValue:\s*true/g)].map(([, k]) => k!);
  for (const k of makes) reads.add(k);
  const go = /^\s*(require\s+)?go\.laravel\.com\s/m.test(its(/^go\.mod$/)), laravel = files.includes("artisan") || go, rails = /^\s*gem ["']rails["']/m.test(packages);
  for (const [name, is] of [["SECRET_KEY_BASE", rails], ["APP_KEY", laravel], ["DATABASE_URL", go && /go\.laravel\.com\/db\/postgres/.test(code)], ["DATABASE_URL", rails && /DATABASE_URL|postgresql/.test(its(/^config\/database\.yml$/))], ["DATABASE_URL", /dj_database_url\.config\((?![^)]*default)/.test(code)]] as const) if (is) reads.add(name);
  // Its own .env counts, but for an address on its author's computer.
  const held = new Set([...set, ...ownOf(files.filter((f) => /^\.env(\.local|\.production)?$/.test(f)).map(read).join("\n"))]);
  // A settings class says no name in its code, and its example does.
  // Rails gives DATABASE_URL to its first database alone; each other its database.yml names (a new one's cache, queue and
  // cable) reads one of its own, and is a database beside the first, on the same Postgres. None where that one is its owner's.
  const besides = reads.has("DATABASE_URL") && rails && (!held.has("DATABASE_URL") || set.includes("=DATABASE_URL")) ? railsOf(its(/^config\/database\.yml$/)) : [];
  const wants = [...new Set([...reads, ...besides.map((d) => `${d.toUpperCase()}_DATABASE_URL`), ...example.keys()])].filter((k) => !held.has(k));
  const needs: Needs = { database: {}, secrets: wants.filter((k) => SIGNS.test(k) || makes.includes(k) || (insisted.has(k) && /SECRET(_KEY)?$/.test(k)) || (laravel && k === "APP_KEY")), addresses: {}, others: [] };
  const used = (k: string) => reads.has(k) || /\.py$|\.rb$/m.test(files.join("\n"));
  // A Postgres on a private network speaks no TLS: code that insists on it is told what it lacks.
  const tls = /\bssl:\s*(["']require|true|\{)|sslmode["']?\s*[=:]\s*["']?(require|verify)/.test(code);
  if (!tls && CLIENT.test(`${packages}\n${code}`)) {
    const hosted = wants.some((k) => used(k) && PART_OF.exec(k)?.[1]);
    for (const k of wants) {
      const part = PART_OF.exec(k), beside = besides.find((d) => k === `${d.toUpperCase()}_DATABASE_URL`);
      if (URL_OF.test(k) && [...reads, ...(files.some((f) => f.endsWith(".py")) ? example.keys() : [])].some((r) => URL_OF.test(r))) needs.database[k] = (host) => `postgresql://postgres@${host}:5432/postgres`;
      else if (beside) needs.database[k] = (host) => `postgresql://postgres@${host}:5432/${beside}`;
      else if (part && hosted) needs.database[k] = (host) => (part[1] ? host : part[2] ? "5432" : "postgres");
    }
  }
  for (const k of wants) {
    const local = LOCAL.exec(example.get(k) ?? "");
    if (ADDRESS.test(k) && insisted.has(k) && !example.get(k)) needs.addresses[k] = "";
    else if (ADDRESS.test(k) && local) needs.addresses[k] = (local[1] ?? "").replace(/\/$/, "");
  }
  needs.others = wants.filter((k) => reads.has(k) && !(k in needs.addresses) && (example.has(k) || insisted.has(k) || (tls && URL_OF.test(k))) && !LOCAL.test(example.get(k) ?? "") && !(k in needs.database) && !needs.secrets.includes(k) && !/^(NODE_ENV|PORT|HOST|CI|DEBUG)$/.test(k));
  return needs;
}
