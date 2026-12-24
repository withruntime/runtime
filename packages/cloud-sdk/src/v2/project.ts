/* What a folder is, read from its own files ([`projectOf`]). Its packages and the start it names are runtime-app's, in
   the machine; only a start it does not name is told here, as the `web:` line its author would write. */

/** A folder as `up` runs it. `compose`: Docker's Compose (`text` for one that has none, only a Dockerfile). `site`: its
 * files served as they are, or the folder its `build` (its packages, dev ones too, then its own script) writes. `app`:
 * kept running by runtime-app, `web` its start where it names none. */
export type Project = { kind: "compose"; text?: string } | { kind: "site"; build?: string } | { kind: "app"; build?: string; web?: string };

/** Where builds write a site, looked for in this order once one has run. */
export const BUILT = ["dist", "build", "out", ".output/public", "public", "_site", "dist/*/browser", "dist/*"];

/** A `start` that is a framework's server for its author's own computer, or a build's watcher: no start of a service. */
const DEV = /^(npx |bunx )?(vite(?! preview)|react-scripts start|vue-cli-service serve|ng serve|(astro|next|nuxt|nuxi|gatsby|docusaurus|remix|react-router) (dev|develop|start$)|webpack|parcel)\b/;

/** A folder run as one service that listens on `port`, told it as $PORT. */
const service = (build: string, port: string): Project => ({ kind: "compose", text: `services:\n  app:\n    ${build}\n    restart: unless-stopped\n    env_file: [{path: .env, required: false}]\n    environment:\n      PORT: "${port}"\n    ports: ["${port}:${port}"]\n` });

/** The same of an image made of `lines`, which stand in the Compose text and in no file of the folder's. */
const image = (lines: string[], port = "8080") => service(`build:\n      context: .\n      dockerfile_inline: |\n${lines.map((l) => `        ${l.replaceAll("$", "$$$$")}`).join("\n")}`, port);

/** PHP's own server hands out any file of its folder: a hidden one (a .env) is answered 404. */
const HIDDEN = `RUN echo '<?php $p = rawurldecode(explode("?", $_SERVER["REQUEST_URI"])[0]); if (preg_match("#/[.](?!well-known/)#", $p)) { http_response_code(404); return true; } return false;' > /router.php`;

/** By the file that tells it: how its image is made, what goes before its Procfile's `web:` (none: that one names a
 * path of its host's), and the start it has without. */
const OTHERS: [string, string[], string | undefined, string][] = [
  ["go.mod", ["FROM golang:1-alpine", "WORKDIR /app", "COPY . .", "RUN go build -o /bin/app $(go list -f '{{if eq .Name \"main\"}}{{.Dir}}{{end}}' ./... | head -1)"], undefined, "/bin/app"],
  ["Cargo.toml", ["FROM rust:1", "WORKDIR /app", "COPY . .", "RUN cargo build --release && cp $(find target/release -maxdepth 1 -type f -executable | head -1) /bin/app"], undefined, "/bin/app"],
  ["Gemfile", ["FROM ruby:3", "ENV RACK_ENV=production RAILS_ENV=production RAILS_SERVE_STATIC_FILES=1 BINDING=0.0.0.0", "WORKDIR /app", "COPY . .", "RUN bundle install && if [ -f bin/rails ]; then SECRET_KEY_BASE=1 bin/rails assets:precompile; fi"], "export SECRET_KEY_BASE=${SECRET_KEY_BASE:-$(openssl rand -hex 64)}; ", "if [ -f config.ru ]; then bundle exec rackup -o 0.0.0.0 -p $PORT; else bundle exec ruby app.rb -o 0.0.0.0 -p $PORT; fi"],
  ["composer.json", ["FROM composer:2", "WORKDIR /app", "COPY . .", "RUN composer install --no-dev --ignore-platform-reqs", HIDDEN], undefined, "php -S 0.0.0.0:$PORT -t $(for d in public web .; do [ ! -f $d/index.php ] || break; done; echo $d) /router.php"],
];

