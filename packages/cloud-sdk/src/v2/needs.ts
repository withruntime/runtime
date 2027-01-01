import { posix } from "node:path";

/** `database`: each name of a database's to what it holds, `host` the database's. `secrets`: names a random value fits.
 * `addresses`: names that hold the app's own address, each to the path after it. `others`: what is left for its owner. `theirs`: its code reads a database's
 * address that its owner gives, so none is made and nothing is changed in one. `store`: each name a client of Redis over HTTPS reads, to
 * whether it holds the store's address or its password. `trusts`: names that are `true` where a visitor's own address is to be believed. */
export type Needs = { database: Record<string, (host: string, open?: string) => string>; theirs?: true; tls?: true; store?: Record<string, "url" | "token">; secrets: string[]; addresses: Record<string, string>; trusts?: string[]; kind?: string; others: string[] };

/** How code reads one, in each language `up` runs. */
export const READ = /(?:process\.env\.|import\.meta\.env\.|\benv(?:iron)?(?:\.(?:get|str|db|url))?[([]\s*["'`]|\b[Gg]etenv\(\s*["']|\bENV(?:\.fetch\(|\[)\s*["']|env::var\(\s*"|(?:get|fetch)_env!?\(\s*"|GetEnvironmentVariable\(\s*"|Environment\.get\(\s*"|Platform\.environment\[\s*["']|System\/getenv\s+"|(?:lookupEnv|getEnv)\s+"|Sys\.getenv\(\s*["'])([A-Z][A-Z0-9_]*)(?=([^]{0,120}))/g;
export const URL_OF = /^((PG|DB|DATABASE|POSTGRES|POSTGRESQL)_(PRISMA_)?UR[LI](_NON_POOLING|_UNPOOLED)?|DIRECT_(DATABASE_)?URL|SQLALCHEMY_DATABASE_URI)$/;
/** The same under its program's own name (`SHOP_DATABASE_URL`), where that is no second database of it. */
const ITS_URL = /^(?!(?:\w*_)?(?:TEST|SHADOW|REPLICA|READ|READONLY|READER|OLD|LEGACY|SOURCE|TARGET|REMOTE|EXTERNAL|CACHE|QUEUE|CABLE)_)[A-Z][A-Z0-9_]*_(?:PG|DB|DATABASE|POSTGRES|POSTGRESQL)_UR[LI]$/;
const KIND_OF = /^(?:DB|DATABASE)_(?:CLIENT|CONNECTION|DIALECT|DRIVER|TYPE|PROVIDER)$/;
const PART_OF = /^(?:PG|(?:DB|DATABASE|POSTGRES|POSTGRESQL)_)(?:(HOST(?:NAME)?|SERVER)|(PORT)|(USER(?:NAME)?|PASSWORD|DATABASE|DB|NAME))$/;
/** A client of Postgres by its package's name, in any language's list; not one that speaks to its own host alone. */
export const CLIENT = /["'\s/](pg|postgres|db-postgres|db-vercel-postgres|pg-promise|psycopg(?:2|2-binary)?|asyncpg|pg8000|pq|pgx|tokio-postgres|world-postgres|medusa)["'\s\[=~<>@/,]|provider\s*=\s*"postgres(ql)?"|:postgrex\b|import\s*\{[^}]*\b(sql|SQL)\b[^}]*\}\s*from\s*["']bun["']|\bBun\.(sql|SQL)\b/;
/** Bun's own client, which reads `DATABASE_URL` by itself, in no line of the project's. */
const OF_BUN = /import\s*\{[^}]*\bsql\b[^}]*\}\s*from\s*["']bun["']|\bBun\.sql\b|\bnew (?:Bun\.)?SQL\(\s*\)/;
/** Neon's driver, which speaks to a database's address on the internet alone: over a WebSocket, or HTTP. */
const NEON = /@neondatabase\/serverless|@prisma\/adapter-neon|drizzle-orm\/neon-/;
/** Upstash's client of Redis and Vercel's, which speak HTTPS to a store's address on the internet alone. */
const OVER_HTTPS = /["'\s/](@upstash\/redis|@vercel\/kv)["'\s@/]/;
const OVER_NAME = /^(?:UPSTASH_REDIS_REST|KV_REST_API)_(?:(URL)|TOKEN)$/;
/** What signs a session or a token, for which any random value is right: never a key that encrypts what is kept. */
const SIGNS = /^((NEXT|BETTER_)?AUTH_SECRET|(DJANGO_|FLASK_)?SECRET_KEY|SECRET_KEY_BASE|CRON_SECRET|(ADMIN_)?(SESSION|COOKIE|TOKEN|PAYLOAD)_SECRET|JWT_((ACCESS_|REFRESH_)?SECRET(_KEY)?|SIGNING_KEY)|(ACCESS|REFRESH)_TOKEN_SECRET)$/;
/** A name in the list of settings that a program checks its whole environment by (`z.object({ DATABASE_URL: z.string() }).parse(process.env)`). */
const CHECKED = /^[ \t]+["']?([A-Z][A-Z0-9_]*)["']?:\s*(?:z|v|t|[Jj]oi|yup|Type|str|num|url|envalid)\s*[.(]/gm;
/** Where a project keeps what is about it, not it. */
export const ASIDE = /(^|\/)(tests?|e2e|__tests__|testdata|docs|examples?)\/|_test\.(go|py|rb|exs)$|(^|\/)spec\/.*\.rb$|_spec\.rb$|(^|\/)(test_[^/]*|conftest)\.py$/;
/** What a build for browsers puts before a name whose value its pages may show. */
export const SHOWN = /^(NEXT_PUBLIC|NUXT_PUBLIC|EXPO_PUBLIC|PUBLIC|VITE|REACT_APP|VUE_APP|GATSBY)_/;
/** After a name that has nothing in its place where none is given: no other value, and no question whether there is one. */
export const FALLS = String.raw`(?!(?:\s+as\s+string)?(?:\s*\|\s*undefined)?\s*\)*\s*(?:\|\||\?\?|\?(?!\.)|&&|[!=]==?))`;
const BARELY = new RegExp(String.raw`\b(?:process\.env|import\.meta\.env)\.([A-Z][A-Z0-9_]*)\b${FALLS}`, "g");
const ADDRESS = /(^|_)(AUTH|BASE|APP|SITE|SERVER|PUBLIC|ROOT|WEB)_UR[LI]$/;
const LOCAL = /^\w+(?:\+\w+)?:\/\/(?:[^@/]*@)?(?:localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(?::\d+)?(\/.*)?$/;

/** What a sign-in library reads by itself, in no line of the project's: its address, what it signs with, and what has it believe the address a visitor asked for. */
const SIGN_IN: [RegExp, address: string, secret: string, trusts?: string][] = [
  [/"next-auth"\s*:\s*"(?:[~^>=v ]*5\b|[^"]*beta)/, "AUTH_URL", "AUTH_SECRET", "AUTH_TRUST_HOST"],
  [/"next-auth"\s*:/, "NEXTAUTH_URL", "NEXTAUTH_SECRET"],
  [/"better-auth"\s*:/, "BETTER_AUTH_URL", "BETTER_AUTH_SECRET"],
];

/** The address a machine's program answers at, of the machine's `url`: a container says its port 80's, whichever port the Compose file `up` wrote it opens. */
export const originAt = (url: string, text?: string) => {
  const { protocol, host } = new URL(url), port = /^      PORT: "(\d+)"$/m.exec(text ?? "")?.[1];
  return `${protocol}//${port ? host.replace(/^\d+-(?=[0-9a-f]{32}\.)/, `${port}-`) : host}`;
};

/** What `name` holds of the app's own address: Phoenix's, its host alone; any other's, all of it and the path after. */
export const heldAt = (name: string, origin: string, path: string) => (name === "PHX_HOST" ? new URL(origin).hostname : `${origin}${path}`);

/** The files a project keeps its own settings in, the later over the earlier. */
export const DOTENVS = [".env", ".env.production", ".env.local"];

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

/** The services of a Compose file, `text`, that ask for an NVIDIA GPU, each with what takes its asking back: Docker begins none of the stack on a
 * machine that has none, though a model's server runs on CPUs too (10 of 979 strangers' projects ask for one). */
export function gpusOf(text: string): Record<string, string> {
  const services = /^services:[ \t]*\n((?:[ \t]+.*\n?|\n)*)/m.exec(text.replace(/^\s*#.*\n/gm, ""))?.[1] ?? "";
  return Object.fromEntries([...services.matchAll(/^  ([\w.-]+):[ \t]*\n((?:    .*\n?|\n)*)/gm)].flatMap(([, service, of]) => {
    const takes = [
      /^    deploy:[^]*?^ {6,}devices:[^]*?\b(nvidia|gpu)\b/m.test(of!) && "    deploy: {resources: {reservations: !reset null}}\n",
      /^    gpus:/m.test(of!) && "    gpus: !reset null\n",
      /^    runtime:\s*["']?nvidia\b/m.test(of!) && "    runtime: !reset null\n",
    ].filter(Boolean).join("");
    return takes ? [[service!, takes]] : [];
  }));
}

/** What a line of an environment's file sets, `is` the part after its `=`: what stands in quotes, whole, else all before a comment. */
const valueOf = (is: string) => /^(["'])(.*?)\1\s*(?:#.*)?$/.exec(is.trim())?.[2] ?? is.replace(/(^|\s+)#.*$/, "").trim();
/** The names an environment's file holds, each with what stands after its `=` as it is written: to write it again, never its value, which without its quotes is another or an error. */
export const written = (text: string) => [...text.matchAll(/^(?:export\s+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(.*)$/gm)].map(([, k, v]) => [k!, v!.trim()] as const);
/** An example's `line` with `is`, what its name has on the machine. One that an `up` until 1.85 wrote of this very line, without its quotes, is the line again. */
export const standing = (line: string, is: string) => {
  const [, k, v = ""] = /^(?:export\s+)?(\w+)[ \t]*=[ \t]*(.*)$/.exec(line) ?? [];
  return /["']/.test(v) && is === v.replace(/(^|\s+)#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2") ? line : `${k}=${is}`;
};
/** The names and values an environment's file holds. */
export const pairs = (text: string) => written(text).map(([k, v]) => [k, valueOf(v)] as const);

/** The names a project's own settings, `text`, give a value: any but an address on its author's computer. */
export const ownOf = (text: string) => pairs(text).filter(([, v]) => v && !LOCAL.test(v)).map(([k]) => k);

/** A value its author left for whoever runs it to fill: none, or a word that says so. */
const BLANK = /^$|change|your|replace|example|secret|password|xxx|todo|<.*>|\*\*\*/i;
/** A name whose value only has to be the same wherever the project reads it: a password between its own services, a key it seals with.
 * Its end says so: what a cookie is for, how long it lasts and how often a salt is used are none. Never another server's password, nor half of a pair of
 * keys: a random one in place of none hides that it was never set. */
const SEALS = /^(?!.*(MAIL|SMTP|LDAP|KEYCHAIN|PROXY|GOOGLE|AWS|AZURE|SENDGRID|TWILIO|PUBLIC_KEY|PRIVATE_KEY)).*(PASSWORD|PASSWD|_KEK|SALT(_KEY)?|ENCRYPTION_KEY|(JWT|SESSION|COOKIE)\w*(SECREC?T|KEY|PASS|TOKEN|SEED|PEPPER)|RELEASE_COOKIE)S?(_(HEX|BASE64|B64|PREVIOUS|CURRENT|V?\d+))?$/;

/** The domain a cookie is kept for: none is the address the visitor is at, and a browser takes no cookie for another's (`localhost`). */
const KEPT_FOR = /(COOKIE|SESSION)S?_DOMAIN$/;

/** Whether a name's value guards something, or seals what is kept: never given another once a program has used it. */
export const GUARDS = (name: string) => SIGNS.test(name) || SEALS.test(name) || /(KEY|SECRET|TOKEN)$/.test(name);

/** What an example's own words say of the names under them that whoever runs it draws: never of a key another company gives, whose page they name. */
const DRAWN = /\bgenerates? (this|these|them|with|using|via|a (random|strong|secure|long))\b|\brandom (string|value|key|secret|token|hex|bytes)|openssl rand|token_(hex|urlsafe)/i;

/** Where on their computer the example of a Windows author keeps what the Compose file, `stack`, mounts (`MUSIC=B:\\Music`): each name to a folder beside
 * the file instead, as no path of theirs is one here. */
export const foldersOf = (example: string, stack: string) => Object.fromEntries(pairs(example).filter(([k, v]) => /^[A-Za-z]:[\\/]/.test(v) && new RegExp(`^\\s*(-|source:)\\s*["']?\\$\\{?${k}\\b`, "m").test(stack)).map(([k]) => [k, `./${k.toLowerCase()}`]));

/** What says only that an address is a project's own, before or after what it is called by. */
const OWN = /^(PUBLIC|APP|SITE|BASE|WEB|WEBSITE|ROOT|SERVER|EXTERNAL)$/;

/** Which of `insists` (what a Compose file, `stack`, will not start without) a plain value fits: `host` and `origin`, the machine's own
 * address as a domain and as a URL, where the name is generic (`DOMAIN`, `APP_URL`), or one of the project's own `names`, or the file itself
 * makes its public address of it; `admin`, the name of its first user.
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
  const [was, stands, given, seen] = [new Map(pairs(held)), new Map(written(held)), [] as string[], new Set<string>()];
  const must = new Set(insists.filter((k) => !/URL|URI|HOST|DOMAIN|MAIL|PATH|DIR|PORT|NAME|USER|REGION|ENDPOINT|ADDR|VERSION|TAG|IMAGE/.test(k)));
  const same = new Map<string, string>(), make = (k: string, old = "") => {
    const its = (old && same.get(old)) || random(k);
    given.push(k), old && same.set(old, its);
    return its;
  };
  const told: string[] = [], put = (k: string) => (told.push(k), `${k}=${plain[k]}`), fits = (k: string) => Object.hasOwn(plain, k);
  let above = "";
  const lines = example.replace(/\n+$/, "").split("\n").map((line) => {
    above = line.trim() ? (/^\s*#/.test(line) ? `${above}\n${line}` : above) : "";
    const [, k, v = ""] = /^(?:export\s+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(.*)$/.exec(line) ?? [];
    if (!k) return line;
    seen.add(k);
    if (/^#/.test(v)) line = `${k}=`;
    const value = valueOf(v);
    if (KEPT_FOR.test(k) && !fits(k) && (was.has(k) ? /^[0-9a-f]{64}$/.test(was.get(k)!) : BLANK.test(value) || /^\.?localhost$/.test(value))) return `${k}=`;
    return was.has(k) && (was.get(k) || !must.has(k)) ? standing(line, stands.get(k)!) : fits(k) && (BLANK.test(value) || /^[A-Za-z]:[\\/]/.test(value)) ? put(k) : (SIGNS.test(k) || SEALS.test(k) || must.has(k) || (/(KEY|SECRET|TOKEN)$/.test(k) && DRAWN.test(above) && !/https?:/.test(above))) && BLANK.test(value) && !(value && new RegExp(`[:=-]\\s*["']?${value.replace(/[^\w]/g, "\\$&")}["'}]*\\s*$`, "m").test(stack)) ? `${k}=${make(k, value)}` : line;
  }).map((line) => [...same].reduce((l, [old, its]) => l.replace(`:${old}@`, `:${its}@`).replace(new RegExp(`(?<==)${old.length < 16 ? "(?!)" : old.replace(/[^\w]/g, "\\$&")}$`), its), line));
  const more = insists.filter((k) => !seen.has(k) && (was.has(k) || must.has(k) || fits(k))).map((k) => (!was.has(k) && fits(k) ? put(k) : `${k}=${stands.get(k) ?? make(k)}`));
  return { text: `${[...lines, ...more].join("\n").replace(/\n+$/, "")}\n`, given, ...(told.length && { told }) };
}

/** The names a Compose file, `text`, will not start without a value of (`${X:?why}`). */
export const insistsOf = (text: string) => [...new Set([...text.replace(/^\s*#.*$/gm, "").matchAll(/(?<!\$)(?:\$\$)*\$\{([A-Za-z_]\w*):?\?/g)].map(([, k]) => k!))];

/** The names a Compose file, `text`, gives a database as its own first password, with nothing for one that is not set (`POSTGRES_PASSWORD: ${DB_PASSWORD}`): its
 * image does not start on an empty one. Never another name: an app given a password for a server that has none is refused by it. */
export const sealsOf = (text: string) => [...new Set([...text.replace(/^\s*#.*$/gm, "").matchAll(/\b(?:POSTGRES|MYSQL_ROOT|MARIADB_ROOT|MONGO_INITDB_ROOT|MINIO_ROOT|MSSQL_SA)_PASSWORD["']?\s*[:=]\s*["']?\$\{?([A-Za-z_]\w*)\}?["']?\s*$/gm)].map(([, k]) => k!))];

/** The random value a Compose file's name is given, of `hex`: as long as the file says it must be (`${KEY:?32 characters}`), else whole. SQL Server's own takes
 * none without a capital letter. */
export const drawnOf = (text: string, name: string, hex: string) => {
  if (new RegExp(`\\b(MSSQL_)?SA_PASSWORD["']?\\s*[:=]\\s*["']?\\$\\{?${name}\\b`).test(text)) return `Az9${hex}`;
  const n = Number(new RegExp(`\\$\\{${name}:?\\?[^}]*?\\b(\\d+) characters`).exec(text)?.[1]);
  return n >= 16 && n <= hex.length ? hex.slice(0, n) : hex;
};

/** The databases a Rails `database.yml` names for production beside its first. */
const railsOf = (yml: string) => [...(/^production:[ \t]*\n((?:[ \t]+.*\n?|#.*\n?|[ \t]*\n)*)/m.exec(yml)?.[1] ?? "").matchAll(/^  (\w+):[ \t]*(?:&\w+[ \t]*)?$/gm)].map(([, name]) => name!).filter((name) => name !== "primary");

/** What the project in `files` reads and nothing sets: `set` names what its machine's own environment holds. */
/** The address of a database on the internet, `open`, of the one of its databases called `path`; `name`, its own, last, is how a later `up` knows it. */
function openAt(open: string, name: string, path: string): string {
  const its = new URL(open);
  its.pathname = `/${path}`, its.searchParams.set("application_name", name);
  return its.href;
}

/** The kind of database a Laravel project's settings say it has (`pgsql`, `mysql`, `mariadb`), by its own .env, else its example; none for
 * SQLite, for one on another's host and for what is no Laravel. */
export function laravelOf(files: string[], read: (file: string) => string): string | undefined {
  if (!files.includes("artisan")) return undefined;
  const said = new Map([...files.filter((f) => !f.includes("/") && exampleOf(f)), ...files.filter((f) => DOTENVS.includes(f))].flatMap((f) => pairs(read(f))));
  return /^(localhost|127\.0\.0\.1|\[?::1\]?|0\.0\.0\.0)$/.test(said.get("DB_HOST") || "localhost") ? /^(pgsql|mysql|mariadb)$/.exec(said.get("DB_CONNECTION") ?? "")?.[0] : undefined;
}

/** What a Laravel project speaks to Redis by, where its pages need one: its sessions, cache or queue are kept there by its own .env or, with nothing said there, by its
 * settings. Undefined where they are kept elsewhere: its example alone keeps nothing. */
export function redisOf(files: string[], read: (file: string) => string): string | undefined {
  if (!files.includes("artisan")) return undefined;
  const own = new Map(files.filter((f) => DOTENVS.includes(f)).flatMap((f) => pairs(read(f))));
  const said = (k: string, f: string) => own.get(k) || (files.includes(f) ? new RegExp(`\\benv\\(\\s*["']${k}["']\\s*,\\s*["'](\\w+)["']`).exec(read(f))?.[1] : undefined);
  return ([["SESSION_DRIVER", "session"], ["CACHE_STORE", "cache"], ["CACHE_DRIVER", "cache"], ["QUEUE_CONNECTION", "queue"]] as const).some(([k, f]) => said(k, `config/${f}.php`) === "redis") ? said("REDIS_CLIENT", "config/database.php") ?? "phpredis" : undefined;
}

/** What Python code that reads its settings by decouple names (`config("SECRET_KEY")`), where it `insists` on one that nothing gives: neither `set`, nor the file
 * decouple itself finds first from that code upward (`settings.ini`, then `.env`). None otherwise: what runs without is not to be given another database. */
export function decoupledOf(files: string[], read: (file: string) => string, set: (name: string) => boolean): { names: string[]; insists: string[] } {
  const [names, insists] = [new Set<string>(), new Set<string>()];
  for (const f of files) if (f.endsWith(".py") && !ASIDE.test(f)) {
    const code = read(f), [is, as] = /^\s*from\s+decouple\s+import\s[^#\n]*?\bconfig\b(?:\s+as\s+(\w+))?/m.exec(code) ?? (/^\s*(?:from\s+decouple\s+import|import\s+decouple)\b/m.test(code) ? ["config"] : []);
    if (!is) continue;
    const ups = f.split("/").slice(0, -1).map((_, i, all) => `${all.slice(0, all.length - i).join("/")}/`).concat(""), at = ups.flatMap((d) => [`${d}settings.ini`, `${d}.env`]).find((x) => files.includes(x));
    const held = new Set(at === undefined ? [] : ownOf(read(at).replace(/^[ \t]*([A-Za-z_]\w*)[ \t]*[:=]/gm, (_, k: string) => `${k.toUpperCase()}=`)));
    for (const [, k, rest] of code.matchAll(new RegExp(`(?<!\\w)${as ?? "config"}\\(\\s*["']([A-Z][A-Z0-9_]*)["']\\s*((?:,[^)]*)?)\\)`, "g"))) if (!held.has(k!) && !set(k!)) {
      names.add(k!);
      if (!/\bdefault\s*=/.test(rest!) && !/^,\s*(?!\w+\s*=)\S/.test(rest!)) insists.add(k!);
    }
  }
  return insists.size ? { names: [...names], insists: [...insists] } : { names: [], insists: [] };
}

export const adonisOf = (files: string[]) => files.includes("adonisrc.ts") || files.includes(".adonisrc.json");
/** A file's code, without the lines its author commented out: what those name is not read, and has nothing made for it. */
export const withoutNotes = (file: string, read: (file: string) => string) =>
  /\.(py|rb|exs?|cr|[Rr]|properties|ya?ml|example)$/.test(file) ? read(file).replace(/^[ \t]*#.*$/gm, "") : read(file).replace(/^[ \t]*\/\*[^]*?\*\//gm, "").replace(/^[ \t]*\/\/.*$/gm, "");

/** The settings a Symfony project's own configuration asks for as it runs for its visitors, and so without which it ends: `%env(NAME)%`, but none it has a default for. `resolved`:
 * those in which it reads a `%` as its own mark. */
export function configuredOf(files: string[], read: (file: string) => string): { names: string[]; resolved: Set<string> } | undefined {
  if (!files.includes("bin/console") || !files.includes("composer.json")) return undefined;
  const text = files.filter((f) => /^config\/.*\.(ya?ml|php|xml)$/.test(f) && !/^config\/(?:.*\/)?(dev|test|secrets)\//.test(f)).map((f) => withoutNotes(f, read).replace(/^["']?when@(?:dev|test)["']?:[^]*?(?=^\S|(?![^]))/gm, "")).join("\n");
  const uses = [...text.matchAll(/%env\(((?:[\w.-]+:)*)([A-Z][A-Z0-9_]*)\)%|\benv\(\s*["']([A-Z][A-Z0-9_]*)["']\s*\)((?:->\w+\([^)]*\))*)/g)].map(([, how, a, b, then]) => [(a ?? b)!, `${how ?? ""}${then ?? ""}`] as const), held = new Set([...text.matchAll(/\benv\(([A-Z][A-Z0-9_]*)\)["']?\s*(?::|=>|,|")/g)].map(([, k]) => k!));
  const names = [...new Set(uses.map(([k]) => k))].filter((k) => !held.has(k) && !uses.some(([o, how]) => o === k && /\bdefault\b/.test(how)));
  return { names, resolved: new Set(names.filter((k) => uses.every(([o, how]) => o !== k || /\bresolve\b/.test(how)))) };
}

export function needsOf(files: string[], read: (file: string) => string, set: string[] = [], pages = false): Needs {
  const its = (r: RegExp) => files.filter((f) => r.test(f)).map(read).join("\n");
  const code = files.filter((f) => !ASIDE.test(f) && /(?<!\.(test|spec))\.([cm]?[jt]sx?|astro|py|rb|go|rs|prisma|exs?|[cf]s|swift|dart|cr|hs|clj|scala|[Rr])$/.test(f)).map((f) => withoutNotes(f, read)).join("\n");
  const worker = files.some((f) => /^(wrangler\.(jsonc?|toml)|cloudflare\.config\.[cm]?[jt]s)$/.test(f));
  const example = new Map(pairs(files.filter((f) => !f.includes("/") && (exampleOf(f) || (worker && /^\.dev\.vars\.(example|sample)$/.test(f)))).map(read).join("\n")));
  const packages = its(/^([\w-]+\/)?(package\.json|requirements[\w./-]*\.txt|pyproject\.toml|Gemfile|go\.mod|Cargo\.toml|mix\.exs)$/);
  const reads = new Set([...code.matchAll(READ)].filter(([, name, after]) => !((URL_OF.test(name!) || ITS_URL.test(name!)) && /sqlite/i.test(after!))).map(([, name]) => name!));
  for (const [, names] of code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["'](?:\$env\/static\/private|\$app\/env\/private|astro:env\/server)["']/g)) for (const [k] of names!.matchAll(/(?<!\bas\s+)\b[A-Z][A-Z0-9_]*\b/g)) reads.add(k);
  for (const f of files) if (/\.([cm]?[jt]s|svelte)$/.test(f) && !ASIDE.test(f)) {
    const its = read(f), env = /import\s*\{\s*env(?:\s+as\s+(\w+))?\s*\}\s*from\s*["']\$env\/dynamic\/private["']/.exec(its);
    if (env) for (const [, k] of its.matchAll(new RegExp(`\\b${env[1] ?? "env"}\\.([A-Z][A-Z0-9_]*)\\b`, "g"))) reads.add(k!);
  }
  for (const f of files) if (/\.[cm]?[jt]s$/.test(f) && !ASIDE.test(f) && /\bprocess\.env\b(?!\s*[.[]|\??\.)/.test(read(f))) for (const [, k] of read(f).matchAll(CHECKED)) reads.add(k!);
  if (worker) for (const [, k] of code.matchAll(/\benv\??\.([A-Z][A-Z0-9_]*)\b/g)) if (SIGNS.test(k!) || example.has(k!)) reads.add(k!);
  const insisted = new Set(insistsOf(files.filter((f) => !ASIDE.test(f) && /(^|\/)(start|entry-?point|docker-entrypoint|run|init)[\w-]*\.sh$/.test(f)).map(read).join("\n")));
  for (const [, k] of its(/^(?!(.*\/)?tests?\/)(.*\/)?application(-prod(uction)?)?\.(properties|ya?ml)$/).matchAll(/\$\{([A-Z][A-Z0-9_]*)\}/g)) insisted.add(k!);
  for (const [, k] of its(/^src\/env\.[jt]s$/).matchAll(/(?:^|[{,])\s*([A-Z][A-Z0-9_]*)\s*:\s*\{\s*\}/gm)) insisted.add(k!);
  const npmrc = its(/(^|\/)\.npmrc$/), scopes = [...npmrc.matchAll(/^\s*(@[\w.-]+):registry\s*=/gm)].map(([, at]) => `"${at}/`);
  if (/^\s*registry\s*=(?!.*\bregistry\.npmjs\.org)/m.test(npmrc) || scopes.some((at) => packages.includes(at))) for (const [, k] of npmrc.matchAll(/^[^#;\n]*\$\{([A-Z][A-Z0-9_]*)\}/gm)) insisted.add(k!);
  for (const k of insisted) reads.add(k);
  const makes = [...its(/^render\.yaml$/).matchAll(/-\s*key:\s*["']?(\w+)["']?\s*\n\s*generateValue:\s*true/g)].map(([, k]) => k!);
  for (const k of makes) reads.add(k);
  const go = /^\s*(require\s+)?go\.laravel\.com\s/m.test(its(/^go\.mod$/)), laravel = files.includes("artisan") || go, adonis = adonisOf(files), medusa = /"@medusajs\/medusa"/.test(packages), symfony = files.includes("bin/console") && files.includes("composer.json"), postgres = laravelOf(files, read) === "pgsql", rails = /^\s*gem ["']rails["']/m.test(packages);
  for (const [name, is] of [["SECRET_KEY_BASE", rails], ["APP_KEY", laravel || adonis], ["APP_URL", adonis], ["APP_SECRET", symfony], [/env\(\s*['"]DATABASE_URL/.test(its(/^config\/database\.php$/)) ? "DATABASE_URL" : "DB_URL", postgres], ["DATABASE_URL", go && /go\.laravel\.com\/db\/postgres/.test(code)], ["DATABASE_URL", rails && /DATABASE_URL|postgresql/.test(its(/^config\/database\.yml$/))], ["DATABASE_URL", /dj_database_url\.config\((?![^)]*default)/.test(code)], ["DATABASE_URL", OF_BUN.test(code) && ![...reads].some((k) => URL_OF.test(k)) && !/\b(mysql|mariadb|sqlite):\/\//.test(code)]] as const) if (is) reads.add(name);
  const configured = new Set(configuredOf(files, read)?.names);
  for (const k of configured) reads.add(k);
  const held = new Set([...set, ...ownOf(files.filter((f) => DOTENVS.includes(f) || (worker && f === ".dev.vars")).map(read).join("\n").replace(medusa ? /^(JWT|COOKIE)_SECRET=supersecret$/gm : /(?!)/, ""))]);
  if (/"@workflow\/world-postgres"/.test(packages) && !held.has("WORKFLOW_POSTGRES_URL")) reads.add("DATABASE_URL");
  const [, address, secret, trusts] = SIGN_IN.find(([its]) => its.test(packages)) ?? [];
  if (secret && ![...reads, ...held].some((k) => /(^|[^O])AUTH_SECRET$/.test(k))) reads.add(secret);
  const decoupled = decoupledOf(files, read, (k) => held.has(k));
  for (const k of decoupled.names) reads.add(k);
  for (const k of decoupled.insists) insisted.add(k);
  const besides = reads.has("DATABASE_URL") && rails && (!held.has("DATABASE_URL") || set.includes("=DATABASE_URL")) ? railsOf(its(/^config\/database\.yml$/)) : [];
  const wants = [...new Set([...reads, ...besides.map((d) => `${d.toUpperCase()}_DATABASE_URL`), ...example.keys()])].filter((k) => !held.has(k));
  const readme = its(/^readme(\.\w+)?$/i), bare = new Set([...code.matchAll(BARELY)].map(([, k]) => k!).filter((k) => SHOWN.test(k) && !/VERCEL/.test(k))), asked = (k: string) => reads.has(k) && (example.has(k) || insisted.has(k) || configured.has(k) || bare.has(k) || (k.includes("_") && new RegExp(`(?<!\\w)${k}(?!\\w)`).test(readme))) && !/^(NODE_ENV|PORT|HOST|CI|DEBUG)$/.test(k);
  if (pages) return { database: {}, secrets: [], addresses: {}, others: wants.filter(asked) };
  const needs: Needs = { database: {}, secrets: wants.filter((k) => SIGNS.test(k) || makes.includes(k) || (insisted.has(k) && /SECRET(_KEY)?$/.test(k)) || ((laravel || adonis) && k === "APP_KEY") || (symfony && k === "APP_SECRET")), addresses: {}, others: [] };
  const used = (k: string) => reads.has(k) || /\.py$|\.rb$/m.test(files.join("\n"));
  const named = `${packages}\n${its(/^(?:[\w@.-]+\/){2,3}package\.json$/)}\n${code}`, neon = NEON.test(named);
  const tls = neon || /\bssl:\s*(["']require|true|\{)|sslmode["']?\s*[=:]\s*["']?(require|verify)/.test(code);
  const own = new Map(pairs(files.filter((f) => DOTENVS.includes(f)).map(read).join("\n")));
  const kinds = [...reads].filter((k) => KIND_OF.test(k) && !set.includes(k) && !set.includes(`=${k}`)).map((k) => own.get(k) || example.get(k) || new RegExp(`\\b${k}["'\\])]*\\s*(?:,|\\|\\||\\?\\?)\\s*["'\`]([\\w.-]+)`).exec(code)?.[1] || ""), lite = kinds.some((k) => /sqlite/i.test(k));
  if (kinds[0]) needs.kind = kinds[0];
  const own_ = [...reads].filter((k) => ITS_URL.test(k)), isUrl = (k: string) => URL_OF.test(k) || (own_.length === 1 && k === own_[0] && ![...reads].some((r) => URL_OF.test(r) || PART_OF.test(r)));
  if ([...reads].some((k) => isUrl(k) && held.has(k) && !set.includes(`=${k}`))) needs.theirs = true;
  else if (postgres || (!lite && (neon || CLIENT.test(named)))) {
    const hosted = wants.some((k) => used(k) && PART_OF.exec(k)?.[1]);
    const its = (path: string) => (host: string, open?: string) => (open ? openAt(open, host, path) : `postgresql://postgres@${host}:5432/${path}${medusa ? "?sslmode=disable" : ""}`);
    for (const k of wants) {
      const part = PART_OF.exec(k), beside = besides.find((d) => k === `${d.toUpperCase()}_DATABASE_URL`);
      if (isUrl(k) && [...reads, ...(files.some((f) => f.endsWith(".py")) ? example.keys() : [])].some(isUrl)) needs.database[k] = its("postgres");
      else if (beside) needs.database[k] = its(beside);
      else if (part && hosted) needs.database[k] = (host, open) => (part[1] ? (open ? new URL(open).hostname : host) : part[2] ? (open && new URL(open).port) || "5432" : open && k.endsWith("PASSWORD") ? decodeURIComponent(new URL(open).password) : "postgres");
      if (tls && hosted && part?.[1] && k.startsWith("PG")) Object.assign(needs.database, { PGPASSWORD: (_: string, open?: string) => decodeURIComponent(new URL(open!).password), PGSSLMODE: () => "require", PGAPPNAME: (host: string) => host });
    }
    if (tls && Object.keys(needs.database).length) needs.tls = true;
  }
  const https = OVER_HTTPS.exec(named)?.[1];
  if (https) {
    const given = /new Redis\(\s*\{[^}]*?\burl:\s*(?:process\.env|env)\.(\w+)[^}]*?\btoken:\s*(?:process\.env|env)\.(\w+)/.exec(code), shared = https === "@vercel/kv" ? /import\s*\{[^}]*\bkv\b[^}]*\}\s*from\s*["']@vercel\/kv/.test(code) : /\bRedis\.fromEnv\(/.test(code), prefix = https === "@vercel/kv" ? "KV_REST_API" : "UPSTASH_REDIS_REST";
    const store = Object.fromEntries<"url" | "token">([...(given ? [[given[1]!, "url"], [given[2]!, "token"]] as const : []), ...(shared ? [[`${prefix}_URL`, "url"], [`${prefix}_TOKEN`, "token"]] as const : []), ...wants.filter((k) => reads.has(k) && OVER_NAME.test(k)).map((k) => [k, OVER_NAME.exec(k)![1] ? "url" : "token"] as const)]);
    if (Object.values(store).includes("url") && !Object.keys(store).some((k) => held.has(k))) needs.store = store;
  }
  if (address && !held.has(address)) {
    const local = LOCAL.exec(own.get(address) ?? example.get(address) ?? "");
    if (local || (address === "NEXTAUTH_URL" && !held.has("AUTH_TRUST_HOST"))) needs.addresses[address] = (local?.[1] ?? "").replace(/\/$/, "");
    else if (trusts && !held.has(trusts)) needs.trusts = [trusts];
  }
  for (const k of wants) {
    const local = LOCAL.exec(example.get(k) ?? "");
    if (k === "PHX_HOST" || (adonis && k === "APP_URL") || (medusa && k === "MEDUSA_BACKEND_URL") || (k === "DEFAULT_URI" && configured.has(k))) needs.addresses[k] = "";
    else if (ADDRESS.test(k) && insisted.has(k) && !example.get(k)) needs.addresses[k] = "";
    else if (ADDRESS.test(k) && local) needs.addresses[k] = (local[1] ?? "").replace(/\/$/, "");
  }
  needs.others = wants.filter((k) => asked(k) && !(k in needs.addresses) && !(adonis && example.get(k)) && !LOCAL.test(example.get(k) ?? "") && !(k in needs.database) && !(k in (needs.store ?? {})) && !needs.secrets.includes(k));
  return needs;
}

/** What `command` runs of a package's own: its `scripts` it names, and the one file it hands to node. */
export const runsOf = (command: string, scripts: Record<string, string>, files: string[], read: (file: string) => string, deep = 5): string =>
  [command, ...[...command.matchAll(/\b(?:npm|yarn|pnpm|bun) run ([\w:.-]+)/g)].map(([, name]) => (deep && scripts[name!] ? runsOf(scripts[name!]!, scripts, files, read, deep - 1) : "")),
    ...[...command.matchAll(/\bnode (?:\.\/)?([\w./-]+)/g)].map(([, f]) => [f!, `${f}.js`].filter((x) => files.includes(x)).map(read).join(""))].join("\n");

/** What runs a project's own SQL: a string of its code that ends as a file's name, a build that takes one in, or a package that applies them. */
const RUNS_SQL = /["'`/][\w@./${}()*-]*\.sql["'`]|\\\.sql\b|go:embed[^\n]*\.sql\b/, APPLIES = /["'](postgres-migrations|node-pg-migrate|umzug|db-migrate|postgrator|marv|knex|typeorm|sequelize|@mikro-orm\/\w+|@databases\/pg-migrations)["']/;
/** How code reads what a folder holds, whatever its files are called. */
const LISTS = /\b(readdir(Sync)?|opendir(Sync)?|scandir|listdir|iterdir|glob(Sync)?|os\.walk|ReadDir|WalkDir|read_dir|include_dir|Files\.(list|walk))\b|\bDir(\.|\[)/;
/** The scripts of a package that a build or a start runs by themselves. */
const BEGINS = ["preinstall", "install", "postinstall", "prepare", "prebuild", "build", "postbuild", "prestart", "start"];
/** The files of SQL that make a project's tables: `run`, in their order, and `left`, those that may, where it is its own to run them or to say which. They are
 * all of the one folder that has some, as their author runs them by hand; of more folders, the one whose tables its code asks for. One that takes tables
 * away is none, nor is a folder written for Supabase, whose own tables are there alone. `first`: they are read by a database's own first start, where the one
 * that makes them is there whatever else would make them. */
export function schemaOf(files: string[], read: (file: string) => string, dialect: "postgres" | "mysql", first = false): { run: string[]; left: string[] } {
  const not = dialect === "postgres" ? /\bAUTO_?INCREMENT\b|ENGINE\s*=/i : /\b(BIG)?SERIAL\b|gen_random_uuid|::text/i, makes = (f: string) => /\bCREATE TABLE\b/i.test(read(f));
  const its = files.filter((f) => /^([^/]+\/){0,5}[^/]+\.sql$/.test(f) && !ASIDE.test(f) && !/(^|\/)(migrations?|resources)\//.test(f) && /^[\w:/.@?=&%+~-]+$/.test(f) && !/(^|[^a-z])(down|drop|rollback|revert|reset|undo)([^a-z]|$)/i.test(posix.basename(f)) && !not.test(read(f)));
  const code = files.filter((f) => !ASIDE.test(f) && /\.([cm]?[jt]sx?|py|rb|go|rs|java|kt|php|exs?|cs)$/.test(f)).map(read).join("\n");
  const says = (f: string, names: string) => new RegExp(`(^|[^a-z])(${names})([^a-z]|$)`, "i").test(posix.basename(f)), live = (of: string[]) => (of.some((f) => says(f, "prod|production")) ? of.filter((f) => !says(f, "dev|development|local|tests?|staging")) : of);
  const all = [...new Set(its.filter(makes).map((f) => posix.dirname(f)))].map((d) => live(its.filter((f) => posix.dirname(f) === d))).filter((of) => of.some(makes)).filter((of) => !of.some((f) => /\bauth\.(users|uid\(|role\()|\bstorage\.(buckets|objects)\b/i.test(read(f))));
  const asks = (of: string[]) => of.some((f) => [...read(f).matchAll(/\bCREATE TABLE\s+(?:IF NOT EXISTS\s+)?["`]?(?:\w+["`]?\.["`]?)?(\w+)/gi)].some(([, name]) => new RegExp(`\\b(from|into|update|join)\\s+["\`]?(\\w+["\`]?\\.["\`]?)?${name}\\b`, "i").test(code)));
  const those = all.length > 1 ? all.filter(asks) : all, numbered = (f: string) => /^\d/.test(posix.basename(f));
  const order = (of: string[]) => [...of].sort((a, b) => (of.some(numbered) ? 0 : Number(makes(b)) - Number(makes(a))) || posix.basename(a).localeCompare(posix.basename(b), "en", { numeric: true }));
  if (those.length !== 1) return { run: [], left: all.flatMap(order) };
  const [of] = those, at = posix.dirname(of![0]!), run = order(of!);
  const scripts = files.filter((f) => /(^|\/)package\.json$/.test(f)).map((f) => { try { const s = (JSON.parse(read(f)) as { scripts?: Record<string, string> }).scripts ?? {}; return BEGINS.map((k) => runsOf(s[k] ?? "", s, [], read)).join("\n"); } catch { return ""; } });
  const begins = [...scripts, ...files.filter((f) => /(^|\/)(Procfile|[\w.-]*Dockerfile[\w.-]*|[\w.-]+\.sh)$/.test(f)).map(read)].join("\n");
  const own = RUNS_SQL.test(code) || /\.sql\b/.test(begins) || APPLIES.test(files.filter((f) => /(^|\/)package\.json$/.test(f)).map(read).join("\n")) || files.some((f) => /(^|\/)(alembic\.ini|manage\.py|artisan|bin\/rails|knexfile\.\w+|ormconfig\.\w+)$/.test(f))
    || ((LISTS.test(code) || /\bmigrat/i.test(`${code}\n${begins}`)) && (at === "." ? LISTS.test(code) : new RegExp(`["'\`/]${posix.basename(at).replace(/[.+]/g, "\\$&")}/?["'\`]`).test(code.replace(/\b(from|import|require\()\s*["'][^"']*["']/g, ""))));
  if (first && own && run.filter(makes).length === 1) return { run: run.filter(makes), left: [] };
  return own || run.reduce((n, f) => n + read(f).length, 0) > 512 * 1024 ? { run: [], left: run } : { run, left: [] };
}
