/* What a folder is, read from its own files ([`projectOf`]). Its packages and the start it names are runtime-app's, in
   the machine; only a start it does not name is told here, as the `web:` line its author would write. */

import { ASIDE } from "./needs.js";

/** A folder as `up` runs it. `compose`: Docker's Compose (`text` for one that has none, only a Dockerfile). `site`: its
 * files served as they are, or the folder its `build` (its packages, dev ones too, then its own script) writes. `app`:
 * kept running by runtime-app, `web` its start where it names none, `django` its settings' module, `migrate` its own script that brings its database up to date. */
export type Project = { kind: "compose"; text?: string } | { kind: "site"; build?: string } | { kind: "app"; build?: string; web?: string; django?: string; migrate?: string };

/** Where builds write a site, looked for in this order once one has run. */
export const BUILT = ["dist", "build", "out", ".output/public", "public", "_site", "dist/*/browser", "dist/*"];

/** A `start` that is a framework's server for its author's own computer, or a build's watcher: no start of a service. */
const DEV = /^(npx |bunx )?(vite(?! preview)|react-scripts start|vue-cli-service serve|ng serve|(astro|next|nuxt|nuxi|gatsby|docusaurus|remix|react-router) (dev|develop|start$)|webpack|parcel)\b/;

/** Webpack 4 and older hash by an OpenSSL call that Node has refused since 17, unless told: asked of the one installed, for this build alone. */
export const OLD = `{ [ "$(node -p 'parseInt(require("webpack/package.json").version)' 2>/dev/null || echo 5)" -ge 5 ] || export NODE_OPTIONS=--openssl-legacy-provider; }`;

/** What writes a `lock` too old for bun again, its versions kept, by its own manager: pnpm's 5 (by way of 8) and 6, and npm's 1. bun
 * passes each over for the newest of everything. pnpm stops at a project that names another version of it, so that is put aside. */
