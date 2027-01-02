import { ASIDE } from "./needs.js";

/** How a folder in one of them runs: its image's `lines` and its `start`, or no start where the image serves the pages it built. */
export type Built = { lines: string[]; start: string };
type Read = (file: string) => string;

const quoted = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;
/** What is not the program: its tests, samples, and what starts or measures it on its author's computer. */
const BESIDE = (f: string) => ASIDE.test(f) || /(^|\/)(samples?|bench(marks?)?|demos?)\//i.test(f) || /[^/]*(Tests?|\.AppHost|ServiceDefaults|Benchmarks?)\/[^/]*$|(Tests?|\.AppHost|Benchmarks?)\.\w+$/.test(f);
/** The pages of folder `from` of the image before, answered on $PORT, a path that is no file by their first page. */
const pages = (from: string): string[] => ["FROM caddy:2-alpine", `RUN printf ':{$PORT}\\nroot * /srv\\nencode gzip\\n@hidden path */.*\\nrespond @hidden 404\\ntry_files {path} /index.html\\nfile_server\\n' > /etc/caddy/Caddyfile`, `COPY --from=0 ${from} /srv`];
const PAGES = "caddy run --config /etc/caddy/Caddyfile --adapter caddyfile";
const NODE = "COPY --from=node:22-slim /usr/local/ /usr/local/";
/** The highest number `text` names after `of`, or `least`. */
const newest = (text: string, of: RegExp, least: number) => [...text.matchAll(of)].reduce((most, m) => Math.max(most, Number(m[1])), least);

/** .NET: the one web project of its solution that no other holds, its samples' where it is a library. Built by the newest SDK it names and run by
 * it, whatever older runtime it was written for. */
