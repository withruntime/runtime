import { authorsOf } from "./authors.js";
import { cloudOf, functionsOf } from "./clouds.js";
import { renderOf } from "./hosts.js";
import { BELIEVES, HTTPS, kept, soft, springs } from "./images.js";
import { languageOf, writtenOf } from "./languages.js";
import { adonisOf, ASIDE, configOf, needsOf, DOTENVS, ownOf, redisOf, runsOf, URL_OF, withoutNotes, exampleOf, pairs } from "./needs.js";
import { COMPOSER, halfVendored, LOCKS, PHP_NOW, phpImage, phpVersionOf } from "./php.js";
import { storesFor, toldOwn } from "./stores.js";
import { type Tables, tablesOf } from "./tables.js";
import type { Front } from "./whole.js";

/** A folder as `up` runs it. `compose`: Docker's Compose (`text` for one that has none, only a Dockerfile). `site`: its
 * files served as they are, or the folder its `build` (its packages, dev ones too, then its own script) writes, `from` where a
 * workspace holds the one that writes it. `beside`: a Compose file that holds only the databases of the program next to it, which
 * runs beside them on the machine's own network, as on its author's computer: `localhost` is each of theirs. `in`: the folder of
 * deployment its Compose file is in, which runs the whole project from there. `stores`: the Compose file `up` itself writes for the databases a
 * program needs and nothing runs, `needs` the names that hold their addresses, by database. `whole`: pages and the program behind them, by folder ([`shownOf`]), it at
 * `port`, `serves` the pages' own server's. `app`:
 * kept running by runtime-app, `web` its start where it names none, `django` its settings' module, `migrate` its own script that brings its database up to date, `tables` what does where none does ([`tablesOf`]), in no database but one `up` made it. A `bare` site is its functions, with the pages of `out` where it has any.
 * `left`: the other programs of its workspace, which do not run with it. `front`: its several programs and pages at one address ([`PAGE`]). `members`: its
 * workspace's one folder of pages and its one program, each built from the workspace's top ([`shownOf`]). */
export type Project = { left?: string[]; members?: { pages: Way; program: Way } } & ({ kind: "compose"; django?: string; text?: string; in?: string; beside?: { text: string; port: number }; stores?: string; needs?: Record<string, string[]>; whole?: { front: string; back: string; port: number; serves?: number; /** What serves the pages beside its author's own Compose file. */ page?: { text: string; port: number } }; worker?: true } | { kind: "site"; build?: string; from?: string; out?: string; functions?: string[]; bare?: true; once?: string; settings?: [example: string, to: string][] } | { kind: "app"; build?: string; web?: string; /** The packages a server in one file with no list of them asks, and what runs it once they are installed. */ adds?: { names: string[]; web: string }; django?: string; migrate?: string; tables?: Tables; filed?: Tables; front?: Front; worker?: true; /** An MCP server over its own input and output, served at `/mcp` ([`BRIDGED`]). */ spoken?: true; once?: string; settings?: [example: string, to: string][] });

/** A site in `$d` whose page asks its own files under a folder it does not have (built for GitHub Pages', at `/its-name/`) put at that folder
 * too, its front sending there: its own router knows no other address. The first script or style of its own that the page names decides.
 * Without
 * it such a page comes and its scripts do not. */
export const ELSEWHERE = `x=; while IFS= read -r u; do u=\${u#*/}; [ ! -f "$d/$u" ] || break; r=$u; while [ -z "$x" ] && [ "$r" != "\${r#*/}" ]; do r=\${r#*/}; [ ! -f "$d/$r" ] || x=\${u%"/$r"}; done; [ -z "$x" ] || break; done < <(grep -oE "(src|href)=[\\"']?/[^/\\"'<> ?#][^\\"'<> ?#]*\\.(m?js|css)\\b" "$d/index.html")
if [ -n "$x" ]; then t=$(mktemp -d); mkdir -p "$t/$x"; cp -a "$d/." "$t/$x/"; cp -al "$t/$x/." "$t/"; rm "$t/index.html"; echo "<!doctype html><script>location.replace('/$x/' + location.search + location.hash)</script><meta http-equiv=\\"refresh\\" content=\\"1; url=/$x/\\">" > "$t/index.html"; d=$t; fi`;

/** Where builds write a site, looked for in this order once one has run. */
export const BUILT = ["dist", "build", "out", "build/client", ".output/public", "public", "_site", "dist/*/browser", "dist/*", ".vitepress/dist", "*/.vitepress/dist", "*/.vuepress/dist", ".cloudflare/output/v1/workers/default/assets"];

/** A `start` that is a framework's server for its author's own computer, or a build's watcher: no start of a service. */
const DEV = /^(npx |bunx )?(vite(?! preview)|(react-scripts|craco|react-app-rewired) start|vue-cli-service serve|ng serve|(astro|next|nuxt|nuxi|gatsby|docusaurus|remix|react-router) (dev|develop|start$)|(vercel|vc|netlify|ntl) dev|webpack|parcel)\b/;

/** The tool of such a start whose own `build` is what a service begins from. */
const BUILDS = /^(?:npx |bunx )?(vite|react-scripts|craco|react-app-rewired|vue-cli-service|ng|astro|next|nuxt|nuxi|gatsby|docusaurus|remix|react-router)\b/;

export const OLD = `{ [ "$(node -p 'const at = (its) => { try { const [a, b] = require(its + "/package.json").version.split("."); return a * 1e3 + +b; } catch { return 1e9; } }; at("webpack") < 5061 || at("next") < 12e3' 2>/dev/null)" != true ] || export NODE_OPTIONS="$NODE_OPTIONS --openssl-legacy-provider"; }`;

/** The packages for this machine that npm's `lock`, written on its author's computer, names and does not hold: npm leaves out those of any other
 * system (its issue 4828), and a build then ends at "Cannot find native binding" (rolldown's, of a lock made on a Mac). */