const upgraded = (lock: string): string | undefined => {
  if (/"lockfileVersion": 1\b/.test(lock)) return "{ npm install --package-lock-only --ignore-scripts --legacy-peer-deps || true; }";
  const by = { "5": [8, 9], "6": [9] }[/^lockfileVersion: ['"]?([56])/m.exec(lock)?.[1] ?? ""];
  return by && `{ cp package.json /tmp/package.json && npm pkg delete engines packageManager${by.map((v) => ` && npx -y pnpm@${v} install --lockfile-only --ignore-scripts`).join("")}; mv /tmp/package.json package.json; }`;
};

/** What `command` runs of a package's own: its `scripts` it names, and the one file it hands to node. */
const runsOf = (command: string, scripts: Record<string, string>, files: string[], read: (file: string) => string, deep = 5): string =>
  [command, ...[...command.matchAll(/\b(?:npm|yarn|pnpm|bun) run ([\w:.-]+)/g)].map(([, name]) => (deep && scripts[name!] ? runsOf(scripts[name!]!, scripts, files, read, deep - 1) : "")),
    ...[...command.matchAll(/\bnode (?:\.\/)?([\w./-]+)/g)].map(([, f]) => [f!, `${f}.js`].filter((x) => files.includes(x)).map(read).join(""))].join("\n");

/** A folder run as one service that listens on `port`, told it as $PORT. */
const service = (build: string, port: string): Project => ({ kind: "compose", text: `services:\n  app:\n    ${build}\n    restart: unless-stopped\n    env_file: [{path: .env, required: false}]\n    environment:\n      PORT: "${port}"\n    ports: ["${port}:${port}"]\n` });

/** The same of an image made of `lines`, which stand in the Compose text and in no file of the folder's. */
const image = (lines: string[], port = "8080") => service(`build:\n      context: .\n      dockerfile_inline: |\n${lines.map((l) => `        ${l.replaceAll("$", "$$$$")}`).join("\n")}`, port);

/** PHP's own server hands out any file of its folder: a hidden one (a .env) is answered 404. And its
 * code is told what its door was asked by, or its page asks for its own styles by http, which a browser refuses. */
const HIDDEN = `RUN echo '<?php $p = rawurldecode(explode("?", $_SERVER["REQUEST_URI"])[0]); if (preg_match("#/[.](?!well-known/)#", $p)) { http_response_code(404); return true; } return false;' > /router.php && echo '<?php if (($_SERVER["HTTP_X_FORWARDED_PROTO"] ?? "") === "https") $_SERVER["HTTPS"] = "on";' > /https.php`;

/** By the file that tells it: how its image is made (a Go module with no `package main` is a library: its build says so and ends,
 * where `go build` of a library wrote a file no machine runs, begun again ten times over 87 s: two of the fresh set, 27 Dec;
 * it names no variable of the shell's, which a failed build's report said Compose found unset), what goes before its Procfile's `web:` (none: that one names a
 * path of its host's), and the start it has without. */
const OTHERS: [string, string[], string | undefined, string][] = [
  ["go.mod", ["FROM golang:1-alpine", "WORKDIR /app", "COPY . .", "RUN go list -f '{{if eq .Name \"main\"}}{{.Dir}}{{end}}' ./... | head -1 > /tmp/main; if [ ! -s /tmp/main ]; then echo 'This Go module has no package main: it is a library, with nothing to run.' >&2; exit 1; fi; go build -o /bin/app \"$(cat /tmp/main)\""], undefined, "/bin/app"],
  ["Cargo.toml", ["FROM rust:1", "WORKDIR /app", "COPY . .", "RUN cargo build --release && cp $(find target/release -maxdepth 1 -type f -executable | head -1) /bin/app"], undefined, "/bin/app"],
  ["Gemfile", ["FROM ruby:RUBY", "ENV RACK_ENV=production RAILS_ENV=production RAILS_SERVE_STATIC_FILES=1 BINDING=0.0.0.0", "WORKDIR /app", "COPY . .", "RUN bundle install && if [ -f bin/rails ]; then SECRET_KEY_BASE=1 bin/rails assets:precompile; fi"], "if [ -f bin/rails ] && [ -n \"$DATABASE_URL\" ]; then bin/rails db:prepare || exit 1; fi; ", "if [ -f config.ru ]; then bundle exec rackup -o 0.0.0.0 -p $PORT; else bundle exec ruby app.rb -o 0.0.0.0 -p $PORT; fi"],
  ["composer.json", ["FROM composer:2", "WORKDIR /app", "COPY . .", "RUN composer install --no-dev --ignore-platform-reqs", `RUN if grep -q '"build"' package.json 2> /dev/null; then apk add --no-cache nodejs npm && npm install && npm run build; fi`, HIDDEN], undefined, "if [ -f artisan ]; then touch database/database.sqlite; php artisan migrate --force; fi; php -d auto_prepend_file=/https.php -S 0.0.0.0:$PORT -t $(for d in public web .; do [ ! -f $d/index.php ] || break; done; echo $d) /router.php"],
];

/** The Ruby a folder names, as its official image's tag: exactly that one, or the newest its `~>` or `>=` takes; 3 when none can be read. */
export function rubyOf(files: string[], read: (file: string) => string): string {
  const of = (f: string) => (files.includes(f) ? read(f) : "");
  const [, how = "", version] = /^\s*ruby\s*\(?\s*["'](~>|>=|=)?\s*(\d+(?:\.\d+)*)["']\s*\)?\s*(?:#.*)?$/m.exec(of("Gemfile")) ?? [undefined, undefined, /^(?:ruby-)?(\d+(?:\.\d+)*)\s*$/.exec(of(".ruby-version"))?.[1]];
  if (!version) return "3";
  const parts = version.split(".");
  return how === ">=" ? parts[0]! : how === "~>" ? parts.slice(0, Math.max(1, parts.length - 1)).join(".") : version;
}

/** What `up` puts beside a Django project (`module`, its settings) whose host it is to allow: its own settings, and the one address
 * it has here. An empty list under DEBUG lets the machine itself in, and still does. */
export const DJANGO = (module: string, host: string) => `# Put here by \`npx withruntime up\`: this project's own settings, and the address it has on Runtime.
import importlib, os
_its = vars(importlib.import_module(os.environ.get("RUNTIME_DJANGO_SETTINGS") or "${module}"))
globals().update({k: v for k, v in _its.items() if k.isupper()})
ALLOWED_HOSTS = [*(_its.get("ALLOWED_HOSTS") or (_its.get("DEBUG") and [".localhost", "127.0.0.1", "[::1]"]) or []), "${host}"]
`;

/** What a Render blueprint, `text`, says of its first web service: its Dockerfile and the folder it is built in, or its
 * start and the folder that is run from, each path from the repository's top. */
export function renderOf(text: string): { dockerfile?: string; context?: string; start?: string; root?: string } {
  const first = /^\s*-\s*type:\s*web\b[^]*?(?=^\s*-\s*type:|(?![^]))/m.exec(text.replace(/^\s*#.*$/gm, ""))?.[0] ?? "";
  const of = (key: string) => new RegExp(`^\\s*(?:-\\s*)?${key}:\\s*["']?(.+?)["']?\\s*$`, "m").exec(first)?.[1]?.replace(/^\.\//, "").replace(/\/$/, "");
  const [dockerfile, context, start, root] = [of("dockerfilePath"), of("dockerContext"), of("startCommand"), of("rootDir")];
  return { ...(dockerfile && { dockerfile }), ...(context && { context: context === "" ? "." : context }), ...(start && { start }), ...(root && root !== "." && { root }) };
}

/** The project in a folder of `files`, each read by `read`; undefined when nothing here says how it runs. */
export function projectOf(files: string[], read: (file: string) => string): Project | undefined {
  const has = (f: string) => files.includes(f);
  if (files.some((f) => /^(docker-)?compose\.ya?ml$/.test(f))) return { kind: "compose" };
  if (has("Dockerfile")) {
    // It listens where it says, else where its command does, else on the $PORT it is given.
    const port = [/^\s*EXPOSE\s+(\d+)/im, /^\s*(?:CMD|ENTRYPOINT)\b.*--port[\s",=]+(\d+)/im].map((r) => r.exec(read("Dockerfile"))?.[1]).find(Boolean);
    return service("build: .", port ?? "8080");
  }
  const told = /^web:\s*(\S.*)$/m.exec(has("Procfile") ? read("Procfile") : "")?.[1];
  // What it tells another cloud, it has told: Render's file names its image's Dockerfile and folder, or its start.
  const render = renderOf(has("render.yaml") ? read("render.yaml") : "");
  if (render.dockerfile && has(render.dockerfile)) {
    const port = /^\s*EXPOSE\s+(\d+)/im.exec(read(render.dockerfile))?.[1] ?? "10000";
    return service(`build:\n      context: ${render.context ?? "."}\n      dockerfile: ${render.context && render.context !== "." && render.dockerfile.startsWith(`${render.context}/`) ? render.dockerfile.slice(render.context.length + 1) : render.dockerfile}`, port);
  }
  const web = told ?? (render.start && !render.root ? render.start : undefined);
  // A language the machine does not hold comes with its own official image. Laravel's package.json only builds its pages' assets.
  // A library has nothing to run: a Go module with no `package main`, a gem with no app beside it.
  const library: Record<string, () => boolean> = { "go.mod": () => !files.some((f) => f.endsWith(".go") && !ASIDE.test(f) && /^package main\b/m.test(read(f))), Gemfile: () => files.some((f) => /^[^/]+\.gemspec$/.test(f)) && !["config.ru", "bin/rails", "app.rb"].some(has) };
  const other = OTHERS.find(([file]) => has(file) && !(web === undefined && library[file]?.()));
  if (other && (!has("package.json") || (other[0] === "composer.json" && has("artisan")))) return image([...other[1].map((l) => l.replace("RUBY", rubyOf(files, read))), `CMD ${other[2] ?? ""}${web && other[2] ? web : other[3]}`]);
  if (has("package.json")) {
    const node = nodeOf(files, read, web !== undefined);
    return node?.kind === "app" && web && !told ? { ...node, web } : node;
  }
  // A folder with packages of its own is a project of its own ([`inside`]), not one of this one's.
  const apart = files.filter((f) => /\/(requirements\.txt|pyproject\.toml)$/.test(f)).map((f) => f.replace(/[^/]*$/, ""));
  const python = files.filter((f) => /^([\w-]+\/){0,2}[\w-]+\.py$/.test(f) && !ASIDE.test(f) && !apart.some((d) => f.startsWith(d))), its: Project | undefined = web ? { kind: "app", web } : pythonOf(python, read);
  // A Django project says its settings' module in its manage.py; one with a place for its static files has them put there,
  // as every host of Django does, or its pages end in an error.
  const django = /DJANGO_SETTINGS_MODULE["']\s*,\s*["']([\w.]+)["']/.exec(has("manage.py") ? read("manage.py") : "")?.[1];
  if (django && its?.kind === "app") {
    const gather = files.some((f) => /settings.*\.py$/.test(f) && /^\s*STATIC_ROOT\s*=/m.test(read(f))) ? "python manage.py collectstatic --noinput && " : "";
    return { ...its, web: `export RUNTIME_DJANGO_SETTINGS=$DJANGO_SETTINGS_MODULE DJANGO_SETTINGS_MODULE=runtime_settings; ${gather}${its.web}`, django };
  }
  if (web) return { kind: "app", ...(!told && { web }) };
  if (python.length) return its;
  return has("index.html") ? { kind: "site" } : undefined;
}

/** The folders of a project, to two deep, that run by themselves, where its own top says nothing: each by the file that names its
 * packages or its image, the outermost of each branch. None of its tests, documents or examples, and none whose Compose file reaches out of it. */
export function inside(files: string[], read: (file: string) => string): string[] {
  const at = [...new Set(files.filter((f) => !ASIDE.test(f)).flatMap((f) => /^((?:[^/]+\/){1,2})((docker-)?compose\.ya?ml|Dockerfile|Procfile|package\.json|requirements\.txt|pyproject\.toml|manage\.py|go\.mod|Cargo\.toml|Gemfile|composer\.json)$/.exec(f)?.[1] ?? []))].sort();
  const runs = at.filter((d) => {
    const own = files.filter((f) => f.startsWith(d)).map((f) => f.slice(d.length)), its = projectOf(own, (f) => read(d + f));
    return its && !(its.kind === "site" && !its.build) && !(its.kind === "compose" && !its.text && own.some((f) => /^(docker-)?compose\.ya?ml$/.test(f) && /(^|[\s"':=])\.\.([/"'\s,}\]]|$)/m.test(read(d + f))));
  });
  return runs.filter((d) => !runs.some((o) => o !== d && d.startsWith(o))).map((d) => d.slice(0, -1));
}

/** A page that stands as it is: none that names its own unbuilt source, a builder's placeholder or a template's fields. */
const stands = (html: string) => !/%PUBLIC_URL%|\ssrc=["']\/?(?:src\/)?[\w./-]+\.(?:tsx?|jsx|vue|svelte)["']|\{\{|\{%/.test(html);
const FRONT = /(^|\/)(web|www|site|website|frontend|front|client|ui|app|dashboard|docs)[\w-]*$/i, APART = /(^|\/)[\w-]*(desktop|mobile|native|electron|extension|cli|worker)[\w-]*$/i;

/** A way a folder runs: the folder `at` in it ("" its top) as `project`. */
export type Way = { at: string; project: Project };

/** Each way the folder of `files` runs, the likeliest first. Its top where that says how. Where it says nothing: each folder
 * in it that runs by itself ([`inside`]), one that holds its pages before one that serves them and one for another screen
 * last; then the one folder that holds a page as it stands, as GitHub Pages serves a `docs` (28 Dec: of a fresh set of 64
 * strangers' projects, 30 were refused here, 20 of them holding such a page and 4 a folder that runs). */
export function waysOf(files: string[], read: (file: string) => string): Way[] {
  const top = projectOf(files, read);
  if (top) return [{ at: "", project: top }];
  const rank = (d: string) => (APART.test(d) ? 2 : FRONT.test(d) ? 0 : 1);
  const runs = inside(files, read).sort((a, b) => rank(a) - rank(b)).map((at) => ({ at, project: projectOf(files.filter((f) => f.startsWith(`${at}/`)).map((f) => f.slice(at.length + 1)), (f) => read(`${at}/${f}`))! }));
  const order = ["docs", "public", "site", "www", "web", "html", "dist", "build"];
  const place = (d: string) => (order.indexOf(d.replace(/^.*\//, "")) + order.length + 1) % (order.length + 1);
  const pages = files.filter((f) => /^([^/]+\/){1,3}index\.html$/.test(f) && !/(^|\/)(node_modules|tests?|e2e|__tests__|templates?|examples?|fixtures?)\//.test(f) && stands(read(f))).map((f) => f.slice(0, -"/index.html".length))
    .filter((d) => !runs.some((r) => d === r.at || d.startsWith(`${r.at}/`))).sort((a, b) => a.split("/").length - b.split("/").length || place(a) - place(b) || a.localeCompare(b));
  return [...runs, ...pages.slice(0, 1).map((at): Way => ({ at, project: { kind: "site" } }))];
}

function nodeOf(files: string[], read: (file: string) => string, named: boolean): Project | undefined {
  const p = JSON.parse(read("package.json")) as { scripts?: Record<string, string>; dependencies?: object; devDependencies?: object; main?: string; homepage?: string };
  const first = (...names: string[]) => names.find((f) => files.includes(f));
  const text = (...names: string[]) => files.filter((f) => names.includes(f)).map(read).join("\n");
  const code = files.filter((f) => /^(src\/)?(index|server|app|main)\.[cm]?[jt]s$/.test(f)).map(read).join("\n");
  const uses = (name: string) => name in { ...p.dependencies, ...p.devDependencies };
  // bun puts a yarn.lock's packages where some do not find each other (24 Dec: Create React App's ajv).
  const newer = first("bun.lock", "bun.lockb", "yarn.lock") ? undefined : upgraded(text("pnpm-lock.yaml") || text("package-lock.json"));
  const install = /^# yarn lockfile v1$/m.test(text("yarn.lock")) ? "npx -y yarn@1 install" : newer ? `${newer} && bun install` : "bun install";
  const svelte = uses("@sveltejs/adapter-auto");
  // SvelteKit's automatic adapter makes a Node server where it is told this, as Google's builder tells it.
  // A site made for a folder of another address (GitHub Pages') has one of its own here.
  const root = p.homepage && uses("react-scripts") ? ["PUBLIC_URL=/ ", ""] : /\bvite build$/.test(p.scripts?.["build"] ?? "") && /\bbase:\s*["'`]\/[\w-]/.test(text("vite.config.js", "vite.config.ts", "vite.config.mjs")) ? ["", " -- --base=/"] : ["", ""];
  const build = !p.scripts?.["build"] ? newer : `${install} && ${OLD} && ${svelte ? "GCP_BUILDPACKS=1 " : root[0]}npm run build${root[1]}`;
  const start = p.scripts?.["start"], runs = start ? runsOf(start, p.scripts!, files, read) : "";
  // Its start ends in a dev server's own browser reload, and no server of the project's: its author's computer again.
  const dev = DEV.test(start ?? "") || (/browser-?sync/i.test(runs) && !/\.listen\(/.test(runs));
  // One that applies what is written, never one that writes, resets or asks (`prisma migrate dev`).
  const applies = Object.entries(p.scripts ?? {}).find(([k, v]) => /migrat/.test(k) && /^[^&|;]*(prisma migrate deploy|drizzle-kit migrate|knex migrate:latest|sequelize db:migrate|node-pg-migrate up|(node|tsx|ts-node|bun) \S*migrate\S*)\s*$/.test(v) && !/undo|down|rollback|revert/.test(k + v));
  const migrate = applies && `npm run ${applies[0]}`;
  // A port written in the code, and none read from its environment: its own container shares that one.
  const at = /\.listen\(\s*(\w+)/.exec(code)?.[1] ?? "port";
  const own = !named && !/\benv\b.*\bPORT\b|\bPORT\b.*\benv\b/.test(code) && /^(?!.*PORT)(node|bun|tsx|ts-node|nodemon)\b/.test(start ?? "node") && /^\d{4,5}$/.exec(/^\d/.test(at) ? at : (new RegExp(`\\b${at}\\s*[:=]\\s*(\\d+)`).exec(code)?.[1] ?? ""))?.[0];
  const main = first(p.main ?? "", "server.js", "index.js", "app.js", "src/index.js", "src/server.js", "server.ts", "index.ts", "app.ts", "src/index.ts", "src/server.ts");
  const run = main && `${/\.tsx?$/.test(main) ? "bun" : "node"} ${main}`;
  if (own && (start || run)) return image(["FROM node:22", "RUN npm i -g bun", "WORKDIR /app", "COPY . .", `RUN ${p.scripts?.["build"] ? build : install}`, `CMD ${start ? "npm start" : run}`], own);
  if (named || (start && !(dev && !(uses("next") && /next start/.test(start))))) return { kind: "app", build, ...(migrate && { migrate }) };
  const app = (web: string): Project => ({ kind: "app", build, web, ...(migrate && { migrate }) });
  if (uses("next") && !/output:\s*["']export/.test(text("next.config.js", "next.config.mjs", "next.config.ts"))) return app("node_modules/.bin/next start");
  if (uses("nuxt")) return app("node .output/server/index.mjs");
  if (uses("@astrojs/node")) return app("HOST=0.0.0.0 node dist/server/entry.mjs");
  if (svelte || uses("@sveltejs/adapter-node")) return app("node build");
  if (p.scripts?.["build"] && !first("server.js", "server.ts")) return { kind: "site", build };
  return run ? app(run) : first("index.html") ? { kind: "site" } : undefined;
}

/** The modules known to come in the package of their own name. Any other is never asked of the package index: a project's own
 * missing `config` or `utils` would run whatever a stranger put there under that name, beside its secrets. */
const KNOWN = new Set("aiofiles aiogram aiohttp aiomysql aiosqlite alembic altair anthropic apscheduler arrow asyncpg bcrypt bokeh boto3 botocore bottle cachetools catboost ccxt celery certifi cherrypy chromadb click cohere colorama cryptography dash datasets deep_translator diffusers dj_database_url django duckdb edge_tts email_validator faker falcon fastapi feedparser firebase_admin flask flask_bcrypt flask_caching flask_cors flask_jwt_extended flask_limiter flask_login flask_mail flask_migrate flask_restful flask_session flask_socketio flask_sqlalchemy flask_wtf folium gensim geopandas geopy gradio groq gtts gunicorn html5lib httpx huggingface_hub humanize hypercorn imageio itsdangerous jinja2 joblib jsonschema keras langchain langchain_anthropic langchain_community langchain_core langchain_openai langdetect langgraph lightgbm litellm llama_index loguru lxml markdown marshmallow matplotlib mcp mistralai motor moviepy msgpack networkx nicegui nltk numpy ollama onnxruntime openai openpyxl orjson pandas passlib pdfplumber peewee pendulum playwright plotly polars praw prometheus_client psutil psycopg pyarrow pydantic pydantic_settings pydub pygments pymongo pymysql pypdf PyPDF2 pytz qdrant_client qrcode quart redis regex replicate reportlab requests rich sanic schedule scipy scrapy seaborn selenium sendgrid sentence_transformers sentry_sdk shapely simplejson spacy spotipy sqlalchemy sqlmodel starlette streamlit stripe structlog supabase sympy tabulate tenacity tensorflow textblob tiktoken toml tomli torch tornado tqdm transformers tweepy twilio typer ujson unidecode urllib3 uvicorn waitress watchdog websockets werkzeug whitenoise wikipedia wtforms xgboost xlsxwriter xmltodict yfinance yt_dlp".split(" "));
/** A module whose package has another name. */
const NAMED: Record<string, string> = { cv2: "opencv-python-headless", PIL: "pillow", sklearn: "scikit-learn", yaml: "pyyaml", dotenv: "python-dotenv", bs4: "beautifulsoup4", jwt: "pyjwt", dateutil: "python-dateutil", telegram: "python-telegram-bot", discord: "discord.py", serial: "pyserial", Crypto: "pycryptodome", magic: "python-magic", fitz: "pymupdf", docx: "python-docx", pptx: "python-pptx", socketio: "python-socketio", psycopg2: "psycopg2-binary", MySQLdb: "mysqlclient", OpenSSL: "pyopenssl", attr: "attrs", github: "pygithub", dns: "dnspython", jose: "python-jose", multipart: "python-multipart", googleapiclient: "google-api-python-client", git: "gitpython", skimage: "scikit-image", zmq: "pyzmq", usb: "pyusb", nacl: "pynacl", slugify: "python-slugify", decouple: "python-decouple", rest_framework: "djangorestframework", corsheaders: "django-cors-headers", websocket: "websocket-client", telebot: "pytelegrambotapi", faiss: "faiss-cpu" };

/** The packages a Python project of `files` imports where no file of it names any, as `uv run --with` takes them: each
 * module of a well-known package ([`KNOWN`], [`NAMED`]) that is no file or folder of the project (28 Dec: an app.py and its templates alone, Flask never installed). */
export function importsOf(files: string[], read: (file: string) => string): string[] {
  if (files.some((f) => /(^|\/)(requirements[\w.-]*\.txt|pyproject\.toml|uv\.lock|Pipfile|setup\.py|environment\.ya?ml)$/.test(f))) return [];
  const own = new Set(files.flatMap((f) => f.replace(/\.py$/, "").split("/")));
  const code = files.filter((f) => f.endsWith(".py")).map(read).join("\n");
  const modules = [...code.matchAll(/^[ \t]*(?:import[ \t]+([\w.]+(?:[ \t]*,[ \t]*[\w.]+)*)|from[ \t]+([A-Za-z_]\w*)[\w.]*[ \t]+import\b)/gm)].flatMap(([, many, one]) => (one ? [one] : many!.split(",").map((m) => m.trim().split(".")[0]!)));
  return [...new Set(modules)].filter((m) => !own.has(m) && (KNOWN.has(m) || Object.hasOwn(NAMED, m))).map((m) => NAMED[m] ?? m.replaceAll("_", "-")).sort();
}

function pythonOf(files: string[], read: (file: string) => string): Project | undefined {
  // `uv run --with` lends a server the project does not ask for itself, beside its own packages, and each it imports and names nowhere.
  const more = importsOf(files, read).map((m) => `--with ${m} `).join("");
  const lent = (server: string, args: string): Project => ({ kind: "app", web: `uv run --no-project --python python3 --with ${server} ${more}${args}` });
  const depth = (f: string) => f.split("/").length;
  const order = ["main", "app", "server", "api", "wsgi", "asgi", "index", "streamlit_app", "run"];
  const rank = (f: string) => (order.indexOf(f.replace(/^.*\/|\.py$/g, "")) + order.length + 1) % (order.length + 1);
  const byName = [...files].sort((a, b) => depth(a) - depth(b) || rank(a) - rank(b));
  const wsgi = files.includes("manage.py") && byName.find((f) => f.endsWith("/wsgi.py"));
  if (wsgi) return lent("gunicorn", `gunicorn ${wsgi.replace(/\.py$/, "").replaceAll("/", ".")} --bind 0.0.0.0:$PORT`);
  for (const f of byName) {
    const code = read(f);
    const at = `${f.replace(/\.py$/, "").replaceAll("/", ".")}:`;
    const made = /^(\w+)(?:\s*:\s*\w+)?\s*=\s*(FastAPI|Starlette|Flask|Quart)\(/m.exec(code);
    if (made) return made[2] === "Flask" ? lent("gunicorn", `gunicorn ${at}${made[1]} --bind 0.0.0.0:$PORT`) : lent("uvicorn", `uvicorn ${at}${made[1]} --host 0.0.0.0 --port $PORT`);
    if (/^def create_app\(\s*\)/m.test(code) && /Flask\(/.test(code)) return lent("gunicorn", `gunicorn "${at}create_app()" --bind 0.0.0.0:$PORT`);
    const with_ = more && `uv run --no-project --python python3 ${more}`;
    if (/^\s*(import|from) streamlit\b/m.test(code)) return { kind: "app", web: `${with_}streamlit run ${f} --server.port $PORT --server.address 0.0.0.0 --server.headless true` };
    if (/^\s*(import|from) gradio\b/m.test(code)) return { kind: "app", web: `GRADIO_SERVER_NAME=0.0.0.0 GRADIO_SERVER_PORT=$PORT ${with_}python ${f}` };
  }
  const main = byName.find((f) => depth(f) === 1 && rank(f) < order.length);
  return main ? { kind: "app", web: main === "app.py" && !more ? undefined : `${more && `uv run --no-project --python python3 ${more}`}python ${main}` } : undefined;
}