function dotnetOf(files: string[], read: Read): Built | undefined {
  const all = files.filter((f) => /\.(cs|fs|vb)proj$/.test(f)), text = new Map(all.map((f) => [f, read(f)]));
  const web = (f: string) => !/(^|\/)templates?\/|\.Templates?\/|^tests?\/(.*\/)?(docker|assets|fixtures?)\//i.test(f) && /Sdk\s*=\s*"Microsoft\.NET\.Sdk\.(Web|BlazorWebAssembly)\b/.test(text.get(f)!) && !/<OutputType>\s*Library/i.test(text.get(f)!) && files.some((x) => x.startsWith(f.replace(/[^/]*$/, "")) && /(^|\/)(Program|Startup)\.(cs|fs|vb)$/.test(x));
  const name = (f: string) => f.replace(/^.*[\\/]/, ""), webs = all.filter(web), its = webs.some((f) => !BESIDE(f)) ? webs.filter((f) => !BESIDE(f)) : webs;
  const held = new Set(its.flatMap((f) => [...text.get(f)!.matchAll(/<ProjectReference\s+Include\s*=\s*"([^"]+)"/g)].map(([, to]) => name(to!))));
  const rank = (f: string) => (/web|server|host|site|app|ui/i.test(name(f)) ? 0 : /api/i.test(name(f)) ? 1 : 2), one = its.filter((f) => !held.has(name(f))).sort((a, b) => rank(a) - rank(b) || a.split("/").length - b.split("/").length || a.length - b.length)[0];
  if (!one) return undefined;
  const own = text.get(one)!, props = files.filter((f) => /(^|\/)Directory\.Build\.props$/.test(f)).map(read).join("\n"), sdk = newest([...text.values(), props].join("\n"), /\bnet(\d+)\.\d\b/g, 10);
  const target = /<TargetFrameworks>([^<]*)</.exec(own)?.[1]?.split(";").map((t) => t.trim()).filter((t) => /^net\d+\.\d$/.test(t)).sort((a, b) => parseFloat(b.slice(3)) - parseFloat(a.slice(3)))[0];
  const called = /<AssemblyName>\s*([\w.-]+)\s*</.exec(own)?.[1] ?? name(one).replace(/\.\w+$/, "");
  const node = files.some((f) => /(^|\/)package\.json$/.test(f)) || [...text.values()].some((t) => /\b(npm|npx|yarn|pnpm)\b/.test(t));
  const moves = files.find((f) => /(^|\/)Migrations\/.*\.(cs|vb)$/i.test(f) && !BESIDE(f) && /\[Migration\(/.test(read(f))), under = moves && [...text.keys()].filter((f) => moves.startsWith(f.replace(/[^/]*$/, ""))).sort((a, b) => b.length - a.length)[0];
  const tables = under && !files.some((f) => /\.(cs|vb)$/.test(f) && !BESIDE(f) && /\.(Migrate(Async)?|EnsureCreated(Async)?)\(/.test(read(f))) ? under : undefined;
  const packs = [...text.values()].join("\n"), sqlite = /EntityFrameworkCore\.Sqlite/.test(packs) && !/SqlServer|Npgsql|MySql|Pomelo/i.test(packs);
  const its_ = one.replace(/[^/]*$/, ""), dev = `${its_}appsettings.Development.json`;
  const only = files.includes(dev) && !files.includes(`${its_}appsettings.Production.json`) && [...read(dev).matchAll(/^(?: {2}| {4}|\t)"([\w:]+)"\s*:/gm)].some(([, k]) => !/^(Logging|AllowedHosts|DetailedErrors|ConnectionStrings|Default|Microsoft.*|LogLevel)$/.test(k!));
  const lines = [`FROM mcr.microsoft.com/dotnet/sdk:${sdk}.0`, ...(node ? [NODE] : []), "ENV DOTNET_ROLL_FORWARD=Major DOTNET_CLI_TELEMETRY_OPTOUT=1", "WORKDIR /app", "COPY . .",
    `RUN [ ! -f global.json ] || sed -i -z 's/\\("sdk"[^{]*{\\)[^}]*/\\1"version":"1.0.100","rollForward":"latestMajor","allowPrerelease":true/' global.json`,
    ...(/<(PublishAot|PublishTrimmed|PublishSingleFile|SelfContained|PublishReadyToRun|RuntimeIdentifiers?)>/.test(own + props) ? [`RUN sed -i -E 's/<(PublishAot|PublishTrimmed|PublishSingleFile|SelfContained|PublishReadyToRun|RuntimeIdentifiers?)>[^<]*</<\\1></g' ${quoted(one)} $(find . -name Directory.Build.props)`] : []),
    `RUN dotnet publish ${quoted(one)} -c Release -o /out${target ? ` -f ${target}` : ""} -p:TreatWarningsAsErrors=false -p:ErrorOnDuplicatePublishOutputFiles=false`,
    ...(only ? ["RUN cp /out/appsettings.Development.json /out/appsettings.Production.json"] : []),
    ...(tables ? [`RUN dotnet tool install --tool-path /tools dotnet-ef && /tools/dotnet-ef migrations bundle --project ${quoted(tables)} --startup-project ${quoted(one)} --configuration Release --force -o /out/make-tables || true`] : [])];
  return /Sdk\.BlazorWebAssembly/.test(own) ? { lines: [...lines, ...pages("/out/wwwroot")], start: PAGES } : { lines: [...lines, "WORKDIR /out"], start: `export ASPNETCORE_URLS=http://0.0.0.0:$PORT; ${tables ? `${sqlite ? "" : "env | grep -q '^ConnectionStrings__[^=]*=.*127.0.0.1.*Database=' && "}[ -x make-tables ] && ./make-tables; ` : ""}exec dotnet ${quoted(`${called}.dll`)}` };
}

/** GitHub's and npm's certificates end one or two steps further than the two that Phoenix's own fetchers of Tailwind and esbuild walk (28 Dec: every build of
 * one ended at `max_path_length_reached`, on any cloud). Each step is proven as before. */
const DEEPER = "{ sed -i 's/depth: 2,/depth: 9,/' $(grep -rl 'depth: 2,' deps/tailwind/lib deps/esbuild/lib deps/bun/lib deps/dart_sass/lib 2>/dev/null) /dev/null 2>/dev/null || true; }";

/** Elixir: Phoenix as its own Dockerfile builds it, where what it reads as it starts is not read as it is built; its tables are made first. A folder
 * of several apps is one program. None whose own code opens no door: a library's. */
function elixirOf(files: string[], read: Read): Built | undefined {
  const apps = files.filter((f) => /^apps\/[^/]+\/mix\.exs$/.test(f)), mix = ["mix.exs", ...apps].map(read).join("\n"), code = files.filter((f) => /^(apps\/[^/]+\/)?lib\/.*\.ex$/.test(f)).map(read).join("\n");
  const phoenix = /\buse Phoenix\.Endpoint\b/.test(code), plug = /\b(Bandit|Plug\.Cowboy)\b/.test(code) && /\bmod:\s*\{/.test(mix);
  if (!phoenix && !plug) return undefined;
  const exports = files.some((f) => /^config\/\w+\.exs$/.test(f) && /~r(["\/|'({[<]).*["\/|')}\]>]\w*E\b/.test(read(f))), version = newest(mix, /elixir:\s*"[^"]*?1\.(\d+)/g, exports ? 19 : 18), node = files.filter((f) => /^(apps\/[^/]+\/)?assets\/package\.json$/.test(f)).map((f) => f.replace(/\/package\.json$/, ""));
  const assets = ["mix.exs", ...apps].filter((f) => /"assets\.deploy"|assets\.deploy:/.test(read(f))).map((f) => `(cd ${f.replace(/\/?mix\.exs$/, "") || "."} && ${/assets\.setup/.test(read(f)) ? "mix assets.setup && " : ""}mix assets.deploy)`);
  return { lines: [`FROM elixir:1.${version}-otp-${version > 18 ? 28 : 27}`, ...(node.length ? [NODE] : []), "ENV MIX_ENV=prod PHX_SERVER=true LANG=C.UTF-8", "WORKDIR /app", "COPY . .",
    `RUN [ ! -f config/runtime.exs ] || mv config/runtime.exs /tmp/; ${["mix local.hex --force", "mix local.rebar --force", "mix deps.get --only prod", DEEPER, ...node.map((d) => `npm install --no-audit --prefix ${d}`), "mix compile", ...assets, "{ [ ! -f /tmp/runtime.exs ] || mv /tmp/runtime.exs config/; }"].join(" && ")}`],
    start: `${/:ecto_sqlite3\b/.test(mix) ? "export DATABASE_PATH=${DATABASE_PATH:-/app/app.db}; " : ""}${/:ecto_sql\b/.test(mix) ? "mix ecto.create --quiet; mix ecto.migrate; " : ""}exec mix ${phoenix ? "phx.server" : "run --no-halt"}` };
}

/** Scala: by its own packaging where it has one, else by its classes' own path. */
function scalaOf(files: string[], read: Read): Built {
  const sbt = files.filter((f) => /^(project\/)?[^/]+\.sbt$/.test(f)).map(read).join("\n"), version = files.includes("project/build.properties") ? /sbt\.version\s*=\s*([\d.]+)/.exec(read("project/build.properties"))?.[1] : undefined;
  const at = "https://repo1.maven.org/maven2/org/scala-sbt/sbt-launch/", run = "java -Xmx2g -Dsbt.color=false -jar /sbt.jar", staged = /sbt-native-packager|org\.playframework|com\.typesafe\.play|sbt-plugin/.test(sbt);
  return { lines: ["FROM eclipse-temurin:21", `ADD ${at}${version && !version.startsWith("0.") ? version : "1.10.11"}/sbt-launch-${version && !version.startsWith("0.") ? version : "1.10.11"}.jar /sbt.jar`, "WORKDIR /app", "COPY . .",
    `RUN ${staged ? `${run} stage` : `${run} package && ${run} -error 'export Runtime/fullClasspath' | tail -1 > /classpath && mkdir /jars && i=0 && tr ':' '\\n' < /classpath | while read -r f; do i=$((i+1)); [ ! -e "$f" ] || cp -r "$f" "/jars/$i-$(basename "$f")"; done`}`],
    start: staged ? `exec "$(find . -path '*/universal/stage/bin/*' -type f ! -name '*.bat' | head -1)" -Dhttp.port=$PORT -Dplay.http.secret.key=\${APPLICATION_SECRET:-$(head -c 48 /dev/urandom | base64 | tr -d '\\n')}` : `exec java -cp "$(find /jars -mindepth 1 -maxdepth 1 | tr '\\n' ':')" ${mainOf(files, read, /\.scala$/, /object\s+(\w+)[^{]*\{?[^]*?(?:def\s+(?:main|run)\b|extends\s+(?:App|IOApp|ZIOAppDefault|cask\.Main\w*))/) ?? "Main"}` };
}
/** The class a program starts by: its package and the name `of` finds. */
function mainOf(files: string[], read: Read, kind: RegExp, of: RegExp): string | undefined {
  for (const f of files.filter((f) => kind.test(f) && !BESIDE(f) && !/(^|\/)src\/test\//.test(f)).sort((a, b) => a.length - b.length)) {
    const text = read(f), name = of.exec(text)?.[1];
    if (name) return [/^package\s+([\w.]+)/m.exec(text)?.[1], name].filter(Boolean).join(".");
  }
  return undefined;
}

/** Clojure, by either of its tools: one jar where it says how it is made, else its own `run`. */
function clojureOf(files: string[], read: Read): Built | undefined {
  if (files.includes("project.clj")) {
    const ring = /lein-ring/.test(read("project.clj"));
    return { lines: ["FROM clojure:temurin-21-lein", "WORKDIR /app", "COPY . .", `RUN lein ${ring ? "ring uberjar" : "uberjar"} && cp "$(find target -name '*standalone*.jar' | head -1)" /app.jar`], start: "exec java -jar /app.jar" };
  }
  const deps = read("deps.edn"), there = (ns: string) => files.some((f) => f.endsWith(`/${ns.replaceAll(".", "/").replaceAll("-", "_")}.clj`) || f.endsWith(`/${ns.replaceAll(".", "/").replaceAll("-", "_")}.cljc`));
  const runs = [...deps.matchAll(/:([\w/-]+)\s*\{([^]*?)(?=\n\s{0,4}:[\w/-]+\s*\{|$)/g)].flatMap(([, name, of]) => { const [, how, ns] = /:(main-opts\s*\[[^\]]*?"-m"\s*"|exec-fn\s+)([\w.-]+)/.exec(of!) ?? []; return ns && there(ns) && !/^(dev|test|repl|nrepl|lint|format|build)/.test(name!) ? [{ name: name!, by: how!.startsWith("exec") ? "X" : "M" }] : []; });
  const one = runs.find(({ name }) => /^(run|start|serve|server|prod|main|web|app)/.test(name)) ?? runs[0], uber = /:build\b/.test(deps) && files.includes("build.clj") && /defn uber(jar)?\b/.exec(read("build.clj"));
  if (!uber && !one) return undefined;
  return { lines: ["FROM clojure:temurin-21-tools-deps", "WORKDIR /app", "COPY . .", uber ? `RUN clojure -T:build ${uber[1] ? "uberjar" : "uber"} && cp "$(find target -name '*.jar' -printf '%s %p\\n' | sort -rn | head -1 | cut -d' ' -f2-)" /app.jar` : `RUN clojure -P -${one!.by}:${one!.name}`], start: uber ? "exec java -jar /app.jar" : `exec clojure -${one!.by}:${one!.name}` };
}

function swiftOf(files: string[], read: Read): Built | undefined {
  const text = read("Package.swift"), vapor = /vapor\/vapor/.test(text);
  if (!vapor && !/hummingbird|swift-nio/i.test(text)) return undefined;
  if (files.some((f) => f.endsWith(".swift") && !/(^|\/)(Tests|Examples)\//.test(f) && ((code) => /^import (CryptoKit|AppKit|UIKit|SwiftUI|Cocoa|Virtualization)\b/m.test(code) && !/^\s*#if /m.test(code))(read(f)))) return undefined;
  const least = /swift-tools-version:\s*6\.(\d+)/.exec(text)?.[1];
  return { lines: [`FROM swift:6.${Math.max(2, Number(least ?? 0))}`, "WORKDIR /app", "COPY . .", `RUN swift build -c release && cp "$(find -L .build/release -maxdepth 1 -type f -executable ! -name '*.so' ! -name '*Tests*' ! -name '*.xctest' | head -1)" /bin/program`],
    start: `exec /bin/program ${vapor ? "serve --env production --hostname 0.0.0.0 --port $PORT" : "--hostname 0.0.0.0 --port $PORT"}` };
}

/** Dart: a server its own compiler makes one program of; Flutter's pages, where it has a place for them. */
function dartOf(files: string[], read: Read): Built | undefined {
  const text = read("pubspec.yaml");
  if (/^\s+sdk:\s*flutter\b/m.test(text)) return files.includes("web/index.html") ? { lines: ["FROM debian:stable-slim", "RUN apt-get update && apt-get install -y --no-install-recommends git curl unzip xz-utils ca-certificates && git clone -q --depth 1 -b stable https://github.com/flutter/flutter /flutter", "ENV PATH=/flutter/bin:$PATH", "WORKDIR /app", "COPY . .", ...files.filter((f) => /^\.env[.-]?(example|sample|template)$/.test(f) && !files.includes(".env")).slice(0, 1).map((f) => `RUN [ -f .env ] || cp ${f} .env`), `RUN flutter config --enable-web --no-analytics && flutter pub get && { ! grep -q build_runner pubspec.yaml || dart run build_runner build --delete-conflicting-outputs; } && flutter build web --release`, ...pages("/app/build/web")], start: PAGES } : undefined;
  const frog = /^\s+dart_frog:/m.test(text), main = ["bin/server.dart", "bin/main.dart", ...files.filter((f) => /^bin\/[\w-]+\.dart$/.test(f))].find((f) => files.includes(f) && (f === "bin/server.dart" || /\bserve\(|HttpServer\.bind|\.listen\(|shelf|serverpod/.test(files.filter((x) => /^(bin|lib)\/.*\.dart$/.test(x)).map(read).join("\n"))));
  if (!frog && !main) return undefined;
  return { lines: ["FROM dart:stable", "WORKDIR /app", "COPY . .", `RUN dart pub get && ${frog ? "dart pub global activate dart_frog_cli && dart pub global run dart_frog_cli:dart_frog build && cd build && dart pub get && dart compile exe bin/server.dart -o /bin/program" : `dart compile exe ${main} -o /bin/program`}`], start: "exec /bin/program" };
}

const DENO = new RegExp(`\\bDeno\\.serve\\(|\\b(?:from|import)\\s*\\(?\\s*["'](?:npm:|jsr:|https://deno.land/)`);

/** Deno: its own task to start where it says one, else the file that serves. Its server listens where this image says, whatever port its code left out. */
function denoOf(files: string[], read: Read): Built | undefined {
  if (!files.some((f) => /^deno\.jsonc?$/.test(f)) && (files.includes("package.json") || !files.some((f) => /^[^/]+\.[jt]sx?$/.test(f) && !BESIDE(f) && DENO.test(read(f))))) return undefined;
  const own = ["deno.json", "deno.jsonc"].find((f) => files.includes(f)), text = own ? read(own) : "", tasks = /"tasks"\s*:\s*\{([^]*)/.exec(text)?.[1] ?? "", has = (t: string) => new RegExp(`"${t}"\\s*:`).test(tasks);
  const code = files.filter((f) => /\.[jt]sx?$/.test(f) && !BESIDE(f)), serves = (f: string) => /\bDeno\.serve\(|\.listen\(|\bserve\(|export default \{[^}]*fetch/.test(read(f));
  const main = ["main.ts", "server.ts", "mod.ts", "index.ts", "app.ts", "main.tsx", "src/main.ts", "src/server.ts", "src/index.ts", "server/main.ts", "main.js", "server.js"].find((f) => code.includes(f) && serves(f));
  const task = ["start", "serve", "prod", "preview"].find(has);
  if (!task && !main && !has("dev")) return undefined;
  if (!task && !code.some(serves)) return undefined;
  return { lines: ["FROM denoland/deno:debian", "ENV DENO_DIR=/deno", "WORKDIR /app", "COPY . .", `RUN deno install --allow-scripts || true${has("build") ? "; deno task build" : main ? `; deno cache ${main} || true` : ""}`], start: `export DENO_SERVE_ADDRESS=tcp:0.0.0.0:$PORT; exec deno ${task ? `task ${task}` : main ? (/export default \{[^}]*fetch/.test(read(main)) ? `serve -A --host 0.0.0.0 --port $PORT ${main}` : `run -A ${main}`) : "task dev"}` };
}

function haskellOf(files: string[], read: Read): Built | undefined {
  const text = files.filter((f) => /(\.cabal|^package\.yaml)$/.test(f) && !BESIDE(f)).map(read).join("\n");
  if (!/\b(warp|servant-server|scotty|yesod|wai|snap-server|spock|ihp)\b/i.test(text) || !/^\s*executables?\b/m.test(text)) return undefined;
  const stack = files.includes("stack.yaml") && !files.includes("cabal.project");
  return { lines: ["FROM haskell:9.8", "RUN apt-get update && apt-get install -y --no-install-recommends libpq-dev zlib1g-dev libsqlite3-dev", "WORKDIR /app", "COPY . .", `RUN mkdir -p /out && ${stack ? "stack install --local-bin-path /out" : "cabal update && cabal install exe:all --installdir=/out --install-method=copy --overwrite-policy=always"}`], start: "exec \"$(find /out -type f -executable | head -1)\"" };
}

/** The R packages a project's own code loads, in each way people write it, and those it takes from GitHub: [name, archive]. */
function rPackages(code: string, lock: string): { named: string[]; hub: [name: string, archive: string][] } {
  const names = (list: string) => list.split(",").flatMap((a) => /^\s*["']?([A-Za-z][\w.]*)["']?\s*$/.exec(a)?.[1] ?? []);
  const lists = [...code.matchAll(/\bp_load\(([^()]*)\)/g), ...(/\bcharacter\.only\s*=\s*T/.test(code) ? code.matchAll(/\w*(?:pack|pkg|lib)\w*\s*(?:<-|=)\s*c\(([^()]*)\)/gi) : [])];
  const named = [...code.matchAll(/\b(?:library|require|requireNamespace)\(\s*["']?([A-Za-z][\w.]*)["']?/g), ...code.matchAll(/\b([A-Za-z][\w.]*):::?[A-Za-z_.]/g)].map(([, p]) => p!);
  const locked = Object.values((JSON.parse(lock || "{}") as { Packages?: Record<string, Record<string, string>> }).Packages ?? {}).filter((p) => p["Source"] === "GitHub" && p["RemoteUsername"] && p["RemoteRepo"]);
  const said = [...code.matchAll(/\b(?:install_github|p_load_gh)\(\s*["']([\w.-]+)\/([\w.-]+)["']/g)].map(([, who, name]): [string, string] => [name!, `${who}/${name}/archive/HEAD`]);
  return { named: [...named, ...lists.flatMap(([, list]) => names(list!))], hub: [...new Map([...said, ...locked.map((p): [string, string] => [p["Package"]!, `${p["RemoteUsername"]}/${p["RemoteRepo"]}/archive/${p["RemoteSha"] ?? "HEAD"}`])])] };
}

/** R: a Shiny app, a document that Shiny serves (R Markdown or Quarto) or a Plumber API, its packages those its code loads, each as its distribution's own build. */
function rOf(files: string[], read: Read): Built | undefined {
  const at = ["app.R", "server.R", "inst/app/app.R", "app/app.R", "shiny/app.R", "plumber.R", "api/plumber.R"].find((f) => files.includes(f)) ?? files.find((f) => /^inst\/([\w-]+\/){1,2}app\.R$/.test(f) && !BESIDE(f));
  const head = (f: string) => /^---\r?\n[\s\S]*?^---/m.exec(read(f))?.[0] ?? "", served = (f: string) => /\.Rmd$/i.test(f) ? /^runtime:\s*["']?shiny/m.test(head(f)) || /^server:\s*["']?shiny/m.test(head(f)) : /^server:\s*(["']?shiny|\n?\s+type:\s*["']?shiny)/m.test(head(f)) && /^```\{r\b/m.test(read(f));
  const page = at ? undefined : [...files].sort((a, b) => Number(/^index\./i.test(b)) - Number(/^index\./i.test(a))).find((f) => /^[^/]+\.(Rmd|qmd)$/i.test(f) && served(f)), quarto = /\.qmd$/i.test(page ?? ""), main = at ?? page;
  const own = files.includes("DESCRIPTION") && /^Package:/m.test(read("DESCRIPTION"));
  if (!main) return undefined;
  const code = [...files.filter((f) => /\.[Rr]$/.test(f) && !BESIDE(f)), ...(page ? [page] : [])].map(read).join("\n").replace(/^\s*#.*$/gm, ""), base = /^(base|stats|utils|graphics|grDevices|datasets|methods|tools|parallel|grid|splines|stats4|tcltk|compiler)$/;
  const { named, hub } = rPackages(code, files.includes("renv.lock") ? read("renv.lock") : "");
  const packages = [...new Set([main.includes("plumber") ? "plumber" : "shiny", ...(page ? ["rmarkdown", "knitr"] : []), ...(hub.length ? ["remotes"] : []), ...named])].filter((p) => !base.test(p) && !hub.some(([name]) => name === p) && !(own && new RegExp(`^Package:\\s*${p.replaceAll(".", "\\.")}\\s*$`, "m").test(read("DESCRIPTION"))));
  const folder = main.includes("/") ? main.replace(/\/[^/]*$/, "") : ".", list = (of: string[]) => of.map((p) => `"${p}"`).join(", "), where = `host = "0.0.0.0", port = as.integer(Sys.getenv("PORT"))`;
  const tool = quarto ? ["COPY --from=ghcr.io/quarto-dev/quarto:latest /opt/quarto /opt/quarto"] : page ? ["RUN apt-get update && apt-get install -y --no-install-recommends pandoc"] : [];
  const start = main.includes("plumber") ? `exec Rscript -e 'plumber::pr_run(plumber::pr("${main}"), ${where})'` : quarto ? `exec /opt/quarto/bin/quarto serve "${main}" --host 0.0.0.0 --port $PORT` : page ? `exec Rscript -e 'rmarkdown::run("${main}", shiny_args = list(${where}, launch.browser = FALSE))'` : `exec Rscript -e 'shiny::runApp("${folder}", ${where}, launch.browser = FALSE)'`;
  return { lines: ["FROM rocker/r2u:24.04", ...tool, "WORKDIR /app", `RUN Rscript -e 'install.packages(c(${list(packages)}))'`, ...(hub.length ? [`RUN Rscript -e 'for (u in c(${list(hub.map(([, u]) => u))})) remotes::install_url(paste0("https://github.com/", u, ".tar.gz"), upgrade = "never")'`] : []), "COPY . .", ...(own ? [`RUN Rscript -e 'install.packages("remotes"); remotes::install_local(".", upgrade = "never")'`] : [])], start };
}

function crystalOf(files: string[], read: Read): Built | undefined {
  const text = read("shard.yml"), main = [...text.matchAll(/^\s+main:\s*(\S+)/gm)].map((m) => m[1]!).find((f) => files.includes(f)) ?? files.find((f) => /^src\/[\w-]+\.cr$/.test(f));
  const code = files.filter((f) => f.endsWith(".cr") && !BESIDE(f)).map(read).join("\n"), kemal = /^\s+kemal:/m.test(text);
  if (!main || !/HTTP::Server|Kemal\.run|\.listen\b|Lucky|Athena|Amber|Marten/.test(code) || (!/^targets:/m.test(text) && !/Kemal\.run|\.listen\b/.test(code))) return undefined;
  return { lines: ["FROM crystallang/crystal:latest", "ENV KEMAL_ENV=production", "WORKDIR /app", "COPY . .", `RUN shards install --production --skip-postinstall || shards install; crystal build ${main} --release -o /bin/program`], start: `exec /bin/program${kemal ? " --port $PORT --bind 0.0.0.0" : ""}` };
}

/** Zig, by the version it names, which each release breaks: as its own package at PyPI holds them. */
function zigOf(files: string[], read: Read): Built | undefined {
  const code = files.filter((f) => f.endsWith(".zig") && !BESIDE(f)).map(read).join("\n"), least = files.includes("build.zig.zon") ? /minimum_zig_version\s*=\s*"(\d+\.\d+\.\d+)/.exec(read("build.zig.zon"))?.[1] : undefined;
  if (!/std\.http\.Server|httpz|zap\.|\.listen\(|tokamak|jetzig/.test(code) || !/addExecutable/.test(read("build.zig"))) return undefined;
  return { lines: ["FROM python:3-slim", `RUN pip install --no-cache-dir 'ziglang${least ? `==${least}` : ""}'`, "WORKDIR /app", "COPY . .", "RUN { python3 -m ziglang build -Doptimize=ReleaseSafe || python3 -m ziglang build; } && cp \"$(find zig-out/bin -type f -executable | head -1)\" /bin/program"], start: "exec /bin/program" };
}

const gleamOf = (files: string[], read: Read): Built | undefined => (/^\s*(mist|wisp|cowboy|elli)\b/m.test(read("gleam.toml")) && !/^target\s*=\s*"javascript"/m.test(read("gleam.toml")) ? { lines: ["FROM ghcr.io/gleam-lang/gleam:v1.12.0-erlang-alpine", "RUN apk add --no-cache build-base", "WORKDIR /app", "COPY . .", "RUN gleam export erlang-shipment"], start: "exec ./build/erlang-shipment/entrypoint.sh run" } : undefined);

/** The files that name them, at a folder's top, each with how its folder is built. */
const LANGUAGES: [names: RegExp, of: (files: string[], read: Read) => Built | undefined][] = [
  [/^([^/]+\.(slnx?|[cfv][sb]proj)|global\.json|Directory\.Build\.props)$/, dotnetOf], [/^mix\.exs$/, elixirOf], [/^build\.sbt$/, scalaOf], [/^(project\.clj|deps\.edn)$/, clojureOf], [/^Package\.swift$/, swiftOf], [/^pubspec\.yaml$/, dartOf],
  [/^(deno\.jsonc?|(src\/|server\/)?(main|server|mod|index|app)\.[jt]sx?)$/, denoOf], [/^(stack\.yaml|cabal\.project|package\.yaml|[^/]+\.cabal)$/, haskellOf], [/^(app|server|plumber)\.R$|^DESCRIPTION$|^[^/]+\.([Rr]md|qmd)$/, rOf], [/^shard\.yml$/, crystalOf], [/^build\.zig$/, zigOf], [/^gleam\.toml$/, gleamOf],
];

/** How the folder of `files` runs in the first of them it is written in, or in none. */
export function languageOf(files: string[], read: Read): Built | undefined {
  for (const [names, of] of LANGUAGES) {
    const its = files.some((f) => names.test(f)) && of(files, read);
    if (its) return its;
  }
  return undefined;
}

/** The extensions and looks of Sphinx that come in a package of their own, by the name a `conf.py` has for each. */
const SPHINX: Record<string, string> = { myst_parser: "myst-parser", myst_nb: "myst-nb", nbsphinx: "nbsphinx", numpydoc: "numpydoc", autoapi: "sphinx-autoapi", sphinx_copybutton: "sphinx-copybutton", sphinx_design: "sphinx-design", sphinx_tabs: "sphinx-tabs", sphinxcontrib: "sphinxcontrib-mermaid", sphinx_rtd_theme: "sphinx-rtd-theme", furo: "furo", pydata_sphinx_theme: "pydata-sphinx-theme", sphinx_book_theme: "sphinx-book-theme", shibuya: "shibuya", piccolo_theme: "piccolo-theme" };
/** A generator that is one program, from where its authors put it out. */
const PUT_OUT = (name: string, at: string) => `{ command -v ${name} > /dev/null || curl -sSfL https://github.com/${at} | sudo tar -xz -C /usr/local/bin; } && `;

/** What a library's own pages are written with, of its `pyproject.toml`: the library, which they read the names and the version of, and what it lists for them. */
function pagesOf(its: string): string {
  const table = (name: string) => new RegExp(`^\\[${name}\\][ \\t]*\\n((?:(?!\\[[\\w.-]+\\][ \\t]*$).*\\n?)*)`, "m").exec(its)?.[1] ?? "", listed = /^(docs?|documentation)\s*=\s*\[((?:\s*(?:"[^"\n]*"|'[^'\n]*'|\{[^}\n]*\}|#.*)\s*,?)*)\s*\]/m;
  const extra = listed.exec(table("project\\.optional-dependencies"))?.[1], group = listed.exec(table("dependency-groups"))?.[2] ?? "";
  return `${/^\[build-system\]/m.test(its) && table("project") ? ` --with '.${extra ? `[${extra}]` : ""}'` : ""}${[...group.replace(/#.*/g, "").matchAll(/["']([\w.-]+[\w.,<>=!~*[\] -]*)["']/g)].map(([, name]) => ` --with '${name}'`).join("")}`;
}

/** The pages that a generator writes from the texts of a folder: what `build`s them, and `out`, where it leaves them. Each is told that its pages are at the top of an
 * address: many are written for a folder of GitHub Pages', or their author's own domain. */
export function writtenOf(files: string[], read: Read): { build: string; out: string } | undefined {
  const has = (f: string) => files.includes(f), under = (r: RegExp) => files.some((f) => r.test(f)), packs = has("package.json") ? "npm install --no-audit && " : "";
  const hugo = ["hugo", "config"].flatMap((f) => ["toml", "yaml", "yml", "json"].map((e) => `${f}.${e}`)).find(has) ?? files.find((f) => /^config\/_default\/(hugo|config)\.\w+$/.test(f)), said = hugo ? read(hugo) : "";
  if (hugo === "config.toml" && /^base_url\s*=/m.test(said)) return { build: `${PUT_OUT("zola", /^generate_feed\s*=/m.test(said) ? "getzola/zola/releases/download/v0.18.0/zola-v0.18.0-x86_64-unknown-linux-gnu.tar.gz" : "getzola/zola/releases/download/v0.21.0/zola-v0.21.0-x86_64-unknown-linux-gnu.tar.gz")}zola build --base-url / --output-dir public --force`, out: "public" };
  if (hugo && under(/^(content|themes|layouts|archetypes)\//) && (!hugo.startsWith("config.") || /^\s*"?(baseURL|languageCode|theme|title)"?\s*[:=]/im.test(said)))
    return { build: `${packs}${has("go.mod") ? "{ command -v go > /dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq golang-go; }; } && " : ""}PATH=$PWD/node_modules/.bin:$PATH uvx hugo --gc --baseURL / --destination public`, out: "public" };
  const book = files.find((f) => /^mkdocs\.ya?ml$/.test(f)), needs = ["docs/requirements.txt", "requirements-docs.txt", "requirements.txt"].find((f) => has(f) && /^\s*(mkdocs|sphinx|furo|myst)/im.test(read(f))), list = needs ? ` --with-requirements ${needs}` : "", its = has("pyproject.toml") ? pagesOf(read("pyproject.toml")) : "";
  const either = (run: (more: string) => string) => (its ? `{ ${run(`${list}${its}`)} || ${run(list)}; }` : run(list));
  if (book) return { build: `uvx mkdocs get-deps -f ${book} > /tmp/pages.txt && ${either((more) => `uvx --with-requirements /tmp/pages.txt${more} mkdocs build -f ${book} --no-strict -d "$PWD/site"`)}`, out: "site" };
  if (has("_config.yml") && (under(/^(_posts|_layouts|_includes|_pages)\//) || under(/^index\.(md|markdown|html)$/) || (has("Gemfile") && /jekyll|github-pages/.test(read("Gemfile")))))
    return { build: `{ command -v bundle > /dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq ruby-full ruby-bundler build-essential zlib1g-dev; }; } && export BUNDLE_PATH=$HOME/.gems && ${has("Gemfile") ? "" : `mkdir -p /tmp/pages && echo 'source "https://rubygems.org"; gem "github-pages"' > /tmp/pages/Gemfile && export BUNDLE_GEMFILE=/tmp/pages/Gemfile PAGES_REPO_NWO=pages/pages && `}bundle install --quiet && JEKYLL_ENV=production bundle exec jekyll build --baseurl "" --destination _site`, out: "_site" };
  const press = /mdbook[^\n]{0,60}?\bv?(0\.\d+\.\d+)/i.exec(files.filter((f) => /^\.github\/workflows\/.*\.ya?ml$/.test(f)).map(read).join("\n"))?.[1] ?? (files.some((f) => /^theme\/.*\.hbs$/.test(f) && /\{\{#?fa /.test(read(f))) ? "0.5.4" : "0.4.52");
  if (has("book.toml") && under(/(^|\/)SUMMARY\.md$/)) return { build: `${PUT_OUT("mdbook", `rust-lang/mdBook/releases/download/v${press}/mdbook-v${press}-x86_64-unknown-linux-gnu.tar.gz`)}mdbook build --dest-dir "$PWD/book"`, out: "book" };
  if (has("_quarto.yml") && /^\s*type:\s*(website|book)\b/m.test(read("_quarto.yml"))) return { build: "uvx --from quarto-cli quarto render --output-dir _site", out: "_site" };
  if (under(/^(\.eleventy|eleventy\.config)\.[cm]?js$/)) return { build: `${packs}npx -y @11ty/eleventy --output=_site`, out: "_site" };
  const conf = files.find((f) => /^((docs?|source|docs?\/source)\/)?conf\.py$/.test(f) && under(new RegExp(`^${f.slice(0, -"conf.py".length)}index\\.(rst|md|txt)$`)) && /\bextensions\b|\bhtml_theme\b|\bproject\s*=/.test(read(f)));
  if (!conf) return undefined;
  const with_ = [...new Set([...read(conf).matchAll(/["']([a-z]\w*)(?:\.[\w.]+)?["']/g)].flatMap(([, name]) => (Object.hasOwn(SPHINX, name!) ? [SPHINX[name!]!] : [])))];
  return { build: either((more) => `uvx${more}${with_.map((w) => ` --with ${w}`).join("")} --from sphinx sphinx-build -b html ${conf.replace(/\/?conf\.py$/, "") || "."} _build/html`), out: "_build/html" };
}