const lacking = (lock: string): string[] => {
  const held = ((/^\s*\{[^]*"optionalDependencies"/.test(lock) ? JSON.parse(lock) : {}) as { packages?: Record<string, { optionalDependencies?: Record<string, string> }> }).packages ?? {};
  const its = Object.entries(held).flatMap(([at, p]) => Object.entries(p.optionalDependencies ?? {}).filter(([name, v]) => /[-/]linux-x64(-gnu)?$/.test(name) && /^[\w.^~-]+$/.test(v) && !held[`node_modules/${name}`] && !held[`${at}/node_modules/${name}`]));
  return [...new Map(its.reverse())].map(([name, v]) => `${name}@${v}`);
};

/** What writes a `lock` too old for bun again, its versions kept, by its own manager: pnpm's 5 (by way of 8) and 6, and npm's 1. bun
 * passes each over for the newest of everything. pnpm stops at a project that names another version of it, so that is put aside. */
const upgraded = (lock: string): string | undefined => {
  if (/"lockfileVersion": 1\b/.test(lock)) return "{ npm install --package-lock-only --ignore-scripts --legacy-peer-deps --no-audit || true; }";
  const by = { "5": [8, 9], "6": [9] }[/^lockfileVersion: ['"]?([56])/m.exec(lock)?.[1] ?? ""];
  return by && `{ cp package.json /tmp/package.json && npm pkg delete engines packageManager${by.map((v) => ` && npx -y pnpm@${v} install --lockfile-only --ignore-scripts`).join("")}; mv /tmp/package.json package.json; }`;
};

/** What opens a chat service's client and stays, or reads a queue, and what starts it: such a program answers no visitor, so it is a worker, never
 * asleep. Python's by its file, Node's by its package. A script that sends one message and ends is none: begun again each time, it would send it for ever. */
const STAYS = /(?<!\basyncio)\.run\((?![^)]*\b(host|port|debug)\b)|\.start\(|polling\(|run_until_disconnected\(|SocketModeHandler\(/;
const READS_PY: [imports: RegExp, starts: RegExp, start: (module: string, file: string) => string][] = [
  [/^\s*(?:import (?:[\w. ]+, *)*|from )(?:discord|nextcord|disnake|hikari|interactions|twitchio|pyrogram|telethon|slack_bolt)\b/m, STAYS, (_, f) => `python -u ${f}`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )(?:telegram|aiogram|telebot)\b/m, /polling\(/, (_, f) => `python -u ${f}`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )(?:pika|aio_pika|kafka|aiokafka|confluent_kafka)\b/m, /start_consuming\(|\.consume\(|Consumer\(/, (_, f) => `python -u ${f}`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )celery\b/m, /=\s*Celery\(/, (m) => `celery -A ${m} worker --loglevel=info`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )dramatiq\b/m, /@(?:dramatiq\.)?actor\b/, (m) => `dramatiq ${m}`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )arq\b/m, /^class WorkerSettings\b/m, (m) => `arq ${m}.WorkerSettings`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )rq\b/m, /\bWorker\(/, (_, f) => `python -u ${f}`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )livekit\.plugins\.turn_detector\b/m, /\bcli\.run_app\(/, (_, f) => `python -u ${f} download-files && exec python -u ${f} start`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )livekit\b/m, /\bcli\.run_app\(/, (_, f) => `python -u ${f} start`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )(?:temporalio|hatchet_sdk)\b/m, /\bWorker\(|\.worker\(/, (_, f) => `python -u ${f}`],
  [/^\s*(?:import (?:[\w. ]+, *)*|from )paho\b/m, /\bloop_forever\(/, (_, f) => `python -u ${f}`],
];
const READS_JS: [name: string, starts: RegExp][] = [
  ["discord\\.js|eris|oceanic\\.js|telegraf|grammy|node-telegram-bot-api|whatsapp-web\\.js|@whiskeysockets/baileys|tmi\\.js", /\.(login|connect|launch|start|initialize)\(|polling:\s*(true|\{)|makeWASocket\(|\brun\(/],
  ["@slack/(?:bolt|socket-mode)", /socketMode:\s*true|SocketModeClient\(/],
  ["@temporalio/worker|@livekit/agents|inngest/connect|mqtt", /Worker\.create\(|cli\.runApp\(|\bconnect\(|\.connect(?:Async)?\(/],
  ["bullmq|bull|bee-queue|amqplib|kafkajs|pg-boss|graphile-worker", /new Worker\(|\.process\(|\.consume\(|eachMessage|eachBatch|\.work\(|\brun\(\{/],
];
/** What runs jobs at their own times inside a program, in each language: its import, what starts it, and its name where the import does not hold it. A
 * machine asleep stops its clock, so those jobs would wait for a visitor. */
const TIMERS: [file: RegExp, imports: RegExp, starts: RegExp, name?: string][] = [
  [/\.[cm]?[jt]sx?$/, /["'](node-cron|croner|cron|node-schedule)["']/, /\.schedule(?:Job)?\(|new Cron(?:Job)?\(|CronJob\.from\(/],
  [/\.[cm]?[jt]s$/, /["'](@nestjs\/schedule)["']/, /\bScheduleModule\.forRoot\(/],
  [/\.py$/, /^\s*(?:import|from) apscheduler\b/m, /\b(?:Blocking|Background|AsyncIO|Gevent|Tornado|Twisted)Scheduler\(/, "APScheduler"],
  [/\.py$/, /^\s*(?:import|from) flask_apscheduler\b/m, /\bAPScheduler\(/, "Flask-APScheduler"],
  [/\.py$/, /^\s*(?:import|from) (schedule)\b/m, /\brun_pending\(/],
  [/\.(java|kt)$/, /\borg\.springframework\b/, /^\s*@EnableScheduling\b/m, "Spring's @Scheduled"],
  [/\.(java|kt)$/, /\borg\.quartz\b/, /\bStdSchedulerFactory\b|\bSchedulerFactoryBean\b/, "Quartz"],
  [/\.(cs|fs)$/, /\b(Hangfire|Quartz)\b/, /\.Add(?:HangfireServer|QuartzHostedService|QuartzServer)\(/],
  [/\.go$/, /"github\.com\/(robfig\/cron|go-co-op\/gocron)\b/, /\b(?:cron\.New|gocron\.New\w*)\(/],
  [/\.rb$/, /^/, /\bRufus::Scheduler\.(?:new|singleton|s)\b/, "rufus-scheduler"],
  [/(^|\/)agent\/schedules\/.+\.[cm]?[jt]s$/, /["'](eve)\/schedules["']/, /\bdefineSchedule\(/],
  [/(^|\/)agent\/schedules\/.+\.md$/, /^---\n/, /^cron:/m, "eve"],
];
/** The name of what runs jobs at their times in the file `f`. */
function timerIn(f: string, read: (file: string) => string): string | undefined {
  for (const [file, imports, starts, name] of TIMERS) {
    if (!file.test(f) || !starts.test(read(f))) continue;
    const code = withoutNotes(f, read), its = imports.exec(code);
    if (its && starts.test(code)) return name ?? its[1];
  }
  return undefined;
}
/** Why the program of `files` has work to do while nobody visits it, so that it never sleeps unless its owner says so: the one place that knows. */
export function awakeOf(project: Project, files: string[], read: (file: string) => string): string | undefined {
  if (project.kind === "site") return undefined;
  if (project.worker) return "it answers no visitor";
  const jobs = besideOf(project);
  if (jobs.length) return `it also runs ${jobs.join(" and ")}`;
  if (project.kind === "compose" && BESIDE_WEB.test(project.beside?.text ?? "")) return "its Procfile's workers run next to its web process";
  for (const f of ownCode(files, /(?<!\.(?:test|spec|d))\.\w+$/)) {
    const its = timerIn(f, read);
    if (its) return `it runs jobs on a schedule of its own, with ${its}`;
  }
  return undefined;
}
/** The Python frameworks that a program imports to be a page. */
const FRONTS = "streamlit|gradio|chainlit|marimo|shiny|solara|mesop|nicegui|reflex|taipy|flet|litestar|blacksheep|robyn|falcon";
/** A program that works on by itself: it looks again after each wait, asks nobody at a keyboard and takes no connection. */
const loops = (code: string) => /^[ \t]*while (?:True|1)[ \t]*:/m.test(code) && /\b(?:sleep|run_pending|receive_message|xread\w*)\(/.test(code) && !/\binput\(|\.(?:bind|accept)\(|\badd_\w*port\(/.test(code);
/** What opens a port, or hands its framework a request to answer. */
const OPENS = /\.listen\(|\bserve\(|createServer\(|\b(FastAPI|Flask|Starlette|Quart|Sanic|Bottle|Dash|FastMCP|\w*HTTPServer|TCPServer|TCPSite)\(|(?<!\bcli\.)run_app\(|\.servable\(|\bcurdoc\(|\buvicorn\b|\bgunicorn\b|\b(import|from) (django|tornado|flask_\w+)\b|(run|start)_webhook|webhookCallback|\bexport default \{/;
const IS_FRONT = new RegExp(`^\\s*(import|from) (${FRONTS})\\b`, "m");
/** Whether the code of a program answers visitors: it listens, or its framework does. One lone page that says a bot is up answers none: a host
 * that puts to sleep what nobody visits made its author add it (`keep_alive.py`). Anything more, or not known, does. */
export function answers(code: string): boolean {
  if (IS_FRONT.test(code)) return true;
  if (!OPENS.test(code)) return false;
  const paths = [...code.matchAll(/(?:@\w+\.(?:route|get|post|put|delete|api_route|websocket)|\b\w*(?:app|server|router|routes|fastify|api)\w*\.(?:get|post|put|patch|delete|use|route|all|register|include_router|mount))\(\s*(?:["'`]([^"'`]*))?/gi)].map(([, p]) => p ?? "?");
  const bare = !paths.length && /createServer\(|HTTPServer\(/.test(code) && !/["'](express|fastify|koa|hono|polka|restify|elysia|ws|socket\.io|@(nestjs|hapi|apollo|trpc|hono)\/[\w-]+)["']|\b(req|request)\.(url|path)\b|\bself\.path\b/.test(code);
  const lone = paths.length === 1 && /^\/?(health\w*|ping|status|alive|up|live\w*|ready\w*)?$/.test(paths[0]!) && !/render_template|sendFile|\b(import|from) (django|tornado)\b|(run|start)_webhook|webhookCallback/.test(code);
  return !bare && !lone;
}

/** A folder run as one service that listens on `port`, told it as $PORT. */
/** The settings files a program is handed, a later one's word over an earlier one's: those `needsOf` counts as said, in the order Next.js reads
 * them. `.env` alone would go over a `.env.production` its framework reads itself, which then loses. One put online with `.env` alone goes on with it
 * (`up.ts`). */
export const SETTINGS_FILES = `[${DOTENVS.map((f) => `{path: ${f}, required: false}`).join(", ")}]`;
/** The Compose text `text` with only those of its files of settings that hold one: Compose refuses the whole project over one with a line that is none. */
const settled = (text: string, files: string[], read: (file: string) => string) => DOTENVS.filter((f) => files.includes(f) && !/^\s*(export\s+)?[\w.-]+\s*=/m.test(read(f))).reduce((t, f) => t.replace(`{path: ${f}, required: false}, `, ""), text);
/** The Compose text `text` whose own Dockerfile gets each build secret that it mounts by a name the project's `.env` holds. */
function sealed(text: string, files: string[], read: (file: string) => string): string {
  const [, context, named] = /^ {4}build:(?: \.|\n {6}context: (\S+)\n {6}dockerfile: (\S+))$/m.exec(text) ?? [, "", ""], at = [context === "." ? "" : context, named ?? "Dockerfile"].filter(Boolean).join("/");
  const held = files.includes(at) && files.includes(".env") ? ownOf(read(".env")) : [], its = held.length ? [...new Set([...read(at).matchAll(/--mount=type=secret,(?:\S*,)?id=([A-Za-z_]\w*)/g)].map(([, k]) => k!))].filter((k) => held.includes(k)) : [];
  if (!its.length) return text;
  const line = `      secrets: [${its.join(", ")}]\n`;
  return `secrets:\n${its.map((k) => `  ${k}: {environment: ${k}}\n`).join("")}${text.replace(/^ {4}build: \.\n/m, `    build:\n      context: .\n${line}`).replace(/^ {6}dockerfile: \S+\n/m, (l) => l + line)}`;
}
export const TOLD = Object.entries(BELIEVES).map(([k, v]) => `      ${k}: "\${${k}:-${v}}"\n`).join("");
const service = (build: string, port: string): Project => ({ kind: "compose", text: `services:\n  app:\n    ${build}\n    restart: unless-stopped\n    env_file: ${SETTINGS_FILES}\n    environment:\n${TOLD}      PORT: "${port}"\n    ports: ["${port}:${port}"]\n` });

/** `project` with its program at `port`, as its owner says: the container `up` writes for it shares that one and is told it. Two programs in one, an
 * author's own Compose file and a web service's program are each at the port they say. */
export const portedAt = (project: Project, port: number): Project => {
  if (project.kind !== "compose" || project.whole) return project;
  const told = (text: string) => text.replace(/^(      PORT: )"\d+"$/m, `$1"${port}"`).replace(/^(    ports: )\["\d+:\d+"\]$/m, `$1["${port}:${port}"]`);
  return { ...project, ...(project.text && { text: told(project.text) }), ...(project.beside && { beside: { text: told(project.beside.text), port } }) };
};

/** The same, beside the databases its folder's own Compose file runs, told at `port` on the network its author's `localhost` is. There `HOSTNAME`, the address
 * Next.js's own server listens at, would be its machine's name, which no door leads to. */
const besides = (text: string): Project => {
  const port = /^      PORT: "(\d+)"$/m.exec(text)![1]!;
  return { kind: "compose", beside: { text: text.replace(/^  app:$/m, "  runtime-app:").replace(/^(      PORT: .*)$/m, `$1\n      HOSTNAME: "0.0.0.0"`).replace(/^    ports: .*$/m, "    network_mode: host"), port: Number(port) } };
};

/** What a program is not: the databases, queues and mail catchers a Compose file runs for one. */
const STORES = /(^|\/)(postgres|postgis|pgvector|timescaledb(-ha)?|mysql|mariadb|mongo|redis|redis-stack(-server)?|valkey|keydb|dragonfly|memcached|rabbitmq|nats|kafka|cp-kafka|zookeeper|cp-zookeeper|redpanda|elasticsearch|opensearch|kibana|opensearch-dashboards|clickhouse(-server)?|qdrant|weaviate|chroma|neo4j|cassandra|couchdb|influxdb|mssql\/server|dynamodb-local|azurite|pgbouncer|minio|mc|seaweedfs|garage|rustfs|localstack|adminer|pgadmin4?|phpmyadmin|mongo-express|redis-commander|redisinsight|mailhog|mailpit|maildev|meilisearch|typesense)$/;

/** Whether a Compose file, `text`, runs only what its program needs, and not it. */
export function storesOf(text: string): boolean {
  const said = text.replace(/^\s*#.*$/gm, ""), images = [...said.matchAll(/^\s+image:\s*["']?([^\s"'#]+)/gm)].map(([, i]) => i!.replace(/\$\{\w+:?-([^}]*)\}/g, "$1").replace(/@.*$/, "").replace(/:[^/:]*$/, ""));
  return images.length > 0 && !/^\s+(build|extends|dockerfile\w*):|^include:/m.test(said) && images.every((i) => STORES.test(i));
}

/** The profile a Compose file, `text`, keeps its program in, where all it starts with none named is what a program needs: `docker compose
 * up` alone then runs a database and no program. The only one of them, or the one named for this;
 * never one named for its author's own work. None where a program starts without one. */
export function profileOf(text: string): string | undefined {
  const lines = text.replace(/\r/g, "").replace(/(^|\s)#.*$/gm, "").split("\n").filter((l) => l.trim()), from = lines.indexOf("services:");
  const rest = lines.slice(from + 1), end = rest.findIndex((l) => /^\S/.test(l)), body = end < 0 ? rest : rest.slice(0, end), deep = /^ */.exec(body[0] ?? "")![0];
  if (from < 0 || !deep) return undefined;
  const services = body.join("\n").split(new RegExp(`^${deep}(?=\\S)`, "m")).filter(Boolean).map((its) => {
    const said = /^\s+profiles:\s*(\[[^\]]*\]|(?:\n\s*-.*)+)/m.exec(its)?.[1];
    return { needed: storesOf(its), profiles: said === undefined ? undefined : [...said.matchAll(/[\w.-]*\w/g)].map(([p]) => p) };
  });
  if (services.some((s) => !s.profiles && !s.needed)) return undefined;
  const its = [...new Set(services.filter((s) => !s.needed).flatMap((s) => s.profiles ?? []))].filter((p) => !/dev|test|debug|tool|seed|migrat|e2e|^ci$|local|gpu|cuda/i.test(p));
  return its.length === 1 ? its[0] : its.find((p) => /^(deploy|prod|production|app|full|all)$/i.test(p));
}

/** Whether a Compose file, `text`, reaches out of its own folder. */
const reaches = (text: string) => /(^|[\s"':=])\.\.([/"'\s,}\]]|$)/m.test(text);

/** The folder of deployment whose Compose file runs the project it is in, from the top of `files`. */
const deployOf = (files: string[], read: (file: string) => string): string | undefined =>
  files.filter((f) => /^\.?(deploy\w*|docker|infra|ops)\/(docker-)?compose\.ya?ml$/.test(f)).sort().find((f) => reaches(read(f)) && !storesOf(read(f)))?.replace(/\/[^/]*$/, "");

/** The Dockerfiles in folders of `files` that are built from the top, as their COPY lines say: what they copy is there, and not beside
 * them (a service's own folder sent as its context has nothing for its first COPY). A folder of deployment's first. */
export function rootedOf(files: string[], read: (file: string) => string): string[] {
  const there = (at: string, of: string) => { const f = `${at}${of}`.replace(/^\.\//, "").replace(/\/$/, ""); return f === "" || f === "." || files.some((x) => x === f || x.startsWith(`${f}/`)); };
  const of = files.filter((f) => /^([^/]+\/){1,3}Dockerfile$/.test(f) && !ASIDE.test(f)).filter((f) => {
    const own = f.slice(0, -"Dockerfile".length);
    const copied = [...read(f).replace(/\\\n/g, " ").matchAll(/^\s*(?:COPY|ADD)\s+((?:--\w+(?:=\S+)?\s+)*)([^\[\n]+)$/gim)].filter(([, flags]) => !/--from=/.test(flags!)).flatMap(([, , a]) => a!.trim().split(/\s+/).slice(0, -1)).filter((x) => !/[*?$<]|:\/\//.test(x) && x !== "." && x !== "./");
    return copied.length > 0 && copied.every((x) => there("", x)) && !copied.every((x) => there(own, x));
  });
  const rank = (f: string) => (/(^|\/)\.?(docker|deploy\w*|build|infra)\//.test(f) ? 0 : APART.test(f.slice(0, -"/Dockerfile".length)) ? 3 : FRONT.test(f.slice(0, -"/Dockerfile".length)) ? 1 : 2);
  return of.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** A Dockerfile, `text`, as the port it says it listens on: where it says, else where its command does, else on the $PORT it is given. */
const portOf = (text: string) => [/^\s*EXPOSE\s+(\d+)/im, /^\s*(?:CMD|ENTRYPOINT)\b.*--port[\s",=]+(\d+)/im].map((r) => r.exec(text)?.[1]).find(Boolean) ?? "8080";

/** The same of an image made of `lines`, which stand in the Compose text and in no file of the folder's. */
const image = (lines: string[], port = "8080") => service(`build:\n      context: .\n      dockerfile_inline: |\n${kept(lines).map((l) => `        ${l.replaceAll("$", "$$$$")}`).join("\n")}`, port);

/** The image of a Node program, or of pages alone where nothing (`start`) runs in it: `lines` lay its files and build them. Its program runs in its
 * visitors' mode, as PHP's does ([`ONLINE`]), whatever the `.env` of its author's computer says: in the other, a server that builds as it
 * answers serves unbuilt pages, and Express shows a stranger its errors. A mode of another name is its own. A start that installs for itself still finds
 * what its build needs. */
export const nodeImage = (lines: string[], start?: string, as = "") => [`FROM node:22${as}`, "RUN npm i -g bun pnpm@10", ...lines,
  ...(start === undefined ? [] : [...HTTPS, `ENTRYPOINT ${JSON.stringify(["sh", "-c", '[ "${NODE_ENV:-development}" != development ] || export NODE_ENV=production; export npm_config_include=dev; exec "$@"', "sh"])}`, `CMD ${start}`])];

/** The port a Node project's own container shares, by the Compose text `up` wrote for it there before a web service's machine found its
 * program's port: such a project goes on in it ([`projectOf`]'s `shares`). None of any other text. */
export const sharesOf = (compose: string) => /^services:\n {2}app:\n {4}build:\n {6}context: \.\n {6}dockerfile_inline: \|\n {8}FROM node:[^]*\n {4}env_file: \[\{path: \.env, required: false\}[^\n]*\]\n[^]*\n {4}ports: \["(\d+):\1"\]\n$/.exec(compose)?.[1];

/** PHP's own server hands out any file of its folder: a hidden one (a .env) and a database are answered 404. And its
 * code is told what its door was asked by, or its page asks for its own styles by http, which a browser refuses. */
const HIDDEN = `RUN echo '<?php $p = rawurldecode(explode("?", $_SERVER["REQUEST_URI"])[0]); if (preg_match("#/[.](?!well-known/)|[.](sqlite3?|db|sql|inc|bak)(-wal|-shm|-journal)?$#i", $p)) { http_response_code(404); return true; } return false;' > /router.php && echo '<?php if (($_SERVER["HTTP_X_FORWARDED_PROTO"] ?? "") === "https") $_SERVER["HTTPS"] = "on";' > /https.php && printf 'display_errors=0\\nlog_errors=1\\nmysqli.default_socket=/run/mysqld/mysqld.sock\\npdo_mysql.default_socket=/run/mysqld/mysqld.sock\\n' > /usr/local/etc/php/conf.d/app.ini`;

/** A Java program's start: its port as each framework reads it. */
const JAVA = "SERVER_PORT=$PORT QUARKUS_HTTP_PORT=$PORT MICRONAUT_SERVER_PORT=$PORT java -jar /app.jar";

/** A Go program's start. Laravel's listens to its own machine alone, on a port of its own, until these say otherwise (its deployment
 * guide); its sessions and cache are tables its own `migrate` makes. Any other's never reads them. */
const GO = "/bin/app", LARAVEL = `if [ -n "$DATABASE_URL" ]; then /bin/app migrate --force || /bin/app migrate; fi; SERVER_HOST=0.0.0.0 SERVER_PORT=$PORT exec /bin/app`;

/** The folder of the Go program that serves, where the first of several does not, by its own code or by what it imports of its module: a client at the top, its
 * server under `cmd` or `deploy`. None where the first serves, or none does. */
export function goMainOf(files: string[], read: (file: string) => string): string | undefined {
  const module = /^module\s+(\S+)/m.exec(read("go.mod"))?.[1], nested = files.filter((f) => /\/go\.mod$/.test(f)).map((f) => f.slice(0, -"go.mod".length));
  const at = new Map<string, string[]>();
  for (const f of files) if (f.endsWith(".go") && !f.endsWith("_test.go") && !ASIDE.test(f) && !/(^|\/)([._]|testdata\/)/.test(f) && !nested.some((n) => f.startsWith(n))) { const dir = f.includes("/") ? f.replace(/\/[^/]*$/, "") : "."; at.set(dir, [...(at.get(dir) ?? []), read(f)]); }
  const serves = (dir: string, seen = new Set<string>()): boolean => {
    if (seen.has(dir)) return false;
    seen.add(dir);
    const texts = at.get(dir) ?? [];
    return texts.some((x) => /\bListenAndServe(TLS)?\(|\bnet\.Listen\(|\.Listen\(["\w:]|\bgin\.(Default|New)\(|\becho\.New\(|\bfiber\.New\(/.test(x)) || texts.some((x) => [...x.matchAll(/^\s*(?:import\s+)?(?:[\w.]+\s+)?"([^"\n]+)"\s*$/gm)].some(([, i]) => i!.startsWith(`${module}/`) && serves(i!.slice(module!.length + 1), seen)));
  };
  const mains = [...at].filter(([, texts]) => texts.some((x) => /^package main\b/m.test(x))).map(([d]) => d).sort((a, b) => (a === "." ? -1 : b === "." ? 1 : a < b ? -1 : 1));
  if (mains.length < 2 || serves(mains[0]!)) return undefined;
  const its = mains.filter((d) => serves(d));
  return its.find((d) => /(^|\/)(server|api|web|app|\w+[-_]?(server|api|web))$/i.test(d)) ?? its[0];
}

/** Cargo builds again what is newer than its last build, by the files' times, which a computer whose clock is behind gets wrong: so each file is
 * old but one whose content is not the last build's, and all are new where that one failed. One its machine's memory ends (several crates at once
 * need more than one) is finished a crate at a time (28 Dec: of a stranger's project, 503 s and then nothing). */
const CARGO = (crate?: { name: string; bin: string }) => `RUN --mount=type=cache,target=/app/target all() { find . -path ./target -prune -o -type f -exec "$@" {} +; }; all sha256sum | sort > /tmp/now; if [ -f target/.built ]; then all touch -d @1; sort /tmp/now target/.built | uniq -u | cut -c67- | sort -u | while IFS= read -r f; do [ ! -e "$f" ] || touch "$f"; done; else all touch; fi; rm -f target/.built; find target -maxdepth 2 -path 'target/release/*' -type f -executable -delete; { cargo build --release${crate ? ` -p ${crate.name}` : ""} || CARGO_BUILD_JOBS=1 cargo build --release${crate ? ` -p ${crate.name}` : ""}; } && cp /tmp/now target/.built && cp ${crate ? `target/release/${crate.bin}` : "$(find target/release -maxdepth 1 -type f -executable | head -1)"} /bin/app`;
/** Of several crates, the one that serves and is a program: a workspace's desktop app beside it asks for a screen's libraries, and the first of its programs
 * may be its command line (28 Dec: four strangers' projects). */
export function crateOf(files: string[], read: (file: string) => string): { name: string; bin: string } | undefined {
  const its = files.filter((f) => /(^|\/)Cargo\.toml$/.test(f) && !ASIDE.test(f)).flatMap((f) => {
    const text = read(f), at = f.slice(0, -"Cargo.toml".length), name = /^\[package\][^[]*?^name\s*=\s*"([^"]+)"/m.exec(text)?.[1], bin = /^\[\[bin\]\][^[]*?^name\s*=\s*"([^"]+)"/m.exec(text)?.[1];
    return name && WEB_CRATE.test(text) && (bin || files.includes(`${at}src/main.rs`)) ? [{ name, bin: bin ?? name, at }] : [];
  }).sort((a, b) => rankOf(a.at.replace(/\/$/, "")) - rankOf(b.at.replace(/\/$/, "")) || a.at.length - b.at.length);
  const one = its.find((c) => BACK.test(c.at.replace(/\/$/, ""))) ?? its[0];
  return one && files.filter((f) => /(^|\/)Cargo\.toml$/.test(f)).length > 1 ? { name: one.name, bin: one.bin } : undefined;
}
/** A program of many commands, one of which serves: begun by its name alone, it prints them and ends (28 Dec: two of seven). */
const servesBy = (files: string[], read: (file: string) => string) => files.some((f) => {
  if (!/\.(rs|go)$/.test(f) || ASIDE.test(f)) return false;
  const code = read(f);
  return f.endsWith(".rs") ? /\bSubcommand\b/.test(code) && /^\s*Serve\b\s*[{(,]/m.test(code) || /\bSome\("serve"\)|^\s*"serve"\s*(\||=>)/m.test(code) : /\bUse:\s*"serve\b/.test(code);
});
/** The Debian package that holds what a crate calls and Rust's own image lacks. */
const CRATE_NEEDS: Record<string, string> = { "alsa-sys": "libasound2-dev", "libudev-sys": "libudev-dev", "sasl2-sys": "libsasl2-dev", "libdbus-sys": "libdbus-1-dev", pcap: "libpcap-dev", "prost-build": "protobuf-compiler libprotobuf-dev", "clang-sys": "libclang-dev", cmake: "cmake", "nasm-rs": "nasm" };
/** What the crate that is run (`crate`, or each of the project's) needs of the system, by all that its Cargo.lock says it is built of. `aws-lc-sys` names
 * cmake and bindgen and is built without either, so what it alone asks for is not wanted. */
export function cratesNeed(files: string[], read: (file: string) => string, crate = crateOf(files, read)?.name): string[] {
  const uses = new Map<string, string[]>(), own: string[] = [], met = new Set<string>();
  for (const its of files.includes("Cargo.lock") ? read("Cargo.lock").split("[[package]]").slice(1) : []) {
    const name = /^name = "([^"]+)"/m.exec(its)?.[1] ?? "", [, needs = ""] = /^dependencies = \[([^\]]*)\]/m.exec(its) ?? [];
    uses.set(name, [...(uses.get(name) ?? []), ...[...needs.matchAll(/"([^" ]+)/g)].map(([, n]) => n!)]);
    if (!/^source = /m.test(its)) own.push(name);
  }
  for (const walk = crate ? [crate] : own; walk.length; ) { const at = walk.pop()!; if (!met.has(at) && at !== "aws-lc-sys") met.add(at), walk.push(...(uses.get(at) ?? [])); }
  return Object.keys(CRATE_NEEDS).filter((n) => met.has(n) && !(n === "prost-build" && met.has("protoc-bin-vendored"))).map((n) => CRATE_NEEDS[n]!);
}
const WEB_CRATE = /^(axum|actix-web|rocket|warp|hyper|poem|salvo|tide|tiny_http|loco-rs|laravel-rust)\b/m;

/** What a PHP project installs (with its author's own tools only where it does not load without them, as where its settings name one), and what its pages are built with where it builds any. */
/** A Laravel or Symfony program's mode: its visitors', whatever the `.env` of its author's computer says. Laravel's error page shows a stranger
 * its settings and queries, and Symfony's asks for packages that are its author's alone. A mode of another name (`staging`) is its own. */
const ONLINE = '[ ! -f artisan ] || export LOG_CHANNEL="${LOG_CHANNEL:-stderr}"; case "${APP_ENV:-$(sed -n "s/^APP_ENV=//p" .env 2> /dev/null | tail -1)}" in ""|local|dev*|test*) if [ -f artisan ]; then export APP_ENV=production APP_DEBUG=false; elif [ -f bin/console ]; then export APP_ENV=prod APP_DEBUG=0; fi;; esac; [ ! -f bin/cake ] || export DEBUG="${DEBUG:-false}"; ';
/** The same mode for every command run beside it (`bin/console`), which a build without dev packages needs: Symfony reads this file last, and ends where there is no first. */
const MODE = 'if [ -f bin/console ] && [ ! -e .env ] && [ ! -e .env.dist ]; then touch .env; fi; if [ -f bin/console ] && [ -n "$APP_ENV" ]; then printf "\\nAPP_ENV=%s\\nAPP_DEBUG=%s\\n" "$APP_ENV" "${APP_DEBUG:-0}" >> .env.local; fi; ';
/** Symfony's tables, made once its database answers. */
const TABLES = 'if [ -f bin/console ] && grep -q doctrine/doctrine-migrations composer.json; then n=0; until php bin/console dbal:run-sql -q "select 1" > /dev/null 2>&1 || [ $n = 30 ]; do n=$((n+1)); sleep 1; done; php bin/console doctrine:migrations:migrate -n --allow-no-migration; fi; ';
const PHP = "composer install --no-dev --ignore-platform-reqs";
/** The folders Laravel writes in, which git keeps only where its author put a file in each: with none for its views, every command of it ends. */
const FOLDERS = "[ ! -f artisan ] || mkdir -p bootstrap/cache storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views; ";
/** The line of a shell that keeps each of `runs` beside what `serves`, in one container with the same files: begun again a second after it ends. Told to stop, it
 * tells each of them once, and only them, and waits, so that a job in hand ends first: one told twice, or whose own children are told too, drops it. */
const besideIt = (serves: string, runs: string[]) => `{ k=; ${runs.map((run) => `(e=; p=; trap 'e=1; kill $p' TERM; until [ "$e" ]; do ${run} & p=$!; wait $p; if [ "$e" ]; then wait $p; else sleep 1; fi; done) & k="$k $!"; `).join("")}${serves} & k="$k $!"; trap 'trap "" TERM INT; kill $k; wait; exit 0' TERM INT; wait $!; exit $?; }`;
/** The setting at which a new Rails app's own server works its queue too: its `config/puma.rb` reads it. */
const IN_PUMA = '      SOLID_QUEUE_IN_PUMA: "${SOLID_QUEUE_IN_PUMA:-true}"\n';
/** `text`, Compose's, with [`IN_PUMA`] where the code of a Rails app leaves jobs in Solid Queue: a mail sent later, a job, or a time of its own beside the one each new app comes with. */
const inPuma = (text: string, files: string[], read: (file: string) => string): string => {
  const of = (f: string) => (files.includes(f) ? withoutNotes(f, read) : "");
  if (!/SOLID_QUEUE_IN_PUMA/.test(of("config/puma.rb")) || !/queue_adapter\s*=\s*:solid_queue/.test(of("config/environments/production.rb") + of("config/application.rb"))) return text;
  const times = [...of("config/recurring.yml").matchAll(/^  (\w+):[ \t]*$/gm)].some(([, name]) => name !== "clear_solid_queue_finished_jobs");
  return times || ownCode(files, /^(app|lib)\/.*\.rb$/).some((f) => /\b(perform|perform_all|deliver)_later\b/.test(withoutNotes(f, read))) ? text.replace(/^    environment:\n/m, (at) => at + IN_PUMA) : text;
};
/** What `project` keeps beside what it serves ([`besideIt`]). */
export const besideOf = (project: Project): string[] => (project.kind !== "compose" ? [] : (project.beside?.text ?? project.text ?? "").includes(IN_PUMA) ? ["Solid Queue's worker"] : [...(project.beside?.text ?? project.text ?? "").matchAll(/until \[ "\$\$e" \]; do (.*?) & p=/g)].map(([, run]) => run!.replaceAll("$$", "$")));
/** What a Laravel project's own code leaves for its two programs beside the pages: the jobs it puts in its queue and the ones it runs at their times. Neither for a
 * queue that runs each job within its visit (`sync`), nor for the schedule every new project comes with or one a file of its own already begins. Its Procfile's workers, where it names any. */
export function jobsOf(files: string[], read: (file: string) => string): string[] {
  if (!files.includes("artisan")) return [];
  const named = workersOf(files, read).map(([, run]) => run);
  if (named.length) return named;
  const php = ownCode(files, /\.php$/).filter((f) => !/^(vendor|database|resources|storage)\//.test(f)).map((f) => [f, withoutNotes(f, read)] as const), text = (f: string) => php.find(([name]) => name === f)?.[1] ?? "";
  const begun = files.some((f) => /\.(ya?ml|json|sh|conf|toml)$|(^|\/)crontab$/.test(f) && !/^(vendor|node_modules)\/|-lock\.|\.lock/.test(f) && /\bschedule:(run|work)\b/.test(read(f))) || php.some(([, code]) => /["']schedule:(run|work)["']/.test(code));
  const times = !begun && (/\bSchedule::(?:command|call|job|exec)\(/.test(text("routes/console.php")) || /\$schedule->(?:call|job|exec|command)\((?!\s*["']inspire["'])/.test(text("app/Console/Kernel.php")) || /->withSchedule\(/.test(text("bootstrap/app.php")));
  const said = new Map([...files.filter((f) => !f.includes("/") && exampleOf(f)), ...files.filter((f) => DOTENVS.includes(f))].flatMap((f) => pairs(read(f))));
  const by = said.get("QUEUE_CONNECTION") ?? /\benv\(\s*["']QUEUE_CONNECTION["']\s*,\s*["'](\w+)["']/.exec(text("config/queue.php"))?.[1] ?? "database";
  const waits = by !== "sync" && php.some(([f, code]) => f.startsWith("app/") && /\bclass\s+\w+[^{]*\bimplements\b[^{]*\bShouldQueue\b/.test(code));
  const names = [...new Set(php.flatMap(([, code]) => [...code.matchAll(/->onQueue\(\s*["']([\w-]+)["']\s*\)/g)].map(([, n]) => n!)))].filter((n) => n !== "default");
  const reads = waits && (/"laravel\/horizon"/.test(read("composer.json")) ? "php artisan horizon" : `php artisan queue:work${names.length ? ` --queue=${[...names, "default"].join(",")}` : ""}`);
  return [...(times ? ["php artisan schedule:work"] : []), ...(reads ? [reads] : [])];
}
const PHP_SERVES = "PHP_CLI_SERVER_WORKERS=8 php -d auto_prepend_file=/https.php -S 0.0.0.0:$PORT -t $(for d in public web .; do [ ! -f $d/index.php ] || break; done; echo $d) /router.php";
/** Whether `files` are pages of PHP that no Composer file names: a page at the top, or one form beside a page of HTML. Never a theme or a plugin of WordPress, which runs inside one. */
const pagesOfPhp = (files: string[], read: (file: string) => string): boolean => {
  const at = ["index.php", "public/index.php"].find((f) => files.includes(f)), own = files.filter((f) => /^[^/]+\.php$/.test(f));
  if (own.some((f) => /^[\s*/#]*Plugin Name:/im.test(read(f))) || (files.includes("style.css") && /^[\s*/]*Theme Name:/im.test(read("style.css")))) return false;
  return at ? read(at).replace(/<\?php|\/\*[^]*?\*\/|(\/\/|#).*$/gim, "").trim() !== "" : files.includes("index.html") && own.length > 0;
};
export const PAGES_HERE = "npm install --no-audit";
/** What the pages of a PHP project are made with is installed by the lock that is there, and as strictly as at home: npm refuses a peer that pnpm and Yarn only warn of. */
const PAGES_BY = `if [ -f pnpm-lock.yaml ]; then npx -y pnpm@10 install; elif [ -f yarn.lock ] && ! grep -q '"packageManager": *"yarn@[2-9]' package.json; then npx -y yarn@1 install --ignore-engines; else ${PAGES_HERE} || ${PAGES_HERE} --no-package-lock --legacy-peer-deps; fi`;
const PAGES_OF_PHP = (then: string) => `if grep -q '"build"' package.json 2> /dev/null; then { command -v npm > /dev/null || apk add --no-cache nodejs npm; } && { ${then}; }; fi`;
/** How a PHP project lies in an image: its packages first, by their lists alone, which a change of its code does not install again. */
const LAID_PHP = ["WORKDIR /app", "COPY composer.* package*.jso[n] pnpm-*.yam[l] yarn.loc[k] .npmr[c] ./", `RUN ${LOCKS}${PHP.replace("install", "install --no-scripts --no-autoloader")} || true`, `RUN ${PAGES_OF_PHP(`{ ${PAGES_BY}; } || true`)}`, "COPY . ."];
const ITS_LOCK = "[ ! -f /tmp/its.lock ] || cp /tmp/its.lock composer.lock; ", PAGES_MADE = PAGES_OF_PHP(`{ ${PAGES_BY}; } && ${OLD} && npm run build`);

/** Node's own modules. */
const BUILTIN = new Set("assert async_hooks buffer child_process cluster console constants crypto dgram diagnostics_channel dns domain events fs http http2 https inspector module net os path perf_hooks process punycode querystring readline repl stream string_decoder timers tls tty url util v8 vm wasi worker_threads zlib".split(" "));

/** The module of a Gradle build that is a program by Gradle's own `application`, as Ktor's are: it starts by the script that plugin writes, as its jar
 * holds none of what it needs. None where Spring's or another plugin makes one jar of all. */
export function gradleOf(files: string[], read: (file: string) => string): string | undefined {
  const every = files.filter((f) => /(^|\/)build\.gradle(\.kts)?$/.test(f)), its = [...every.filter((f) => !ASIDE.test(f)), ...every.filter((f) => /^(examples?|samples?)\//.test(f))].map((f) => [f.replace(/\/?build\.gradle(\.kts)?$/, ""), read(f)] as const);
  if (its.some(([, text]) => /org\.springframework\.boot|io\.quarkus|io\.micronaut\.application/.test(text) && !/apply\s+false/.test(text))) return undefined;
  const ones = its.filter(([, text]) => /(?:^|[{;])[ \t]*(application|id\s*\(?["']application["']\)?|id\s*\(?["']io\.ktor\.plugin["']\)?.*|alias\(libs\.plugins\.ktor\).*|apply plugin:\s*["']application["'])[ \t]*(?:$|[;}])/m.test(text) && /mainClass/.test(text));
  return (ones.find(([d]) => BACK.test(d)) ?? ones[0])?.[0];
}

/** Whether a Go program reads what `go build` writes in it of its own commit, asking Git: some start only with a version. */
export const asksItsBuild = (files: string[], read: (file: string) => string): boolean => files.includes("go.mod") && files.some((f) => /\.go$/.test(f) && !/_test\.go$|(^|\/)vendor\//.test(f) && /\bdebug\.ReadBuildInfo\(/.test(read(f)));

/** By the file that tells it: how its image is made (a Go module with no `package main` is a library: its build says so and ends,
 * where `go build` of a library writes a file no machine runs, begun again and again;
 * sums its go.sum lacks are fetched, as `go mod tidy` does; it names no variable of the shell's, which a failed build's report says Compose found unset), what
 * goes before its Procfile's `web:` (none: that one names a
 * path of its host's), and the start it has without. */
const OTHERS: [string, string[], string | undefined, string][] = [
  ["go.mod", ["FROM golang:1-alpine", "WORKDIR /app", "COPY . .", `RUN ` + "[ -d vendor ] || export GOFLAGS=-mod=mod; go list -f '{{if eq .Name \"main\"}}{{.Dir}}{{end}}' ./... | head -1 > /tmp/main; if [ ! -s /tmp/main ]; then echo 'This Go module has no package main: it is a library, with nothing to run.' >&2; exit 1; fi; go build -o /bin/app \"$(cat /tmp/main)\""], undefined, GO],
  ["Cargo.toml", ["FROM rust:1", "WORKDIR /app", "COPY . .", "CARGO"], undefined, "/bin/app"],
  ["Gemfile", ["FROM ruby:RUBY", "ENV RACK_ENV=production RAILS_ENV=production RAILS_SERVE_STATIC_FILES=1 BINDING=0.0.0.0", "WORKDIR /app", "COPY . .", "RUN bundle install && if [ -f bin/rails ]; then SECRET_KEY_BASE=1 ruby bin/rails assets:precompile > /tmp/said 2>&1 || { cat /tmp/said; grep -q 'Unrecognized command' /tmp/said; }; fi"], "if [ -f bin/rails ] && { [ -n \"$DATABASE_URL\" ] || grep -qsE '^ *adapter: *(sqlite3|mysql2|trilogy)' config/database.yml; }; then ruby bin/rails db:prepare || exit 1; fi; ", "if [ -f config.ru ]; then bundle exec rackup -o 0.0.0.0 -p $PORT; else bundle exec ruby app.rb -o 0.0.0.0 -p $PORT; fi"],
  ["composer.json", ["PHP", "PHP_EXTENSIONS", ...LAID_PHP, `RUN HALF${ONLINE}${MODE}${FOLDERS}${ITS_LOCK}{ ${PHP} || ${PHP.replace(" --no-dev", "")}; } && if [ -f importmap.php ]; then php bin/console asset-map:compile; fi`, `RUN ${PAGES_MADE}`, HIDDEN], undefined, `${ONLINE}if [ -f artisan ]; then touch database/database.sqlite; ${FOLDERS}[ -e public/storage ] || php artisan storage:link; php artisan migrate --force; fi; ${TABLES}${PHP_SERVES}`],
  ["pom.xml", ["FROM maven:3-eclipse-temurin-JDK", "WORKDIR /app", "COPY . .", `RUN ` + "mvn -q -DskipTests -Dmaven.test.skip=true package && cp \"$(find . -path '*/target/*.[jw]ar' ! -name 'original-*' ! -name '*-sources.jar' ! -name '*-javadoc.jar' -printf '%s %p\\n' | sort -rn | head -1 | cut -d' ' -f2-)\" /app.jar"], undefined, JAVA],
  ...["build.gradle", "build.gradle.kts"].map((f): [string, string[], undefined, string] => [f, ["FROM gradle:jdkJDK", "WORKDIR /app", "COPY . .", `RUN ` + "if [ -f gradlew ]; then sh gradlew assemble; else gradle assemble; fi && cp \"$(find . -path '*/build/libs/*.[jw]ar' ! -name '*-plain.[jw]ar' ! -name '*-sources.jar' -printf '%s %p\\n' | sort -rn | head -1 | cut -d' ' -f2-)\" /app.jar"], undefined, JAVA]),
];

const MAINS = /@SpringBootApplication|@QuarkusMain|@MicronautApplication|\bstatic void main\b|^fun main\(/m;
function tomcatOf(files: string[], read: (file: string) => string): string | undefined {
  const text = files.filter((f) => /(^|\/)pom\.xml$|\.gradle(\.kts)?$/.test(f) && !ASIDE.test(f)).map(read).join("\n"), code = files.filter((f) => /\.(java|kt|groovy)$/.test(f) && !/(^|\/)(test|tests)\//.test(f)).map(read).join("\n");
  if (!/<packaging>\s*war\s*<|^\s*(?:id\s*\(?\s*["']war["']\s*\)?|apply plugin:\s*["']war["']|war)\s*$/m.test(text) || MAINS.test(code)) return undefined;
  return /\bjakarta\.(servlet|platform|jakartaee)/.test(`${text}\n${code}`) ? "11" : "9";
}
const TOMCAT = (major: string) => [`COPY --from=tomcat:${major}-jre21-temurin /usr/local/tomcat/ /usr/local/tomcat/`, `RUN ln -s /app.jar /usr/local/tomcat/webapps/ROOT.war && sed -i 's#</Host>#<Valve className="org.apache.catalina.valves.RemoteIpValve" protocolHeader="x-forwarded-proto" /></Host>#' /usr/local/tomcat/conf/server.xml`];
const TOMCAT_STARTS = `sed -i "s/port=\\"8080\\"/port=\\"$PORT\\"/" /usr/local/tomcat/conf/server.xml; exec /usr/local/tomcat/bin/catalina.sh run`;

/** The Java a build names, as the oldest official one that has it; 21 when it names none. */
function jdkOf(files: string[], read: (file: string) => string): string {
  const text = files.filter((f) => /(^|\/)pom\.xml$|\.gradle(\.kts)?$/.test(f)).map(read).join("\n"), set = files.filter((f) => /(^|\/)(gradle\.properties|libs\.versions\.toml)$/.test(f)).map(read).join("\n");
  const asked = Math.max(0, ...[...text.matchAll(/<(?:java\.version|maven\.compiler\.(?:release|source)|release)>\s*(?:1\.)?(\d+)|(?:JavaLanguageVersion\.of|jvmToolchain)\((\d+)|(?:source|target)Compatibility\s*=\s*["']?(?:JavaVersion\.VERSION_)?(?:1[._])?(\d+)/g), ...set.matchAll(/^(?:java|jdk|jvm)(?:[._-]?(?:version|toolchain|target))*\s*=\s*()()["']?(\d+)["']?\s*$/gim)].map((m) => Number(m[1] || m[2] || m[3])));
  return String(!asked ? 21 : ([17, 21, 25].find((v) => v >= asked) ?? asked));
}

/** Whether a folder in a language the machine does not hold answers visitors, said by its own code: asked where a package.json is
 * beside it, whose scripts then only build its pages (a Rust service's, run as a site, writes no page). A Go
 * program does whatever framework it imports, but beside a site of its own: there it is a tool of that site's. */
/** What draws a window, among Rust's packages. */
const WINDOWS = /^\s*(tauri|gtk4?|gdk4?|iced|eframe|egui|winit|slint|dioxus-desktop|fltk|bevy|gpui|cosmic-text|wry)\b[^\n]*=/m;
const SERVES: Record<string, (files: string[], read: (file: string) => string) => boolean> = {
  "go.mod": (files, read) => files.some((f) => f.endsWith(".go") && !ASIDE.test(f) && /"net\/http"|gin-gonic\/gin|labstack\/echo|gofiber\/fiber|go-chi\/chi/.test(read(f)))
    || (files.some((f) => /^(cmd\/([^/]+\/)*)?[^/]+\.go$/.test(f) && /^package main\b/m.test(read(f))) && !files.includes("index.html") && !Object.keys({ ...JSON.parse(read("package.json")).dependencies, ...JSON.parse(read("package.json")).devDependencies }).some((d) => SITES.includes(d))),
  "Cargo.toml": (files, read) => files.some((f) => /(^|\/)Cargo\.toml$/.test(f) && WEB_CRATE.test(read(f))),
  Gemfile: (files) => ["config.ru", "bin/rails"].some((f) => files.includes(f)),
  "composer.json": (files) => ["artisan", "index.php", "public/index.php"].some((f) => files.includes(f)),
  "pom.xml": () => true, "build.gradle": () => true, "build.gradle.kts": () => true,
};

/** The folder of pages that a Go or Rust program of `files` holds within itself or reads as built (`//go:embed web/dist`, `#[folder = "ui/dist"]`), and which
 * its author builds before it: none in a folder just cloned, so the program ends its build, or shows an empty page. */
export function heldOf(files: string[], read: (file: string) => string): string | undefined {
  const code = files.filter((f) => /\.(go|rs)$/.test(f) && !ASIDE.test(f) && !f.endsWith("_test.go")).map(read).join("\n"), embeds = /(go:embed|RustEmbed|include_dir!|folder\s*=)[^\n]*\b(dist|build|out)\b/.test(code);
  const fronts = files.filter((f) => /^([\w-]+\/){1,3}package\.json$/.test(f) && !ASIDE.test(f)).map((f) => f.slice(0, -"/package.json".length)).filter((d) => (FRONT.test(d) || embeds) && !APART.test(d) && !files.some((f) => /^(dist|build|out)\//.test(f.slice(d.length + 1)) && f.startsWith(`${d}/`) && f.endsWith("index.html")) && (JSON.parse(read(`${d}/package.json`)) as { scripts?: Record<string, string> }).scripts?.["build"]).sort((a, b) => Number(FRONT.test(b)) - Number(FRONT.test(a)));
  return fronts.find((d) => new RegExp(`${d.replace(/^.*\//, "")}/(dist|build|out)\\b`).test(code)) ?? (embeds ? fronts[0] : undefined);
}

/** The pnpm that a workspace's top `package.json` asks for. */
const pnpmOf = (top: string) => /^pnpm@[\d.]+/.exec((JSON.parse(top) as { packageManager?: string }).packageManager ?? "")?.[0] ?? "pnpm@10";

/** The script of the pages in `at` that a program holds: the one that writes them beside the program's own code, where its author has one, else `build`. */
function intoOf(at: string, files: string[], read: (file: string) => string): string {
  const { scripts = {} } = JSON.parse(read(`${at}/package.json`)) as { scripts?: Record<string, string> };
  const beside = (to: string) => to.split("/").reduce((d, s) => (s === ".." ? d.slice(0, -1) : /^\.?$/.test(s) ? d : [...d, s]), at.split("/")).slice(0, -1).map((d) => `${d}/`).join("");
  const into = (run: string) => { const to = /--outDir[= ]["']?(\.\.\/[\w./-]+)/.exec(run)?.[1]; return to !== undefined && files.some((f) => f.startsWith(beside(to)) && /^[^/]+\.(go|rs)$/.test(f.slice(beside(to).length))); };
  return Object.keys(scripts).find((k) => /^[\w:-]+$/.test(k) && into(scripts[k]!)) ?? "build";
}

/** The PHP frameworks whose pages are built by a script of package.json, each by its own program's name: its views, what one asks that build for, where it looks first
 * whether that is there, and the build's own list where it was sent. Then what builds such pages in a project's own Docker files. */
const PAGED: { by: string; views: RegExp; asks: RegExp; looks?: RegExp; made: RegExp }[] = [
  { by: "artisan", views: /^resources\/views\/.*\.blade\.php$/, asks: /@vite\b|\bVite::|\bmix\(\s*['"]/, looks: /public_path\(\s*['"](build\/manifest\.json|mix-manifest\.json|hot)/, made: /^public\/(mix-manifest|(?!vendor\/)[\w./-]+\/manifest)\.json$/ },
  { by: "bin/console", views: /^templates\/.*\.twig$/, asks: /\bencore_entry_\w+\(/, made: /^public\/([\w./-]+\/)?entrypoints\.json$/ },
];
const MAKES_PAGES = /\b(?:npm run|pnpm(?: run)?|yarn(?: run)?|bun run) (?:build|prod|production|dev|watch|hot)\b|\bvite build\b|\bnpx (?:mix|vite)\b|\bencore (?:dev|prod)/;
/** The same of a Laravel project that Vite builds the pages of, whose dev server writes none: it serves them, at an address only its author's computer has. */
const MAKES_VITES = /\b(?:npm run|pnpm(?: run)?|yarn(?: run)?|bun run) (?:build|prod|production)\b|\bvite build\b/;

/** The image that builds a Node project's pages and runs nothing of it: today's Node, or the newest that its node-sass has a program for. */
const builderOf = (its: string) => { const sass = Number(/"node-sass":\s*"[^"\d]*(\d+)/.exec(its)?.[1] ?? 99); return sass < 6 ? 14 : sass < 8 ? 16 : sass < 9 ? 18 : sass < 99 ? 20 : 22; };
/** What its author installs it with, by its lock, and builds it: as strict as at home, where neither an engine's word nor a peer's ended it. The image's Yarn
 * is the first, which refuses a project that names a later one: npm takes that. */
const builtBy = (files: string[], its: string) => `${files.includes("pnpm-lock.yaml") ? "npx -y pnpm@10 install" : files.includes("yarn.lock") && !/"packageManager"\s*:\s*"yarn@[2-9]/.test(its) ? "yarn install --ignore-engines" : "{ npm install --no-audit || npm install --no-audit --no-package-lock --legacy-peer-deps; }"} && npm run build`;

/** What a project's own Docker files run on or copy, that no file of the project is and its author builds by hand before them (`COPY target/app.jar`, `COPY web/dist`, a Laravel
 * view's `@vite`, a Symfony one's Encore): each folder that makes one, "" the top, the image that does, which leaves it alone (`docker build -o`), and the folders it is. */
export function firstOf(files: string[], read: (file: string) => string): { at: string; lines: string[]; out: string[]; pages: boolean }[] {
  const steps = new Map<string, { from: string; run: string; out: Set<string> }>(), dockers = files.filter((f) => /(^|\/)([\w.-]+\.)?Dockerfile(\.[\w-]+)?$/.test(f) && !ASIDE.test(f));
  for (const f of dockers) {
    const own = f.replace(/[^/]*$/, ""), text = read(f).replace(/^\s*#.*$/gm, "").replace(/\\\r?\n/g, " ");
    for (const [, args] of text.matchAll(/^\s*(?:COPY|ADD)\s+(?!.*--from)([^\n[<]+)$/gim)) for (const from of args!.trim().split(/\s+/).filter((a) => !a.startsWith("--")).slice(0, -1)) {
      const [, before = "", made] = /^(?:\.?\/)?((?:[\w@.-]+\/)*?)(target|build\/libs|dist|build|out)(?=\/|$)/.exec(from) ?? [];
      if (!made) continue;
      const tops = [...new Set([own, ""])].map((top) => top + before), says = made === "target" ? ["pom.xml"] : made === "build/libs" ? ["build.gradle", "build.gradle.kts"] : ["package.json"];
      if (tops.some((at) => files.some((x) => x.startsWith(`${at}${made}/`)))) continue;
      const at = tops.find((at) => says.some((x) => files.includes(at + x)));
      if (at === undefined) continue;
      const under = files.filter((x) => x.startsWith(at)).map((x) => x.slice(at.length)), its = (x: string) => read(at + x), by = (from: string, run: string) => (steps.has(at) ? steps.get(at)!.from === from && steps.get(at)!.out.add(made) : steps.set(at, { from, run, out: new Set([made]) }));
      if (made === "target") by(`maven:3-eclipse-temurin-${jdkOf(under, its)}`, "mvn -q -B package -DskipTests");
      else if (made === "build/libs") by(`gradle:jdk${jdkOf(under, its)}`, "if [ -f gradlew ]; then sh gradlew assemble; else gradle assemble; fi");
      else if ((JSON.parse(its("package.json")) as { scripts?: Record<string, string> }).scripts?.["build"]) by(`node:${builderOf(its("package.json"))}`, builtBy(under, its("package.json")));
    }
  }
  const alone = (lines: string[]) => [...kept(lines), "FROM scratch", "COPY --from=build /out/ /"];
  const first = [...steps].map(([at, { from, run, out }]) => ({ at: at.replace(/\/$/, ""), pages: false, out: [...out], lines: alone([`FROM ${from} AS build`, "WORKDIR /app", "COPY . .", `RUN ${run}`, `RUN mkdir /out && cp -r --parents ${[...out].join(" ")} /out`]) }));
  const vites = files.some((f) => /(^|\/)package\.json$/.test(f) && read(f).includes('"laravel-vite-plugin"'));
  const makes = files.some((f) => (dockers.includes(f) || /(^|\/)(docker-)?compose[\w.-]*\.ya?ml$|(^|\/)[\w.-]*(entrypoint|start|init|docker)[\w.-]*\.sh$|(^|\/)(docker-)?entrypoint$/.test(f)) && (vites ? MAKES_VITES : MAKES_PAGES).test(read(f).replace(/^\s*#.*$/gm, "")));
  return [...first, ...(makes ? [] : PAGED.flatMap((of) => files.filter((f) => `/${f}`.endsWith(`/${of.by}`) && !ASIDE.test(f)).map((f) => ({ of, at: f.slice(0, -of.by.length) })))).flatMap(({ of, at }) => {
    const under = files.filter((x) => x.startsWith(at)).map((x) => x.slice(at.length)), its = (x: string) => read(at + x), script = under.includes("package.json") && pagesBy(its("package.json"));
    const asks = (view: string) => of.asks.test(view) && !of.looks?.test(view);
    if (!script || !under.includes("composer.json") || under.some((x) => of.made.test(x)) || !under.some((x) => of.views.test(x) && asks(its(x).replace(/\{#[^]*?#\}/g, "")))) return [];
    const php = phpImage(phpVersionOf(under, its)), packed = `RUN ${halfVendored(under, its) ? "rm -rf vendor; " : ""}${FOLDERS}${ITS_LOCK}${PHP} --no-scripts || true`, out = "RUN mkdir /out && find public -type f -newer /began | tar cf - -T - | tar xf - -C /out";
    const lines = of.by === "artisan" ? [...php.map((l) => l.replace(/^FROM .*/, "$& AS build")), ...COMPOSER, ...LAID_PHP, packed, `RUN touch /began && ${soft(PAGES_MADE)}`, out]
      : [...(under.some((x) => /^(package\.json|[\w.-]+\.config\.[cm]?[jt]s|assets\/.*\.([cm]?[jt]sx?|vue|s?css))$/.test(x) && /\bvendor\//.test(its(x))) ? [...php.map((l) => l.replace(/^FROM .*/, "$& AS vendor")), ...COMPOSER, ...LAID_PHP.slice(0, 3), "COPY . .", packed, `FROM node:${builderOf(its("package.json"))} AS build`, "WORKDIR /app", "COPY --from=vendor /app ."] : [`FROM node:${builderOf(its("package.json"))} AS build`, "WORKDIR /app", "COPY . ."]),
        `RUN touch /began && ${builderOf(its("package.json")) > 16 ? soft(builtBy(under, its("package.json"))).replace(/(?= && npm run build$)/, () => ` && ${OLD}`) : soft(builtBy(under, its("package.json")))}`, out];
    return [{ at: at.replace(/\/$/, ""), pages: true, out: ["public/build"], lines: alone(byScript(lines, script)) }];
  })];
}
/** The script of its `package.json` that builds a PHP project's pages for its visitors: Vite's `build`, or Laravel Mix's. */
const pagesBy = (text: string) => { const { scripts = {} } = JSON.parse(text) as { scripts?: Record<string, string> }; return ["build", "production", "prod"].find((k) => scripts[k]); };
const byScript = (lines: string[], script: string) => (script === "build" ? lines : lines.map((l) => l.replaceAll(`'"build"'`, `'"${script}"'`).replaceAll("npm run build", `npm run ${script}`)));

/** What a PHP framework opens by its settings alone: the driver of its database, and what its own package asks for where no lock says so. */
const FRAMED: [is: RegExp, extensions: string[]][] = [
  [/^codeigniter4\/(framework|codeigniter4)$/, ["intl", "mysqli"]],
  [/^(cakephp\/cakephp|yiisoft\/yii2)$/, ["intl", "pdo_mysql"]],
  [/^craftcms\/cms$/, ["bcmath", "gd", "intl", "pdo_mysql", "pdo_pgsql", "zip"]],
];

/** What PHP is built with beside its own: the databases its code opens, Laravel's and Doctrine's both, and each extension it or a package of it names. */
export function phpOf(files: string[], read: (file: string) => string): string[] {
  type Package = { require?: Record<string, string>; packages?: Package[] };
  const said = (f: string): Package => { try { return files.includes(f) ? JSON.parse(read(f)) as Package : {}; } catch { return {}; } };
  const asks = [said("composer.json"), ...(said("composer.lock").packages ?? [])].flatMap((p) => Object.keys(p.require ?? {}));
  const code = files.filter((f) => f.endsWith(".php") && !ASIDE.test(f)).map(read).join("\n"), both = files.includes("artisan") || asks.some((k) => /^doctrine\/(dbal|orm|doctrine-bundle)$/.test(k));
  const framed = asks.flatMap((k) => FRAMED.find(([is]) => is.test(k))?.[1] ?? []);
  const named = asks.flatMap((k) => /^ext-(amqp|apcu|bcmath|bz2|calendar|exif|gd|gettext|gmp|igbinary|imagick|imap|intl|ldap|memcached|mongodb|mysqli|pcntl|pdo_mysql|pdo_pgsql|pgsql|redis|soap|sockets|xsl|zip)$/i.exec(k)?.[1]?.toLowerCase() ?? []);
  return [...new Set([...(both || /mysql:(host|unix_socket)/.test(code) ? ["pdo_mysql"] : []), ...(both || /pgsql:host/.test(code) ? ["pdo_pgsql"] : []), ...(/\bmysqli(_(real_)?connect)?\s*\(/.test(code) ? ["mysqli"] : []), ...(/\bpg_connect\s*\(/.test(code) ? ["pgsql"] : []), ...(/\bimagecreate\w*\s*\(/.test(code) ? ["gd"] : []), ...(redisOf(files, read) === "phpredis" ? ["redis"] : []), ...(/\bnew \\?ZipArchive\b/.test(code) ? ["zip"] : []), ...(/\bnew \\?(NumberFormatter|IntlDateFormatter|Collator)\b/.test(code) ? ["intl"] : []), ...(/\bbc(add|sub|mul|div|mod|pow|comp)\s*\(/.test(code) ? ["bcmath"] : []), ...framed, ...named])].sort();
}

const extensionsOf = (files: string[], read: (file: string) => string): string[] => {
  const its = phpOf(files, read);
  if (jobsOf(files, read).length) its.push(...["pcntl"].filter((k) => !its.includes(k)));
  if (phpVersionOf(files, read) === "8.6") its.push("mbstring");
  return its.length ? ["ADD --chmod=755 https://github.com/mlocati/docker-php-extension-installer/releases/latest/download/install-php-extensions /usr/local/bin/", `RUN install-php-extensions ${its.join(" ")}`] : [];
};

/** Ruby 2.6 and 2.7 come with a Bundler that takes a gem's build for Ruby 3 where no lock file names one, and ends there (`pg`, `prism`: 1 Jan); the last one for them does not. */
const GEMS = "RUN gem update --system 3.4.22 -N";
/** The Ruby a folder names, as its official image's tag: exactly that one, or the newest its `~>` or `>=` takes; 3 when none can be read. */
export function rubyOf(files: string[], read: (file: string) => string): string {
  const of = (f: string) => (files.includes(f) ? read(f) : "");
  const [, how = "", version] = /^\s*ruby\s*\(?\s*["'](~>|>=|=)?\s*(\d+(?:\.\d+)*)["']\s*\)?\s*(?:#.*)?$/m.exec(of("Gemfile")) ?? [undefined, undefined, /^(?:ruby-)?(\d+(?:\.\d+)*)\s*$/.exec(of(".ruby-version"))?.[1]];
  if (!version) return "3";
  const parts = version.split(".");
  return how === ">=" ? parts[0]! : how === "~>" ? parts.slice(0, Math.max(1, parts.length - 1)).join(".") : version;
}

/** What `up` puts beside a Django project (`module`, its settings) whose host it is to allow: its own settings, and the one address
 * it has here. An empty list under DEBUG lets the machine itself in, and still does. Its styles and scripts it serves
 * itself, where nothing of its own does (29 Dec: two of four unseen projects came online without them). DEBUG stays as it is, since a project may serve its uploads by it. */
export const DJANGO = (module: string, host: string) => `# Put here by \`npx withruntime up\`: this project's own settings, and the address it has on Runtime.
import importlib, os
_its = vars(importlib.import_module(os.environ.get("RUNTIME_DJANGO_SETTINGS") or "${module}"))
globals().update({k: v for k, v in _its.items() if k.isupper()})
ALLOWED_HOSTS = [*(_its.get("ALLOWED_HOSTS") or (_its.get("DEBUG") and [".localhost", "127.0.0.1", "[::1]"]) or []), "${host}"]
DEFAULT_EXCEPTION_REPORTER = _its.get("DEFAULT_EXCEPTION_REPORTER") or "runtime_settings.ErrorPage"
_url, _between = _its.get("STATIC_URL") or "/", [*(_its.get("MIDDLEWARE") or [])]
if _url != "/" and "//" not in str(_url) and any(a.startswith("django.contrib.staticfiles") for a in _its.get("INSTALLED_APPS") or []) and not any("whitenoise" in m.lower() for m in _between):
    _first = "django.middleware.security.SecurityMiddleware"
    _at = _between.index(_first) + 1 if _first in _between else 0
    MIDDLEWARE = [*_between[:_at], "runtime_settings.statics", *_between[_at:]]
def _statics():
    # Its styles and scripts, which its author's runserver serves and gunicorn does not.
    from inspect import iscoroutinefunction
    from django.conf import settings
    from django.contrib.staticfiles import finders
    from django.views.static import serve
    url, top = settings.STATIC_URL, os.getcwd()
    gathered, uploads = (os.path.abspath(p) if p else None for p in (settings.STATIC_ROOT, settings.MEDIA_ROOT))
    within = lambda it, of: (it + "/").startswith(of.rstrip("/") + "/")
    def file(request):
        path = request.path[len(url):]
        parts = path.split("/")
        if request.method not in ("GET", "HEAD") or not request.path.startswith(url) or any(not p or (p[0] == "." and p != ".well-known") for p in parts): return None
        for find in (lambda: gathered and os.path.join(gathered, path), lambda: finders.find(path)):
            at = find()
            if not at or not os.path.isfile(at): continue
            of = os.path.abspath(at)
            for p in reversed(parts):
                if os.path.basename(of) != p: break
                of = os.path.dirname(of)
            # A project that names its whole folder shows what a page is made of, never its code or its database; uploads kept in there are its own to show.
            if (within(top, of) or os.path.exists(os.path.join(of, "manage.py"))) and not at.lower().endswith((".css", ".js", ".mjs", ".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".ico", ".woff", ".woff2", ".ttf", ".otf", ".eot")): continue
            if uploads and uploads != of and within(uploads, of) and within(os.path.abspath(at), uploads): continue
            return serve(request, os.path.basename(at), document_root=os.path.dirname(at))
    def statics(get_response):
        if not iscoroutinefunction(get_response): return lambda request: file(request) or get_response(request)
        from asgiref.sync import sync_to_async
        async def answer(request): return (request.path.startswith(url) and await sync_to_async(file)(request)) or await get_response(request)
        return answer
    statics.sync_capable = statics.async_capable = True
    return statics
def __getattr__(name):
    if name == "statics": return _statics()
    # With DEBUG on, Django's error page shows every visitor these settings and the values in hand. Here it is its plain one, and the log says why.
    if name != "ErrorPage": raise AttributeError(name)
    from django.views import debug, defaults
    class ErrorPage(debug.ExceptionReporter):
        def get_traceback_html(self): return super().get_traceback_html() if self.is_email else defaults.server_error(self.request).content.decode()
        def get_traceback_text(self): return super().get_traceback_text() if self.is_email else "Server Error (500)"
    return ErrorPage
if __name__ == "__main__":
    # Before the server: a SQLite database that is not there yet is made by the project's own migrations, and says inside that it was. No other is opened.
    import django, sqlite3
    django.setup()
    from django.core.management import call_command
    from django.db import connection
    at = str(connection.settings_dict["NAME"]) if connection.vendor == "sqlite" else ""
    if at and ":memory:" not in at and "mode=memory" not in at:
        at = os.path.abspath(at[5:].split("?")[0] if at.startswith("file:") else at)
        if not os.path.exists(at) or not os.path.getsize(at):
            os.makedirs(os.path.dirname(at), exist_ok=True)
            made = sqlite3.connect(at)
            made.execute("PRAGMA application_id = %d" % int.from_bytes(b"RUNT", "big"))
            made.close()
        with open(at, "rb") as f: ours = f.read(72)[68:] == b"RUNT"
        if ours: call_command("migrate", run_syncdb=True, interactive=False, verbosity=0)
`;

/** The image that the Dockerfile `dockerfile` builds in the folder `context`, each a path from the top; it opens `port` where it names none. */
export function imageOf(dockerfile: string, context: string, read: (file: string) => string, port = portOf(read(dockerfile))): Project {
  return service(`build:\n      context: ${context || "."}\n      dockerfile: ${context && context !== "." && dockerfile.startsWith(`${context}/`) ? dockerfile.slice(context.length + 1) : dockerfile}`, port);
}

/** The project in a folder of `files`, each read by `read`; undefined when nothing here says how it runs. `shares`: the port of
 * the container of its own that a Node project runs in already ([`sharesOf`]). */
export function projectOf(files: string[], read: (file: string) => string, shares?: string, visited = false): Project | undefined {
  const its = itsProjectOf(files, read, shares, visited), installs = its?.kind === "app" || (its?.kind === "site" && its.build) ? installsOf(files, read) : undefined;
  if (its && its.kind !== "compose" && installs) return { ...its, build: [installs, its.build].filter(Boolean).join(" && ") };
  return its?.kind === "compose" && its.text ? { ...its, text: inPuma(sealed(springs(settled(its.text, files, read), files, read), files, read), files, read) } : its;
}
function itsProjectOf(files: string[], read: (file: string) => string, shares: string | undefined, visited: boolean): Project | undefined {
  const has = (f: string) => files.includes(f);
  const stacks = files.filter((f) => /^(docker-)?compose(\.override)?\.ya?ml$/.test(f));
  const [own, over] = [stacks.filter((f) => !f.includes("override")), stacks.find((f) => f.includes("override"))];
  if (stacks.length) {
    const program = own.length === 1 && (!over || over === "compose.override.yaml") && storesOf(stacks.map(read).join("\n")) ? programOf(files.filter((f) => !stacks.includes(f)), read) : undefined;
    const more = over && read(over).replace(/\r/g, "").replace(/^(\s+-\s*)["']?(\d+)["']?[ \t]*$/gm, '$1"$2:$2"');
    if (program?.kind !== "compose" || !program.beside) return program || { kind: "compose" };
    const text = more ? more.replace(/^services:[ \t]*\n/m, () => program.beside!.text) : program.beside.text;
    return { ...program, beside: { ...program.beside, text: toldOwn(text, [read(own[0]!), ...(more ? [more] : [])], files.filter((f) => !stacks.includes(f)), read, has(".env") ? read(".env") : "") } };
  }
  const code = files.filter((f) => !ASIDE.test(f) && !/(^|\/)(node_modules|dist|build)\//.test(f) && /\.([cm]?[jt]s|py)$/.test(f));
  const reader = /^worker:\s*(\S.*)$/m.exec(has("Procfile") ? read("Procfile") : "")?.[1], site = !reader && files.some((f) => /^([\w-]+\/)?manage\.py$/.test(f) && !ASIDE.test(f) && /DJANGO_SETTINGS_MODULE/.test(read(f)));
  const works = !visited && !shares && !site && !files.includes("index.html") && !answers(code.map(read).join("\n"));
  const apart = files.filter((f) => /\/(requirements\.txt|pyproject\.toml)$/.test(f)).map((f) => f.replace(/[^/]*$/, ""));
  const python = files.filter((f) => /^([\w-]+\/){0,2}[\w-]+\.py$/.test(f) && !ASIDE.test(f) && !apart.some((d) => f.startsWith(d)));
  const deploy = deployOf(files, read);
  if (has("Dockerfile") && (/^\s*EXPOSE\b/im.test(read("Dockerfile")) || !(has("package.json") ? speaks(ownCode(files, /(?<!\.d)\.[cm]?[jt]s$/).map(read).join("\n")) : spokenOf(files, read)))) {
    const last = read("Dockerfile").replace(/^\s*#.*$/gm, "").split(/^\s*FROM\s/im).at(-1)!;
    if (deploy && !/^\s*CMD\b/im.test(last) && /^\s*ENTRYPOINT\s*\[\s*"[^",]+"\s*\]/im.test(last)) return { kind: "compose", in: deploy };
    const its = service("build: .", portOf(read("Dockerfile")));
    const opens = works && !/^\s*EXPOSE\b/im.test(read("Dockerfile")) && (reader || readerOf(python, read) || (has("package.json") && nodeOf(files, read, undefined, undefined, true)));
    return opens && (typeof opens === "string" || (opens.kind === "app" && opens.worker)) && its.kind === "compose" ? { kind: "compose", worker: true, text: its.text!.replace(/^    ports: .*\n/m, "") } : its;
  }
  const told = /^web:\s*(\S.*)$/m.exec(has("Procfile") ? read("Procfile") : "")?.[1];
  const render = renderOf(has("render.yaml") ? read("render.yaml") : "");
  if (render.dockerfile && has(render.dockerfile)) return imageOf(render.dockerfile, render.context ?? ".", read, /^\s*EXPOSE\s+(\d+)/im.exec(read(render.dockerfile))?.[1] ?? "10000");
  const web = told ?? (render.start && !render.root ? render.start : undefined);
  const library: Record<string, () => boolean> = { "go.mod": () => !files.some((f) => f.endsWith(".go") && !ASIDE.test(f) && /^package main\b/m.test(read(f))), Gemfile: () => !["config.ru", "bin/rails", "app.rb"].some(has) && (files.some((f) => /^[^/]+\.gemspec$/.test(f)) || /^\s*(gemspec\b|gem\s*\(?["']fastlane)/m.test(read("Gemfile")) || !has("Procfile") && !files.some((f) => /^[^/]+\.rb$/.test(f) && /sinatra|webrick|rack|roda|puma|TCPServer/i.test(read(f)))),
    "composer.json": () => !/"type"\s*:\s*"project"/.test(read("composer.json")) && !files.some((f) => /^(artisan|bin\/console|[^/]+\.php|([\w-]+\/){1,2}index\.php)$/.test(f) && !ASIDE.test(f)),
    "Cargo.toml": () => { const its = files.filter((f) => /(^|\/)Cargo\.toml$/.test(f)).map(read).join("\n"); return !(/^\s*\[\[bin\]\]/m.test(its) || files.some((f) => /(^|\/)src\/(main\.rs$|bin\/)/.test(f))) || WINDOWS.test(its) && !WEB_CRATE.test(its) && !files.some((f) => f.endsWith(".rs") && !ASIDE.test(f) && /\bTcpListener\b/.test(read(f))); } };
  for (const f of ["pom.xml", "build.gradle", "build.gradle.kts"]) library[f] = () => (!files.some((x) => x.startsWith("src/main/")) && rootedOf(files, read).length > 0) || files.some((x) => /(^|\/)build\.gradle(\.kts)?$/.test(x) && /com\.android\.|android\.application|libs\.plugins\.android/.test(read(x))) || !(tomcatOf(files, read) || files.some((x) => /\.(java|kt|groovy)$/.test(x) && !/(^|\/)(test|tests)\//.test(x) && MAINS.test(read(x))));
  const examples = files.filter((f) => /(^|\/)src\/main\/resources\/application\.\w+$/.test(configOf(f) ?? "")).filter((f, i, all) => !files.some((x) => x.replace(/\.\w+$/, "") === configOf(f)!.replace(/\.\w+$/, "")) && all.findIndex((x) => configOf(x) === configOf(f)) === i);
  const other = OTHERS.find(([file]) => has(file) && !(web === undefined && library[file]?.()));
  const scripts = other && has("package.json") ? ((JSON.parse(read("package.json")) as { scripts?: Record<string, string> }).scripts ?? {}) : {};
  const assets = !other || !has("package.json") || other[0] === "composer.json" ? [] : [other[1][0]!.includes("alpine") ? "RUN apk add --no-cache nodejs npm" : "COPY --from=node:22-slim /usr/local/ /usr/local/", `RUN npm install -g yarn --force && npm install --no-audit${scripts["build"] && other[0] !== "Gemfile" ? " && npm run build" : ""}`];
  if (other && (!has("package.json") || (other[0] === "composer.json" && has("artisan")) || (!scripts["start"] && SERVES[other[0]]!(files, read)))) {
    const module = /^build\.gradle/.test(other[0]) ? gradleOf(files, read) : undefined;
    const held = /^(go\.mod|Cargo\.toml)$/.test(other[0]) ? heldOf(files, read) : undefined, shared = held && has("pnpm-workspace.yaml") && /"workspace:/.test(read(`${held}/package.json`)) ? `CI=1 npx -y ${pnpmOf(has("package.json") ? read("package.json") : "{}")}` : undefined, install = held && (files.includes(`${held}/pnpm-lock.yaml`) ? "pnpm install" : files.includes(`${held}/yarn.lock`) ? "npx -y yarn@1 install" : "bun install");
    const main = other[0] === "go.mod" ? goMainOf(files, read) : undefined, tomcat = /^(pom\.xml|build\.gradle)/.test(other[0]) ? tomcatOf(files, read) : undefined, needs = other[0] === "Cargo.toml" ? cratesNeed(files, read) : /^ {4}ruby-vips /m.test(has("Gemfile.lock") ? read("Gemfile.lock") : "") ? ["libvips"] : [];
    const builtFirst = other[0] === "composer.json" && has("bin/console") && firstOf(files, read).some(({ at, pages }) => pages && !at);
    const its = image([...(held ? ["FROM node:22 AS pages", "RUN npm i -g bun pnpm@10", "WORKDIR /app", "COPY ./ ./", shared ? `RUN ${shared} install --no-frozen-lockfile && ${shared} --filter './${held}^...' --if-present run build && ( cd ${held} && npm run ${intoOf(held, files, read)} ) && find . -name node_modules -prune -exec rm -rf {} +` : `RUN cd ${held} && ${install} && npm run ${intoOf(held, files, read)} && rm -rf node_modules`] : []), ...(module === undefined ? other[1].filter((l) => !builtFirst || !l.includes(PAGES_HERE)) : other[1].map((l) => (l.startsWith("RUN ") ? `RUN if [ -f gradlew ]; then sh gradlew ${module && `:${module.replaceAll("/", ":")}`}:installDist; else gradle ${module && `:${module.replaceAll("/", ":")}`}:installDist; fi && cp -r "$(find ${module || "."}/build/install -mindepth 1 -maxdepth 1 -type d | head -1)" /program` : l))).flatMap((l) => (l === "PHP" ? [...phpImage(phpVersionOf(files, read)), ...COMPOSER] : l === "PHP_EXTENSIONS" ? extensionsOf(files, read) : l === "CARGO" ? [CARGO(crateOf(files, read))] : /^FROM (rust|ruby):/.test(l) && needs.length ? [l, `RUN apt-get update && apt-get install -y --no-install-recommends ${needs.join(" ")}`] : l === "FROM golang:1-alpine" && asksItsBuild(files, read) ? [l, "RUN apk add --no-cache git && git config --system --add safe.directory '*'"] : l === "COPY . ." ? [held ? "COPY --from=pages /app/ ./" : l, ...examples.map((f) => `RUN cp '${f}' '${configOf(f)}'`), ...(shared ? [] : assets)] : [l])).map((l) => l.replace("RUN HALF", halfVendored(files, read) ? "RUN rm -rf vendor; " : "RUN ").replace("RUBY", rubyOf(files, read)).replace("JDK", jdkOf(files, read)).replace("./... | head -1 > /tmp/main", main ? `./${main} > /tmp/main` : "$&")).flatMap((l) => (other[0] === "composer.json" && has("package.json") ? byScript([l], pagesBy(read("package.json")) ?? "build") : [l])).flatMap((l) => (/^FROM ruby:2\.[67]\b/.test(l) && !files.includes("Gemfile.lock") ? [l, GEMS] : [l])), ...(tomcat ? TOMCAT(tomcat) : []), `CMD ${other[2] ?? ""}${web && other[2] ? web : other[0] === "go.mod" && /^\s*(require\s+)?go\.laravel\.com\s/m.test(read("go.mod")) ? LARAVEL : tomcat ? TOMCAT_STARTS : module === undefined ? `${other[3]}${/^(go\.mod|Cargo\.toml)$/.test(other[0]) && !main && servesBy(files, read) ? " serve" : ""}` : `exec "$(find /program/bin -type f ! -name '*.bat' | head -1)"`}`]);
    const jobs = other[0] === "composer.json" ? jobsOf(files, read) : [], told = (line: string) => line.replaceAll("$", "$$$$");
    if (jobs.length && its.kind === "compose") return { ...its, text: its.text!.replace(told(PHP_SERVES), () => told(besideIt(PHP_SERVES, jobs))) };
    return has("bin/console") && its.kind === "compose" ? { ...its, text: its.text!.replace(/^    env_file: .*\n/m, "") } : its;
  }
  const built = has("package.json") && ((JSON.parse(read("package.json")) as { scripts?: Record<string, string> }).scripts ?? {})["start"] ? undefined : languageOf(files, read);
  if (built) return image([...built.lines, `CMD ${built.start}`]);
  const graphs = web === undefined && has("langgraph.json"), envs = graphs && /"env"\s*:\s*"([\w./-]+)"/.exec(read("langgraph.json"))?.[1], filed = envs ? `touch ${envs} && ` : "";
  if (has("package.json")) {
    const serves = graphs && !(JSON.parse(read("package.json")) as { scripts?: Record<string, string> }).scripts?.["start"] ? `${filed}npx -y @langchain/langgraph-cli dev ${GRAPHS}` : undefined, its = serves && nodeOf(files, read, serves);
    if (its && its.kind === "app") return { ...its, web: serves };
    const node = nodeOf(files, read, web, shares, works && web === undefined ? reader ?? true : undefined);
    if (node?.kind === "app" && web && !told) return { ...node, web };
    const made = !node || (node.kind === "site" && !node.build) ? writtenOf(files, read) : undefined;
    return made ? { kind: "site", ...made } : node;
  }
  const space = spaceOf(files, read), old = !has("uv.lock") && python.some((f) => MCP_1.test(read(f))) ? `{ [ ! -f requirements.txt ] || printf '\\nmcp<2\\n' >> requirements.txt; }` : undefined, list = [web ? undefined : listOf(files, read), old].filter(Boolean).join(" && ") || undefined, asksUv = files.some((f) => /^(pyproject|uv)\.toml$/.test(f) && /^\s*required-version\s*=/m.test(read(f)));
  const spoken = web === undefined && !graphs ? spokenOf(files, read) : undefined;
  if (spoken) return BRIDGED(spoken, list);
  const reads = works && web === undefined && !graphs ? reader ?? readerOf(python, read) : undefined;
  if (reads) return { kind: "app", worker: true, web: reads, ...(list && { build: list }) };
  const downs = files.filter((f) => /^[\w-]+\/manage\.py$/.test(f) && !ASIDE.test(f) && !apart.some((d) => f.startsWith(d)));
  const under = !web && !has("manage.py") && downs.length === 1 && files.some((f) => /^(requirements([-_.]\w+)?\.txt|requirements\/\w+\.txt|uv\.lock|Pipfile\.lock|pyproject\.toml)$/.test(f)) && !files.some((f) => /^[^/]+\/package\.json$/.test(f)) ? downs[0]!.slice(0, -"manage.py".length) : "";
  const served: Project | undefined = graphs ? { kind: "app", web: `${filed}uv run --no-project${asksUv ? " --no-config" : ""} --python python3 --with 'langgraph-cli[inmem]' langgraph dev ${GRAPHS}` } : undefined;
  const program: Project | undefined = web ? { kind: "app", web } : served && (/"http"\s*:/.test(read("langgraph.json")) || !python.length) ? served : pythonOf(under ? files.flatMap((f) => (f.startsWith(under) && f.endsWith(".py") ? f.slice(under.length) : [])) : python, (f) => read(under + f), asksUv, files.filter((f) => /^(requirements([-_.]\w+)?\.txt|requirements\/\w+\.txt|(uv|poetry|Pipfile)\.lock|pyproject\.toml)$/.test(f)).map(read).join("\n"), space.begins) ?? served;
  const first = [list, space.lists].filter(Boolean).join(" && "), its = first && program?.kind === "app" ? { ...program, build: first } : program;
  const django = /DJANGO_SETTINGS_MODULE["']\s*,\s*["']([\w.]+)["']/.exec(has(`${under}manage.py`) ? read(`${under}manage.py`) : "")?.[1];
  if (django && its?.kind === "app") {
    const gather = files.some((f) => /settings.*\.py$/.test(f) && /^\s*STATIC_ROOT\s*=/m.test(read(f))) ? "python manage.py collectstatic --noinput && " : "";
    return { ...its, web: `${under && `export PYTHONPATH=$PWD && cd ${under.slice(0, -1)} && `}export RUNTIME_DJANGO_SETTINGS=$DJANGO_SETTINGS_MODULE DJANGO_SETTINGS_MODULE=runtime_settings; ${gather}${its.web}`, django };
  }
  if (web) return { kind: "app", ...(!told && { web }), ...(old && { build: old }) };
  if (its || graphs) return its;
  const alone = scriptOf(files, read), made = alone ? undefined : writtenOf(files, read);
  if (alone || made) return alone ?? { kind: "site", ...made };
  if (python.length) return its;
  if (pagesOfPhp(files, read)) return image([...phpImage(files.includes(".php-version") ? phpVersionOf(files, read) : PHP_NOW), ...extensionsOf(files, read), "WORKDIR /app", "COPY . .", HIDDEN, `CMD ${PHP_SERVES}`]);
  if (has("index.html")) return { kind: "site" };
  const only = files.filter((f) => /^[^/]+\.html?$/i.test(f));
  return only.length === 1 && stands(read(only[0]!)) ? { kind: "site", build: `mkdir -p .page && find . -mindepth 1 -maxdepth 1 ! -name '.*' -exec cp -r -t .page {} + && cp ${only[0]!.replace(/[^\w./-]/g, "\\$&")} .page/index.html`, out: ".page" } : undefined;
}

/** A server in one file of JavaScript, TypeScript or Go with no list of its packages: its author's own computer has them. Bun fetches what it asks for as it starts. */
function scriptOf(files: string[], read: (file: string) => string): Project | undefined {
  const main = ["server", "index", "app", "main"].flatMap((n) => ["js", "mjs", "cjs", "ts"].map((e) => `${n}.${e}`)).find((f) => files.includes(f) && begunBy(f, files, read).some((x) => /\.listen\(|\bBun\.serve\(/.test(read(x))));
  if (!main) {
    const go = files.some((f) => /^[^/]+\.go$/.test(f) && /^package main\b/m.test(read(f)) && /"net\/http"|gin-gonic\/gin|labstack\/echo|gofiber\/fiber|go-chi\/chi/.test(read(f))), [, lines, , start] = OTHERS.find(([file]) => file === "go.mod")!;
    return go ? image([...lines.flatMap((l) => (l === "COPY . ." ? [l, "RUN go mod init app && go mod tidy"] : [l])), `CMD ${start}`]) : undefined;
  }
  const code = begunBy(main, files, read).map(read).join("\n"), adds = [...new Set([...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*)["']((?:@[\w.-]+\/)?[\w.-]+)[^"'\n]*["']/g)].map(([, m]) => m!).filter((m) => !/^(\.|node$|bun$|npm$|jsr$|https?$)/.test(m) && !BUILTIN.has(m)))];
  const by = main.endsWith(".ts") || /\bBun\./.test(code) ? "bun" : "node";
  return { kind: "app", ...(adds.length && { adds: { names: adds, web: `${by} ${main}` } }), web: `${adds.length ? "bun" : by} ${main}` };
}

/** What a Procfile runs beside its `web:`: each worker's name and command. Never a build's watcher or a console of its author's own. */
export const workersOf = (files: string[], read: (file: string) => string): [name: string, command: string][] => {
  const said = files.includes("Procfile") ? [...read("Procfile").replace(/\r/g, "").matchAll(/^([\w-]+):[ \t]*(\S.*)$/gm)].map(([, k, v]) => [k!.toLowerCase(), v!.trim()] as [string, string]) : [];
  return said.some(([k]) => k === "web") ? said.filter(([k]) => /worker|sidekiq|celery|consumer|^(clock|scheduler|beat|cron|queues?|jobs?|bot)$/.test(k)) : [];
};

/** What each of a Procfile's workers is in the file [`working`] writes. */
const BESIDE_WEB = /^  runtime-[\w-]+:\n    extends: \{service: runtime-app\}$/m;
/** A program beside its databases ([`besides`]) with its `workers`: each its own image, settings and databases again, told a port of its own, as one
 * that answers a health check would take its `web:`'s. With `web:` alone its jobs wait for ever. */
const working = (its: Project, workers: [string, string][]): Project => (its.kind !== "compose" || !its.beside || !workers.length ? its : { ...its, beside: { ...its.beside, text: its.beside.text
  + workers.map(([name, run], i) => `  runtime-${name}:\n    extends: {service: runtime-app}\n    command: ${JSON.stringify(["sh", "-c", run.replaceAll("$", "$$$$")])}\n    environment: {PORT: "${8090 + i}"}\n`).join("") } });

/** The one package that PyPI has not and a Python project's list names: Emergent's own, which the apps it writes use. It alone is asked of where Emergent has it, and all it needs of PyPI. */
const theirsOf = (files: string[], read: (file: string) => string): string => {
  const list = files.includes("requirements.txt") ? read("requirements.txt") : "", its = /^\s*(emergentintegrations(?:\s*[=<>~!]=?\s*[\w.]+)?)/m.exec(list)?.[1]?.replace(/\s/g, "");
  return its && !/^\s*--(extra-)?index-url/m.test(list) ? `uv pip install --python .venv/bin/python --no-deps --default-index https://d33sy5i8bnduwe.cloudfront.net/simple/ '${its}' && ` : "";
};

/** The program of `files` beside the databases its Compose file runs, its Procfile's workers with it: an image that builds from the top, else what its files say, in an
 * image of its own. `behind`: its own pages ask it, as `localhost`. None for pages alone. */
export function programOf(files: string[], read: (file: string) => string, behind = false, as?: Project): Project | undefined {
  const its = webOf(files, read, behind, as);
  if (!its || files.includes("artisan")) return its;
  const named = workersOf(files, read), queue = !named.length && !files.includes("Procfile") && its.kind === "compose" && its.beside && !its.worker ? queueOf(files, read) : undefined;
  return queue && its.kind === "compose" ? { ...its, beside: { ...its.beside!, text: its.beside!.text.replace(/^( +CMD (?:export RUNTIME_[^;]*; )?(?:python manage\.py migrate --noinput && )?)(.+)$/m, (_, lead: string, serves: string) => lead + besideIt(serves.replaceAll("$$", "$"), [queue]).replaceAll("$", "$$$$")) } } : working(its, named);
}
/** The command that starts an app of `files` whose [`Project`] names none, as its machine reads them. */
export function startOf(files: string[], read: (file: string) => string, worker: boolean): string {
  const kind = worker ? "worker" : "web", line = files.includes("Procfile") ? new RegExp(`^${kind}:[ \\t]*(\\S.*)$`, "m").exec(read("Procfile"))?.[1] : undefined;
  if (line) return line;
  if (!files.includes("package.json")) return `python3 ${worker ? "worker" : "app"}.py`;
  const { start = "node server.js" } = (JSON.parse(read("package.json")) as { scripts?: { start?: string } }).scripts ?? {};
  return `npm start (${start})`;
}
/** How `its`, the app of `files`, begins. */
export function beginsOf(its: Extract<Project, { kind: "app" }>, files: string[], read: (file: string) => string, behind: boolean): string {
  const node = files.includes("package.json") || /^(cd \S+ && )?(node|bun|npm|pnpm|yarn|npx) /.test(its.web ?? "");
  return (its.django ? its.web!.replace(behind ? /export RUNTIME_[^;]*; / : /(?<=export RUNTIME_[^;]*; )/, "python manage.py migrate --noinput && ") : its.web) ?? (/^web:\s*(\S.*)$/m.exec(files.includes("Procfile") ? read("Procfile") : "")?.[1] ?? (node ? "npm start" : "python app.py"));
}
function webOf(files: string[], read: (file: string) => string, behind: boolean, as?: Project): Project | undefined {
  const rooted = as || files.includes("Dockerfile") ? undefined : rootedOf(files, read)[0];
  if (rooted) return besides((rootedService(rooted, read) as { text: string }).text);
  const its = as ?? projectOf(files, read);
  if (its?.kind === "compose") return its.text ? besides(its.text) : undefined;
  if (its?.kind !== "app") return undefined;
  const listed = files.includes("package.json"), start = beginsOf(its, files, read, behind), node = listed || /^(cd \S+ && )?(node|bun|npm|pnpm|yarn|npx) /.test(start);
  const run = `${its.migrate ? `${its.migrate} && ` : ""}${start}`;
  const lines = node ? nodeImage(["WORKDIR /app", "COPY . .", ...(its.adds ? [`RUN bun add ${its.adds.names.join(" ")}`] : []), ...(listed || its.build ? [`RUN ${!its.build ? "bun install" : /\b(?:(?:bun|npm|pnpm(?:@\S+)?|yarn(?:@1)?) install|npm ci)\b(?! --(package-lock|lockfile)-only)/.test(its.build) || !listed ? its.build : `${its.build} && bun install`}`] : []), ...browserOf(files, read)], its.adds?.web ?? run) : ["FROM python:3.12", "RUN pip install --no-cache-dir uv", "WORKDIR /app", "COPY . .", ...(its.build ? [`RUN ${its.build}`] : []), `RUN uv venv ${its.once ? "--seed " : ""}.venv && if [ -f uv.lock ]; then uv sync --frozen --no-dev; elif [ -f requirements.txt ]; then ${theirsOf(files, read)}uv pip install --python .venv/bin/python -r requirements.txt; fi`, ...browserOf(files, read), "ENV PATH=/app/.venv/bin:/usr/local/bin:/usr/bin:/bin", ...(its.once ? [`RUN ${its.once}`] : []), `CMD ${run}`];
  return { ...besides((image(lines) as { text: string }).text), ...(its.worker && { worker: true as const }), ...(its.django && !behind && { django: its.django }), ...(its.left && { left: its.left }) };
}

/** `project` beside the databases its files read the address of and nothing runs ([`storesFor`]): a program alone, never pages or its own Compose
 * file. `there`: the two files an `up` before wrote for it, which say every database and address they said, so no change of its code ever leaves
 * one's rows behind. */
export function storedOf(project: Project, files: string[], read: (file: string) => string, given: string[] = [], there?: [stores: string, program: string], behind = false, as?: Project): { stored?: Project } {
  if (project.kind === "site" || (project.kind === "compose" && !project.text)) return {};
  const needs = storesFor(files, read, given);
  const works = (workersOf(files, read).length > 0 || (project.kind === "app" && !project.worker && !files.includes("Procfile") && queueOf(files, read) !== undefined)) && !files.some((f) => /^(artisan|config\.ru)$/.test(f)) && (given.some((k) => /_(UR[IL]|DSN|HOST)$/.test(k)) || Object.keys(needsOf(files, read).database).length > 0);
  const its = needs || there || works ? programOf(files, read, behind, as) : undefined;
  if (its?.kind !== "compose" || !its.beside || (its.django && !needs && !there)) return {};
  const was = Object.fromEntries([...(there?.[0] ?? "").matchAll(/^  (\w+):\n((?:    .*\n)+)/gm)].filter(([, name]) => name !== "page" && name !== "front").map(([, name, text]) => [name!, text!]));
  const services = { ...needs?.services, ...was }, held = new Map([...Object.entries(needs?.env ?? {}).map(([k, v]) => [k, JSON.stringify(`\${${k}:-${v}}`)] as const), ...[...(there?.[1] ?? "").matchAll(/^      (\w+): ("\$\{\1:-.*\}")$/gm)].filter(([, k]) => !its.beside!.text.includes(`      ${k}: `)).map(([, k, v]) => [k!, v!] as const)]);
  const after = Object.keys(services), kept = Object.values(services).flatMap((text) => [...text.matchAll(/"([\w-]+):\/[^"]*"/g)].map(([both, name]) => ({ both, name: name! }))), sockets = kept.filter(({ name }) => name.endsWith("-socket")).map(({ both }) => both);
  const lines = [`${after.length ? `    depends_on: {${after.map((s) => `${s}: {condition: service_healthy}`).join(", ")}}\n` : ""}${sockets.length ? `    volumes: [${sockets.join(", ")}]\n` : ""}    environment:\n`, ...[...held].map(([k, v]) => `      ${k}: ${v}\n`)].join("");
  return { stored: { kind: "compose", ...(its.worker && { worker: true as const }), ...(its.django && { django: its.django }), beside: { text: inPuma(springs(settled(its.beside.text, files, read), files, read).replace(/^    environment:\n/m, () => lines), files, read), port: its.beside.port }, needs: there ? {} : needs?.names ?? {},
    stores: `services:${after.length ? "" : " {}"}\n${after.map((s) => `  ${s}:\n${services[s]}`).join("")}${after.length ? `volumes: {${kept.map(({ name }) => `${name}: {}`).join(", ")}}\n` : ""}` } };
}

const STACKS = /^(docker-)?compose(\.override)?\.ya?ml$/;
/** What runs the program of a folder, `text`, as it does from the top of the project that folder is `at` in. */
export const movedTo = (text: string, at: string) => text.replace(/^secrets:\n(?: {2}\w+: .*\n)+/, "").replace(/^ {6}secrets: \[.*\]\n/m, "").replace("      context: .\n", `      context: ./${at}\n`).replace("    build: .\n", `    build: ./${at}\n`).replaceAll(/\{path: \.env(?=[.,])/g, `{path: ${at}/.env`);

/** The image of `dockerfile`, built from the top of its folder. */
const rootedService = (dockerfile: string, read: (file: string) => string) => service(`build:\n      context: .\n      dockerfile: ${dockerfile}`, portOf(read(dockerfile)));

/** The folders of a project, to two deep, that run by themselves, where its own top says nothing: each by the file that names its
 * packages or its image, the outermost of each branch. None of its tests, documents or examples, and none whose Compose file reaches out of it. */
export function inside(files: string[], read: (file: string) => string, of = (f: string) => !ASIDE.test(f)): string[] {
  const at = [...new Set(files.filter((f) => of(f) && !(/(^|\/)assets\//.test(f) && files.includes(`${f.replace(/(^|\/)assets\/.*$/, "$1")}mix.exs`))).flatMap((f) => /^((?:[^/]+\/){1,2})((docker-)?compose\.ya?ml|Dockerfile|Procfile|package\.json|requirements\.txt|pyproject\.toml|manage\.py|go\.mod|Cargo\.toml|Gemfile|composer\.json|pom\.xml|build\.gradle(?:\.kts)?|[^/]+\.(?:slnx?|[cf]sproj|cabal)|mix\.exs|build\.sbt|project\.clj|deps\.edn|Package\.swift|pubspec\.yaml|deno\.jsonc?|stack\.yaml|(?:app|server|plumber)\.R|shard\.yml|build\.zig|gleam\.toml)$/.exec(f)?.[1] ?? []))].sort();
  const runs = at.filter((d) => {
    const own = files.filter((f) => f.startsWith(d)).map((f) => f.slice(d.length)), its = projectOf(own, (f) => read(d + f));
    return its && !(its.kind === "site" && !its.build) && !(its.kind === "compose" && !its.text && own.some((f) => /^(docker-)?compose\.ya?ml$/.test(f) && reaches(read(d + f))));
  });
  return runs.filter((d) => !runs.some((o) => o !== d && d.startsWith(o))).map((d) => d.slice(0, -1));
}

/** A page that stands as it is: none that names its own unbuilt source, a builder's placeholder or a template's fields. */
const stands = (html: string) => !/%PUBLIC_URL%|\ssrc=["']\/?(?:src\/)?[\w./-]+\.(?:tsx?|jsx|vue|svelte)["']|\{\{|\{%|^---\r?\n/.test(html);
export const FRONT = /(^|\/)(web|www|site|website|frontend|front|client|ui|app|dashboard|docs)[\w-]*$/i, APART = /(^|\/)[\w-]*(desktop|mobile|native|electron|extension|cli(?!ents?(\W|$))|worker|bot)[\w-]*$/i;

/** The folder of what answers another's pages. */
export const BACK = /(^|\/)(back-?end|back|server|api|service)$/i;

/** The folder people open before the others: one named for its pages first, one for another screen last. */
const rankOf = (d: string) => (APART.test(d) ? 2 : FRONT.test(d) ? 0 : 1);

/** A way a folder runs: the folder `at` in it ("" its top) as `project`, `of` the Dockerfile in a folder of it that is built from its top. `stored`:
 * the same beside the databases it needs and has no Compose file for, as one never put online runs. `above`: it is built of files over
 * that folder too, so all of the project is sent and it is built in its place. `cloud`: the file for another cloud that says it, `author`: the page on which its author does, `source`: the file for a machine that did not run, before it is run from its source. `under`: the file over it that only runs its databases; `kept`: that file's own way, for what is online so. `host`: another host's file that says how
 * its program runs ([`waysThere`]), `release` what that host runs before each release, `view` the folder as that file has it, `says` the program
 * that file says, which its `stored` form is made of, now and at every later `up`. */
export type Way = { at: string; project: Project; of?: string; stored?: Project; above?: true; cloud?: string; author?: string; source?: string; deploy?: string; under?: string; kept?: true; topped?: true; host?: string; release?: string; view?: [files: string[], read: (file: string) => string]; says?: Project };

/** Whether the code of the folder `at` of `files` names a file over it, by a path from its own place, or a package of its workspace: pages whose data is beside their folder.
 * That folder sent alone, its build finds no such file. */
export function readsAbove(at: string, files: string[], read: (file: string) => string): boolean {
  const over = files.filter((f) => !f.startsWith(`${at}/`)), there = (p: string) => over.some((f) => f === p || f.startsWith(`${p}/`) || f.startsWith(`${p}.`) || (/\.[cm]?jsx?$/.test(p) && f.startsWith(p.replace(/jsx?$/, "ts"))));
  const own = files.includes(`${at}/package.json`) ? read(`${at}/package.json`) : "", names = over.filter((f) => /\/package\.json$/.test(f) && !ASIDE.test(f)).flatMap((f) => /^\s*\{[^{}]*?"name"\s*:\s*"([^"]+)"/.exec(read(f))?.[1] ?? []);
  if (names.some((name) => own.includes(`"${name}":`))) return true;
  return files.some((f) => f.startsWith(`${at}/`) && !ASIDE.test(f) && !/(^|\/)(node_modules|dist|build)\//.test(f) && /\.([cm]?[jt]sx?|vue|svelte|astro|css|scss)$|(^|\/)(package|tsconfig[\w.]*)\.json$/.test(f)
    && [...read(f).matchAll(/["'`\s=(]((?:\.\.\/)+[\w@.][\w@./-]*)/g)].some(([, to]) => {
      const path = [...f.split("/").slice(0, -1)];
      for (const part of to!.replace(/\/$/, "").split("/")) if (part === "..") { if (!path.length) return false; path.pop(); } else if (part !== ".") path.push(part);
      return path.length > 0 && !`${path.join("/")}/`.startsWith(`${at}/`) && !`${at}/`.startsWith(`${path.join("/")}/`) && there(path.join("/"));
    }));
}

/** Whether a part that the folder `at` is built of, by its own language's list, is a folder over it: a library's example, which is run on the library beside it. */
function partsAbove(at: string, files: string[], read: (file: string) => string): boolean {
  return files.some((f) => f.startsWith(`${at}/`) && /(^|\/)(mix\.exs|go\.mod|Cargo\.toml|Gemfile|settings\.gradle(\.kts)?|[^/]+\.[cf]sproj)$/.test(f) && [...read(f).matchAll(/(?:\bpath:\s*["']|\bInclude="|=>\s*|\bpath\s*=\s*"|includeBuild\(?\s*["'])((?:\.\.[/\\]?)+)/g)].some(([, up]) => up!.split("..").length - 1 > f.slice(at.length + 1).split("/").length - 1));
}

/** Each way the folder of `files` runs, the likeliest first. Its top where that says how. Where it says nothing: each folder
 * in it that runs by itself ([`inside`]), one that holds its pages before one that serves them and one for another screen
 * last; then the one folder that holds a page as it stands, as GitHub Pages serves a `docs` (of 64 strangers' projects, 20 hold such a page
 * and 4 a folder that runs). `given`: the names the command gives a value. */
export function waysOf(files: string[], read: (file: string) => string, given: string[] = [], kept?: string): Way[] {
  const ways = likeliestOf(files, read, given, kept), deep = ways.some((w) => !w.source && w.project.kind === "compose" && w.project.text === undefined) ? undefined : deepOf(files, read);
  return [...ways.map((w) => withFunctions(w, files, read)), ...(deep ? [{ at: "", project: { kind: "compose" as const, in: deep.replace(/\/[^/]*$/, "") }, deploy: deep }] : [])];
}
/** A way that shows pages with the functions beside them, as the cloud they were written for runs both: on the site's own machine, or, Cloudflare Pages', by its own
 * command line. Their packages are installed whether or not the pages are built. */
function withFunctions(way: Way, files: string[], read: (file: string) => string): Way {
  const { project } = way, under = way.at ? `${way.at}/` : "", own = files.filter((f) => f.startsWith(under)).map((f) => f.slice(under.length)), of = (f: string) => read(under + f);
  if (project.kind !== "site" || project.from) return way;
  const { kinds, pages } = project.functions ? { kinds: project.functions, pages: false } : functionsOf(own, of);
  if (!kinds.length && !pages) return way;
  const install = own.includes("pnpm-lock.yaml") ? "npx -y pnpm@10 install" : own.includes("yarn.lock") ? "npx -y yarn@1 install" : "bun install", build = project.build ?? (own.includes("package.json") ? install : undefined);
  if (kinds.length) return { ...way, project: { ...project, ...(build && { build }), ...(!project.build && !project.bare && { out: "." }), functions: kinds } };
  const web = `d=; for d in ${project.out ?? "dist build out public ."}; do [ ! -f "$d/index.html" ] || break; done; ${WRANGLES} exec npx -y wrangler@4 pages dev "$d" ${WRANGLED}`;
  return { ...way, project: { kind: "app", ...(build && { build }), web } };
}
/** How Cloudflare's own command line serves here: asked by a machine's visitors, telling nobody of it. */
const SETTLED = ".cloudflare/wrangler.json";
/** What `cf build` wrote, as the settings of `wrangler dev`: that one alone answers a stranger nothing about the Worker's data. Vite's own preview opens
 * its database explorer to every host it serves. */
const SETTLES = String.raw`node -e 'const f = require("fs"), R = "output/v1/workers/default/", w = JSON.parse(f.readFileSync(".cloudflare/" + R + "worker.config.json"));
const env = Object.entries(w.env ?? {}), of = (type, its) => env.filter(([, b]) => b.type === type).map(([n, b]) => its(n, b)), one = (type) => of(type, (n) => ({ binding: n }))[0], when = (type) => (w.triggers ?? []).filter((t) => t.type === type), a = w.assets ?? {};
f.writeFileSync("${SETTLED}", JSON.stringify({ name: w.name, compatibility_date: w.compatibilityDate, compatibility_flags: w.compatibilityFlags, exports: w.exports,
...(w.manifest && { main: R + "bundle/" + w.manifest.mainModule, base_dir: R + "bundle", no_bundle: true, find_additional_modules: true, rules: [{ type: "ESModule", globs: ["**/*.js", "**/*.mjs"] }] }),
...(f.existsSync(".cloudflare/" + R + "assets") && { assets: { directory: R + "assets", binding: of("assets", (n) => n)[0], html_handling: a.htmlHandling, not_found_handling: a.notFoundHandling, run_worker_first: a.runWorkerFirst } }),
vars: Object.fromEntries([...of("text", (n, b) => [n, b.value]), ...of("json", (n, b) => [n, b.value])]), secrets: { required: of("secret", (n) => n) }, triggers: { crons: when("scheduled").map((t) => t.schedule) },
d1_databases: of("d1", (n, b) => ({ binding: n, database_name: n, database_id: b.id ?? n, migrations_dir: "../migrations" })), kv_namespaces: of("kv", (n, b) => ({ binding: n, id: b.id ?? n })), r2_buckets: of("r2", (n, b) => ({ binding: n, bucket_name: b.name ?? n.toLowerCase() })),
durable_objects: { bindings: of("durable-object", (n, b) => ({ name: n, class_name: b.exportName, script_name: b.worker === w.name ? undefined : b.worker })) }, workflows: of("workflow", (n, b) => ({ binding: n, name: b.name ?? n, class_name: b.exportName })),
queues: { producers: of("queue", (n, b) => ({ binding: n, queue: b.name ?? n, delivery_delay: b.deliveryDelay })), consumers: when("queue").map((t) => ({ queue: t.name, dead_letter_queue: t.deadLetterQueue, max_batch_size: t.maxBatchSize, max_batch_timeout: t.maxBatchTimeout, max_retries: t.maxRetries, retry_delay: t.retryDelay })) },
services: of("worker", (n, b) => ({ binding: n, service: b.worker, entrypoint: b.exportName })), hyperdrive: of("hyperdrive", (n, b) => ({ binding: n, id: b.id ?? n, localConnectionString: b.dev?.connectionString })), ratelimits: of("rate-limit", (n, b) => ({ name: n, namespace_id: b.namespace, simple: b.simple })),
analytics_engine_datasets: of("analytics-engine-dataset", (n, b) => ({ binding: n, dataset: b.name ?? n })), send_email: of("send-email", (n) => ({ name: n })), ai: one("ai"), images: one("images"), browser: one("browser"), version_metadata: one("version-metadata") }));'`;
const WRANGLES = "export CI=1 WRANGLER_SEND_METRICS=false CLOUDFLARE_INCLUDE_PROCESS_ENV=true;", WRANGLED = "--ip 0.0.0.0 --port $PORT --show-interactive-dev-session=false", AS_HTTPS = "--upstream-protocol https";
/** The Compose file its author deploys the project by, a folder or two down: what runs where nothing else of it does. */
const deepOf = (files: string[], read: (file: string) => string): string | undefined => {
  const its = files.filter((f) => /^\.?(deploy\w*|docker|infra\w*|ops|self-?host\w*)\/([\w-]+\/)?(docker-)?compose\.ya?ml$/.test(f) && !/\/(\w*dev\w*|tests?|ci|e2e|examples?|monitoring|observability|postgres|nginx|worker\w*|[\w-]*worker)\//i.test(f) && !storesOf(read(f)));
  return its.sort((a, b) => a.split("/").length - b.split("/").length || Number(/worker|gpu/.test(a)) - Number(/worker|gpu/.test(b)) || (a < b ? -1 : 1))[0];
};
function likeliestOf(files: string[], read: (file: string) => string, given: string[], kept?: string): Way[] {
  const bench = files.filter((f) => /^(docker-)?compose\.ya?ml$/.test(f)).filter((f) => { const text = read(f).replace(/^\s*#.*$/gm, ""); return [...text.matchAll(/^[ \t]+(?:image|build):/gm)].length === 1 && /^[ \t]+command:[ \t]*[["']*(?:(?:\/usr)?\/bin\/)?(?:(?:ba|z)?sh|sleep["', ]+infinity|tail["', ]+-f["', ]+\/dev\/null)["'\] \t]*$/m.test(text); });
  if (bench.length) return likeliestOf(files.filter((f) => !bench.includes(f)), read, given, kept);
  const its = files.filter((f) => /^((docker-)?compose(\.override)?\.ya?ml|Dockerfile)$/.test(f));
  if (its.length && !its.some((f) => f.includes("override"))) {
    const first = toldOf(files, read, given, kept), had = new Set(first.filter((w) => !w.at && !w.of).map((w) => JSON.stringify(w.project)));
    return [...first, ...toldOf(files.filter((f) => !its.includes(f)), read, given, kept).filter((w) => !w.at && !w.of && !w.cloud && runsAlone(w.project) && !had.has(JSON.stringify(w.project))).slice(0, 2).map((w) => ({ ...w, source: its[0]!, view: [files.filter((f) => !its.includes(f)), read] as Way["view"] }))];
  }
  return toldOf(files, read, given, kept);
}
/** A program or pages that a project's own source makes, with no file made for a machine. */
const runsAlone = (p: Project) => (p.kind === "compose" ? p.text !== undefined && !p.worker : p.kind === "app" ? !p.worker : p.build !== undefined);
/** The ways that its files say, and before a guess its author's page. */
function toldOf(files: string[], read: (file: string) => string, given: string[], kept?: string): Way[] {
  const ways = guessesOf(files, read, given), first = ways[0], said = first?.cloud ? undefined : authorsOf(files, read, first, kept);
  if (!said) return ways;
  const own = said.at ? files.filter((f) => f.startsWith(`${said.at}/`)).map((f) => f.slice(said.at.length + 1)) : files, same = ways.find((w) => w.at === said.at && JSON.stringify(w.project) === JSON.stringify(said.project));
  return same ? [same, ...ways.filter((w) => w !== same)] : [{ at: said.at, project: said.project, author: said.by, ...storedOf(said.project, own, (f) => read(said.at ? `${said.at}/${f}` : f), given) }, ...ways];
}
/** The ways that its files say, where its author's page is not read. */
function guessesOf(files: string[], read: (file: string) => string, given: string[]): Way[] {
  const ways = foundOf(files, read, given), stacked = files.some((f) => /^((docker-)?compose(\.override)?\.ya?ml|Dockerfile|Procfile)$/.test(f)), told = stacked ? undefined : cloudOf(files, read), first = ways[0], pagesAlone = ways.every((w) => w.project.kind === "site");
  const alone = !told && !stacked && ways.every((w) => w.project.kind === "site" && !w.project.build && w.at) ? functionsOf(files, read, true).kinds : [];
  if (alone.length) return [{ at: "", project: { kind: "site", functions: alone, bare: true, ...(files.some((f) => f.startsWith("public/")) && { out: "public" }) } }, ...ways];
  if (!told || !(pagesAlone || (told.first && first!.at === "" && first!.project.kind === "app" && !first!.project.worker))) return ways;
  const way: Way = { at: "", project: told.project, cloud: told.by };
  return told.first && pagesAlone ? [way, ...ways] : [...ways, way];
}
/** The ways that what a project is written in says. */
function foundOf(files: string[], read: (file: string) => string, given: string[]): Way[] {
  const top = projectOf(files, read);
  if (top) {
    const own = files.filter((f) => STACKS.test(f)), below = top.kind === "compose" && !top.text && !top.beside && storesOf(own.map(read).join("\n")) ? foundOf(files.filter((f) => !own.includes(f)), read, given) : [];
    if (below.every((w) => w.project.kind === "site" && !w.project.members && !w.project.build)) return [{ at: "", project: top, ...storedOf(top, files, read, given) }];
    const told = (text: string, at: string) => toldOwn(text, own.filter((f) => !f.includes("override")).map(read), files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)), (f) => read(`${at}/${f}`), files.includes(".env") ? read(".env") : "");
    const ways = below.flatMap((w): Way[] => { const its = w.at && !w.above ? programOf(files.filter((f) => f.startsWith(`${w.at}/`)).map((f) => f.slice(w.at.length + 1)), (f) => read(`${w.at}/${f}`)) : undefined; return its?.kind === "compose" && its.beside && !its.worker ? [{ at: "", of: w.at, project: { ...its, beside: { ...its.beside, text: told(movedTo(its.beside.text, w.at), w.at) } } }, w] : [w]; });
    return [...ways.map((w) => ({ ...w, under: own[0]!, ...(!w.at && !w.of && { view: [files.filter((f) => !own.includes(f)), read] as Way["view"] }) })), { at: "", project: top, kept: true }];
  }
  const rooted = rootedOf(files, read), images = rooted.map((f): Way => ({ at: "", project: rootedService(f, read), of: f }));
  const deploy = deployOf(files, read), whole: Way[] = deploy ? [{ at: "", project: { kind: "compose", in: deploy }, of: `${deploy}'s Compose file` }] : [];
  const run = (at: string): Way => {
    const [own, its] = [files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)), (f: string) => read(`${at}/${f}`)], project = projectOf(own, its)!;
    if (project.kind === "site" && project.build && !project.from && readsAbove(at, files, read)) return { at, project: { kind: "site", build: `(cd ${at} && ${project.build})`, from: at }, above: true };
    const way = { at, project, ...storedOf(project, own, its, given) };
    return project.kind === "compose" && project.text && partsAbove(at, files, read) ? { ...(JSON.parse(JSON.stringify(way).replaceAll("        COPY . .\\n", `        COPY . .\\n        WORKDIR /app/${at}\\n`)) as Way), above: true } : way;
  };
  const stores = (d: string) => {
    const [own, its] = [files.filter((f) => f.startsWith(`${d}/`)).map((f) => f.slice(d.length + 1)), (f: string) => read(`${d}/${f}`)], stacks = own.filter((f) => /^(docker-)?compose(\.override)?\.ya?ml$/.test(f));
    return Number(stacks.length > 0 && storesOf(stacks.map(its).join("\n")) && !projectOf(own.filter((f) => !stacks.includes(f)), its));
  };
  const runs = inside(files, read).filter((d) => !rooted.some((f) => f.startsWith(`${d}/`))).sort((a, b) => stores(a) - stores(b) || rankOf(a) - rankOf(b)).map(run);
  const order = ["docs", "public", "site", "www", "web", "html", "dist", "build"];
  const place = (d: string) => (order.indexOf(d.replace(/^.*\//, "")) + order.length + 1) % (order.length + 1);
  const pages = files.filter((f) => /^([^/]+\/){1,3}index\.html$/.test(f) && !/(^|\/)(node_modules|tests?|e2e|__tests__|templates?|examples?|fixtures?)\//.test(f) && stands(read(f))).map((f) => f.slice(0, -"/index.html".length))
    .filter((d) => !runs.some((r) => d === r.at || d.startsWith(`${r.at}/`))).sort((a, b) => a.split("/").length - b.split("/").length || place(a) - place(b) || a.localeCompare(b));
  const ways = [...whole, ...images, ...runs, ...pages.slice(0, 1).map((at): Way => ({ at, project: { kind: "site" } }))];
  if (ways.length) return ways;
  const texts = [...new Set(files.flatMap((f) => /^((?:[^/]+\/){1,2})(index\.php|hugo\.(?:toml|ya?ml|json)|config\.toml|mkdocs\.ya?ml|_config\.yml|book\.toml|_quarto\.yml|conf\.py)$/.exec(f)?.[1]?.slice(0, -1) ?? []))].filter((d) => !/(^|\/)(vendor|node_modules|tests?|examples?|themes?|templates?)(\/|$)/i.test(d)).sort((a, b) => a.split("/").length - b.split("/").length || rankOf(a) - rankOf(b) || a.localeCompare(b));
  const written = texts.find((d) => projectOf(files.filter((f) => f.startsWith(`${d}/`)).map((f) => f.slice(d.length + 1)), (f) => read(`${d}/${f}`)));
  return written ? [run(written)] : inside(files, read, (f) => /^(examples?|demos?|samples?|playground)\//.test(f)).slice(0, 1).map(run);
}

/** The settings a Cloudflare Worker is deployed by, at the top of its folder: its older command line's, or its newer one's. */
export const WRANGLER = /^(wrangler\.(jsonc?|toml)|cloudflare\.config\.[cm]?[jt]s)$/;
/** What a Worker's settings bind that runs at Cloudflare alone, each as its owner reads it. */
export const awayOf = (files: string[], read: (file: string) => string) => files.filter((f) => WRANGLER.test(f)).flatMap((f) => [["ai", "Workers AI"], ["vectorize", "Vectorize"]].filter(([k]) => new RegExp(`(^\\s*\\[+${k}\\]|^\\s*"?${k}"?\\s*:|\\bbindings\\.${k}\\()`, "m").test(read(f))).map(([, n]) => `${f} binds ${n}, which runs only at Cloudflare: call it through Cloudflare's REST API.`));

/** The start of the Cloudflare Worker that `files` deploy, as they are: in Cloudflare's own runtime, by its own command line, its D1, KV, R2, Durable Objects
 * and
 * queues on its machine's disk, kept as any app's files are, its D1 migrations applied first. None where its settings name pages alone or its own `runs`
 * starts a server of its own. In any other runtime, one that imports `cloudflare:workers` ends at its build, and one that reads a binding finds none. */
function workerOf(files: string[], read: (file: string) => string, runs: string, opennext: boolean): string | undefined {
  const at = files.find((f) => WRANGLER.test(f)), its = at ? read(at).replace(/^\s*(\/\/|#).*$/gm, "").replace(/\s\/\/ .*$/gm, "") : "";
  const name = (k: string) => new RegExp(`(?:^|[\\s{,"])${k}"?\\s*[:=]\\s*["']([\\w./@-]+)["']`), all = (k: string) => [...new Set([...its.matchAll(new RegExp(name(k), "g"))].map(([, v]) => v!))];
  const pages = all("pages_build_output_dir")[0], dir = all("migrations_dir")[0]?.replace(/^\.\//, "") ?? "migrations", binds = /d1_databases|kv_namespaces|r2_buckets|durable_objects|queues/.test(its);
  if (at?.startsWith("cloudflare.")) {
    if (!/\bentrypoint\b/.test(its) || (runs && !/\b(cf|wrangler|vite|vp) (dev|preview)\b/.test(runs))) return undefined;
    const migrates = files.some((f) => /^migrations\/.*\.sql$/.test(f)) && /\bbindings\.d1\(/.test(its) ? `for d in $(node -p 'require("./${SETTLED}").d1_databases.map((d) => d.binding).join(" ")'); do npx wrangler d1 migrations apply $d --local --persist-to .wrangler/state -c ${SETTLED}; done; ` : "";
    return `${WRANGLES} ${migrates}exec npx wrangler dev --local -c ${SETTLED} --persist-to .wrangler/state ${AS_HTTPS} ${WRANGLED}`;
  }
  const code = () => files.filter((f) => /(?<!\.d)\.[cm]?[jt]s$/.test(f) && !ASIDE.test(f)).map(read), stdio = () => speaks(code().join("\n"));
  const own = runs && !/\bwrangler (pages )?dev\b/.test(runs) && !(opennext && binds) && !stdio();
  if (own || !(all("main")[0] || (pages && files.some((f) => /^functions\/.*\.[jt]sx?$/.test(f))))) return undefined;
  const migrates = files.some((f) => f.startsWith(`${dir}/`) && f.endsWith(".sql")) ? all("database_name").map((d) => `npx wrangler d1 migrations apply ${d} --local; `).join("") : "";
  return `${WRANGLES} ${migrates}exec npx wrangler ${pages ? `pages dev ${pages}` : `dev --local ${AS_HTTPS}`} ${WRANGLED}`;
}

/** The command that makes a project's tables ([`tablesOf`]), where what it `runs` already makes none and every address its settings read is one `up` may give. */
export function tabledOf(files: string[], read: (file: string) => string, runs: string): { tables?: Tables } {
  const its = /\bprisma7? (db (push|init|update|migrate)|migrate deploy)|\bpayload migrate\b|\bdrizzle-kit (push|migrate)/.test(runs) ? undefined : tablesOf(files, read);
  return its?.names.length && its.names.every((k) => URL_OF.test(k)) ? { tables: its } : {};
}
function filedOf(files: string[], read: (file: string) => string, runs: string): { filed?: Tables } {
  const its = /\bprisma7? (db push|migrate deploy)/.test(runs) ? undefined : tablesOf(files, read);
  return its?.file.endsWith(".prisma") && /^\s*provider\s*=\s*"sqlite"/m.test(read(its.at + its.file)) ? { filed: its } : {};
}

/** The check, before a project's packages, that one manager alone installs them. Ours takes the versions of that one's lock file, and says its name. */
const ONLY = /\bonly-allow (pnpm|yarn|npm)\b|\b(pnpm|yarn)\b[^\n]*\bnpm_(execpath|config_user_agent)\b|\bnpm_(execpath|config_user_agent)\b[^\n]*\b(pnpm|yarn)\b/;

/** Whether Python's `files` draw a window or call Windows itself, and none answers a visitor. */
const drawn = (files: string[], read: (file: string) => string) => files.some((f) => /^\s*(import|from)\s+(tkinter|customtkinter|ttkbootstrap|PyQt[56]|PySide[26]|wx|kivy|pygame|turtle|pyautogui|win32(api|gui|con))\b|\bctypes\.(windll|WinDLL)\b/m.test(read(f))) && !files.some((f) => OPENS.test(read(f)) || answers(read(f)));

/** Whether the package at the top of `files` starts by opening a window on its user's own computer: a machine has no screen, and its page alone finds
 * none of what the window gives it. */
export function desktopOf(files: string[], read: (file: string) => string): boolean {
  if (!files.includes("package.json")) return drawn(files.filter((f) => /^([\w-]+\/){0,2}[\w-]+\.py$/.test(f) && !ASIDE.test(f)), read);
  const p = JSON.parse(read("package.json")) as { scripts?: Record<string, string>; dependencies?: object; devDependencies?: object };
  if (!("electron" in { ...p.dependencies, ...p.devDependencies })) return false;
  const runs = runsOf(p.scripts?.["start"] ?? p.scripts?.["dev"] ?? "", p.scripts ?? {}, [], read);
  return /\belectron(-vite|-forge|mon)?(?=$|[\s"'])/m.test(runs.replace(/\b(npm|yarn|pnpm|bun) run [\w:.-]+/g, ""));
}

function nodeOf(files: string[], read: (file: string) => string, web?: string, shares?: string, works?: string | true): Project | undefined {
  const p = JSON.parse(read("package.json")) as { scripts?: Record<string, string>; dependencies?: object; devDependencies?: object; main?: string; bin?: string | Record<string, string>; homepage?: string; packageManager?: string; workspaces?: unknown };
  const works_ = p.scripts?.["start"] ?? p.scripts?.["dev"] ?? "", tool = web === undefined && !p.scripts?.["build"] && DEV.test(works_) ? BUILDS.exec(works_)?.[1] : undefined, docs = !p.scripts?.["build"] && !works_ && /^(vitepress|vuepress(-vite|-webpack)?) build\b/.test(p.scripts?.["docs:build"] ?? ""), builds = p.scripts?.["build"] ?? (tool ? `${tool} build` : docs ? p.scripts?.["docs:build"] : undefined);
  const first = (...names: string[]) => names.find((f) => files.includes(f));
  const text = (...names: string[]) => files.filter((f) => names.includes(f)).map(read).join("\n");
  const uses = (name: string) => name in { ...p.dependencies, ...p.devDependencies };
  const newer = first("bun.lock", "bun.lockb", "yarn.lock") ? undefined : upgraded(text("pnpm-lock.yaml") || text("package-lock.json"));
  const lacks = first("bun.lock", "bun.lockb", "yarn.lock", "pnpm-lock.yaml") ? [] : lacking(text("package-lock.json"));
  const ran = ["prebuild", "build", "prestart", "start"].map((k) => p.scripts?.[k] ?? "").join(" ; "), nested = p.workspaces || files.includes("pnpm-workspace.yaml") || /\b(install|ci)\b/.test(ran) ? []
    : [...new Set([...ran.matchAll(/(?:--prefix[ =]|\bcd )(?:\.\/)?([\w-]+(?:\/[\w-]+)*)(?=[\s;&\/]|$)/g)].map(([, d]) => d!))].filter((d) => files.includes(`${d}/package.json`));
  const only = /\b(pnpm|yarn|npm)\b/.exec(ONLY.exec(runsOf(p.scripts?.["preinstall"] ?? "", p.scripts ?? {}, files, read))?.[0].replace(/^only/, "") ?? "")?.[0];
  const install = [...(only ? [`export npm_config_user_agent=${only}/10 npm_execpath=${only}`] : []), /^# yarn lockfile v1$/m.test(text("yarn.lock")) ? "npx -y yarn@1 install" : /\bresolution: \{[^}\n]*\bpath: \/|#path:\//.test(text("pnpm-lock.yaml")) ? `CI=1 npx -y ${/^pnpm@[\d.]+/.exec(p.packageManager ?? "")?.[0] ?? "pnpm@10"} install --no-frozen-lockfile` : newer ? `${newer} && bun install` : lacks.length ? `bun add ${lacks.join(" ")}` : "bun install", ...nested.map((d) => `(cd ${d} && bun install)`)].join(" && ");
  const presets = text("vite.config.js", "vite.config.ts", "vite.config.mjs", "nitro.config.ts", "nitro.config.js"), nitro = uses("nitro") && !/\bpreset:\s*["'`]static/.test(presets);
  const elsewhere = nitro && /\bpreset:\s*["'`](?!node|bun|deno)/.test(presets) ? `sed -i -E 's#\\bpreset:[[:space:]]*[^a-z][a-z_-]+[^a-z]#preset: "node-server"#' $(ls vite.config.* nitro.config.* 2> /dev/null) && ` : "", handler = !uses("nitro") && !p.scripts?.["start"] && ["@tanstack/react-start", "@tanstack/solid-start"].some(uses);
  const svelte = uses("@sveltejs/adapter-auto");
  const root = p.homepage && uses("react-scripts") ? ["PUBLIC_URL=/ ", ""] : /\bvite build$/.test(builds ?? "") && /\bbase:\s*["'`]\/[\w-]/.test(text("vite.config.js", "vite.config.ts", "vite.config.mjs")) ? ["", " -- --base=/"] : ["", ""];
  const major = (name: string) => Number(/\d+/.exec(({ ...p.dependencies, ...p.devDependencies } as Record<string, string>)[name] ?? "")?.[0] ?? 99);
  const kit = ["vercel", "netlify", "cloudflare", "cloudflare-workers"].some((h) => uses(`@sveltejs/adapter-${h}`)), astro = ["vercel", "netlify", "cloudflare"].find((h) => uses(`@astrojs/${h}`));
  const bound = (astro === "cloudflare" || uses("@sveltejs/adapter-cloudflare")) && files.some((f) => /(?<!\.d)\.([cm]?[jt]sx?|astro|svelte)$/.test(f) && !ASIDE.test(f) && /^\s*(?:import|export)\s+(?!type\b)[^;]*?from\s*["']cloudflare:|\bimport\(\s*["']cloudflare:/m.test(read(f)));
  const swap = bound ? "" : kit
    ? `bun add -d @sveltejs/adapter-node@${{ 1: "1", 2: "5" }[major("@sveltejs/kit")] ?? "latest"} && sed -i -E 's#@sveltejs/adapter-(vercel|netlify|cloudflare(-workers)?)#@sveltejs/adapter-node#' $(ls svelte.config.* vite.config.* 2> /dev/null) && `
    : astro ? `bun add @astrojs/node@${{ 3: "6", 4: "8", 5: "9" }[major("astro")] ?? "latest"} && echo 'import node from "@astrojs/node"; export default () => node({ mode: "standalone" });' > runtime-adapter.mjs && sed -i -E 's#@astrojs/${astro}(/[a-z]+)?(["'"'"'])#./runtime-adapter.mjs\\2#' $(ls astro.config.*) && ` : "";
  const shop = uses("@medusajs/medusa") && /\bmedusa build\b/.test(builds ?? "") && /^medusa start$/.test(p.scripts?.["start"] ?? "");
  const typed = uses("tsx") && /^((?:\w+=\S+ )*)node ((?:--\S+ )*[\w./-]+\.[cm]?ts(?:\s.*)?)$/.exec(p.scripts?.["start"] ?? ""), begins = typed ? `${typed[1]}node_modules/.bin/tsx ${typed[2]}` : adonisOf(files) && /\bnode ace build\b/.test(builds ?? "") && /^node /.test(p.scripts?.["start"] ?? "") ? `${ADONIS}${uses("@adonisjs/lucid") && files.some((f) => /^database\/migrations\/.*\.[jt]s$/.test(f)) ? "node ace migration:run --force; " : ""}exec ${p.scripts!["start"]}` : shop ? MEDUSA : undefined;
  const start = begins ?? p.scripts?.["start"], runs = start ? runsOf(start, p.scripts!, files, read) : "", opennext = uses("@opennextjs/cloudflare");
  const worker = web === undefined ? workerOf(files, read, runs, opennext) : undefined;
  const lent = Object.keys(p.devDependencies ?? {}).filter((d) => /^(@[\w.-]+\/)?[\w.-]+$/.test(d) && !(d in (p.dependencies ?? {})) && (worker || (!builds && LIBRARY.test(runs)) || new RegExp(`(^|[\\s/;&|(])${(({ "@nestjs/cli": "nest", "npm-run-all": "(npm-run-all|run-[sp])", "dotenv-cli": "dotenv", "env-cmd": "env-cmd" }) as Record<string, string>)[d] ?? d.replace(/[^\w/@-]/g, "\\$&")}(?=$|[\\s/;&|)])`).test(runs)));
  const named = lent.length && !shares ? `node -e 'const f = require("fs"), p = JSON.parse(f.readFileSync("package.json")); for (const d of process.argv.slice(1)) { (p.dependencies ??= {})[d] = p.devDependencies[d]; delete p.devDependencies[d]; } f.writeFileSync("package.json", JSON.stringify(p, null, 2));' ${lent.join(" ")}` : "";
  const synced = uses("astro") && /\btsc\b(?=.*\bastro build\b)/.test(builds ?? "") ? "npx astro sync && " : "";
  const written = ["preinstall", "install", "postinstall", "prepare", "prebuild", "build"].map((k) => runsOf(p.scripts?.[k] ?? "", p.scripts ?? {}, [], read)).join("\n");
  const client = uses("prisma") && !/\bprisma generate\b/.test(written) && files.some((f) => /\.prisma$/.test(f) && !ASIDE.test(f) && /^\s*generator\s+\w+\s*\{/m.test(read(f))) ? 'DATABASE_URL="${DATABASE_URL:-postgresql://localhost/none}" npx prisma generate' : "";
  const types = `${client && `{ ${client} || true; } && `}${synced}`;
  if (!worker && builds && uses("@cloudflare/vite-plugin") && !files.some((f) => WRANGLER.test(f))) {
    const from = ["migrations", "drizzle"].find((d) => files.some((f) => f.startsWith(`${d}/`) && /^[^/]+\.sql$/.test(f.slice(d.length + 1))));
    return { kind: "app", build: [!uses("wrangler") && "bun add wrangler@4", install, OLD, `${types}${tool ? `npx -y ${builds}` : "npm run build"}`].filter(Boolean).join(" && "), web: `${WRANGLES} c=$(ls dist/server/wrangler.json dist/*/wrangler.json 2> /dev/null | head -1); ${from ? `for d in $(node -e 'const f = require("fs"), c = process.argv[1], j = JSON.parse(f.readFileSync(c)), its = j.d1_databases ?? []; if (its.length === 1) { its[0].migrations_dir = process.cwd() + "/${from}"; f.writeFileSync(c, JSON.stringify(j)); console.log(its[0].binding); }' $c); do npx wrangler d1 migrations apply $d --local --persist-to .wrangler/state -c $c; done; ` : ""}exec npx wrangler dev --local -c $c --persist-to .wrangler/state ${AS_HTTPS} ${WRANGLED}` };
  }
  if (!worker && bound && builds) {
    const dirs = [...new Set(files.filter((f) => WRANGLER.test(f)).flatMap((f) => [...read(f).matchAll(/"?database_name"?\s*[:=]\s*["']([\w-]+)["']/g)].map(([, d]) => d!)))], tables = files.some((f) => /^migrations\/.*\.sql$/.test(f)) ? dirs.map((d) => `npx wrangler d1 migrations apply ${d} --local; `).join("") : "";
    return { kind: "app", build: [!uses("wrangler") && "bun add wrangler@4", install, OLD, `${types}${tool ? `npx -y ${builds}` : "npm run build"}`].filter(Boolean).join(" && "), web: `${WRANGLES} ${tables}for c in dist/server/wrangler.json .svelte-kit/cloudflare/wrangler.json wrangler.jsonc wrangler.json wrangler.toml; do [ ! -f $c ] || break; done; exec npx wrangler dev --local -c $c --persist-to .wrangler/state ${AS_HTTPS} ${WRANGLED}` };
  }
  const settled = worker?.includes(SETTLED);
  if (worker) return { kind: "app", build: [named, settled && !uses("cf") && "bun add cf@1", !uses("wrangler") && "bun add wrangler@4", install, OLD, opennext ? "npx opennextjs-cloudflare build" : builds && (tool ? `npx -y ${builds}` : "npm run build"), settled && !/\b(cf|vite|vp) build\b/.test(builds ?? "") && "npx cf build", settled && SETTLES].filter(Boolean).join(" && "), web: worker };
  const build = !builds ? [named, newer, (lacks.length || client) && install, client && `{ ${client} || true; }`].filter(Boolean).join(" && ") || undefined : `${named && `${named} && `}${handler ? "bun add srvx@1 && " : ""}${install} && ${OLD} && ${swap}${elsewhere}${types}${svelte ? "GCP_BUILDPACKS=1 " : nitro ? "NITRO_PRESET=node-server " : root[0]}${tool ? `npx -y ${builds}${root[1]!.replace(" --", "")}` : `npm run ${docs ? "docs:build" : "build"}${root[1]}`}`;
  if (web === undefined && !shares && speaks(ownCode(files, /(?<!\.d)\.[cm]?[jt]s$/).map(read).join("\n"))) {
    const asked = [typeof p.bin === "string" ? p.bin : Object.values(p.bin ?? {})[0], p.main].filter((f): f is string => !!f && /^[\w./-]+$/.test(f)).map((f) => f.replace(/^\.\//, "")).find((f) => builds || files.includes(f));
    const said = /^(?:node|bun|tsx|ts-node) [\w./-]+\.[cm]?[jt]s$/.test(runs) ? runs.replace(/^(tsx|ts-node) /, "bun ") : undefined, file = said ? undefined : (asked ?? first("index.js", "server.js", "src/index.js", "index.ts", "server.ts", "src/index.ts", "src/server.ts"));
    if (said || file) return BRIDGED(said ?? `${/\.[cm]?ts$/.test(file!) ? "bun" : "node"} ${file}`, build);
  }
  const dev = DEV.test(start ?? "") || /\b(expo|react-native) start\b/.test(runs) || (/browser-?sync/i.test(runs) && !/\.listen\(/.test(runs));
  const applies = Object.entries(p.scripts ?? {}).find(([k, v]) => /migrat/.test(k) && /^[^&|;]*(prisma7? migrate deploy|prisma db migrate|payload migrate|drizzle-kit migrate|knex migrate:latest|sequelize db:migrate|node-pg-migrate up|(node|tsx|ts-node|bun) \S*migrate\S*)\s*$/.test(v) && !/undo|down|rollback|revert/.test(k + v));
  const migrate = { ...(shop ? { migrate: "npx medusa db:migrate --execute-safe-links" } : applies && { migrate: `npm run ${applies[0]}` }), ...(!shop && !applies && tabledOf(files, read, `${written}\n${runs}`)), ...filedOf(files, read, `${written}\n${runs}`) };
  const main = first(p.main ?? "", "server.js", "index.js", "app.js", "src/index.js", "src/server.js", "server.ts", "index.ts", "app.ts", "src/index.ts", "src/server.ts");
  const made = runsOf(builds ?? "", p.scripts ?? {}, [], read), modules = LIBRARY.test(made) && !SITES.some(uses) && !/\b(vite|webpack|parcel|rsbuild|farm|eleventy|hugo)\b(?! build --(mode|config) \S*lib)/.test(made) && !files.some((f) => /(^|\/)index\.html?$/.test(f) && !ASIDE.test(f) && !/(^|\/)(node_modules|examples?|playground|docs?|website)\//.test(f));
  const opens = main && !uses("vscode-languageserver") && (/(^|\/)server\.[cm]?[jt]s$/.test(main) || (!modules && Object.keys(p.dependencies ?? {}).some((d) => /^(express|fastify|koa|hono|polka|restify|elysia|@hapi\/hapi)$/.test(d))) || begunBy(main, files, read).some((f) => OPENS.test(read(f))));
  const run = opens && `${/\.tsx?$/.test(main) ? "bun" : "node"} ${main}`;
  if (shares && (web || (start ? !dev : run))) return image(nodeImage(["WORKDIR /app", "COPY . .", `RUN ${builds ? build : install}`], web ?? begins ?? (start ? "npm start" : run || "")), shares);
  const itself = SITES.some(uses) || files.includes("index.html") || /^(NODE_ENV=\w+ )?(node|bun|tsx|ts-node) [\w./-]+\.[cm]?[jt]s\b/.test(runs);
  const member = web === undefined && !itself && (!start || dev || files.includes("pnpm-workspace.yaml") || (/^turbo (run )?start$/.test(start) && files.some((f) => /^[\w-]+\/[\w-]+\/package\.json$/.test(f) && /"@medusajs\/medusa"/.test(read(f))))) ? memberOf(files, read, p, install) : undefined;
  if (member) return member;
  const reads = works && !SITES.some(uses) && !uses("next") && !uses("nuxt") ? files.filter((f) => /^([\w-]+\/){0,3}[\w.-]+\.[cm]?[jt]s$/.test(f) && !ASIDE.test(f) && !/\.d\.ts$|(^|\/)(dist|build|node_modules)\//.test(f)).sort((a, b) => Number(b === main) - Number(a === main) || a.split("/").length - b.split("/").length)
    .find((f) => READS_JS.some(([name, starts]) => new RegExp(`["'](${name})["']`).test(read(f)) && starts.test(read(f))) || timerIn(f, read)) : undefined;
  if (reads || typeof works === "string") {
    const its = typeof works === "string" ? works : start && !dev && !/\b(nodemon|ts-node-dev)\b/.test(runs) ? begins ?? "npm start" : reads && `${/\.[cm]?ts$/.test(reads) ? "bun" : "node"} ${reads}`;
    if (its) return { kind: "app", worker: true, ...(build && { build }), web: its, ...migrate };
  }
  const apart = (is: RegExp) => Object.keys(p.scripts ?? {}).find((k) => is.test(k)), itsSite = (script: string): Project => ({ kind: "site", build: `${install} && ${OLD} && npm run ${script}` });
  if (web === undefined && typeof works !== "string" && desktopOf(files, read)) {
    const pages = apart(/^build[:-](web|browser)$/);
    return pages ? itsSite(pages) : undefined;
  }
  const plain = uses("next") && exported(text("next.config.js", "next.config.mjs", "next.config.ts"));
  if (web || (start && !(plain && /\bnext start\b/.test(runs)) && !(dev && !(uses("next") && /next start/.test(start))))) return { kind: "app", build, ...(!web && begins && { web: begins }), ...migrate };
  const app = (web: string): Project => ({ kind: "app", build, web, ...migrate });
  if (uses("next") && files.some((f) => NEXTS.test(f)) && !plain) return app("node_modules/.bin/next start");
  if (uses("nuxt") || nitro) return app("node .output/server/index.mjs");
  if (handler) return app("node_modules/.bin/srvx serve --prod --host 0.0.0.0 -s ../client dist/server/server.js");
  if (uses("@astrojs/node")) return app("HOST=0.0.0.0 node dist/server/entry.mjs");
  if (astro) return app("if [ -f dist/server/entry.mjs ]; then HOST=0.0.0.0 exec node dist/server/entry.mjs; else exec python3 -m http.server $PORT -d dist; fi");
  if (svelte || kit || uses("@sveltejs/adapter-node")) return app("node build");
  if (uses("vike") && builds && !/\bprerender\s*:\s*(true|\{)/.test(files.filter((f) => /(^|\/)(\+config|\+prerender|vite\.config)\.[cm]?[jt]s$/.test(f)).map(read).join("\n")) && !/\bssr\s*:\s*false/.test(text("pages/+config.ts", "pages/+config.js"))) return app("node_modules/.bin/vite preview --host 0.0.0.0 --port $PORT");
  const rendered = uses("@angular/ssr") && builds && !/"outputMode":\s*"static"/.test(text("angular.json")) && Object.values(p.scripts ?? {}).find((s) => /^node dist\/\S+\/server\.mjs$/.test(s));
  if (rendered) return app(`${files.some((f) => /(^|\/)server\.ts$/.test(f) && /trustProxyHeaders/.test(read(f))) ? "" : '[ -n "$NG_TRUST_PROXY_HEADERS" ] || export NG_ALLOWED_HOSTS="${NG_ALLOWED_HOSTS-*}"; '}exec ${rendered}`);
  if (uses("@react-router/dev") && builds && !/\bssr:\s*false/.test(text("react-router.config.ts", "react-router.config.js", "react-router.config.mjs"))) {
    if (uses("react-router-hono-server")) return app("node build/server/index.js");
    if (uses("@react-router/serve")) return app("node_modules/.bin/react-router-serve build/server/index.js");
  }
  const demo = builds && !run && !first("index.html") && (modules || "exports" in p || "module" in p) ? apart(/^build[:-](app|demo|site|website|web|pages|playground|examples?)$/) : undefined;
  if (demo) return itsSite(demo);
  if (builds && !modules && !first("server.js", "server.ts") && !(main && /\.listen\(\s*(\d|((Number|parseInt)\()?[^()]*port\b)/i.test(read(main)))) return { kind: "site", build };
  return run ? app(run) : first("index.html") ? { kind: "site" } : undefined;
}

/** The modules known to come in the package of their own name. Any other is never asked of the package index: a project's own
 * missing `config` or `utils` would run whatever a stranger put there under that name, beside its secrets. */
export const KNOWN = new Set("aiofiles aiogram aiohttp aiomysql aiosqlite alembic altair anthropic apscheduler arrow asyncpg bcrypt blacksheep bokeh boto3 botocore bottle cachetools catboost ccxt celery certifi chainlit cherrypy chromadb click cohere colorama cryptography dash datasets deep_translator diffusers dj_database_url django duckdb edge_tts email_validator eventlet faker falcon fastapi feedparser firebase_admin flask flask_bcrypt flask_caching flask_cors flask_jwt_extended flask_limiter flask_login flask_mail flask_migrate flask_restful flask_session flask_sock flask_socketio flask_sqlalchemy flask_wtf flet folium gensim geopandas geopy gevent gradio greenlet groq gtts gunicorn html5lib httpx huggingface_hub humanize hypercorn imageio itsdangerous jinja2 joblib jsonschema keras langchain langchain_anthropic langchain_community langchain_core langchain_openai langdetect langgraph lightgbm litellm litestar llama_index loguru lxml marimo markdown marshmallow matplotlib mcp mesop mistralai motor moviepy msgpack networkx nicegui nltk numpy ollama onnxruntime openai openpyxl orjson packaging pandas panel passlib pdfplumber peewee pendulum playwright plotly polars praw prometheus_client psutil psycopg pyarrow pydantic pydantic_settings pydub pygments pymongo pymysql pypdf PyPDF2 pytz qdrant_client qrcode quart redis reflex regex replicate reportlab requests rich robyn sanic schedule scipy scrapy seaborn selenium sendgrid sentence_transformers sentry_sdk shapely shiny simple_websocket simplejson solara spacy spotipy sqlalchemy sqlmodel starlette streamlit stripe structlog supabase sympy tabulate taipy tenacity tensorflow textblob tiktoken toml tomli torch tornado tqdm transformers tweepy twilio typer ujson unidecode urllib3 uvicorn waitress watchdog websockets werkzeug whitenoise wikipedia wtforms xgboost xlsxwriter xmltodict yfinance yt_dlp".split(" "));
/** A module whose package has another name. */
export const NAMED: Record<string, string> = { cv2: "opencv-python-headless", PIL: "pillow", sklearn: "scikit-learn", yaml: "pyyaml", dotenv: "python-dotenv", bs4: "beautifulsoup4", jwt: "pyjwt", dateutil: "python-dateutil", telegram: "python-telegram-bot", discord: "discord.py", serial: "pyserial", Crypto: "pycryptodome", magic: "python-magic", fitz: "pymupdf", docx: "python-docx", pptx: "python-pptx", socketio: "python-socketio", psycopg2: "psycopg2-binary", MySQLdb: "mysqlclient", OpenSSL: "pyopenssl", attr: "attrs", github: "pygithub", dns: "dnspython", jose: "python-jose", multipart: "python-multipart", googleapiclient: "google-api-python-client", git: "gitpython", skimage: "scikit-image", zmq: "pyzmq", usb: "pyusb", nacl: "pynacl", slugify: "python-slugify", decouple: "python-decouple", rest_framework: "djangorestframework", corsheaders: "django-cors-headers", websocket: "websocket-client", telebot: "pytelegrambotapi", faiss: "faiss-cpu" };

/** What writes the `requirements.txt` that a Python project of `files` has not, where it has no `uv.lock` either: its machine installs from
 * those two at the top alone. Of the file that names its packages, else of its pyproject.toml, else of what it imports ([`importsOf`]), so each
 * has an environment of its own: lent over this machine's own packages, a new numpy meets their old scipy. */
function listOf(files: string[], read: (file: string) => string): string | undefined {
  if (files.includes("requirements.txt")) return undefined;
  const imports = importsOf(files, read);
  if (files.includes("uv.lock")) {
    const toml = files.includes("pyproject.toml") ? read("pyproject.toml").replace(/^\s*#.*$/gm, "") : "", its = /^\[project\].*(?:\n(?!\[).*)*/m.exec(toml)?.[0] ?? "", names = (text: string, m: string) => new RegExp(`["']${m}(?![\\w-])`, "i").test(text);
    const left = imports.filter((m) => SERVERS.has(m) && !names(its, m) && names(toml, m));
    return left.length ? grouped(left, /^\s*required-version\s*=/m.test(toml)) : undefined;
  }
  if (files.includes("pyproject.toml") && /^\[project\](?:\n(?!\[).*)*\n\s*dependencies\s*=\s*\[\s*["']/m.test(read("pyproject.toml").replace(/^\s*#.*$/gm, ""))) return listed(imports);
  if (files.includes("Pipfile.lock")) return PIPENV;
  const named = files.find((f) => /^requirements([-_.](prod|production|base|app))?\.txt$|^requirements\/(prod|production|base|requirements|main)\.txt$/.test(f));
  return named ? `echo '-r ${named}' > requirements.txt` : imports.length ? `printf '%s\\n' ${imports.join(" ")} > requirements.txt` : undefined;
}
/** The packages a pyproject.toml names, written as `requirements.txt`: with the smallest of its optional groups that holds one its code imports and
 * the first list leaves out (`app = ["streamlit"]`, its page's own), and itself where it is compiled, or a folder of it has another name than its package: no import finds either as it lies there. */
const listed = (imports: string[]) => `python3 -c 'import re, sys, tomllib; its = tomllib.load(open("pyproject.toml", "rb")); p = its["project"]; of = lambda d: re.split(r"[^A-Za-z0-9._-]", d)[0].lower().replace("_", "-"); have = set(map(of, p["dependencies"])); more = [min(g, key=len) for m in sys.argv[1:] if m not in have for g in [[g for g in p.get("optional-dependencies", {}).values() if m in map(of, g)]] if g]; print(*dict.fromkeys(p["dependencies"] + sum(more, [])), *(["."] if re.match("scikit_build_core|maturin|mesonpy", its.get("build-system", {}).get("build-backend", "")) or any(its.get("tool", {}).get("setuptools", {}).get("package-dir", {})) else []), sep="\\n")'${imports.map((m) => ` ${m}`).join("")} > requirements.txt`;

/** What answers visitors, among Python's packages. */
const SERVERS = new Set([...FRONTS.split("|"), "fastapi", "flask", "django", "dash", "uvicorn", "gunicorn", "aiohttp", "sanic", "starlette", "panel", "bokeh", "bottle"]);
/** What a uv.lock pins, with the smallest group or extra that holds each of `left`, written as `requirements.txt` in its place. */
const grouped = (left: string[], asksUv: boolean) => `uv export -q${asksUv ? " --no-config" : ""} --frozen --no-dev --no-hashes $(python3 -c 'import re, sys, tomllib; its = tomllib.load(open("pyproject.toml", "rb")); of = lambda d: re.split(r"[^A-Za-z0-9._-]", d)[0].lower(); all = [(k, n, [of(d) for d in g if isinstance(d, str)]) for k, t in (("--group", its.get("dependency-groups", {})), ("--extra", its["project"].get("optional-dependencies", {}))) for n, g in t.items()]; print(*{w for m in sys.argv[1:] for w in [" ".join(min((x for x in all if m in x[2]), key=lambda x: len(x[2]), default=("", "", []))[:2])]})' ${left.join(" ")}) -o requirements.txt && rm uv.lock`;
/** What a Pipfile.lock pins, written as `requirements.txt`. */
const PIPENV = `python3 -c 'import json; [print(n + ("[" + ",".join(p["extras"]) + "]" if p.get("extras") else "") + (" @ git+" + p["git"] + "@" + p.get("ref", "HEAD") if "git" in p else p.get("version", "")) + (" ; " + p["markers"] if p.get("markers") else "")) for n, p in json.load(open("Pipfile.lock"))["default"].items()]' > requirements.txt`;

/** The packages a Python project of `files` imports, as a `requirements.txt` names them: each module of a well-known package ([`KNOWN`],
 * [`NAMED`]) that is no file or folder of the project (an app.py and its templates alone name Flask nowhere else). */
export function importsOf(files: string[], read: (file: string) => string): string[] {
  const own = new Set(files.flatMap((f) => f.replace(/\.py$/, "").split("/")));
  const code = files.filter((f) => f.endsWith(".py")).map(read).join("\n");
  const modules = [...code.matchAll(/^[ \t]*(?:import[ \t]+([\w.]+(?:[ \t]*,[ \t]*[\w.]+)*)|from[ \t]+([A-Za-z_]\w*)[\w.]*[ \t]+import\b)/gm)].flatMap(([, many, one]) => (one ? [one] : many!.split(",").map((m) => m.trim().split(".")[0]!)));
  return [...new Set(modules)].filter((m) => !own.has(m) && (KNOWN.has(m) || Object.hasOwn(NAMED, m))).map((m) => NAMED[m] ?? m.replaceAll("_", "-")).sort();
}

/** AdonisJS runs from the folder it builds anew each time: its settings and the files it writes, its SQLite database among them, stay outside it. */
const ADONIS = "mkdir -p tmp; [ -e build/tmp ] || ln -s ../tmp build/tmp; for f in .env .env.example; do [ ! -f $f ] || [ -e build/.env ] || ln -s ../$f build/.env; done; export NODE_ENV=production HOST=0.0.0.0; cd build; ";
const MEDUSA = 'mkdir -p static; [ -e .medusa/server/static ] || ln -s ../../static .medusa/server/static; for f in $([ -f .env ] || [ -f .env.production ] || echo .env.template) .env .env.production; do [ ! -f $f ] || { cat $f; echo; }; done > .medusa/server/.env.production; export NODE_ENV=production PATH="$PWD/node_modules/.bin:$PWD/../../node_modules/.bin:$PATH"; cd .medusa/server; exec medusa start';
/** A package whose build writes pages, beside those of its own that serve. */
const PAGES = ["astro", "react-scripts", "gatsby", "@docusaurus/core", "vitepress", "vuepress", "@angular/core", "@11ty/eleventy", "@vue/cli-service"];
/** One whose folder is a site or a web program by itself. */
/** The files that `file` begins: itself, and each of the project's own that it imports, and they; never what it only hands on (`export * from`), as a library's does. */
function begunBy(file: string, files: string[], read: (file: string) => string): string[] {
  const seen = [file];
  for (let n = 0; n < seen.length && n < 60; n++) for (const [, to] of read(seen[n]!).replace(/^\s*export\b[^;'"]*\bfrom\s*["'][^"']+["']/gm, "").matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*)["'](\.{1,2}\/[^"']+)["']/g)) {
    const at = seen[n]!.split("/").slice(0, -1);
    for (const part of to!.split("/")) if (part === "..") at.pop(); else if (part !== ".") at.push(part);
    const its = at.join("/").replace(/\.[cm]?jsx?$/, ""), found = files.find((f) => f === at.join("/") || (f.startsWith(its) && /^(\/index)?\.[cm]?[jt]sx?$/.test(f.slice(its.length))));
    if (found && !seen.includes(found)) seen.push(found);
  }
  return seen;
}
/** What builds a library: its modules, never a page. */
const LIBRARY = /(^|[\s;&|/])(tsc|tsup|tsdown|unbuild|rollup|microbundle|esbuild|swc|babel|pkgroll|bunchee|father|tshy|ng-packagr|zshy|svelte-package|bun build|obuild|vp pack)(?=\s|$)/m;
/** A page of Next.js's own. */
const NEXTS = /^(src\/)?(app|pages)\/.*\.(jsx?|tsx?|mdx?)$/;
const SITES = ["next", "nuxt", "nitro", "@react-router/dev", "@tanstack/react-start", "@tanstack/solid-start", "@sveltejs/kit", ...PAGES];

/** Whether Next.js's settings have it write plain pages at each build, not under a switch of its author's alone (`...(isPages ? { output: "export" } : {})`). */
const exported = (settings: string) => [...settings.matchAll(/(?:^|[{,])\s*output:\s*["']export/gm)].some(({ index }) => { const to = settings.slice(0, index + 1); return !/(?:\?|&&)\s*\{[^{}]*$/.test(to) || /NODE_ENV[^\n?&]*(?:\?|&&)\s*\{[^{}]*$/.test(to); });

/** The one package of a workspace that people open, where its top says no start: its web app before its others, never a library, a
 * desktop's or a phone's. The workspace is installed whole by its own manager and what it needs of its other packages built first,
 * in their order; then it is served from its place. Its top's package.json does not go with it: nothing is left to install. */
function memberOf(files: string[], read: (file: string) => string, top: { packageManager?: string; workspaces?: unknown }, install: string): Project | undefined {
  const pnpm = files.includes("pnpm-workspace.yaml") || /^pnpm@/.test(top.packageManager ?? "");
  if (!top.workspaces && !files.includes("pnpm-workspace.yaml")) return undefined;
  type Package = { name?: string; scripts?: Record<string, string>; dependencies?: object; devDependencies?: object };
  const listed = files.includes("pnpm-workspace.yaml") ? [...(/^packages:[ \t]*\n((?:[ \t]*(?:-.*|#.*)?\n?)*)/m.exec(read("pnpm-workspace.yaml"))?.[1] ?? "").matchAll(/^[ \t]*-[ \t]*["']?([^"'#\s]+)/gm)].map(([, g]) => g!)
    : [(top.workspaces as { packages?: string[] }).packages ?? top.workspaces].flat().filter((g): g is string => typeof g === "string");
  const matches = (g: string, at: string) => new RegExp(`^${g.replace(/^!?(\.\/)?|\/$/g, "").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*|\*/g, (w) => (w === "**" ? ".*" : "[^/]*"))}$`).test(at);
  const inIt = (at: string) => listed.some((g) => !g.startsWith("!") && matches(g, at)) && !listed.some((g) => g.startsWith("!") && matches(g, at));
  const all = files.filter((f) => /^([^/]+\/){1,3}package\.json$/.test(f) && !ASIDE.test(f.replace(/(^|\/)docs\//, "$1")) && inIt(f.slice(0, -"/package.json".length))).map((f) => ({ at: f.slice(0, -"/package.json".length), p: JSON.parse(read(f)) as Package }));
  const uses = (p: Package) => Object.keys({ ...p.dependencies, ...p.devDependencies });
  const found = all.flatMap(({ at, p }) => {
    if (uses(p).some((d) => /^(electron|@tauri-apps\/cli|@capacitor\/core|vscode)$/.test(d))) return [];
    const own = files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)), its = nodeOf(own, (f) => read(`${at}/${f}`));
    const pages = its?.kind === "site" && its.build && (own.includes("index.html") || uses(p).some((d) => PAGES.includes(d)) || (uses(p).includes("next") && own.some((f) => NEXTS.test(f))));
    return its?.kind === "app" || pages ? [{ at, its: its as { kind: "app" | "site"; build?: string; web?: string; migrate?: string; worker?: true } }] : [];
  }).sort((a, b) => Number(/(^|\/)docs$/.test(a.at)) - Number(/(^|\/)docs$/.test(b.at)) || rankOf(a.at) - rankOf(b.at) || Number(b.at.startsWith("apps/")) - Number(a.at.startsWith("apps/")) || a.at.localeCompare(b.at));
  const [first] = found;
  if (!first) return undefined;
  type Found = (typeof found)[number];
  const manager = pnpmOf(JSON.stringify(top));
  const built = (it: Found) => {
    const needed: string[] = [], seen = new Set<string>([it.at]), visit = (at: string) => {
      seen.add(at);
      for (const d of uses(all.find((x) => x.at === at)!.p)) {
        const dep = all.find((x) => x.p.name === d);
        if (dep && !seen.has(dep.at)) visit(dep.at), dep.p.scripts?.["build"] && needed.push(dep.at);
      }
    };
    visit(it.at);
    const own = ({ at, its }: Found) => { const by = pnpm ? its.build?.replace(/\bbun add( -d)? /g, (_, d?: string) => `CI=1 npx -y ${manager} add${d ? " -D" : ""} `) : its.build; return by?.includes(OLD) ? [`(cd ${at} && ${by.slice(by.indexOf(OLD))})`] : []; };
    return [pnpm ? `CI=1 npx -y ${manager} install --no-frozen-lockfile` : install, ...needed.map((d) => `(cd ${d} && npm run build)`), ...own(it)];
  };
  const program = ({ at, its }: Found) => { const s = all.find((x) => x.at === at)!.p.scripts ?? {}; return { ...(its.migrate ? { migrate: `(cd ${at} && ${its.migrate})` } : tabledOf(files, read, ["prebuild", "build", "prestart", "start"].map((k) => runsOf(s[k] ?? "", s, [], read)).join("\n"))) }; };
  const beside = (at: string) => !/(^|\/)([\w-]*docs?|storybook|examples?|playground)$/.test(at);
  const left = found.slice(1).map((x) => x.at).filter(beside), but = (...ats: string[]) => { const rest = [first.at, ...left].filter((at) => !ats.includes(at)); return rest.length ? { left: rest } : {}; };
  const plain = found.filter((x) => x.its.kind === "site" && beside(x.at)), pages = plain.length ? plain : found.filter((x) => x.its.kind === "app" && /\bnext start\b/.test(all.find((y) => y.at === x.at)!.p.scripts?.["start"] ?? "")), backs = found.filter((x) => x.its.kind === "app" && !x.its.worker && !SITES.some((d) => uses(all.find((y) => y.at === x.at)!.p).includes(d)));
  const run = (x: Found) => { const build = [...built(x), "rm -f package.json"].join(" && "); return (x.its.kind === "site" ? { kind: "site", build, from: x.at } : { kind: "app", build, web: `cd ${x.at} && ${x.its.web ?? "npm start"}`, ...program(x) }) as Project; };
  const members = pages.length === 1 && backs.length === 1 && { pages: { at: pages[0]!.at, project: run(pages[0]!) }, program: { at: "", of: backs[0]!.at, project: { ...run(backs[0]!), ...but(pages[0]!.at, backs[0]!.at) } } };
  return { ...run(first), ...(left.length && { left }), ...(members && { members }) } as Project;
}

/** A program of MCP's own Python SDK before its version 2, which took these names away: a list that names `mcp` and no version installs the one it ends at once with. */
const MCP_1 = /^\s*(?:from mcp\.server\.fastmcp\b|import mcp\.server\.fastmcp\b)|^\s*@\w+\.(?:list_tools|call_tool|list_resources|read_resource|list_prompts|get_prompt)\(\)/m;
/** How an MCP server that speaks over its own input and output is served at `/mcp`: one copy of the program `run` answers every client, as a server
 * that listens does, and none holds a session, so that one that was connected goes on after the next `up`. The bridge is on its disk before it
 * starts, so that no installer stays beside it and keeps it awake. */
const BRIDGED = (run: string, build?: string) => {
  const at = "~/.mcp-proxy-6.11.9", has = `[ -x ${at}/node_modules/.bin/mcp-proxy ] || npm i --silent --no-audit --no-fund --prefix ${at} mcp-proxy@6.11.9`;
  return { kind: "app" as const, build: [build, `{ ${has}; }`].filter(Boolean).join(" && "), web: `exec ${at}/node_modules/.bin/mcp-proxy --server stream --stateless --host 0.0.0.0 --port $PORT -- sh -c "${run}"`, spoken: true as const };
};
/** Whether a program of `code` speaks MCP to the one that began it, over its own input and output, and opens no port. Most MCP servers are written
 * so, for a client on the same computer. */
const speaks = (code: string) => /\b(StdioServerTransport|serveStdio|stdio_server)\b/.test(code) && !/\.listen\(|\bserve\(|\b(StreamableHTTP|SSE)\w*Transport\b|\buvicorn\b|\bStreamableHTTPSessionManager\b/.test(code);
const ownCode = (files: string[], is: RegExp) => files.filter((f) => is.test(f) && !ASIDE.test(f) && !/(^|\/)(node_modules|dist|build)\//.test(f));
/** The start of the MCP server that the Python `files` are, where it speaks over its own input and output: FastMCP's does wherever its `run()` names no other way. */
function spokenOf(files: string[], read: (file: string) => string): string | undefined {
  const its = ownCode(files, /\.py$/).sort((a, b) => a.split("/").length - b.split("/").length), code = its.map(read).join("\n");
  const made = its.map((f) => [f, /^(\w+)(?:\s*:\s*\w+(?:\[.*\])?)?\s*=\s*(?:\w+\.)?(?:FastMCP|MCPServer)\(/m.exec(read(f))?.[1]] as const).find(([, name]) => name);
  const quiet = made && !/\btransport\s*=\s*(?!["']stdio["'])|\brun_(http|sse|streamable)\w*\(|\b(http|sse|streamable_http)_app\(|\b(FastAPI|Flask|Starlette)\(|\buvicorn\b/.test(code);
  if (!/^\s*(?:from|import) (?:mcp|fastmcp)\b/m.test(code) || !(quiet || speaks(code))) return undefined;
  const begins = its.find((f) => /^if __name__ == ["']__main__["']:|^(?:\w+\.)?run\(|^asyncio\.run\(/m.test(read(f)) && /\brun\(|\bmain\(/.test(read(f)) && !/^from \./m.test(read(f)));
  if (begins) return `python ${begins}`;
  const named = files.includes("pyproject.toml") && /^\[project\.scripts\]\s*\n(?:\s*#.*\n)*\s*["']?[\w.-]+["']?\s*=\s*["']([\w.]+):(\w+)["']/m.exec(read("pyproject.toml")), module = made?.[0].replace(/(\/__init__)?\.py$/, "").replace(/^src\//, "").replaceAll("/", ".");
  return named ? `PYTHONPATH=src:. python -c 'from ${named[1]} import ${named[2]} as its; its()'` : quiet ? `PYTHONPATH=src:. python -c 'from ${module} import ${made[1]} as its; its.run()'` : undefined;
}

/** The start of the program that opens a chat's client or reads a queue, of Python's `files`: the likeliest name nearest the top. */
function readerOf(files: string[], read: (file: string) => string): string | undefined {
  const order = ["bot", "main", "worker", "app", "run", "consumer", "tasks", "celery_app", "celery", "index"], rank = (f: string) => (order.indexOf(f.replace(/^.*\/|\.py$/g, "")) + order.length + 1) % (order.length + 1);
  const byName = [...files].sort((a, b) => a.split("/").length - b.split("/").length || rank(a) - rank(b));
  const own = (f: string) => [...read(f).matchAll(/^(\w+)\s*=\s*(?:Flask|Quart|Sanic|Bottle)\(/gm)].reduce((text, [, app]) => text.replaceAll(`${app}.run(`, ""), read(f));
  for (const [imports, starts, start] of READS_PY) {
    const f = byName.find((x) => imports.test(read(x)) && starts.test(own(x))) ?? (byName.some((x) => imports.test(read(x))) ? byName.find((x) => !x.includes("/") && rank(x) < 5 && starts.test(own(x))) : undefined);
    if (f) return start(f.replace(/(\/__init__)?\.py$/, "").replaceAll("/", "."), f);
  }
  const top = byName.filter((f) => !f.includes("/")), timed = byName.filter((f) => timerIn(f, read)), begins = timed.find((f) => /^(?:if __name__\b|while\b|\w+\.start\()/m.test(read(f)));
  if (begins) return `python -u ${begins}`;
  const ends = top.filter((f) => loops(read(f))), main = top.find((f) => rank(f) < order.length) ?? (ends.length === 1 ? ends[0] : undefined);
  return main && (ends.includes(main) || timed.length > 0) && !drawn(files, read) ? `python -u ${main}` : undefined;
}

/** The command that reads the queue of Python's `files`, where their code names one: a site's tasks wait for it. Celery's own times run in it too, where the code sets any. */
export function queueOf(files: string[], read: (file: string) => string): string | undefined {
  const own = files.filter((f) => /^([\w-]+\/){0,2}[\w-]+\.py$/.test(f) && !ASIDE.test(f)), its = readerOf(own, read), says = (what: RegExp) => own.some((f) => what.test(read(f)));
  if (!its || !/^(celery|dramatiq|arq) /.test(its)) return undefined;
  const kept = its.startsWith("celery ") && says(/["']django_celery_beat["']/);
  return `${its}${kept || (its.startsWith("celery ") && says(/\bbeat_schedule\b|\bCELERY_?BEAT_SCHEDULE\b|\badd_periodic_task\(/i)) ? " -B" : ""}${kept && !says(/BEAT_SCHEDULER\b/i) ? " -S django" : ""}`;
}

/** A page that its framework's own command starts, and that ends at once run as a program. */
const STARTED: [is: RegExp, web: (file: string) => string][] = [
  [/^\s*(import|from) streamlit\b/m, (f) => `streamlit run ${f} --server.port $PORT --server.address 0.0.0.0 --server.headless true`],
  [/^\s*@bentoml\.service\b/m, (f) => `bentoml serve ${f} --host 0.0.0.0 --port $PORT`],
  [/^\s*(import|from) gradio\b/m, (f) => `GRADIO_SERVER_NAME=0.0.0.0 GRADIO_SERVER_PORT=$PORT python ${f}`],
  [/^\s*(import|from) chainlit\b/m, (f) => `chainlit run ${f} --host 0.0.0.0 --port $PORT --headless`],
  [/\bmarimo\.App\(/, (f) => `marimo run ${f} --host 0.0.0.0 --port $PORT --headless --no-token --allow-origins "*"`],
  [/^\s*from shiny\b(?![\s\S]*\brun_app\()/m, (f) => `shiny run ${f} --host 0.0.0.0 --port $PORT`],
  [/^\s*(import|from) solara\b/m, (f) => `solara run ${f} --host 0.0.0.0 --port $PORT --production --no-open`],
  [/^\s*(import|from) taipy\b/m, (f) => `python ${f} -H 0.0.0.0 -P $PORT`],
  [/^\s*(import|from) flet\b/m, (f) => `flet run --web --host 0.0.0.0 --port $PORT ${f}`],
  [/\.servable\(/, (f) => `panel serve ${f} --address 0.0.0.0 --port $PORT --allow-websocket-origin="*"`],
  [/\bcurdoc\(\)/, (f) => `bokeh serve ${f} --address 0.0.0.0 --port $PORT --allow-websocket-origin="*"`],
];
/** How LangGraph's own server is told where to serve the graphs of a `langgraph.json`. */
const GRAPHS = "--host 0.0.0.0 --port $PORT --no-browser --no-reload";
/** An app that a file makes and starts no server for, by the server its framework names. */
const APPS: [server: string, made: RegExp][] = [
  ["uvicorn", /^(\w+)(?:\s*:\s*\w+)?\s*=\s*(?:\w+\.)*(?:Litestar|asgi\.App|ASGIApp|GraphQL|AsyncApp|AGUIApp|restate\.app|get_fast_api_app|create_strands_app|to_a2a)\(/m],
  ["uvicorn", /^(\w+)(?:\s*:\s*\w+)?\s*=\s*\w+\.(?:http_app|streamable_http_app|sse_app|to_web|to_fastapi_app|to_starlette_app)\(/m],
  ["uvicorn", /^(app|application|api|asgi)(?:\s*:\s*\w+)?\s*=\s*\w+\.(?:app|asgi_app)\s*$/m],
  ["uvicorn", /^async def (\w+)\(\s*scope\b[^)]*\breceive\b[^)]*\bsend\b/m],
  ["uvicorn", /^\s*from agno\b[\s\S]*?^(\w+)\s*=\s*\w+\.get_app\(/m],
  ["uvicorn", /^(\w+)\s*=\s*A2A\w+Application\([\s\S]*?\)\.build\(/m],
  ["uvicorn", /^\s*from blacksheep\b[\s\S]*?^(\w+)\s*=\s*Application\(/m],
  ["gunicorn", /^(\w+)\s*=\s*(?:falcon\.App|(?:bottle\.)?Bottle|(?:\w+\.)?(?:APIFlask|WSGIApp)|\w+\.make_wsgi_app)\(/m],
  ["gunicorn", /^def (\w+)\(\s*environ\b[^)]*\bstart_response\b/m],
  ["gunicorn", /^\s*from flask_openapi3\b[\s\S]*?^(\w+)\s*=\s*OpenAPI\(/m],
  ["gunicorn", /^\s*import mesop as (\w+)/m],
];

/** A function that makes an app: `bare` where it can be called with nothing. */
type Maker = { name: string; file: string; kind: string; bare: boolean };
/** The functions of a file that make an app, by the framework each makes it with. */
const makersOf = (file: string, code: string): Maker[] =>
  [...`${code}\n`.matchAll(/^def (\w+)\(((?:(?!\ndef )[\s\S])*?)\)[ \t]*(?:->[^\n]+?)?:[ \t]*(?:#.*)?\n((?:(?:[ \t].*)?\n)*)/gm)].flatMap(([, name, asks, body]) => {
    const kind = /\b(FastAPI|Starlette|Flask|Quart)\(/.exec(body!)?.[1];
    return kind ? [{ name: name!, file, kind, bare: asks!.replace(/#.*$/gm, "").replace(/\[[^\]]*\]|\([^)]*\)/g, "").split(",").every((p) => !p.trim() || /=|^\s*\*/.test(p)) }] : [];
  });

/** What puts beside a database the browser that a program there opens: Playwright's by its own command, and Debian's for the libraries that Puppeteer's and Selenium's
 * ask for. A web service's own machine has them, and runs that command itself (`runtime-app`). */
function browserOf(files: string[], read: (file: string) => string): string[] {
  const node = files.includes("package.json"), list = node ? Object.keys((JSON.parse(read("package.json")) as { dependencies?: object }).dependencies ?? {}).join("\n") : ["uv.lock", "requirements.txt"].filter((f) => files.includes(f)).map(read).join("\n");
  const has = (names: string) => new RegExp(`^(?:name = ")?(?:${names})(?![\\w-])`, "m").test(list), at = node ? "node_modules/.bin" : ".venv/bin";
  const code = files.filter((f) => /\.(py|[cm]?[jt]sx?)$/.test(f)).map(read).join("\n"), opens = ["chromium", "firefox", "webkit"].filter((b) => new RegExp(`\\b${b}\\.launch`).test(code)).join(" ") || "chromium";
  return [...(has("playwright|patchright|crawl4ai") ? [`RUN for p in ${at}/playwright ${at}/patchright; do [ ! -x $p ] || $p install --with-deps ${opens} || exit 1; done`] : []), ...(has("puppeteer|selenium") ? ["RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends chromium"] : [])];
}

/** What installs the Debian packages a project lists: in Heroku's `Aptfile`, in Railway's `nixpacks.toml` or `railpack.json`, or in the `packages.txt` of a
 * Streamlit or Gradio app, which Streamlit's cloud and Hugging Face read. They stay on the machine, so the same list is not asked for again. A name this
 * release has not leaves the others theirs. */
function installsOf(files: string[], read: (file: string) => string): string | undefined {
  const list = ["Aptfile", "nixpacks.toml", "railpack.json"].find((f) => files.includes(f)) ?? (files.includes("packages.txt") && files.some((f) => f.endsWith(".py") && !ASIDE.test(f) && /^\s*(?:import|from) (?:streamlit|gradio)\b/m.test(read(f))) ? "packages.txt" : undefined);
  const text = (list ? read(list) : "").replace(/#.*$/gm, ""), its = (key: RegExp) => [...text.matchAll(key)].flatMap((m) => [...m[1]!.matchAll(/["']([^"']+)["']/g)].map((x) => x[1]!));
  const asked = /^(nix|rail)pack/.test(list ?? "") ? [...its(/\b(?:aptPkgs|aptPackages|buildAptPackages)"?\s*[=:]\s*\[([^\]]*)\]/g), ...its(/\bnixPkgs\s*=\s*\[([^\]]*)\]/g).flatMap((p) => NIX[p] ?? [])] : text.split(/\s+/);
  const all = [...new Set(asked.filter((p) => /^[a-z0-9][a-z0-9.+-]+$/.test(p)).map((p) => RENAMED[p] ?? p))], chrome = all.some((p) => CHROME.test(p));
  const names = [...all.filter((p) => !CHROME.test(p)), ...(chrome ? ["$chrome"] : [])].join(" "), lists = all.join(" ");
  return names && `{ [ "$(cat /var/tmp/.packages 2> /dev/null)" = "${lists}" ] || { s=$(command -v sudo); ${chrome ? `${CHROMES}; ` : ""}$s apt-get update -qq; its="$s env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends"; $its ${names} || for p in ${names}; do $its $p || echo "${list}: $p was not installed: this machine's Linux has no package of that name."; done; echo "${lists}" > /var/tmp/.packages; }; }`;
}
/** Chrome and its driver by every name old lists have for them. */
const CHROME = /^(chromium(-browser|-driver|-chromedriver)?|google-chrome(-stable)?)$/;
/** Sets `$chrome` to Debian's two packages. Ubuntu's of those names hold no browser, each only asks for its snap: there it is Google's own Chrome for programs and the
 * driver of that same version, at the paths code written for Debian's or Ubuntu's names. */
const CHROMES = `chrome="chromium chromium-driver"; if grep -qs ^ID=ubuntu /etc/os-release; then chrome=; get="$s npx -y @puppeteer/browsers@2 install"; $get chrome@stable --path /opt/chrome > /dev/null && $get chromedriver@stable --path /opt/chrome > /dev/null && for n in chromium chromium-browser google-chrome google-chrome-stable; do $s ln -sf /opt/chrome/chrome/*/*/chrome /usr/bin/$n; done && $s ln -sf /opt/chrome/chromedriver/*/*/chromedriver /usr/bin/chromedriver || echo "Chrome was not installed: run up again."; fi`;
/** The programs a `nixPkgs` list asks for, by Debian's names. */
const NIX: Record<string, string> = { ffmpeg: "ffmpeg", "ffmpeg-full": "ffmpeg", "ffmpeg-headless": "ffmpeg", imagemagick: "imagemagick", ghostscript: "ghostscript", poppler_utils: "poppler-utils", "poppler-utils": "poppler-utils", tesseract: "tesseract-ocr", tesseract4: "tesseract-ocr", tesseract5: "tesseract-ocr", graphviz: "graphviz", pandoc: "pandoc", libreoffice: "libreoffice", vips: "libvips-dev", zbar: "libzbar0", chromium: "chromium", chromedriver: "chromium-driver" };
/** Packages old lists name that Debian and Ubuntu have under another name now. */
const RENAMED: Record<string, string> = { "libgl1-mesa-glx": "libgl1", libasound2: "libasound2t64" };

/** What the top of a Hugging Face Space's README says of it: the version of its framework (`lists`, in a `requirements.txt` that does not name it) and the
 * file it starts (`begins`). */
function spaceOf(files: string[], read: (file: string) => string): { lists?: string; begins?: string } {
  const top = files.includes("README.md") ? (/^---\r?\n([\s\S]*?)\r?\n---/.exec(read("README.md"))?.[1] ?? "") : "";
  const sdk = /^sdk:\s*["']?(gradio|streamlit)["']?\s*$/m.exec(top)?.[1], version = /^sdk_version:\s*["']?(\d+(?:\.\d+)+)["']?\s*$/m.exec(top)?.[1], begins = /^app_file:\s*["']?([\w./-]+\.py)["']?\s*$/m.exec(top)?.[1];
  return {
    ...(sdk && version && { lists: `{ grep -qsiE '^ *${sdk} *([^a-z0-9_ -]|$)' requirements.txt || echo '${sdk}==${version}' >> requirements.txt; }` }),
    ...(sdk && begins && files.includes(begins) && { begins }),
  };
}

/** The Python program of `files`, run. `asksUv`: the project asks for a version of uv, for its own install, which
 * this is not: read, it would refuse to start anything. */
function pythonOf(files: string[], read: (file: string) => string, asksUv: boolean, lists: string, begins?: string): Project | undefined {
  const lent = (server: string, args: string): Project => ({ kind: "app", web: `uv run --no-project${asksUv ? " --no-config" : ""} --python python3 --with ${server} ${args}` });
  const depth = (f: string) => f.split("/").length;
  const order = ["main", "app", "server", "api", "wsgi", "asgi", "index", "streamlit_app", "run"];
  const rank = (f: string) => (order.indexOf(f.replace(/^.*\/|\.py$/g, "")) + order.length + 1) % (order.length + 1);
  const byName = [...files].sort((a, b) => Number(b === begins) - Number(a === begins) || depth(a) - depth(b) || rank(a) - rank(b));
  if (files.includes("rxconfig.py")) return { kind: "app", web: "reflex run --env prod --single-port --backend-host 0.0.0.0 --backend-port $PORT --frontend-port $PORT" };
  const wsgi = files.includes("manage.py") && byName.find((f) => f.endsWith("/wsgi.py"));
  if (wsgi) return lent("gunicorn", `gunicorn ${wsgi.replace(/\.py$/, "").replaceAll("/", ".")} --bind 0.0.0.0:$PORT --threads 8`);
  const code = files.filter((f) => f.endsWith(".py")).map(read).join("\n");
  const holds = (name: string) => new RegExp(`^\\s*(?:name = )?["']?${name}\\b(?!-)`, "im").test(lists) || new RegExp(`^\\s*(?:import|from)\\s+${name.replace("-", "")}\\b`, "m").test(code);
  const live = /^\s*(?:import|from)\s+(?:flask_socketio|flask_sock|flask_sockets|simple_websocket)\b/m.test(code), mode = !/\bflask_socketio\b/.test(code) ? undefined : /\basync_mode\s*=\s*["'](\w+)["']/.exec(code)?.[1] ?? (holds("eventlet") ? "eventlet" : holds("gevent") || holds("gevent-websocket") ? "gevent" : undefined);
  const [gunicorn, serves] = mode === "eventlet" ? ["'gunicorn<26'", "-k eventlet -w 1"] : mode === "gevent" ? ["gunicorn --with packaging", `-k ${holds("gevent-websocket") ? "geventwebsocket.gunicorn.workers.GeventWebSocketWorker" : "gevent"} -w 1`] : ["gunicorn", `--threads ${live ? 100 : 8}`];
  const by = (server: string, its: string) => server === "gunicorn" ? lent(gunicorn!, `gunicorn ${its} --bind 0.0.0.0:$PORT ${serves}`) : lent(server, `uvicorn ${its} --host 0.0.0.0 --port $PORT`);
  const makers = byName.filter((f) => f.endsWith(".py")).flatMap((f) => makersOf(f, read(f)));
  for (const f of byName) {
    const code = read(f);
    const at = `${f.replace(/\.py$/, "").replaceAll("/", ".")}:`;
    const made = /^(\w+)(?:\s*:\s*\w+)?\s*=\s*(?:\w+\.)?(FastAPI|Starlette|Flask|Quart)\(/m.exec(code);
    const itself = /^(?:\w+\.)?run\(/m.test(code) || (/serve_forever\(/.test(code) && !code.includes("__main__"));
    /** Flask passes over its own `app.run()` where its command has begun it: a file that calls it as it is read blocks no server. */
    const flask = (its: string) => { const of = by("gunicorn", its); return itself && of.kind === "app" ? { ...of, web: `FLASK_RUN_FROM_CLI=true ${of.web}` } : of; };
    if (made) return made[2] === "Flask" ? flask(`${at}${made[1]}`) : by("uvicorn", `${at}${made[1]}`);
    const from = [...code.matchAll(/^(\w+)(?:\s*:\s*\w+)?\s*=\s*([a-z_]\w*)\(/gm)].find(([, , f]) => new RegExp(`^def ${f}\\b`, "m").test(code))?.[1], kind = from && /\b(FastAPI|Starlette|Flask|Quart)\(/.exec(code)?.[1];
    if (kind) return kind === "Flask" ? flask(`${at}${from}`) : by("uvicorn", `${at}${from}`);
    for (const [, its, maker] of code.matchAll(/^(\w+)(?:\s*:\s*\w+)?\s*=\s*(?:\w+\.)?([a-z_]\w*)\(/gm)) {
      const inside = new RegExp(`^\\s*from\\s+([\\w.]+)\\s+import\\b[^\\n(]*(?:\\([^)]*)?\\b${maker}\\b`, "m").exec(code)?.[1]?.replace(/^\.+/, "").replaceAll(".", "/");
      const all = makers.filter((m) => m.name === maker), known = all.find((m) => inside && m.file.replace(/(\/__init__)?\.py$/, "").endsWith(inside)) ?? all[0];
      if (known && !(/__main__/.test(code) && /\bPORT\b|0\.0\.0\.0/.test(code))) return known.kind === "Flask" ? flask(`${at}${its}`) : by("uvicorn", `${at}${its}`);
    }
    if (/^def create_app\(\s*\)/m.test(code) && /Flask\(/.test(code)) return flask(`"${at}create_app()"`);
    const dash = itself ? undefined : /^(\w+)(?:\s*:\s*[\w.]+)?\s*=\s*(?:dash\.)?Dash\(/m.exec(code)?.[1], its = dash && new RegExp(`^(\\w+)\\s*=\\s*${dash}\\.server\\b`, "m").exec(code)?.[1];
    if (its) return by("gunicorn", `${at}${its}`);
    if (dash) { const of = by("gunicorn", "runtime_dash:server"); return of.kind === "app" ? { ...of, web: `printf 'from ${at.slice(0, -1)} import ${dash}\\nserver = ${dash}.server\\n' > runtime_dash.py && ${of.web}` } : of; }
    const front = STARTED.find(([is]) => is.test(code))?.[1](f);
    if (front) return { kind: "app", web: front };
    if (itself) continue;
    const sanic = /^(\w+)\s*=\s*(?:sanic\.)?Sanic\(/m.exec(code)?.[1];
    if (sanic) return { kind: "app", web: `sanic ${at}${sanic} --host 0.0.0.0 --port $PORT` };
    for (const [server, is] of APPS) { const its = is.exec(code)?.[1]; if (its) return by(server, `${at}${its}`); }
  }
  const agent = byName.find((f) => /(^|\/)(agent|__init__)\.py$/.test(f) && /^root_agent\s*(?::[^=\n]+)?=/m.test(read(f)) && /\bgoogle\.adk\b/.test(read(f)));
  if (agent) return { kind: "app", web: `adk web --host 0.0.0.0 --port $PORT ${agent.split("/").slice(0, -2).join("/") || "."}` };
  const hay = byName.find((f) => /(^|\/)[^/]+\/pipeline_wrapper\.py$/.test(f) && /\bhayhooks\b/.test(read(f)));
  if (hay) return { kind: "app", web: `hayhooks run --host 0.0.0.0 --port $PORT --pipelines-dir ${hay.split("/").slice(0, -2).join("/") || "."}` };
  const starts = byName.filter((f) => depth(f) === 1 && !/^(setup|conftest|test_.*|.*_test)\.py$/.test(f) && answers(read(f)) && /\.run\(|run_app\(|serve_forever\(|(run|start)_webhook\(|\.listen\(|\bserve\(/.test(read(f)));
  const main = byName.find((f) => depth(f) === 1 && rank(f) < order.length) ?? (starts.length === 1 ? starts[0] : undefined);
  const maker = makers.find((m) => m.bare && (!main || (m.file === main && !/\b(run|serve|listen|start)\(/.test(read(main)))));
  if (maker) { const its = `${maker.file.replace(/(\/__init__)?\.py$/, "").replaceAll("/", ".")}:${maker.name}`; return maker.kind === "Flask" ? by("gunicorn", `"${its}()"`) : by("uvicorn", `${its} --factory`); }
  return main && !drawn(files, read) ? { kind: "app", web: main === "app.py" ? undefined : `python ${main}` } : undefined;
}
