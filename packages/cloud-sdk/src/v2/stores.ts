import { ASIDE, CLIENT, configuredOf, decoupledOf, DOTENVS, exampleOf, laravelOf, needsOf, pairs, READ, redisOf, schemaOf, URL_OF, withoutNotes } from "./needs.js";

type Read = (file: string) => string;
type Kind = "mongo" | "redis" | "mysql" | "mariadb" | "postgres" | "sqlserver";
/** What code says in one place: `v` what it holds, where it can be read, and `names`, the settings it is read from. `whole`: it is one setting, and no text around it.
 * `away`: its owner gives one of those at the command. */
type Word = { v?: string; names: string[]; whole?: true; away?: true };
const FIELDS = ["host", "port", "user", "password", "db"] as const;
type Field = (typeof FIELDS)[number];
type Form = "url" | "jdbc" | "net";
/** One connection as code or settings write it. `link`: the setting that holds all of it as one address. */
type Said = { kind?: Kind | undefined; form?: Form; link?: Word } & Partial<Record<Field, Word>>;
/** A store on the author's own computer that a program connects to; `env`: the settings that say so, each with what it is to hold. */
export type Connection = Record<Field, string> & { kind: Kind; env: Record<string, string> };

/** The machine a program runs on, as its author's computer calls it; .NET's own templates have more names for it. */
const HERE = /^(localhost|127\.0\.0\.1|\[?::1\]?|0\.0\.0\.0)$/;
const NET_HERE = /^(localhost|127\.0\.0\.1|\.|\(local\)|\(localdb\).*|host\.docker\.internal|db|postgres|redis|sqlserver|mssql|mysql|[\w.-]*\\\w+|DESKTOP-\w+|LAPTOP-\w+)$/i;
const PORTS: Record<Kind, string> = { mongo: "27017", redis: "6379", mysql: "3306", mariadb: "3306", postgres: "5432", sqlserver: "1433" };
/** Each kind's clients: by their packages' names in any language's list, and by what code names where it has no list. */
const DRIVERS: [Kind, RegExp, RegExp][] = [
  ["mongo", /["'\s:>](mongoose|mongodb|@payloadcms\/db-mongodb|(?:flask-)?pymongo|motor|mongoengine|beanie|mongoid|mongo|spring-boot-starter-data-mongodb|MongoDB\.Driver)["'\s\[=~<>@,]|go\.mongodb\.org\/mongo-driver/i, /\b(mongoose|mongodb|pymongo)["'`)\s.]/],
  ["redis", /["'\s:>](redis|ioredis|bullmq|bull|aioredis|celery|rq|arq|dramatiq|sidekiq|spring-boot-starter-data-redis|jedis|redisson(?:-spring-boot-starter)?|StackExchange\.Redis|predis\/predis)["'\s\[=~<>@,]|\/go-redis\//i, /\b(import|from|require\(["'`]|require)\s*["']?(redis|ioredis|bullmq?)\b/],
  ["mysql", /["'\s:>](mysql2?|pymysql|mysqlclient|(?:flask-)?mysqldb|flask-mysql|aiomysql|asyncmy|mysql-connector(?:-(?:python|java|j))?|mariadb|MySql\.Data|MySqlConnector|Pomelo\.EntityFrameworkCore\.MySql)["'\s\[=~<>@,]|go-sql-driver\/mysql|gorm\.io\/driver\/mysql/i, /\b(import|from|require\(["'`]|require)\s*["']?(mysql2?|pymysql|MySQLdb|mariadb)\b|\bmysqli\b|["']mysql:|provider\s*=\s*"mysql"/],
  ["postgres", new RegExp(`${CLIENT.source}|["'\\s:>](pg-hstore|psycopg\\[|postgresql|Npgsql[\\w.]*)["'\\s\\[=~<>@,]|gorm\\.io/driver/postgres`), /\b(import|from|require\(["'`]|require)\s*["']?(pg|postgres|psycopg2?|asyncpg)\b|\bpg_connect\(|["']pgsql:|provider\s*=\s*"postgres/],
  ["sqlserver", /SqlServer|SqlClient|["'](mssql|tedious)["']/, /require\(["'`]mssql/],
];
const CALLED: [Kind | "none", RegExp][] = [["none", /sqlite/i], ["mongo", /mongo/i], ["redis", /redis/i], ["mysql", /mysql|mariadb/i], ["postgres", /postgres|psycopg|pgsql|npgsql|\bpgx?\b/i], ["sqlserver", /mssql|sqlserver/i]];
const calledIn = (v = "") => CALLED.find(([, r]) => r.test(v))?.[0];
/** A field, called alone or after its database's name: `DB_USER`, `username`, `MYSQL_DB`, `dbName`. */
const FIELD = /^(mysql|mariadb|db|database|pg|postgres(?:ql)?|redis|mongo(?:db)?|sql)?_?(?:(host(?:_?name)?|server(?:_?name)?|addr(?:ess)?)|(port)|(user(?:_?name)?|uid|login)|(pass(?:word|wd|phrase)?|pwd)|(database(?:_?name)?|db(?:_?name)?|name))$/i;
const fieldOf = (key: string): { of: string; field: Field } | undefined => {
  const m = FIELD.exec(key.replace(/([a-z])([A-Z])/g, "$1_$2").replace(/[-.\s]/g, "_"));
  return m ? { of: (m[1] ?? "").toLowerCase(), field: FIELDS[[2, 3, 4, 5, 6].findIndex((i) => m[i])]! } : undefined;
};
const TYPED = /^(?:db_?|database_?)?(dialect|type|client|driver|adapter|engine|provider)$/i, LINKED = /^(connection_?string|ur[li]|dsn|jdbc_?url)$/i;
const isLink = (k: string) => /(^|_)(UR[LI]|DSN|CONN(ECTION)?(_STR(ING)?)?)$/.test(k) || /^(CELERY_)?RESULT_BACKEND$/.test(k);

/** `text` apart at each of `at` that is its own: in none of its texts or brackets. */
function apart(text: string, at: RegExp): string[] {
  const out = [""];
  for (let i = 0, deep = 0, quote = ""; i < text.length; i++) {
    const c = text[i]!;
    if (c === "\\" && quote) { out[out.length - 1] += c + (text[++i] ?? ""); continue; }
    if (quote) quote = c === quote ? "" : quote;
    else if (/["'`]/.test(c)) quote = c;
    else if (/[([{]/.test(c)) deep++;
    else if (/[)\]}]/.test(c) && deep-- <= 0) break;
    else if (!deep && at.test(c)) { out.push(""); continue; }
    out[out.length - 1] += c;
  }
  return out.map((x) => x.trim());
}

/** A bracket of code: what is written before it, what it holds, apart at its own commas, and the bracket around it. */
type Group = { before: string; items: string[]; round?: Group | undefined };
function groupsOf(code: string): Group[] {
  const all: Group[] = [], open: { its: Group; from: number }[] = [];
  const item = (to: number) => { const top = open[open.length - 1], said = top && code.slice(top.from, to).trim(); if (said) top.its.items.push(said); if (top) top.from = to + 1; };
  for (let i = 0; i < code.length; i++) {
    const c = code[i]!;
    if (c === '"' || c === "'" || c === "`") {
      const by = code.startsWith(c.repeat(3), i) ? c.repeat(3) : c;
      for (i += by.length; i < code.length && !code.startsWith(by, i) && (by.length > 1 || c === "`" || code[i] !== "\n"); i++) if (code[i] === "\\") i++;
      i += by.length - 1;
    } else if (c === "(" || c === "{" || c === "[") {
      let from = i;
      while (from > Math.max(0, i - 120) && !";{}(,\n".includes(code[from - 1]!)) from--;
      const its: Group = { before: code.slice(from, i), items: [], round: open[open.length - 1]?.its };
      all.push(its), open.push({ its, from: i + 1 });
    } else if (c === ")" || c === "}" || c === "]") item(i), open.pop();
    else if (c === "," || c === ";") item(i);
  }
  return all;
}
/** Code with what its author wrote for people taken out, wherever on a line it stands: after `#` in Python and Ruby, after either in PHP, after `//` in others. */
const NOTES = { hash: /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(?<![\w$&])#(?!\{).*/g, php: /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(?<![\w$&])#(?!\{).*|(?<![:\w])\/\/.*|\/\*[^]*?\*\//g, slash: /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(?<![:\w])\/\/.*|\/\*[^]*?\*\//g };
const bare = (f: string, code: string) => code.replace(NOTES[/\.(py|rb|ru)$/.test(f) ? "hash" : f.endsWith(".php") ? "php" : "slash"], (_, kept?: string) => kept ?? "");
/** `host: "x"`, `'host' => "x"`, `host="x"` or `host` as a name and what it is given. */
const givenOf = (item: string): [key: string, value: string] | undefined => {
  const m = /^[:$]?(["']?)([A-Za-z_][\w.-]*)\1\s*(?:=>|:(?!:)|=(?!=))\s*([^]+)$/.exec(item)?.slice(1) ?? /^\$?([A-Za-z_]\w*)$/.exec(item);
  return m ? [m[1]!, m[2] ?? item] : undefined;
};

/** The names of a YAML file or a list of properties, each by its full path, what `<<: *of` brings in its place. */
function pathsOf(text: string, yaml: boolean): [path: string, value: string][] {
  if (!yaml) return [...text.matchAll(/^[ \t]*([\w.-]+)[ \t]*[=:][ \t]*(.*)$/gm)].map(([, k, v]) => [k!, v!.trim()]);
  const out: [string, string][] = [], at: { deep: number; path: string }[] = [], marks = new Map<string, string>();
  for (const line of text.split("\n")) {
    const [, pad, key, said = ""] = /^([ \t]*)["']?([\w<-]+)["']?[ \t]*:(?:[ \t]+(.*?))?[ \t]*$/.exec(line.replace(/\s+#.*$/, "")) ?? [];
    if (!key) continue;
    while (at.length && at[at.length - 1]!.deep >= pad!.length) at.pop();
    const above = at[at.length - 1]?.path, path = above ? `${above}.${key}` : key, mark = /^&(\w+)$/.exec(said)?.[1], from = key === "<<" ? marks.get(/^\*(\w+)$/.exec(said)?.[1] ?? "") : undefined;
    if (mark) marks.set(mark, path);
    if (from) for (const [k, v] of [...out]) if (k.startsWith(`${from}.`)) out.push([`${above ? `${above}.` : ""}${k.slice(from.length + 1)}`, v]);
    if (said && !mark && key !== "<<") out.push([path, said]);
    at.push({ deep: pad!.length, path });
  }
  return [...new Map(out)];
}

const NOTHING: Word = { names: [] };
const joined = (words: Word[]): Word => ({ ...(words.every((w) => w.v !== undefined) && { v: words.map((w) => w.v).join("") }), names: words.flatMap((w) => w.names), ...(words.some((w) => w.away) && { away: true as const }) });

/** What a program's words say, read as its own language does: a text, one joined of others or with names in it, a name that is given one, a setting and what
 * it falls to. `code`: all of the program's, for a name that another file gives. */
/** What a file of settings in YAML, JSON or INI holds at a path of keys, as the program asks it: `db.host`, with what names the whole file before it or not. Its visitors' file goes first,
 * its author's last. */
function filedIn(files: string[], read: Read) {
  let all: Map<string, string> | undefined;
  const flat = (x: unknown, at: string): [string, string][] => (x && typeof x === "object" ? Object.entries(x).flatMap(([k, v]) => flat(v, at ? `${at}.${k}` : k)) : [[at, String(x ?? "")]]);
  const pairsIn = (f: string): [string, string][] => {
    const text = read(f);
    if (text.length > 100_000) return [];
    if (f.endsWith("json")) try { return flat(JSON.parse(text), ""); } catch { return []; }
    let section = "";
    return /ya?ml$/.test(f) ? pathsOf(text, true) : text.split("\n").flatMap((l): [string, string][] => { const [, head, k, v] = /^\s*(?:\[([\w.-]+)\]|([\w.-]+)\s*[=:]\s*(.*?))\s*$/.exec(l) ?? []; if (head) section = head; return k ? [[`${section}.${k}`, v!]] : []; });
  };
  const turn = (f: string) => (/prod/i.test(f) ? 2 : /dev|local/i.test(f) ? 0 : 1);
  return (path: string): string | undefined => {
    all ??= new Map(files.filter((f) => /(^|\/)(config|conf|settings|application|app|default|prod|production|dev|development|local|database|db)([.-][\w.-]+)?\.(ya?ml|json|ini|toml|cfg)$/i.test(f) && !ASIDE.test(f) && !/(^|\/)(vendor|node_modules)\//.test(f)).sort((a, b) => turn(a) - turn(b)).flatMap(pairsIn).map(([k, v]) => [k.toLowerCase(), v.replace(/^(["'])(.*)\1$/, "$2")]));
    for (let at = path.toLowerCase(); at; at = at.includes(".") ? at.slice(at.indexOf(".") + 1) : "") if (all.has(at)) return all.get(at);
    return undefined;
  };
}

function reader(own: Map<string, string>, example: Map<string, string>, given: string[], code: string, filed: (path: string) => string | undefined) {
  const known = new Map<string, Map<string, Word>>();
  /** What the setting `k` holds: by the command, by the project's own .env, by its example where that says this machine, else `or`. */
  const setting = (k: string, or?: Word): Word => {
    if (given.includes(k)) return { names: [k], whole: true, away: true };
    const said = example.get(k), far = said && (isLink(k) ? !HERE.test(addressOf({ v: said, names: [] })?.host?.v ?? "") : fieldOf(k)?.field === "host" && !HERE.test(said)), v = own.get(k) || (far ? undefined : said || undefined) || or?.v;
    return { ...(v !== undefined && { v }), names: [k, ...(own.get(k) ? [] : or?.names ?? [])], whole: true, ...(or?.away && !own.get(k) && { away: true as const }) };
  };
  const filled = (text: string, page: string, marks: RegExp, deep: number): Word => {
    const words: Word[] = [];
    let from = 0;
    for (const m of text.matchAll(marks)) words.push({ v: text.slice(from, m.index), names: [] }, word(m.slice(1).find((x) => x !== undefined)!, page, deep - 1)), from = m.index + m[0].length;
    return words.length ? joined([...words, { v: text.slice(from), names: [] }]) : { v: text, names: [] };
  };
  const word = (said: string, page: string, deep = 9): Word => {
    const x = said.trim().replace(/^\(([^()]*)\)$/, "$1").replace(/\s+as\s+\w+$|!$/, "").trim();
    if (!deep || !x) return NOTHING;
    if (/^(null|None|nil|undefined|false)$/.test(x)) return { v: "", names: [] };
    if (/^(true|True|string|number|boolean|unknown|any)$/.test(x)) return NOTHING;
    if (/^\d+$/.test(x)) return { v: x, names: [] };
    const [is, before = "", single, double, tick] = /^([a-zA-Z]{0,2})(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`]*)`)$/s.exec(x) ?? [];
    if (is) {
      const text = (single ?? double ?? tick)!.replace(/\\(["'\\$])/g, "$1");
      return tick !== undefined ? filled(text, page, /\$\{([^{}]*)\}/g, deep) : /f/i.test(before) ? filled(text, page, /\{([^{}:!]*)(?:[:!][^{}]*)?\}/g, deep) : double !== undefined ? filled(text, page, /\{(\$[^{}]+)\}|(\$[A-Za-z_]\w*(?:->\w+)?)|#\{([^{}]*)\}/g, deep) : { v: text, names: [] };
    }
    const [, path, under] = /^[\w.$>-]*\b(?:get\w*|Get\w*|config)\(\s*["']([\w.-]+)["'](?:\s*,\s*["']([\w.-]+)["'])?/.exec(x) ?? [], held = path && (under ? filed(`${path}.${under}`) : undefined) || (path && /[a-z]/.test(path) ? filed(path) : undefined);
    if (held) return written(held);
    const constant = /^constant\(\s*["'](\w+)["']\s*\)$/.exec(x)?.[1];
    if (constant) return word(constant, page, deep - 1);
    const env = new RegExp(READ.source).exec(x), k = env && /^[\w.(!]*$/.test(x.slice(0, env.index)) ? env[1] : /^(?:[\w.]*\bconfig|env|\w+\.(?:Env|GetString|get))\(\s*["']([A-Z]\w*)["']/.exec(x)?.[1];
    if (k) {
      const or = /^["'`]?\s*(?:,\s*(?:default\s*=\s*)?(?!\w+\s*=)([^]+)\)|[\])]*\s*(?:as\s+string\s*)?\)?\s*(?:\|\||\?\?|\?:|\bor\b)\s*([^]+)|\)?\s*\{\s*([^]+?)\s*\})$/.exec(x.slice(x.indexOf(k) + k.length));
      return setting(k, or ? word(apart((or[1] ?? or[2] ?? or[3])!, /,/)[0]!, page, deep - 1) : undefined);
    }
    const inner = /^(?:[\w.]*\b(?:quote(?:_plus)?|encodeURIComponent|String|Number|parseInt|int|str|trim)\(([^]*)\)|\+(\S[^]*))$/.exec(x);
    if (inner) return word(apart((inner[1] ?? inner[2])!, /,/)[0]!, page, deep - 1);
    const parts = apart(x, /\+/).flatMap((p) => (/["']\s*\.|\.\s*["']/.test(p) ? apart(p, /\./) : [p]));
    if (parts.length > 1) return joined(parts.map((p) => word(p, page, deep - 1)));
    const name = /^(?:[\w$]+(?:\.|->|::\$?))*\$?([A-Za-z_]\w*)$/.exec(x)?.[1];
    const keyed = x.replace(/\[\s*["']([\w-]+)["']\s*\]/g, ".$1"), kept = /^[\w$]+(\.[\w-]+)+$/.test(keyed) ? filed(keyed.slice(keyed.indexOf(".") + 1)) : undefined;
    if (kept !== undefined) return written(kept);
    if (!name) return NOTHING;
    const its = known.get(page) ?? new Map<string, Word>(), was = its.get(name);
    if (was) return was;
    known.set(page, its), its.set(name, NOTHING);
    const sets = new RegExp(`(?<![\\w-])${name}["']?\\]?(?:\\s*:\\s*(?:string|str|String|&(?:'static )?str|int|number)|\\s+string)?\\s*(?::=|=>|=(?![=>])|:(?![:=]))\\s*([^\\n;]+)|\\bdefine\\(\\s*["']${name}["']\\s*,\\s*([^\\n]*)`, "g");
    let found = NOTHING;
    for (const from of [page, code]) for (const m of found.v === undefined ? from.matchAll(sets) : []) {
      const to = apart((m[1] ?? m[2])!, /,/)[0]!, v = to === name || to === x ? NOTHING : word(to, page, deep - 1);
      if (v.v !== undefined || v.away) { found = v; break; }
      if (v.names.length && !found.names.length) found = v;
    }
    return its.set(name, found), found;
  };
  /** As Spring's settings and Rails's templates say it: `${NAME:else}`, `<%= ENV["NAME"] %>`, or as it stands. */
  const written = (text: string): Word => {
    const words: Word[] = [], t = text.replace(/^(["'])(.*)\1$/, "$2");
    let from = 0;
    for (const m of t.matchAll(/\$\{([\w.-]+)(?::([^{}]*))?\}|<%=\s*(.*?)\s*%>/g)) words.push({ v: t.slice(from, m.index), names: [] }, m[3] ? word(m[3], "") : setting(m[1]!, m[2] === undefined ? undefined : { v: m[2], names: [] })), from = m.index + m[0].length;
    const last = { v: t.slice(from), names: [] };
    return words.length === 2 && !words[0]!.v && !last.v ? words[1]! : words.length ? joined([...words, last]) : last;
  };
  return { word, written, setting };
}

/** One address in any of its forms: a link with a scheme, JDBC's, Go's for MySQL, PDO's, .NET's, or libpq's words. */
function addressOf(w: Word): Said | undefined {
  const v = w.v?.trim() ?? "";
  const said = (kind: Kind | undefined, form: Form, its: Partial<Record<Field, string | undefined>>): Said => ({ kind, form, ...(w.whole && { link: w }), ...Object.fromEntries(Object.entries(its).filter(([k, x]) => x !== undefined && (x !== "" || k === "password")).map(([k, x]) => [k, { v: x, names: [], ...(w.away && { away: true as const }) }])) });
  const plain = (x?: string) => { try { return x && decodeURIComponent(x); } catch { return x; } };
  const url = /^(jdbc:)?(mongodb(?:\+srv)?|rediss?|mysql2?|mariadb|postgres(?:ql)?|sqlserver|mssql)(?:\+\w+)?:\/\/(?:([^:@/]*)(?::([^/]*))?@)?([^:/?;,]*)(?::(\d*))?(?:,[^/]*)?(?:\/([^?;]*))?(?:[?;](.*))?$/.exec(v);
  if (url) {
    const [, jdbc, scheme, user, password, host, port, db, more = ""] = url, asks = new URLSearchParams(more.replaceAll(";", "&")), kind = calledIn(scheme) as Kind;
    return said(kind, jdbc ? "jdbc" : "url", { host: host || asks.get("host") || "localhost", port, user: plain(user) || asks.get("user") || undefined, password: plain(password) ?? asks.get("password") ?? undefined, ...(kind !== "redis" && { db: db || (asks.get("databaseName") ?? undefined) }) });
  }
  const go = /^([^:@/\s]*)(?::(.*))?@(?:tcp|unix)?\(([^:)]*)(?::(\d+))?\)\/([\w-]*)/.exec(v);
  if (go) return said("mysql", "url", { user: go[1], password: go[2] ?? "", host: go[3]!.startsWith("/") ? "localhost" : go[3], port: go[4], db: go[5] });
  const pdo = /^(mysql|pgsql):(.*)$/s.exec(v), words = new Map([...(pdo?.[2] ?? v).matchAll(v.includes(";") || pdo?.[1] === "mysql" ? /(?:^|;)\s*([\w ]+?)\s*=\s*([^;]*)/g : /(?:^|\s)(\w+)\s*=\s*('[^']*'|(?!\w+\s*=)\S*)/g)].map(([, k, x]) => [k!.toLowerCase().replace(/[\s_]/g, ""), x!.replace(/^'|'$/g, "").trim()]));
  const get = (...ks: string[]) => ks.map((k) => words.get(k)).find((x) => x !== undefined), at = get("host", "server", "datasource", "addr", "address")?.replace(/^tcp:/, ""), [host, port] = !at || /[\\(]/.test(at) ? [at] : at.split(/[,:]/);
  const its = { host, port: get("port") ?? port, user: get("user", "userid", "uid", "username"), password: get("password", "pwd"), db: get("dbname", "database", "initialcatalog") };
  if (pdo) return said(calledIn(pdo[1]) as Kind, "url", { ...its, host: host || "localhost" });
  if (v.includes(";")) return host && !/\.(db|sqlite3?)$/i.test(host) ? said(undefined, "net", its) : undefined;
  return words.has("dbname") || (words.has("host") && words.has("user")) ? said("postgres", "url", { ...its, host: !host || host.startsWith("/") ? "localhost" : host }) : undefined;
}

/** What connects by what it is given in turn: its kind, the fields in turn, and whether it goes to this machine where it is given no host. */
const CALLS: [RegExp, Kind | undefined, (Field | "link" | "-")[], boolean][] = [
  [/\bmysqli_connect$|\bnew\s+\\?mysqli$/, "mysql", ["host", "user", "password", "db", "port"], false],
  [/\bmysqli_real_connect$/, "mysql", ["-", "host", "user", "password", "db", "port"], false],
  [/\b(MySQLdb|pymysql|mysql\.connector|mariadb)\.connect$|\bMysql2::Client\.new$/, "mysql", ["host", "user", "password", "db", "port"], true],
  [/\bnew\s+\\?PDO$|\bDriverManager\.getConnection$/, undefined, ["link", "user", "password"], false],
  [/(^|\s)Sequelize$/, undefined, ["db", "user", "password"], true],
  [/\b(MongoClient|AsyncIOMotorClient|AsyncMongoClient)$/, "mongo", ["host", "port"], true],
  [/(^|[\s.=])(Strict)?Redis$(?<!new\s+Redis)|\bRedis\.new$|\bnew\s+Jedis$/, "redis", ["host", "port"], true],
  [/\bnew\s+(IO)?Redis$|\bredis["')]*\.createClient$/i, "redis", ["port", "host"], true],
  [/\b(psycopg2?|asyncpg|PG)\.connect$|\bPG::Connection\.new$|\bpg_connect$/, "postgres", ["link"], true],
];

/** Every store on its author's own computer that the program of `files` connects to, one of each kind: in its code by an address, by words, in turn or by nothing; in the
 * files of its settings; or by the names of settings alone. None of a kind that a setting of its own, or `given` at the command, says is elsewhere. */
export function connectionsOf(files: string[], read: Read, given: string[] = []): Connection[] {
  const some = (r: RegExp) => files.filter((f) => r.test(f) && !ASIDE.test(f)), packages = `\n${some(/^([\w-]+\/)?(package\.json|requirements[\w./-]*\.txt|pyproject\.toml|Pipfile|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?|Gemfile)$|\.(cs|fs|vb)proj$|(^|\/)Directory\.Packages\.props$/).map(read).join("\n")}\n`;
  const own = new Map(pairs(files.filter((f) => DOTENVS.includes(f)).map(read).join("\n")).filter(([, v]) => v)), example = new Map(pairs(files.filter((f) => !f.includes("/") && exampleOf(f)).map(read).join("\n")));
  const laravel = files.includes("artisan") || /laravel/.test(packages), pages = laravel ? [] : some(/(?<!\.(test|spec))\.([cm]?[jt]sx?|py|go|rs|prisma|java|kt|rb|php|cs|fs|vb)$|(^|\/)(config\/config\.json|config\.ru)$/).filter((f) => !/(^|\/)(vendor|node_modules)\//.test(f)).map((f) => ({ f, page: bare(f, withoutNotes(f, read)) }));
  if (files.includes("wp-config.php") && !laravel) pages.push({ f: "wp.php", page: "<?php mysqli_connect(DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)" });
  const code = pages.map(({ page }) => page).join("\n"), { word, written, setting } = reader(own, example, given, code, filedIn(files, read));
  const drivers = DRIVERS.filter(([, r, called]) => r.test(packages) || called.test(code)).map(([kind]) => kind), sqls = drivers.filter((k) => !/mongo|redis/.test(k)), only = sqls.length === 1 ? sqls[0] : undefined, main = sqls.length ? only : drivers.find((k) => k === "mongo");
  if (!drivers.length && !laravel && !files.some((f) => f.endsWith("appsettings.json")) && !/mongo|redis|mysql|maria|postgres|sqlserver|mssql|jdbc|sequelize|psycopg|\bpg\b|pg_connect|\bPDO\b/i.test(packages + code)) return [];
  const found: (Said & { at: number })[] = [];
  /** `at`: which goes first of those that say where. */
  const keep = (said: Said | undefined, at = 1) => { if (said) found.push({ ...said, at }); };
  /** A connection by its words; `how` is what stands around them, which says of which kind they are. */
  const wordsOf = (words: [key: string, value: Word][], how: string): Said | undefined => {
    const link = words.map(([k, v]) => (LINKED.test(k) ? addressOf(v) ?? (v.whole ? { link: v, host: { names: v.names, ...(v.away && { away: true as const }) } } : undefined) : undefined)).find(Boolean), said: Said = { ...link }, of: string[] = [];
    for (const [k, v] of words) {
      const its = fieldOf(k);
      if (!its || said[its.field] || (/^name$/i.test(k) && words.some(([o]) => /^(db|database)(_?name)?$/i.test(o))) || (its.field === "db" && /^\d+$/.test(v.v ?? ""))) continue;
      const [, host, port] = its.field === "host" ? /^([^:/]*):(\d+)$/.exec(v.v ?? "") ?? [] : [];
      said[its.field] = host === undefined ? v : { ...v, v: host || "localhost" };
      if (port) said.port = { v: port, names: [] };
      of.push(its.of);
    }
    const typed = words.find(([k]) => TYPED.test(k))?.[1].v, by = calledIn(typed) ?? said.kind ?? calledIn(of.join(" ")) ?? calledIn(how.replace(/([a-z])([A-Z])/g, "$1 $2")) ?? (said.db && (said.user || of.some(Boolean)) ? main : undefined);
    return by && by !== "none" ? { ...said, kind: by } : undefined;
  };
  const NAMED = (x: string) => { const m = givenOf(x); return m && (fieldOf(m[0]) || TYPED.test(m[0]) || LINKED.test(m[0])) ? m : undefined; };

  for (const { f, page: as } of pages) {
    const page = f.endsWith(".php") ? as.replace(/\$this->/g, "$").replace(/\b(self|static)::\$?/g, "") : f.endsWith(".rb") ? as.replace(/\b(\w+(?:::\w+)*\.(?:new|connect))(?:[ \t]*$|[ \t]+([:\w][^\n]*))/gm, "$1($2)") : as, php = (s: Said | undefined, at?: number) => keep(s?.kind === "mysql" && f.endsWith(".php") ? { ...s, kind: "mariadb" } : s, at);
    if (!/localhost|127\.0\.0\.1|::1|host|connect|client|redis|sequelize|server\s*=|database/i.test(page)) continue;
    const groups = groupsOf(page), wordsIn = (g: Group) => g.items.flatMap((x) => { const m = NAMED(x); return m ? [[m[0], word(m[1], page)] as [string, Word]] : []; });
    for (const g of groups) {
      if (/\bRedis$/.test(g.before.trimEnd() || g.round?.before.trimEnd() || "") && g.items.some((x) => /(^|[{,\s])["']?token["']?\s*:/.test(x))) continue;
      const before = g.before.trimEnd(), call = CALLS.find(([r]) => r.test(before)), keys = call ? [] : g.items.flatMap((x) => NAMED(x)?.[0] ?? []);
      if (!call && !keys.some((k) => fieldOf(k)?.field === "host" || LINKED.test(k) || /^(engine|adapter)$/i.test(k))) continue;
      const words = wordsIn(g), how = `${before} ${g.round ? `${g.round.before} ${g.round.items.filter((x) => TYPED.test(givenOf(x)?.[0] ?? "")).map((x) => givenOf(x)![1]).join(" ")}` : ""}`;
      if (call) {
        const [, kind, fields, alone] = call, turn = g.items.filter((x) => !/^(\*\*|\{|\[|(:?\w+|(["'])\w+\3)\s*(=(?!=)|:(?!:)|=>))/.test(x)), within = groups.filter((o) => o.round === g && !o.before.trim()), said: Said = {};
        for (const [i, x] of turn.entries()) {
          const field = fields[i], v = word(x, page), link = field === "-" ? undefined : addressOf(v) ?? (v.v === undefined && v.whole && v.names.some(isLink) ? { link: v, host: v } : undefined);
          if (link) Object.assign(said, link);
          else if (field && field !== "-" && field !== "link") said[field] = v;
        }
        const its = wordsOf([...(said.host ? [["host", said.host] as [string, Word]] : []), ...words, ...within.flatMap(wordsIn)], `${how} ${kind ?? ""}`), all = { ...its, ...said, ...(its?.host && !said.link && { host: its.host, ...(its.port && { port: its.port }) }), kind: said.kind ?? kind ?? its?.kind ?? main };
        const unread = (turn.length > 0 && !["db", "-"].includes(fields[0] ?? "") && !all.host) || [...g.items, ...within.flatMap((o) => o.items)].some((x) => /^(\*\*|\.\.\.)|^["']?(url|socket|path|unix_socket|dsn|host|connectionString)["']?\s*([=:]|$)/i.test(x)) && !all.host;
        if (all.kind && !unread && (all.host || alone)) php({ ...all, host: all.host ?? { v: "localhost", names: [] } });
      } else if (words.some(([k]) => fieldOf(k)?.field === "host" || (LINKED.test(k) && /connect|pool|client/i.test(how))) || words.some(([k, v]) => /^(engine|adapter)$/i.test(k) && calledIn(v.v) !== "none")) {
        const said = wordsOf(words, how);
        if (said && (said.host || said.db)) php({ ...said, host: said.host?.v === "" || !said.host ? { v: "localhost", names: [] } : said.host }, /^["']?production\b/.test(before) ? 0 : /^["']?test\b/.test(before) ? 2 : 1);
      }
    }
    for (const m of page.matchAll(/[a-zA-Z]{0,2}(?:(["'`])(?=(?:jdbc:)?(?:mongodb|redis|mysql2?|mariadb|postgres(?:ql)?|sqlserver|mssql)(?:\+\w+)?:\/\/)|(["'`])(?=[^"'`\n]*(?:\b(?:host|user|dbname)=[^"'`\n]*\b(?:host|user|dbname)=|@tcp\(|\b(?:Server|Host|Data Source)\s*=[^"'`\n;]*;)))/gi)) {
      const from = page.slice(m.index), quote = (m[1] ?? m[2])!, first = from.slice(0, from.indexOf(quote, from.indexOf(quote) + 1) + 1), before = page.slice(Math.max(0, m.index - 200), m.index), print = groups.find((g) => /printf$/i.test(g.before) && g.items[0] === first), last = [...before.matchAll(READ)].pop();
      const w = print ? joined(first.slice(1, -1).split(/%[sdv]/).flatMap((v, i) => [...(i ? [word(print.items[i] ?? "", page)] : []), { v, names: [] }])) : word(apart(from.slice(0, 600).split(/;\s*\n/)[0]!, /[,;]/)[0]!, page);
      const falls = last && /^["'`]?\s*[\])]*\s*(?:as\s+string\s*)?\)?\s*(?:,|\|\||\?\?|\?:|or\b|\{)\s*(?:default\s*=\s*)?$/.test(before.slice(last.index + last[0].length)) ? last[1]! : undefined;
      php(addressOf(falls ? setting(falls, w) : w.v === undefined ? word(first, page) : w));
    }
    for (const [, a, b] of page.matchAll(/\bmysqli_select_db\(\s*\$\w+\s*,([^)]+)\)|->select_db\(([^)]+)\)/g)) php({ kind: "mysql", db: word((a ?? b)!, page) }, 4);
    const flat = [...page.matchAll(/^[ \t]*(?:[\w.]*config\[["'](\w+)["']\]|([A-Z][A-Z0-9_]*)|\$(\w+))\s*=\s*([^\n;]+)/gm)].flatMap(([, a, b, c, v]) => (fieldOf((a ?? b ?? c)!)?.of ? [[(a ?? b ?? c)!, word(v!, page)] as [string, Word]] : []));
    if (flat.some(([k]) => fieldOf(k)!.field === "host")) php(wordsOf(flat, ""));
  }

  const names = new Set([...[...code.matchAll(READ)].map(([, k]) => k!), ...decoupledOf(files, read, (k) => own.has(k) || given.includes(k)).names, ...(files.some((f) => f.endsWith(".py")) ? example.keys() : []), ...[...example].filter(([k, v]) => isLink(k) && addressOf({ v, names: [] })).map(([k]) => k)]);
  for (const f of some(/(^|\/)application(-prod(uction)?|-dev)?(\.example)?\.(properties|ya?ml)(\.example)?$|(^|\/)config\/database\.yml$/)) {
    const rails = f.endsWith("database.yml"), by = new Map<string, [string, Word][]>();
    for (const [path, v] of pathsOf(withoutNotes(f, read), /ya?ml/.test(f))) {
      const at = path.lastIndexOf("."), of = path.slice(0, Math.max(at, 0)), key = path.slice(at + 1), said = path.toUpperCase().replace(/[.-]/g, "_");
      by.set(of, [...(by.get(of) ?? []), [key === "uri" || key === "jdbc-url" ? "url" : key, given.includes(said) ? { names: [said], whole: true, away: true } : written(v)]]);
      for (const [, k] of v.matchAll(/\$\{([A-Z][A-Z0-9_]*)/g)) names.add(k!);
    }
    for (const [of, words] of by) if (rails ? /^production(\.primary)?$/.test(of) : /datasource|redis|mongo|database|\bdb\b/i.test(of)) {
      const said = wordsOf(words, rails ? "" : of.replace("datasource", ""));
      if (rails && said?.kind === "mysql") keep({ ...said, host: said.host ?? { v: "localhost", names: [] }, form: "url", link: { names: ["DATABASE_URL"], ...(given.includes("DATABASE_URL") && { away: true as const }) } });
      else if (!rails) keep(said);
    }
  }
  for (const f of ["Production.json", "s.json", "Development.json"].flatMap((x) => some(/(^|\/)appsettings(\.(Development|Production))?\.json$/).filter((f) => f.endsWith(x))))
    for (const [, k, v] of (/"ConnectionStrings"\s*:\s*\{([^}]*)\}/.exec(read(f))?.[1] ?? "").matchAll(/"([\w-]+)"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) {
      const link: Word = { v: v!.replaceAll("\\\\", "\\"), names: [`ConnectionStrings__${k}`], whole: true }, cache = /^([\w.]+)(?::(\d+))?(,|$)/.exec(link.v!);
      if (link.v && !given.includes(link.names[0]!) && !found.some((s) => s.link?.names[0] === link.names[0])) keep(cache ? { kind: "redis", form: "net", link, host: { v: cache[1]!, names: [] } } : addressOf(link));
    }
  const unsaid = [...new Set([...code.matchAll(/\bGetConnectionString\(\s*"([\w-]+)"|"ConnectionStrings:([\w-]+)"/g)].map(([, k, x]) => (k ?? x)!))].filter((k) => !given.includes(`ConnectionStrings__${k}`) && !some(/(^|\/)appsettings[\w.]*\.json$/).some((f) => new RegExp(`"${k}"\\s*:\\s*"[^"]`).test(read(f))));
  for (const k of unsaid) {
    const said = calledIn(k), kind = said === "none" ? undefined : said ?? (/cache/i.test(k) ? "redis" : only), link: Word = { names: [`ConnectionStrings__${k}`], whole: true };
    if (kind && drivers.includes(kind)) keep({ kind, form: kind === "mongo" ? "url" : "net", link, host: { names: link.names } }, 3);
  }
  const mode = laravel && files.includes("artisan") ? calledIn(laravelOf(files, read)) : undefined, sets = new Map<Kind, [string, Word][]>();
  for (const k of laravel ? [...(mode === "mysql" ? ["DB_HOST", "DB_PORT", "DB_DATABASE", "DB_USERNAME", "DB_PASSWORD"] : []), ...(redisOf(files, read) ? ["REDIS_HOST", "REDIS_PORT", ...(/^(null)?$/.test(own.get("REDIS_PASSWORD") ?? "") ? [] : ["REDIS_PASSWORD"])] : [])] : names) {
    const said = calledIn(k.replaceAll("_", " ")), kind = (said === "none" ? undefined : said) ?? (/^(CELERY_)?(BROKER_URL|RESULT_BACKEND)$|^CHANNEL_LAYERS?_URL$/.test(k) ? "redis" : /^(DB|DATABASE|SQLALCHEMY_DATABASE)_/.test(k) ? (laravel ? "mysql" : main) : undefined);
    if (!kind || kind === "postgres" || /_REST_/.test(k) || !(laravel || drivers.includes(kind))) continue;
    const w = setting(k, laravel && k === "REDIS_HOST" ? { v: "127.0.0.1", names: [] } : undefined);
    if (isLink(k)) keep({ ...(addressOf(w) ?? { link: w, form: "url", host: { ...w, ...(w.v && { away: true as const }) } }), kind }, 3);
    else if (fieldOf(k)) sets.set(kind, [...(sets.get(kind) ?? []), [k, w]]);
  }
  for (const [kind, words] of sets) keep({ ...wordsOf(words, kind), kind }, 3);

  const net = (["postgres", "mysql", "sqlserver"] as const).find((k) => drivers.includes(k)), queues = /["'\s:>](bullmq|bull|celery|rq|arq|dramatiq)["'\s\[=~<>@,]/.test(packages) && !/amqps?:\/\//.test(code);
  const maria = found.some((s) => s.kind === "mariadb"), kindOf = (s: Said) => { const kind = s.kind ?? (s.form === "net" ? net : only); return kind === "mysql" && maria ? "mariadb" : kind; };
  const out: Connection[] = [], isHere = (s: Said) => (s.host?.v === undefined ? undefined : (s.form === "net" ? NET_HERE : HERE).test(s.host.v));
  for (const kind of Object.keys(PORTS) as Kind[]) {
    const all = found.filter((s) => kindOf(s) === kind).sort((a, b) => a.at - b.at), first = all.find(isHere) ?? (kind === "redis" && !queues ? undefined : all.find((s) => isHere(s) === undefined && s.host?.names.length));
    if (!first || all.some((s) => s.host?.away || s.link?.away || (isHere(s) === false && s.form !== "net" && (s.host!.names.length || s.link)))) continue;
    const same = [first, ...all.filter((s) => s !== first && isHere(s) !== false)], said = (x: Field) => same.map((s) => s[x]?.v).find((v) => v !== undefined && (v !== "" || x === "password")), sql = kind !== "mongo" && kind !== "redis", set = first.form === "net" && !!first.link, asked = same.some((s) => s.password?.names.length || (s.link && s.host?.v === undefined));
    const user = set ? (kind === "sqlserver" ? "sa" : kind === "postgres" ? "postgres" : "root") : said("user") || (!sql ? "" : kind === "postgres" ? (asked || said("password") ? "postgres" : "root") : kind === "sqlserver" ? "sa" : "root");
    const password = kind === "sqlserver" && (set || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(said("password") ?? "")) ? "Runtime-1433" : set ? "runtime" : said("password") ?? (sql && asked ? "runtime" : ""), port = /^\d+$/.test(said("port") ?? "") && !set ? said("port")! : PORTS[kind], db = said("db") ?? "";
    out.push({ kind, host: first.host?.v || "127.0.0.1", port, user, password, db, env: Object.fromEntries(same.flatMap((s): [string, string][] => {
      const its = { host: "127.0.0.1", port, user, password, db: s.db?.v || db || (sql ? "" : "app") };
      return [...(s.link ? s.link.names.map((k): [string, string] => [k, s.form === "jdbc" ? "" : linkOf(kind, s, its)]) : []), ...FIELDS.flatMap((x) => (s.link ? [] : (s[x]?.names ?? []).map((k): [string, string] => [k, its[x]])))];
    }).reverse()) });
  }
  return out;
}

/** The address of a store as the setting that holds it is to say it: as its owner wrote it, or in the plainest form of its kind. */
function linkOf(kind: Kind, s: Said, { host, port, user, password, db }: Record<Field, string>): string {
  if (s.form === "net") return kind === "redis" ? `${host}:${port}` : kind === "postgres" ? `Host=${host};Port=${port};Database=${db || "app"};Username=${user};Password=${password}` : kind === "mysql" ? `Server=${host};Port=${port};Database=${db || "app"};Uid=${user};Pwd=${password}` : `Server=${host},${port};Database=${db || "app"};Uid=${user};Pwd=${password};TrustServerCertificate=True`;
  const as = s.link?.v?.replace(/^([^@]*@|[\w+]+:\/\/)(localhost|0\.0\.0\.0|\[::1\])/, `$1${host}`), who = user || password ? `${encodeURIComponent(user)}${password ? `:${encodeURIComponent(password)}` : ""}@` : "";
  if (kind === "mongo") return as && /:\/\/[^/]+\/\w/.test(as) ? as : `mongodb://${who}${host}:${port}/${db}${user ? "?authSource=admin" : ""}`;
  return as ?? (kind === "redis" ? `redis://${who}${host}:${port}` : `${kind === "postgres" ? "postgresql" : "mysql2"}://${who}${host}:${port}/${db || "app"}`);
}

/** How each kind runs: its service, what its owner calls it, and its Compose text for one connection, `first` the project's own tables. A MySQL or a Postgres shares the
 * folder of its socket's file, which is where their C clients look for `localhost`. */
const as = (its: Record<string, string>) => JSON.stringify(its).replaceAll("$", "$$$$");
/** Ready before the program beside it starts, asked each second until it is and hardly ever after. */
/** The ports of databases, which no browser opens. */
export const STORE = (port: number) => [5432, 3306, 6379, 27017].includes(port);

const service = (image: string, its: string, at: string, kept: string[], test: string) => `    image: ${image}\n    restart: unless-stopped\n${its}    ports: ["127.0.0.1:${at}"]\n    volumes: [${kept.join(", ")}]\n    healthcheck: {test: ${JSON.stringify(["CMD-SHELL", test]).replaceAll("$", "$$$$")}, interval: 1h, start_period: 120s, start_interval: 1s}\n`;
/** MySQL 8 takes no password from the clients most projects have in the way they give it: Node.js's `mysql`, Java's without a word in its address, PyMySQL's alone. */
const OLD_WAY = `    command: ${JSON.stringify(["--mysql-native-password=ON", "--authentication-policy=mysql_native_password"])}\n`;
const mysqls = (image: string, name: string, says: string, admin: string, more = "") => (c: Connection, first: string[]) =>
  service(image, `${more}    environment: ${as({ ...(c.password ? { [`${says}_ROOT_PASSWORD`]: c.password } : { [says === "MYSQL" ? "MYSQL_ALLOW_EMPTY_PASSWORD" : "MARIADB_ALLOW_EMPTY_ROOT_PASSWORD"]: "yes" }), [`${says}_DATABASE`]: c.db, ...(c.user === "root" ? {} : { [`${says}_USER`]: c.user, [`${says}_PASSWORD`]: c.password }) })}\n`, `${c.port}:3306`, [`"${name}:/var/lib/mysql"`, `"${name}-socket:/var/run/mysqld"`, ...first], `${admin} ping -h 127.0.0.1 --silent`);
const STORES: Record<Kind, [name: string, label: string, text: (c: Connection, first: string[]) => string]> = {
  mongo: ["mongo", "MongoDB", (c) => service("mongo:8", c.user ? `    environment: {MONGO_INITDB_ROOT_USERNAME: ${JSON.stringify(c.user)}, MONGO_INITDB_ROOT_PASSWORD: ${JSON.stringify(c.password)}}\n` : "", `${c.port}:27017`, ['"mongo:/data/db"'], "mongosh --quiet --eval 1")],
  redis: ["redis", "Redis", (c) => service("redis:8-alpine", `    command: ${JSON.stringify(["redis-server", "--appendonly", "yes", ...(c.password ? ["--requirepass", c.password] : [])])}\n`, `${c.port}:6379`, ['"redis:/data"'], `redis-cli${c.password ? ` -a '${c.password}'` : ""} ping | grep -q PONG`)],
  mysql: ["mysql", "MySQL", mysqls("mysql:8", "mysql", "MYSQL", "mysqladmin", OLD_WAY)],
  mariadb: ["mariadb", "MariaDB", mysqls("mariadb:11", "mariadb", "MARIADB", "mariadb-admin")],
  postgres: ["postgres", "PostgreSQL", (c, first) => service("postgres:17-alpine", `    environment: ${as({ POSTGRES_USER: c.user, ...(c.password ? { POSTGRES_PASSWORD: c.password } : { POSTGRES_HOST_AUTH_METHOD: "trust" }), POSTGRES_DB: c.db })}\n`, `${c.port}:5432`, ['"postgres:/var/lib/postgresql/data"', '"postgres-socket:/var/run/postgresql"', ...first], "pg_isready -h 127.0.0.1")],
  sqlserver: ["sqlserver", "SQL Server (Microsoft's free Express edition, under its licence)", (c) => service("mcr.microsoft.com/mssql/server:2022-latest", `    environment: ${as({ ACCEPT_EULA: "Y", MSSQL_PID: "Express", MSSQL_SA_PASSWORD: c.password, MSSQL_MEMORY_LIMIT_MB: "1536" })}\n`, `${c.port}:1433`, ['"sqlserver:/var/opt/mssql"'],
    `/opt/mssql-tools18/bin/sqlcmd -C -b -S 127.0.0.1 -U sa -P "$MSSQL_SA_PASSWORD" -Q "if db_id('${c.db}') is null create database [${c.db}]"`)],
};

const SQL: Record<string, RegExp> = { postgres: /^(pg|postgres)/i, mysql: /mysql|maria/i, mariadb: /mysql|maria/i, sqlserver: /mssql|sqlserver/i, sqlite: /sqlite/i };

/** The stores that the program of `files` connects to on its author's own computer and that nothing runs for it: the Compose text of each, on its machine's own `localhost`
 * alone, `env` the settings that say where, and `names` those of each. Its Postgres is left to [`needsOf`] where that makes one. Without them such a program ends at
 * ECONNREFUSED 127.0.0.1:27017. */
export function storesFor(files: string[], read: Read, given: string[] = []): { services: Record<string, string>; env: Record<string, string>; names: Record<string, string[]> } | undefined {
  const its = connectionsOf(files, read, given), managed = its.some((c) => SQL[c.kind]) ? needsOf(files, read, given) : undefined, said = Object.values(SQL).some((is) => is.test(managed?.kind ?? "")) ? managed!.kind! : undefined, out = { services: {} as Record<string, string>, env: {}, names: {} as Record<string, string[]> };
  for (const c of its) {
    if (said && SQL[c.kind] && !SQL[c.kind]!.test(said)) continue;
    if (c.kind === "postgres" && (managed!.theirs || Object.keys(managed!.database).length)) continue;
    const [name, label, text] = STORES[c.kind], tables = c.kind === "mongo" || c.kind === "redis" || c.kind === "sqlserver" ? [] : schemaOf(files, read, c.kind === "postgres" ? "postgres" : "mysql", true).run, made = tables.map((f) => /\bCREATE DATABASE\s+(?:IF NOT EXISTS\s+)?`?([\w-]+)/i.exec(read(f))?.[1]).find(Boolean);
    out.services[name] = text({ ...c, db: c.db || made || "app" }, tables.map((f, i) => `"./${f}:/docker-entrypoint-initdb.d/${tables.length > 1 ? `${i + 10}-` : ""}schema.sql:ro"`));
    const env = Object.fromEntries(Object.entries(c.env).map(([k, v]) => [k, v || (/(^|_)(DB|DATABASE|NAME)$/.test(k) ? made || "app" : "")]).filter(([, v]) => v && !/["$\\\n]/.test(v)));
    const laravel = /^(mysql|mariadb)$/.test(c.kind) && !given.includes("DB_CONNECTION") && laravelOf(files, read);
    Object.assign(out.env, laravel && { DB_CONNECTION: laravel }, env), (out.names[label] = Object.keys(env));
  }
  return Object.keys(out.services).length ? out : undefined;
}

/** A database or a mail catcher that a project's own Compose file runs: how a program on its machine reaches it, each word as that file has it, none where it says none. `tag`: its
 * image's version. `open`: that file gives its port to the machine, `port`; `inside` is the one it has for its neighbours. `from`: the setting a word is taken from, if it is one. */
export type Own = { service: string; kind: Kind | "mail" | "memcached"; tag: string; port: string; inside: string; open: boolean; user?: string | undefined; password?: string | undefined; db?: string | undefined; from: Partial<Record<"user" | "password" | "db", string>> };
const OWN: [Own["kind"], RegExp, string][] = [["postgres", /(^|\/)(postgres|postgis|pgvector|timescaledb(-ha)?)$/, "5432"], ["mariadb", /(^|\/)mariadb$/, "3306"], ["mysql", /(^|\/)mysql(-server)?$/, "3306"], ["mongo", /(^|\/)mongo$/, "27017"], ["redis", /(^|\/)(redis|valkey|redis-stack(-server)?)$/, "6379"], ["mail", /(^|\/)(mailpit|mailhog|maildev)$/, "1025"], ["memcached", /(^|\/)memcached$/, "11211"]];
/** Each service of the Compose file `text`, as it stands there. */
function servicesOf(text: string): Map<string, string> {
  const lines = text.replace(/\r/g, "").replace(/^[ \t]*#.*$/gm, "").split("\n").filter((l) => l.trim()), from = lines.findIndex((l) => /^services:\s*$/.test(l)), rest = lines.slice(from + 1), end = rest.findIndex((l) => /^\S/.test(l)), deep = /^ */.exec(rest[0] ?? "")![0];
  if (from < 0 || !deep) return new Map();
  return new Map((end < 0 ? rest : rest.slice(0, end)).join("\n").split(new RegExp(`^${deep}(?=[^\\s-])`, "m")).flatMap((its) => { const name = /^["']?([\w.-]+)["']?:/.exec(its)?.[1]; return name ? [[name, `${its}\n`] as const] : []; }));
}
/** What the Compose files `texts`, a later one over an earlier one, run of those, `${NAME:-else}` said as Docker says it with the settings `env`; none that waits for a profile. */
export function ownOf_(texts: string[], env: Map<string, string>): Own[] {
  const all = new Map<string, string>();
  for (const text of texts) for (const [name, its] of servicesOf(text)) all.set(name, `${all.get(name) ?? ""}${its}`);
  const plain = (v: string): string | undefined => {
    const out = v.trim().replace(/^(["'])(.*)\1(?:\s+#.*)?$/, "$2").replace(/\$\$|\$\{(\w+)(?:(:?[-?])([^{}]*))?\}|\$(\w+)/g, (all, k: string | undefined, how: string | undefined, other: string | undefined, bare: string | undefined) => (all === "$$" ? "$" : env.get((k ?? bare)!) || (how?.includes("-") ? other! : "\n")));
    return out.includes("\n") ? undefined : out;
  };
  return [...all].flatMap(([service, text]): Own[] => {
    const its = text.replace(/^( +)environment:[ \t]*([[{])((?:"[^"]*"|'[^']*'|\$\{[^}]*\}|\$(?!\{)|[^\]}"'$])*)[\]}]/m, (_, pad: string, list: string, held: string) => `${pad}environment:${apart(held, /,/).filter(Boolean).map((x) => `\n${pad}  ${list === "[" ? "- " : ""}${x}`).join("")}`);
    const [, name = "", tag = ""] = /^([^@]*?)(?::([^:/@]*))?(?:@.*)?$/.exec(plain(/^\s+image:\s*(.+)$/m.exec(its)?.[1] ?? "") ?? "") ?? [], is = OWN.find(([, r]) => r.test(name));
    if (!is || /^\s+(profiles|extends):|^\s+<<:|^\s+environment:[ \t]*\*/m.test(its)) return [];
    const says = new Map([...its.matchAll(/^\s+(?:-\s*["']?([A-Z][A-Z0-9_]*)=(.*?)["']?|["']?([A-Z][A-Z0-9_]*)["']?:[ \t]+(.*))$/gm)].map(([, a, x, b, y]) => [(a ?? b)!, plain((x ?? y)!)] as const)), at = is[2];
    const ports = [...[...its.matchAll(/^\s+ports:\s*(\[.*\]|(?:\n\s*(?:-|target|published|protocol|host_ip|mode|name).*)+)/gm)].map(([, said]) => said).join("\n").matchAll(/(?:^|[\s\[,-])["']?((?:[\d.]+:)?(?:\d+|\$\{[^}]*\})):(\d+)(?:\/tcp)?["']?(?=\s|,|\]|$)/g)].map(([, from, to]) => [plain(from!)?.replace(/^.*:/, ""), to]), long = new RegExp(`target:\\s*["']?${at}\\b[^-]*?published:\\s*["']?(\\d+)`).exec(its)?.[1];
    const from = long ?? ports.find(([, to]) => to === at)?.[0], host = /^\s+network_mode:\s*["']?host/m.test(its), open = from !== undefined || host, here = { service, kind: is[0], tag: /\d+(?:\.\d+)*/.exec(tag)?.[0] ?? "", port: from ?? at, inside: at, open, from: {} };
    const names = new Map([...its.matchAll(/^\s+(?:-\s*["']?)?["']?([A-Z][A-Z0-9_]*)["']?(?:=|:[ \t]+)["']?\$(?:(\w+)|\{(\w+)(?::?-[^{}]*)?\})["']?[ \t]*$/gm)].map(([, k, a, b]) => [k!, (a ?? b)!] as const));
    const held = (...ks: string[]) => ks.find((k) => says.has(k)), word = (k: string | undefined, or: string | undefined) => (k && names.has(k) && says.get(k) === undefined ? undefined : says.get(k!) || or), named = (words: Record<"user" | "password" | "db", string | undefined>) => Object.fromEntries(Object.entries(words).flatMap(([f, k]) => (k && names.has(k) ? [[f, names.get(k)!]] : [])));
    if (is[0] === "mail" || is[0] === "memcached") return [here];
    if (is[0] === "redis") { const password = /requirepass["',\s]+([^\s"',\]]+)/.exec(its)?.[1]; return [{ ...here, user: "", password: password === undefined ? "" : plain(password) } as Own]; }
    if ([...says].some(([k, v]) => /_FILE$/.test(k) || (v === undefined && !names.has(k) && /_(USER(NAME)?|PASSWORD|DB|DATABASE)$/.test(k))) || /^\s+(env_file|secrets):/m.test(its)) return [];
    const of = { postgres: ["POSTGRES_USER", "POSTGRES_PASSWORD", "POSTGRES_DB"], mongo: ["MONGO_INITDB_ROOT_USERNAME", "MONGO_INITDB_ROOT_PASSWORD", "MONGO_INITDB_DATABASE"] }[is[0] as string] ?? [held("MYSQL_USER", "MARIADB_USER"), undefined, held("MYSQL_DATABASE", "MARIADB_DATABASE")];
    const [who, , base] = of, user = word(who, is[0] === "postgres" ? "postgres" : is[0] === "mongo" ? "" : "root"), key = of[1] ?? (user === "root" && !(who && names.has(who)) ? held("MYSQL_ROOT_PASSWORD", "MARIADB_ROOT_PASSWORD") : held("MYSQL_PASSWORD", "MARIADB_PASSWORD"));
    const db = word(base, is[0] === "postgres" ? user : is[0] === "mongo" ? "app" : undefined);
    return base || !/^(mysql|mariadb)$/.test(is[0]) ? [{ ...here, user, password: word(key, ""), db, from: named({ user: who, password: key, db: base }) }] : [];
  });
}
/** What code says after a setting's name where it goes on without it: a default, or a choice by whether it is there. */
const ELSE = /^(?:["'`]\s*,\s*[^)\s]|["'`]\s*\)\s*(?:\{|do\b)|["'`]?[ \t]*[)\]]*(?:[ \t]+as[ \t]+string)?[ \t]*\)?(?:\s*(?:\|\||\?(?!\.)|&&|[!=]==?)|[ \t]*(?:or|if)\b))/;
/** The settings `code` reads and ends without: each that it nowhere gives a default, and never asks whether it is there but to end. */
function insistedIn(code: string): string[] {
  const reads = new Set<string>(), falls = new Set<string>();
  for (const m of code.matchAll(READ)) {
    const [k, before] = [m[1]!, code.slice(Math.max(0, m.index - 80), m.index)], held = /(?:^|[\s,;])(\w+)\s*(?::[^=\n;]+)?=\s*(?:os\.)?$/.exec(before)?.[1];
    reads.add(k);
    if (/(?:!|\bnot\s)\s*(?:os\.)?$/.test(before)) continue;
    if (ELSE.test(m[2]!) || /\b(?:if|when|unless)\s*\(?\s*(?:os\.)?$/.test(before) || (held && new RegExp(`\\b(?:if|elif|when)\\s*\\(?\\s*${held}\\b(?!\\s+is\\s+None|\\s*===?\\s*(?:undefined|null))|\\b${held}\\s*(?:\\|\\||&&|\\?(?![.:]))|\\b${held}\\s+or\\b`).test(code))) falls.add(k);
  }
  return [...reads].filter((k) => !falls.has(k));
}
/** The link of a store on the program's own machine, as [`toldOwn`] writes it. */
export const OWN_LINK = /^ {6}(\w+): "\$\{\1:-\w+(?:\+\w+)?:\/\/[^"]*127\.0\.0\.1:\d+[^"]*\}"$/gm;
/** Whether the Compose text `stack` runs a database of tables. */
export const runsTables = (stack: string) => /^\s+image:\s*["']?[^\s#]*(postgres|postgis|pgvector|timescale|mysql|mariadb|percona|mssql|cockroach)/im.test(stack);
/** The text of a program beside the databases of its folder's own Compose files, `stacks`, told where each is: every setting that the program of `files` reads, falls back to
 * nothing for and has in no file, as `${NAME:-address}`, which a setting given at the command still goes before. A database no port of the machine leads to gets one there. */
export function toldOwn(text: string, stacks: string[], files: string[], read: Read, dotenv = ""): string {
  if (files.includes("artisan")) return text;
  const own = ownOf_(stacks, new Map(pairs(dotenv))).filter((o) => (["user", "password", "db"] as const).every((f) => !o.from[f] || o[f] !== undefined)), sql = own.filter((o) => /^(postgres|mysql|mariadb)$/.test(o.kind)), symfony = configuredOf(files, read), packages = files.filter((f) => /^([\w-]+\/)?(requirements[\w./-]*\.txt|pyproject\.toml|Gemfile)$/.test(f)).map(read).join("\n");
  if (!own.length) return text;
  const said = new Set(files.filter((f) => /(^|\/)\.env(\.[\w.-]+)?$/.test(f) && !/\.test(\.local)?$/.test(f) && !(symfony && /\.dev(\.local)?$/.test(f))).flatMap((f) => pairs(read(f)).filter(([, v]) => v).map(([k]) => k)));
  for (const f of files) for (const [, k] of [/(?:^|\/)config\/secrets\/prod\/prod\.([A-Z][A-Z0-9_]*)\.\w+\.php$/.exec(f) ?? []]) if (k) said.add(k);
  const code = files.filter((f) => !ASIDE.test(f) && /(?<!\.(test|spec))\.([cm]?[jt]sx?|py|rb|go|rs|prisma|exs?|[cf]s|java|kt|dart|cr|clj|scala)$/.test(f)).map((f) => withoutNotes(f, read)).join("\n"), insisted = new Set(insistedIn(code)), known = [...code.matchAll(READ)].map(([, k]) => k!);
  const reads = new Set([...insisted, ...(symfony?.names ?? []), ...Object.keys(needsOf(files, read).database).filter((k) => insisted.has(k) || !known.includes(k)), ...decoupledOf(files, read, () => false).insists]);
  const told: [string, string][] = [], opens = new Set<Own>(), lite = /sqlite/i.test(code);
  for (const k of reads) {
    if (said.has(k) || /(^|_)(TEST|SHADOW|REPLICA|READ|READONLY|READER|OLD|LEGACY|SOURCE|TARGET|REMOTE|EXTERNAL)_/.test(k) || new RegExp(`^ {6}${k}: `, "m").test(text)) continue;
    const link = isLink(k) || URL_OF.test(k), part = link ? undefined : fieldOf(k), called = calledIn(k.replaceAll("_", " ").replace(/^PG(?=[A-Z])/, "pg ")), any = link ? URL_OF.test(k) || /(^|_)(DB|DATABASE)_/.test(k) : /^(db|database|sql)$/.test(part?.of ?? "");
    const fits = k === "MAILER_DSN" ? own.filter((o) => o.kind === "mail") : called === "mysql" ? own.filter((o) => /^(mysql|mariadb)$/.test(o.kind)) : called ? own.filter((o) => o.kind === called) : !any ? [] : sql.length ? sql : own.filter((o) => o.kind === "mongo"), its = fits[0];
    if (fits.length !== 1 || !its || (!link && !part) || (lite && sql.includes(its))) continue;
    const at = { host: "127.0.0.1", port: its.port, user: its.user, password: its.password, db: its.db };
    const url = () => {
      const q = encodeURIComponent, who = its.user || its.password ? `${q(its.user ?? "")}${its.password ? `:${q(its.password)}` : ""}@` : "", to = `${who}127.0.0.1:${its.port}`;
      if (its.kind === "mail") return `smtp://${to}`;
      if (its.kind === "redis") return `redis://${to}`;
      if (its.kind === "mongo") return `mongodb://${to}/${its.db}${its.user ? "?authSource=admin" : ""}`;
      const scheme = its.kind === "postgres" ? "postgresql" : /^\s*gem ["']mysql2/m.test(packages) ? "mysql2" : /sqlalchemy/i.test(packages) && /pymysql|aiomysql|asyncmy/i.test(packages) ? `mysql+${/pymysql|aiomysql|asyncmy/i.exec(packages)![0].toLowerCase()}` : "mysql", [major = "", minor = "0", patch = "0"] = its.tag.split(".");
      const version = its.kind === "postgres" ? its.tag || "17" : its.kind === "mysql" ? `${major || "8"}.${minor}.${patch}` : `${major || "11"}.${minor}.${patch}-MariaDB`;
      return `${scheme}://${to}/${q(its.db ?? "")}${symfony ? `?serverVersion=${version}&charset=${its.kind === "postgres" ? "utf8" : "utf8mb4"}` : ""}`;
    };
    if (link && its.password === undefined && its.kind !== "mail") continue;
    const value = link ? url() : at[part!.field];
    if (value === undefined || value === "" || /["\\\n{}]/.test(value)) continue;
    told.push([k, symfony?.resolved.has(k) ? value.replaceAll("%", "%%") : value]), opens.add(its);
  }
  const lines = told.map(([k, v]) => `      ${k}: "\${${k}:-${v.replaceAll("$", "$$$$")}}"\n`).join("");
  const shut = [...opens].filter((o) => !o.open).map((o) => [o.service, `    ports: ["127.0.0.1:${o.port}:${o.port}"]\n`] as const);
  return shut.reduce((t, [name, line]) => (new RegExp(`^  ${name}:[ \\t]*$`, "m").test(t) ? t.replace(new RegExp(`^  ${name}:[ \\t]*\\n`, "m"), (l) => l + line) : `${t}  ${name}:\n${line}`), text.replace(/^    environment:\n/m, (l) => l + lines));
}