/** The project in a folder of `files`, each read by `read`; undefined when nothing here says how it runs. */
export function projectOf(files: string[], read: (file: string) => string): Project | undefined {
  const has = (f: string) => files.includes(f);
  if (files.some((f) => /^(docker-)?compose\.ya?ml$/.test(f))) return { kind: "compose" };
  if (has("Dockerfile")) {
    // It listens where it says, else where its command does, else on the $PORT it is given.
    const port = [/^\s*EXPOSE\s+(\d+)/im, /^\s*(?:CMD|ENTRYPOINT)\b.*--port[\s",=]+(\d+)/im].map((r) => r.exec(read("Dockerfile"))?.[1]).find(Boolean);
    return service("build: .", port ?? "8080");
  }
  const web = /^web:\s*(\S.*)$/m.exec(has("Procfile") ? read("Procfile") : "")?.[1];
  // A language the machine does not hold comes with its own official image.
  const other = OTHERS.find(([file]) => has(file));
  if (other && !has("package.json")) return image([...other[1], `CMD ${other[2] ?? ""}${web && other[2] ? web : other[3]}`]);
  if (has("package.json")) return nodeOf(files, read, web !== undefined);
  if (web) return { kind: "app" };
  const python = files.filter((f) => /^([\w-]+\/){0,2}[\w-]+\.py$/.test(f));
  if (python.length) return pythonOf(python, read);
  return has("index.html") ? { kind: "site" } : undefined;
}

function nodeOf(files: string[], read: (file: string) => string, named: boolean): Project | undefined {
  const p = JSON.parse(read("package.json")) as { scripts?: Record<string, string>; dependencies?: object; devDependencies?: object; main?: string };
  const first = (...names: string[]) => names.find((f) => files.includes(f));
  const text = (...names: string[]) => files.filter((f) => names.includes(f)).map(read).join("\n");
  const code = files.filter((f) => /^(src\/)?(index|server|app|main)\.[cm]?[jt]s$/.test(f)).map(read).join("\n");
  const uses = (name: string) => name in { ...p.dependencies, ...p.devDependencies };
  // bun puts a yarn.lock's packages where some do not find each other (24 Dec: Create React App's ajv).
  const install = /^# yarn lockfile v1$/m.test(text("yarn.lock")) ? "npx -y yarn@1 install" : "bun install";
  const svelte = uses("@sveltejs/adapter-auto");
  // SvelteKit's automatic adapter makes a Node server where it is told this, as Google's builder tells it.
  const build = p.scripts?.["build"] ? `${install} && ${svelte ? "GCP_BUILDPACKS=1 " : ""}npm run build` : undefined;
  const start = p.scripts?.["start"];
  // A port written in the code, and none read from its environment: its own container shares that one.
  const at = /\.listen\(\s*(\w+)/.exec(code)?.[1] ?? "port";
  const own = !named && !/\benv\b.*\bPORT\b|\bPORT\b.*\benv\b/.test(code) && /^(?!.*PORT)(node|bun|tsx|ts-node|nodemon)\b/.test(start ?? "node") && /^\d{4,5}$/.exec(/^\d/.test(at) ? at : (new RegExp(`\\b${at}\\s*[:=]\\s*(\\d+)`).exec(code)?.[1] ?? ""))?.[0];
  const main = first(p.main ?? "", "server.js", "index.js", "app.js", "src/index.js", "src/server.js", "server.ts", "index.ts", "app.ts", "src/index.ts", "src/server.ts");
  const run = main && `${/\.tsx?$/.test(main) ? "bun" : "node"} ${main}`;
  if (own && (start || run)) return image(["FROM node:22", "RUN npm i -g bun", "WORKDIR /app", "COPY . .", `RUN ${build ?? install}`, `CMD ${start ? "npm start" : run}`], own);
  if (named || (start && !(DEV.test(start) && !(uses("next") && /next start/.test(start))))) return { kind: "app", build };
  const app = (web: string): Project => ({ kind: "app", build, web });
  if (uses("next") && !/output:\s*["']export/.test(text("next.config.js", "next.config.mjs", "next.config.ts"))) return app("node_modules/.bin/next start");
  if (uses("nuxt")) return app("node .output/server/index.mjs");
  if (uses("@astrojs/node")) return app("HOST=0.0.0.0 node dist/server/entry.mjs");
  if (svelte || uses("@sveltejs/adapter-node")) return app("node build");
  if (build && !first("server.js", "server.ts")) return { kind: "site", build };
  return run ? app(run) : first("index.html") ? { kind: "site" } : undefined;
}

function pythonOf(files: string[], read: (file: string) => string): Project | undefined {
  // `uv run --with` lends a server the project does not ask for itself, beside its own packages.
  const lent = (server: string, args: string): Project => ({ kind: "app", web: `uv run --no-project --python python3 --with ${server} ${args}` });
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
    if (/^\s*(import|from) streamlit\b/m.test(code)) return { kind: "app", web: `streamlit run ${f} --server.port $PORT --server.address 0.0.0.0 --server.headless true` };
    if (/^\s*(import|from) gradio\b/m.test(code)) return { kind: "app", web: `GRADIO_SERVER_NAME=0.0.0.0 GRADIO_SERVER_PORT=$PORT python ${f}` };
  }
  const main = byName.find((f) => depth(f) === 1 && rank(f) < order.length);
  return main ? { kind: "app", web: main === "app.py" ? undefined : `python ${main}` } : undefined;
}
