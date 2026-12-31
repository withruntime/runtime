/* What a project reads from its environment that `up` can give it ([`needsOf`]): a Postgres of its own, random signing
   secrets, and its own address. Told by the names its code and its .env.example say, and none by a guess at a value. */
import { posix } from "node:path";

/** `database`: each name of a database's to what it holds, `host` the database's. `secrets`: names a random value fits.
 * `addresses`: names that hold the app's own address, each to the path after it. `others`: what is left for its owner. `theirs`: its code reads a database's
 * address that its owner gives, so none is made and nothing is changed in one. */
export type Needs = { database: Record<string, (host: string, open?: string) => string>; theirs?: true; tls?: true; secrets: string[]; addresses: Record<string, string>; others: string[] };

/** How code reads one, in each language `up` runs. */
const READ = /(?:process\.env\.|import\.meta\.env\.|\benv(?:iron)?(?:\.(?:get|str|db|url))?[([]\s*["'`]|\b[Gg]etenv\(\s*["']|\bENV(?:\.fetch\(|\[)\s*["']|env::var\(\s*"|(?:get|fetch)_env!?\(\s*"|GetEnvironmentVariable\(\s*"|Environment\.get\(\s*"|Platform\.environment\[\s*["']|System\/getenv\s+"|(?:lookupEnv|getEnv)\s+"|Sys\.getenv\(\s*["'])([A-Z][A-Z0-9_]*)(?=([^]{0,120}))/g;
export const URL_OF = /^((PG|DB|DATABASE|POSTGRES|POSTGRESQL)_(PRISMA_)?UR[LI](_NON_POOLING|_UNPOOLED)?|DIRECT_(DATABASE_)?URL|SQLALCHEMY_DATABASE_URI)$/;
const PART_OF = /^(?:PG|(?:DB|DATABASE|POSTGRES|POSTGRESQL)_)(?:(HOST(?:NAME)?|SERVER)|(PORT)|(USER(?:NAME)?|PASSWORD|DATABASE|DB|NAME))$/;
/** A client of Postgres by its package's name, in any language's list; not one that speaks to its own host alone. */
const CLIENT = /["'\s/](pg|postgres|db-postgres|db-vercel-postgres|pg-promise|psycopg(?:2|2-binary)?|asyncpg|pg8000|pq|pgx|tokio-postgres)["'\s\[=~<>@/,]|provider\s*=\s*"postgres(ql)?"|:postgrex\b/;
/** Neon's driver, which speaks to a database's address on the internet alone: over a WebSocket, or HTTP. */
const NEON = /@neondatabase\/serverless|@prisma\/adapter-neon|drizzle-orm\/neon-/;
/** What signs a session or a token, for which any random value is right: never a key that encrypts what is kept. */
const SIGNS = /^((NEXT|BETTER_)?AUTH_SECRET|(DJANGO_|FLASK_)?SECRET_KEY|SECRET_KEY_BASE|(ADMIN_)?(SESSION|COOKIE|TOKEN|PAYLOAD)_SECRET|JWT_(ACCESS_|REFRESH_)?SECRET(_KEY)?|(ACCESS|REFRESH)_TOKEN_SECRET)$/;
/** Where a project keeps what is about it, not it. */
export const ASIDE = /(^|\/)(tests?|e2e|__tests__|docs|examples?)\//;
/** What a build for browsers puts before a name whose value its pages may show. */
export const SHOWN = /^(NEXT_PUBLIC|NUXT_PUBLIC|EXPO_PUBLIC|PUBLIC|VITE|REACT_APP|VUE_APP|GATSBY)_/;
/** After a name that has nothing in its place where none is given: no other value, and no question whether there is one. */
export const FALLS = String.raw`(?!(?:\s+as\s+string)?(?:\s*\|\s*undefined)?\s*\)*\s*(?:\|\||\?\?|\?(?!\.)|&&|[!=]==?))`;
const BARELY = new RegExp(String.raw`\b(?:process\.env|import\.meta\.env)\.([A-Z][A-Z0-9_]*)\b${FALLS}`, "g");
const ADDRESS = /(^|_)(AUTH|BASE|APP|SITE|SERVER|PUBLIC|ROOT|WEB)_UR[LI]$/;
const LOCAL = /^\w+(?:\+\w+)?:\/\/(?:[^@/]*@)?(?:localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(?::\d+)?(\/.*)?$/;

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

/** The names and values an environment's file holds. */
export const pairs = (text: string) => [...text.matchAll(/^(?:export\s+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(.*)$/gm)].map(([, k, v]) => [k!, v!.replace(/(^|\s+)#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2")] as const);

/** The names a project's own settings, `text`, give a value: any but an address on its author's computer. */
export const ownOf = (text: string) => pairs(text).filter(([, v]) => v && !LOCAL.test(v)).map(([k]) => k);

/** A value its author left for whoever runs it to fill: none, or a word that says so. */
const BLANK = /^$|change|your|replace|example|secret|password|xxx|todo|<.*>|\*\*\*/i;
/** A name whose value only has to be the same wherever the project reads it: a password between its own services, a key it seals with.
 * Never another server's password, nor half of a pair of keys: a random one in place of none hides that it was never set. */
const SEALS = /^(?!.*(MAIL|SMTP|LDAP|KEYCHAIN|PROXY|PEM$|PUBLIC_KEY|PRIVATE_KEY|_PATH$|_FILE$|_URL$|EXPIR|_TTL|ALGORITHM|ISSUER|AUDIENCE|_NAME$)).*(PASSWORD|PASSWD|_KEK|SALT|ENCRYPTION_KEY|JWT|SESSION|COOKIE)/;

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
  // What is said above a name, back to the last empty line.
  let above = "";
  const lines = example.replace(/\n+$/, "").split("\n").map((line) => {
    above = line.trim() ? (/^\s*#/.test(line) ? `${above}\n${line}` : above) : "";
    const [, k, v = ""] = /^(?:export\s+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(.*)$/.exec(line) ?? [];
    if (!k) return line;
    seen.add(k);
    // What is said beside a name with no value is no value of it, which Docker takes it for.
    if (/^#/.test(v)) line = `${k}=`;
    const value = v.replace(/(^|\s+)#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");
    return was.has(k) ? `${k}=${was.get(k)}` : fits(k) && (BLANK.test(value) || /^[A-Za-z]:[\\/]/.test(value)) ? put(k) : (SIGNS.test(k) || SEALS.test(k) || must.has(k) || (/(KEY|SECRET|TOKEN)$/.test(k) && DRAWN.test(above) && !/https?:/.test(above))) && BLANK.test(value) && !(value && new RegExp(`[:=-]\\s*["']?${value.replace(/[^\w]/g, "\\$&")}["'}]*\\s*$`, "m").test(stack)) ? `${k}=${make(k, value)}` : line;
  }).map((line) => [...same].reduce((l, [old, its]) => l.replace(`:${old}@`, `:${its}@`).replace(new RegExp(`(?<==)${old.length < 16 ? "(?!)" : old.replace(/[^\w]/g, "\\$&")}$`), its), line));
  const more = insists.filter((k) => !seen.has(k) && (was.has(k) || must.has(k) || fits(k))).map((k) => (!was.has(k) && fits(k) ? put(k) : `${k}=${was.get(k) ?? make(k)}`));
  return { text: `${[...lines, ...more].join("\n").replace(/\n+$/, "")}\n`, given, ...(told.length && { told }) };
}

/** The names a Compose file, `text`, will not start without a value of (`${X:?why}`). */
export const insistsOf = (text: string) => [...new Set([...text.replace(/^\s*#.*$/gm, "").matchAll(/(?<!\$)(?:\$\$)*\$\{([A-Za-z_]\w*):?\?/g)].map(([, k]) => k!))];

/** The names a Compose file, `text`, gives a database as its own first password, with nothing for one that is not set (`POSTGRES_PASSWORD: ${DB_PASSWORD}`): its
 * image does not start on an empty one. Never another name: an app given a password for a server that has none is refused by it. */
export const sealsOf = (text: string) => [...new Set([...text.replace(/^\s*#.*$/gm, "").matchAll(/\b(?:POSTGRES|MYSQL_ROOT|MARIADB_ROOT|MONGO_INITDB_ROOT|MINIO_ROOT|MSSQL_SA)_PASSWORD["']?\s*[:=]\s*["']?\$\{?([A-Za-z_]\w*)\}?["']?\s*$/gm)].map(([, k]) => k!))];

/** The random value a Compose file's name is given, of `hex`: as long as the file says it must be (`${KEY:?32 characters}`), else whole. */
export const drawnOf = (text: string, name: string, hex: string) => {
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
function laravelOf(files: string[], read: (file: string) => string): string | undefined {
  if (!files.includes("artisan")) return undefined;
  const said = new Map([...files.filter((f) => !f.includes("/") && exampleOf(f)), ...files.filter((f) => DOTENVS.includes(f))].flatMap((f) => pairs(read(f))));
  return HERE.test(said.get("DB_HOST") || "localhost") ? /^(pgsql|mysql|mariadb)$/.exec(said.get("DB_CONNECTION") ?? "")?.[0] : undefined;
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

export function needsOf(files: string[], read: (file: string) => string, set: string[] = [], pages = false): Needs {
  const its = (r: RegExp) => files.filter((f) => r.test(f)).map(read).join("\n");
  const code = files.filter((f) => !ASIDE.test(f) && /(?<!\.(test|spec))\.([cm]?[jt]sx?|astro|py|rb|go|rs|prisma|exs?|[cf]s|swift|dart|cr|hs|clj|scala|[Rr])$/.test(f)).map((f) => (/\.exs?$/.test(f) ? read(f).replace(/^\s*#.*$/gm, "") : read(f))).join("\n");
  // A Worker's names are its bindings', its settings in files of their own.
  const worker = files.some((f) => /^wrangler\.(jsonc?|toml)$/.test(f));
  const example = new Map(pairs(files.filter((f) => !f.includes("/") && (exampleOf(f) || (worker && /^\.dev\.vars\.(example|sample)$/.test(f)))).map(read).join("\n")));
  const packages = its(/^([\w-]+\/)?(package\.json|requirements[\w./-]*\.txt|pyproject\.toml|Gemfile|go\.mod|Cargo\.toml|mix\.exs)$/);
  // One that falls back on SQLite runs without.
  const reads = new Set([...code.matchAll(READ)].filter(([, name, after]) => !(URL_OF.test(name!) && /sqlite/i.test(after!))).map(([, name]) => name!));
  // Those a framework hands to its server's code by a module of its own: SvelteKit's, private alone, and Astro's.
  for (const [, names] of code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["'](?:\$env\/static\/private|\$app\/env\/private|astro:env\/server)["']/g)) for (const [k] of names!.matchAll(/(?<!\bas\s+)\b[A-Z][A-Z0-9_]*\b/g)) reads.add(k);
  for (const f of files) if (/\.([cm]?[jt]s|svelte)$/.test(f) && !ASIDE.test(f)) {
    const its = read(f), env = /import\s*\{\s*env(?:\s+as\s+(\w+))?\s*\}\s*from\s*["']\$env\/dynamic\/private["']/.exec(its);
    if (env) for (const [, k] of its.matchAll(new RegExp(`\\b${env[1] ?? "env"}\\.([A-Z][A-Z0-9_]*)\\b`, "g"))) reads.add(k!);
  }
  if (worker) for (const [, k] of code.matchAll(/\benv\??\.([A-Z][A-Z0-9_]*)\b/g)) if (SIGNS.test(k!) || example.has(k!)) reads.add(k!);
  // What the script that starts its image will not go on without (`: "${SITE_URL:?}"`).
  const insisted = new Set(insistsOf(files.filter((f) => !ASIDE.test(f) && /(^|\/)(start|entry-?point|docker-entrypoint|run|init)[\w-]*\.sh$/.test(f)).map(read).join("\n")));
  // And what Spring's settings say with no default (`${JWT_SECRET}`), which it does not start without.
  for (const [, k] of its(/^(?!(.*\/)?tests?\/)(.*\/)?application(-prod(uction)?)?\.(properties|ya?ml)$/).matchAll(/\$\{([A-Z][A-Z0-9_]*)\}/g)) insisted.add(k!);
  // And what SvelteKit's `src/env.ts` names and checks by nothing, which it does not start without either.
  for (const [, k] of its(/^src\/env\.[jt]s$/).matchAll(/(?:^|[{,])\s*([A-Z][A-Z0-9_]*)\s*:\s*\{\s*\}/gm)) insisted.add(k!);
  for (const k of insisted) reads.add(k);
  // And each value it has Render make for it.
  const makes = [...its(/^render\.yaml$/).matchAll(/-\s*key:\s*["']?(\w+)["']?\s*\n\s*generateValue:\s*true/g)].map(([, k]) => k!);
  for (const k of makes) reads.add(k);
  const go = /^\s*(require\s+)?go\.laravel\.com\s/m.test(its(/^go\.mod$/)), laravel = files.includes("artisan") || go, symfony = files.includes("bin/console") && files.includes("composer.json"), postgres = laravelOf(files, read) === "pgsql", rails = /^\s*gem ["']rails["']/m.test(packages);
  for (const [name, is] of [["SECRET_KEY_BASE", rails], ["APP_KEY", laravel], ["APP_SECRET", symfony], [/env\(\s*['"]DATABASE_URL/.test(its(/^config\/database\.php$/)) ? "DATABASE_URL" : "DB_URL", postgres], ["DATABASE_URL", go && /go\.laravel\.com\/db\/postgres/.test(code)], ["DATABASE_URL", rails && /DATABASE_URL|postgresql/.test(its(/^config\/database\.yml$/))], ["DATABASE_URL", /dj_database_url\.config\((?![^)]*default)/.test(code)]] as const) if (is) reads.add(name);
  // Its own .env counts, but for an address on its author's computer.
  const held = new Set([...set, ...ownOf(files.filter((f) => DOTENVS.includes(f) || (worker && f === ".dev.vars")).map(read).join("\n"))]);
  const decoupled = decoupledOf(files, read, (k) => held.has(k));
  for (const k of decoupled.names) reads.add(k);
  for (const k of decoupled.insists) insisted.add(k);
  // A settings class says no name in its code, and its example does.
  // Rails gives DATABASE_URL to its first database alone; each other its database.yml names (a new one's cache, queue and
  // cable) reads one of its own, and is a database beside the first, on the same Postgres. None where that one is its owner's.
  const besides = reads.has("DATABASE_URL") && rails && (!held.has("DATABASE_URL") || set.includes("=DATABASE_URL")) ? railsOf(its(/^config\/database\.yml$/)) : [];
  const wants = [...new Set([...reads, ...besides.map((d) => `${d.toUpperCase()}_DATABASE_URL`), ...example.keys()])].filter((k) => !held.has(k));
  // What its author asks for: an example says it, its code insists on it, its page has nothing in its place, or its README names it.
  const readme = its(/^readme(\.\w+)?$/i), bare = new Set([...code.matchAll(BARELY)].map(([, k]) => k!).filter((k) => SHOWN.test(k) && !/VERCEL/.test(k))), asked = (k: string) => reads.has(k) && (example.has(k) || insisted.has(k) || bare.has(k) || (k.includes("_") && new RegExp(`(?<!\\w)${k}(?!\\w)`).test(readme))) && !/^(NODE_ENV|PORT|HOST|CI|DEBUG)$/.test(k);
  // Pages alone are made nothing: each such name is their owner's to give.
  if (pages) return { database: {}, secrets: [], addresses: {}, others: wants.filter(asked) };
  const needs: Needs = { database: {}, secrets: wants.filter((k) => SIGNS.test(k) || makes.includes(k) || (insisted.has(k) && /SECRET(_KEY)?$/.test(k)) || (laravel && k === "APP_KEY") || (symfony && k === "APP_SECRET")), addresses: {}, others: [] };
  const used = (k: string) => reads.has(k) || /\.py$|\.rb$/m.test(files.join("\n"));
  // A Postgres on a private network speaks no TLS: code that asks for it is given the database's own address on the internet (`open`), which does.
  const named = `${packages}\n${its(/^(?:[\w@.-]+\/){2,3}package\.json$/)}\n${code}`, neon = NEON.test(named);
  const tls = neon || /\bssl:\s*(["']require|true|\{)|sslmode["']?\s*[=:]\s*["']?(require|verify)/.test(code);
  if ([...reads].some((k) => URL_OF.test(k) && held.has(k) && !set.includes(`=${k}`))) needs.theirs = true;
  else if (postgres || neon || CLIENT.test(named)) {
    const hosted = wants.some((k) => used(k) && PART_OF.exec(k)?.[1]);
    const its = (path: string) => (host: string, open?: string) => (open ? openAt(open, host, path) : `postgresql://postgres@${host}:5432/${path}`);
    for (const k of wants) {
      const part = PART_OF.exec(k), beside = besides.find((d) => k === `${d.toUpperCase()}_DATABASE_URL`);
      if (URL_OF.test(k) && [...reads, ...(files.some((f) => f.endsWith(".py")) ? example.keys() : [])].some((r) => URL_OF.test(r))) needs.database[k] = its("postgres");
      else if (beside) needs.database[k] = its(beside);
      else if (part && hosted) needs.database[k] = (host, open) => (part[1] ? (open ? new URL(open).hostname : host) : part[2] ? (open && new URL(open).port) || "5432" : open && k.endsWith("PASSWORD") ? decodeURIComponent(new URL(open).password) : "postgres");
      // What Postgres' own clients read beside it.
      if (tls && hosted && part?.[1] && k.startsWith("PG")) Object.assign(needs.database, { PGPASSWORD: (_: string, open?: string) => decodeURIComponent(new URL(open!).password), PGSSLMODE: () => "require", PGAPPNAME: (host: string) => host });
    }
    if (tls && Object.keys(needs.database).length) needs.tls = true;
  }
  for (const k of wants) {
    const local = LOCAL.exec(example.get(k) ?? "");
    if (k === "PHX_HOST") needs.addresses[k] = "";
    else if (ADDRESS.test(k) && insisted.has(k) && !example.get(k)) needs.addresses[k] = "";
    else if (ADDRESS.test(k) && local) needs.addresses[k] = (local[1] ?? "").replace(/\/$/, "");
  }
  needs.others = wants.filter((k) => asked(k) && !(k in needs.addresses) && !LOCAL.test(example.get(k) ?? "") && !(k in needs.database) && !needs.secrets.includes(k));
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
  // Where one is what its visitors had, those of its author's own computer are another copy of it (`production.sql` beside `development.sql`).
  const says = (f: string, names: string) => new RegExp(`(^|[^a-z])(${names})([^a-z]|$)`, "i").test(posix.basename(f)), live = (of: string[]) => (of.some((f) => says(f, "prod|production")) ? of.filter((f) => !says(f, "dev|development|local|tests?|staging")) : of);
  const all = [...new Set(its.filter(makes).map((f) => posix.dirname(f)))].map((d) => live(its.filter((f) => posix.dirname(f) === d))).filter((of) => of.some(makes)).filter((of) => !of.some((f) => /\bauth\.(users|uid\(|role\()|\bstorage\.(buckets|objects)\b/i.test(read(f))));
  const asks = (of: string[]) => of.some((f) => [...read(f).matchAll(/\bCREATE TABLE\s+(?:IF NOT EXISTS\s+)?["`]?(?:\w+["`]?\.["`]?)?(\w+)/gi)].some(([, name]) => new RegExp(`\\b(from|into|update|join)\\s+["\`]?(\\w+["\`]?\\.["\`]?)?${name}\\b`, "i").test(code)));
  const those = all.length > 1 ? all.filter(asks) : all, numbered = (f: string) => /^\d/.test(posix.basename(f));
  const order = (of: string[]) => [...of].sort((a, b) => (of.some(numbered) ? 0 : Number(makes(b)) - Number(makes(a))) || posix.basename(a).localeCompare(posix.basename(b), "en", { numeric: true }));
  if (those.length !== 1) return { run: [], left: all.flatMap(order) };
  const [of] = those, at = posix.dirname(of![0]!), run = order(of!);
  const scripts = files.filter((f) => /(^|\/)package\.json$/.test(f)).map((f) => { try { const s = (JSON.parse(read(f)) as { scripts?: Record<string, string> }).scripts ?? {}; return BEGINS.map((k) => runsOf(s[k] ?? "", s, [], read)).join("\n"); } catch { return ""; } });
  const begins = [...scripts, ...files.filter((f) => /(^|\/)(Procfile|[\w.-]*Dockerfile[\w.-]*|[\w.-]+\.sh)$/.test(f)).map(read)].join("\n");
  // Its own to run: made here first, a table is there already when its program makes it, which ends that program.
  const own = RUNS_SQL.test(code) || /\.sql\b/.test(begins) || APPLIES.test(files.filter((f) => /(^|\/)package\.json$/.test(f)).map(read).join("\n")) || files.some((f) => /(^|\/)(alembic\.ini|manage\.py|artisan|bin\/rails|knexfile\.\w+|ormconfig\.\w+)$/.test(f))
    || ((LISTS.test(code) || /\bmigrat/i.test(`${code}\n${begins}`)) && (at === "." ? LISTS.test(code) : new RegExp(`["'\`/]${posix.basename(at).replace(/[.+]/g, "\\$&")}/?["'\`]`).test(code.replace(/\b(from|import|require\()\s*["'][^"']*["']/g, ""))));
  if (first && own && run.filter(makes).length === 1) return { run: run.filter(makes), left: [] };
  return own || run.reduce((n, f) => n + read(f).length, 0) > 512 * 1024 ? { run: [], left: run } : { run, left: [] };
}

/** A store on the machine a program runs on, `address` and `value` as its author's computer has it. */
const HERE = /^(localhost|127\.0\.0\.1|\[?::1\]?|0\.0\.0\.0)$/;
/** One that is ready before the program beside it starts, asked each second until it is and hardly ever after. */
const READY = (test: string) => `    healthcheck: {test: ${JSON.stringify(["CMD-SHELL", test])}, interval: 1h, start_period: 120s, start_interval: 1s}\n`;

/** The MongoDB, Redis and MySQL, and a Spring program's own Postgres, that the program of `files` reads the address of, with no Compose file that runs one: the
 * Compose text of
 * them, each on its machine's own `localhost` alone, `env` the names that hold an address and what they are where their owner says none, and
 * `names` what each is for. A name its own settings, or `given` at the command, say is that one's, and nothing runs for it. Of
 * Laravel its MySQL alone; none for Rails or Django, which have a database by their own rules. Without them such a program ends at ECONNREFUSED
 * 127.0.0.1:27017. */
export function storesFor(files: string[], read: (file: string) => string, given: string[] = []): { services: Record<string, string>; env: Record<string, string>; names: Record<string, string[]> } | undefined {
  const its = (r: RegExp) => files.filter((f) => r.test(f)).map(read).join("\n");
  const code = files.filter((f) => !ASIDE.test(f) && /(?<!\.(test|spec))\.([cm]?[jt]sx?|py|go|rs|prisma|java|kt)$|(^|\/)application[\w-]*(\.example)?\.(properties|ya?ml)(\.example)?$/.test(f)).map(read).join("\n");
  const packages = `\n${its(/^([\w-]+\/)?(package\.json|requirements[\w./-]*\.txt|pyproject\.toml|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?)$/)}\n`;
  const laravel = /^m/.test(laravelOf(files, read) ?? "");
  if (!laravel && (files.some((f) => /^(artisan|manage\.py|config\.ru)$/.test(f)) || /laravel/.test(packages))) return undefined;
  const own = new Map(pairs(files.filter((f) => DOTENVS.includes(f)).map(read).join("\n")).filter(([, v]) => v)), example = new Map(pairs(files.filter((f) => !f.includes("/") && exampleOf(f)).map(read).join("\n")));
  const names = [...new Set([...[...code.matchAll(READ)].map(([, k]) => k!), ...decoupledOf(files, read, (k) => own.has(k) || given.includes(k)).names, ...[...code.matchAll(/\$\{((?:MYSQL|DB|DATABASE|MONGO\w*|REDIS)_[A-Z0-9_]+)(?=[:}])/g)].map(([, k]) => k!), ...(laravel ? ["DB_HOST", "DB_PORT", "DB_DATABASE", "DB_USERNAME", "DB_PASSWORD"] : []), ...(files.some((f) => f.endsWith(".py")) ? example.keys() : [])])], said = (k: string) => own.get(k) ?? example.get(k) ?? "";
  const plain = (v: string) => /^[\w:/.@?=&%+~-]+$/.test(v), has = (r: RegExp) => r.test(packages);
  const [mongo, redis, driver] = [/["'\s:>](mongoose|mongodb|@payloadcms\/db-mongodb|pymongo|motor|mongoengine|beanie|spring-boot-starter-data-mongodb)["'\s\[=~<>@,]|go\.mongodb\.org\/mongo-driver/, /["'\s:>](redis|ioredis|bullmq|bull|aioredis|celery|rq|arq|dramatiq|spring-boot-starter-data-redis|jedis|redisson(?:-spring-boot-starter)?)["'\s\[=~<>@,]|\/go-redis\//, /["'\s:>](mysql2?|pymysql|mysqlclient|aiomysql|mysql-connector-(python|java|j))["'\s\[=~<>@,]|go-sql-driver\/mysql/i].map(has), mysql = driver || laravel;
  const [env, by, services]: [Record<string, string>, Record<string, string[]>, Record<string, string>] = [{}, {}, {}];
  const add = (service: string, label: string, held: Record<string, string>, text: string) => (Object.assign(env, held), (by[label] = Object.keys(held)), (services[service] = text));
  /** The address of a store at `scheme` a name or the code itself says is on this machine: its user, password, port and what follows. */
  const local = (scheme: string, text: string) => new RegExp(`${scheme}://(?:([^\\s:@/"'\`]*):([^\\s@/"'\`]*)@)?(?:localhost|127\\.0\\.0\\.1)(?::(\\d+))?(/[\\w./?=&%-]*)?`).exec(text);
  const elsewhere = (k: string) => given.includes(k) || own.has(k) && !LOCAL.test(own.get(k)!) && !HERE.test(own.get(k)!);

  const sql = mysql || CLIENT.test(packages) || /provider\s*=\s*"(mysql|postgres)/.test(code);
  const urls = [...new Set([...names, ...[...example].filter(([, v]) => local("mongodb", v)).map(([k]) => k)])].filter((k) => (local("mongodb", example.get(k) ?? "") && /_UR[LI]$/.test(k)) || (/MONGO/.test(k) && /(UR[LI]|DSN|CONN(ECTION)?(_STR(ING)?)?)$/.test(k)) || (!sql && /^(DB|DATABASE)_(UR[LI]|CONNECTION(_STRING)?|CONN_STR)$/.test(k)));
  if (mongo && !urls.some(elsewhere)) {
    const at = urls.map((k) => local("mongodb", said(k))).find(Boolean) ?? local("mongodb", code), [, user, password, port = "27017", path] = at ?? [];
    // The database's name, where a name of its own says it.
    const called = sql ? [] : names.filter((k) => /^(DB|DATABASE)_NAME$|^MONGO\w*_(DB|DATABASE)(_NAME)?$/.test(k) && !given.includes(k) && !own.has(k));
    if (at || urls.length) add("mongo", "MongoDB", Object.fromEntries([...urls.map((k) => [k, `mongodb://${user ? `${user}:${password}@` : ""}127.0.0.1:${port}${path && path !== "/" ? path : `/app${user ? "?authSource=admin" : ""}`}`]), ...called.map((k) => [k, example.get(k) || path?.replace(/^\/|\?.*$/g, "") || "app"])].filter(([, v]) => plain(v!))),
      `    image: mongo:8\n    restart: unless-stopped\n${user ? `    environment: {MONGO_INITDB_ROOT_USERNAME: ${JSON.stringify(user)}, MONGO_INITDB_ROOT_PASSWORD: ${JSON.stringify(password)}}\n` : ""}    ports: ["127.0.0.1:${port}:27017"]\n    volumes: ["mongo:/data/db"]\n${READY("mongosh --quiet --eval 1")}`);
  }

  // A cache a program runs without is no reason for one: only where its own files say one is on this machine, or it holds the queue they read.
  const caches = names.filter((k) => (/REDIS/.test(k) && /UR[LI]$/.test(k)) || /^(CELERY_)?(BROKER_URL|RESULT_BACKEND)$/.test(k)), hosts = files.some((f) => /^(package\.json|pom\.xml|build\.gradle(\.kts)?)$/.test(f)) ? names.filter((k) => /^REDIS_HOST(NAME)?$/.test(k)) : [];
  if (redis && ![...caches, ...hosts].some(elsewhere)) {
    const at = caches.map((k) => local("redis", said(k))).find(Boolean) ?? local("redis", code), here = hosts.some((k) => HERE.test(said(k)) || new RegExp(`${k}["'\\])]*\\s*(\\|\\||\\?\\?)\\s*["'\`](localhost|127\\.0\\.0\\.1)|\\$\\{${k}:(localhost|127\\.0\\.0\\.1)\\}`).test(code)) || /\bredis:\s*\n(?:[ \t]+.*\n){0,4}?[ \t]+host:\s*(localhost|127\.0\.0\.1)\b|\bredis\.host\s*=\s*(localhost|127\.0\.0\.1)\b/.test(code);
    const [, , password, port = names.includes("REDIS_PORT") && /^\d+$/.test(said("REDIS_PORT")) ? said("REDIS_PORT") : "6379"] = at ?? [];
    if (at || here || (caches.length && has(/["'\s:>](bullmq|bull|celery|rq|arq|dramatiq)["'\s\[=~<>@,]/) && !/amqps?:\/\//.test(code))) add("redis", "Redis", { ...Object.fromEntries(caches.map((k) => [k, `redis://${password ? `:${password}@` : ""}127.0.0.1:${port}${local("redis", said(k))?.[4] ?? ""}`]).filter(([, v]) => plain(v!))), ...Object.fromEntries(hosts.map((k) => [k, "127.0.0.1"])) },
      `    image: redis:8-alpine\n    restart: unless-stopped\n    command: ${JSON.stringify(["redis-server", "--appendonly", "yes", ...(password ? ["--requirepass", password] : [])])}\n    ports: ["127.0.0.1:${port}:6379"]\n    volumes: ["redis:/data"]\n${READY(`redis-cli${password ? ` -a '${password}'` : ""} ping | grep -q PONG`)}`);
  }

  const part = (k: string) => /^(?:MYSQL|DB|DATABASE)_?(?:(HOST(?:NAME)?|SERVER)|(PORT)|(USER(?:NAME)?)|(PASS(?:WORD)?|PWD)|(DATABASE|NAME|DB))$/.exec(k), parts = names.filter(part), servers = parts.filter((k) => part(k)![1]);
  // Its address in the code itself, which is then what a name of it is in place of, as `createConnection({ host: "localhost", ... })` or Spring's own settings say it.
  const written = /\bhost["']?\s*[:=]\s*["'](?:localhost|127\.0\.0\.1)["'][^}]{0,300}/.exec(code)?.[0] ?? "", jdbc = /jdbc:(mysql|mariadb|postgresql):\/\/(?:\$\{\w+:)?(?:localhost|127\.0\.0\.1)\}?(?::(?:\$\{\w+:)?(\d+)\}?)?\/(?:\$\{\w+:)?([\w-]+)/.exec(code);
  const addresses = [...names, ...given].filter((k) => /^(MYSQL|DB|DATABASE|SPRING_DATASOURCE)_UR[LI]$/.test(k)), links = jdbc ? [] : addresses;
  const hosted = [...servers, ...addresses].some((k) => elsewhere(k) && !/^jdbc:\w+:\/\/(localhost|127\.0\.0\.1)\b/.test(own.get(k) ?? ""));
  const near = jdbc ? code.slice(Math.max(0, jdbc.index - 400), jdbc.index + 400) : "";
  const inCode = (name: string) => {
    if (!jdbc) return new RegExp(`\\b${name}["']?\\s*[:=]\\s*["']([^"']*)["']`).exec(written)?.[1];
    // Spring's own way to say a name and its default: `${DB_PASSWORD:1234}`. One with none is a name to give.
    const v = new RegExp(`\\b${name}[ \\t]*[:=][ \\t]*(\\S*)`).exec(near)?.[1], [is, or] = /^\$\{\w+(?::([^}]*))?\}$/.exec(v ?? "") ?? [];
    return is ? or : v;
  };
  // The tables its files of them make are there at its first start, as its README has them made.
  const schemas = schemaOf(files, read, jdbc?.[1] === "postgresql" ? "postgres" : "mysql", true).run, schema = schemas.find((f) => /\bCREATE DATABASE\b/i.test(read(f)));
  const first = schemas.map((f, i) => `, "./${f}:/docker-entrypoint-initdb.d/${schemas.length > 1 ? `${i + 10}-` : ""}schema.sql:ro"`).join("");
  if (jdbc?.[1] === "postgresql" && !hosted) {
    const [user, password, port, db] = [inCode("username") || "postgres", inCode("password") || "runtime", jdbc[2] ?? "5432", jdbc[3]!];
    add("postgres", "PostgreSQL", Object.fromEntries(parts.map((k) => [k, ((m) => (m[1] ? "127.0.0.1" : m[2] ? port : m[3] ? user : m[4] ? password : db))(part(k)!)])),
      `    image: postgres:17-alpine\n    restart: unless-stopped\n    environment: ${JSON.stringify({ POSTGRES_USER: user, POSTGRES_PASSWORD: password, POSTGRES_DB: db })}\n    ports: ["127.0.0.1:${port}:5432"]\n    volumes: ["postgres:/var/lib/postgresql/data"${first}]\n${READY("pg_isready -h 127.0.0.1")}`);
  } else if (mysql && !CLIENT.test(packages) && (servers.length || links.length || jdbc || inCode("user")) && !hosted) {
    const at = links.map((k) => local("mysql", said(k))).find(Boolean), of = (n: number) => { const v = parts.filter((k) => part(k)![n]).map(said).find(Boolean); return v && plain(v) ? v : undefined; };
    const user = at?.[1] || of(3) || inCode(jdbc ? "username" : "user") || "root", password = at?.[2] || of(4) || (inCode("password") ?? "runtime"), port = at?.[3] ?? of(2) ?? jdbc?.[2] ?? "3306";
    const db = at?.[4]?.replace(/^\/|\?.*$/g, "") || of(5) || jdbc?.[3] || inCode("database") || (schema && /\bCREATE DATABASE\s+(?:IF NOT EXISTS\s+)?`?([\w-]+)/i.exec(read(schema))?.[1]) || "app";
    add("mysql", "MySQL", { ...Object.fromEntries(links.map((k) => [k, `mysql://${user}:${password}@127.0.0.1:${port}/${db}`])), ...Object.fromEntries(parts.map((k) => [k, ((m) => (m[1] ? "127.0.0.1" : m[2] ? port : m[3] ? user : m[4] ? password : db))(part(k)!)])) },
      `    image: mysql:8\n    restart: unless-stopped\n    environment: ${JSON.stringify({ ...(password ? { MYSQL_ROOT_PASSWORD: password } : { MYSQL_ALLOW_EMPTY_PASSWORD: "yes" }), MYSQL_DATABASE: db, ...(user === "root" ? {} : { MYSQL_USER: user, MYSQL_PASSWORD: password }) })}\n    ports: ["127.0.0.1:${port}:3306"]\n    volumes: ["mysql:/var/lib/mysql"${first}]\n${READY("mysqladmin ping -h 127.0.0.1 --silent")}`);
  }
  // A .NET program says each by a name of its settings file, `ConnectionStrings:Shop`, that an environment's `ConnectionStrings__Shop` goes before.
  const net = connectionsOf(files, read).filter(([k]) => !given.includes(k)), nets = its(/\.(cs|fs|vb)proj$|(^|\/)Directory\.Packages\.props$/);
  const named = (is: (v: string) => boolean, held: (db: string) => string) => Object.fromEntries(net.filter(([, v]) => is(v)).map(([k, v]) => [k, held(/(?:Database|Initial Catalog)\s*=\s*([\w-]+)/i.exec(v)?.[1] ?? "app")]));
  const cache = named((v) => /^(localhost|127\.0\.0\.1|redis)(:6379)?(,|$)/.test(v), () => "127.0.0.1:6379"), sqls = (v: string) => /(Server|Host|Data Source)\s*=/i.test(v) && !/(Data Source|Filename)\s*=\s*[^;]*\.(db|sqlite3?)\b/i.test(v);
  if (Object.keys(cache).length && !services["redis"]) add("redis", "Redis", cache, `    image: redis:8-alpine\n    restart: unless-stopped\n    command: ["redis-server","--appendonly","yes"]\n    ports: ["127.0.0.1:6379:6379"]\n    volumes: ["redis:/data"]\n${READY("redis-cli ping | grep -q PONG")}`);
  if (net.some(([, v]) => sqls(v))) {
    const db = net.flatMap(([, v]) => (sqls(v) ? [/(?:Database|Initial Catalog)\s*=\s*([\w-]+)/i.exec(v)?.[1] ?? "app"] : []))[0]!;
    if (/Npgsql/.test(nets)) add("postgres", "PostgreSQL", named(sqls, (d) => `Host=127.0.0.1;Port=5432;Database=${d};Username=postgres;Password=runtime`), `    image: postgres:17-alpine\n    restart: unless-stopped\n    environment: ${JSON.stringify({ POSTGRES_PASSWORD: "runtime", POSTGRES_DB: db })}\n    ports: ["127.0.0.1:5432:5432"]\n    volumes: ["postgres:/var/lib/postgresql/data"]\n${READY("pg_isready -h 127.0.0.1")}`);
    else if (/Pomelo|MySql/i.test(nets)) add("mysql", "MySQL", named(sqls, (d) => `Server=127.0.0.1;Port=3306;Database=${d};Uid=root;Pwd=runtime`), `    image: mysql:8\n    restart: unless-stopped\n    environment: ${JSON.stringify({ MYSQL_ROOT_PASSWORD: "runtime", MYSQL_DATABASE: db })}\n    ports: ["127.0.0.1:3306:3306"]\n    volumes: ["mysql:/var/lib/mysql"]\n${READY("mysqladmin ping -h 127.0.0.1 --silent")}`);
    else if (/SqlServer|SqlClient/.test(nets)) add("sqlserver", "SQL Server (Microsoft's free Express edition, under its licence)", named(sqls, (d) => `Server=127.0.0.1,1433;Database=${d};Uid=sa;Pwd=Runtime-1433;TrustServerCertificate=True`),
      `    image: mcr.microsoft.com/mssql/server:2022-latest\n    restart: unless-stopped\n    environment: ${JSON.stringify({ ACCEPT_EULA: "Y", MSSQL_PID: "Express", MSSQL_SA_PASSWORD: "Runtime-1433", MSSQL_MEMORY_LIMIT_MB: "1536" })}\n    ports: ["127.0.0.1:1433:1433"]\n    volumes: ["sqlserver:/var/opt/mssql"]\n${READY(`/opt/mssql-tools18/bin/sqlcmd -C -b -S 127.0.0.1 -U sa -P Runtime-1433 -Q "if db_id('${db}') is null create database [${db}]"`)}`);
  }
  return Object.keys(services).length ? { services, env, names: by } : undefined;
}

/** What a .NET program's settings say its databases are at, on its author's own computer: each by the name its environment gives it. The file of the
 * mode it runs in goes before the first. One at another's address is that one's. */
function connectionsOf(files: string[], read: (file: string) => string): [name: string, value: string][] {
  const held = new Map<string, string>();
  for (const f of files.filter((f) => /(^|\/)appsettings(\.(Development|Production))?\.json$/.test(f) && !ASIDE.test(f)).sort((a, b) => ["Development.json", ".json", "Production.json"].findIndex((x) => a.endsWith(x)) - ["Development.json", ".json", "Production.json"].findIndex((x) => b.endsWith(x))))
    for (const [, k, v] of (/"ConnectionStrings"\s*:\s*\{([^}]*)\}/.exec(read(f))?.[1] ?? "").matchAll(/"([\w-]+)"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) if (v || !held.has(k!)) held.set(k!, v!.replaceAll("\\\\", "\\"));
  const here = (v: string) => /^(localhost|127\.0\.0\.1|redis)(:6379)?(,|$)/.test(v) || /(?:Server|Host|Data Source)\s*=\s*(?:tcp:)?(localhost|127\.0\.0\.1|\.|\(local\)|\(localdb\)[^;]*|host\.docker\.internal|db|postgres|sqlserver|mssql|mysql|[\w.-]*\\\w+|DESKTOP-\w+|LAPTOP-\w+)\s*([,:;]|$)/i.test(v);
  return [...held].filter(([, v]) => here(v)).map(([k, v]) => [`ConnectionStrings__${k}`, v]);
}
