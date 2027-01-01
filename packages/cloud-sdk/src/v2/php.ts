/** Each PHP that an official image holds, with the day it came out. The image of 8.6 has no mbstring, which most programs call, so it is for those that take no other. */
const OUT = [["7.4", "2019-11-28"], ["8.0", "2020-11-26"], ["8.1", "2021-11-25"], ["8.2", "2022-12-08"], ["8.3", "2023-11-23"], ["8.4", "2024-11-21"], ["8.5", "2025-11-20"], ["8.6", "never"]] as const;
export const PHP_NOW = OUT.filter(([, day]) => day !== "never").at(-1)![0];

const placed = (version: string) => version.split(".").slice(0, 3).reduce((n, part, i) => n + Number(part) * [1e6, 1e3, 1][i]!, 0);
/** Whether what Composer is told of PHP (`^7.3|^8.0`, `>=8.1 <8.4`, `~8.2.0`) takes any release of `minor`. */
function takes(asks: string, minor: string): boolean {
  const here = placed(minor);
  return asks.split(/\|\|?/).some((all) => {
    let from = 0, to = Infinity;
    for (const [, how = "", version, any] of all.replace(/(\d[\d.]*)\s+-\s+(\d[\d.]*)/g, ">=$1 <=$2.*").replace(/@\w+/g, "").matchAll(/(\^|~|>=?|<=?|!=|==?)?\s*v?(\d+(?:\.\d+)*)(\.[*x])?/g)) {
      const parts = version!.split("."), at = placed(version!), past = (n: number) => placed([...parts.slice(0, n - 1), Number(parts[n - 1]) + 1].join("."));
      if (how === "!=") continue;
      if (!how.startsWith("<")) from = Math.max(from, at);
      to = Math.min(to, how.startsWith(">") ? Infinity : how === "<" ? at : how === "^" ? past(1) : how === "~" ? past(Math.max(1, Math.min(2, parts.length - 1))) : any ? past(parts.length) : at + 1);
    }
    return from < here + 1e3 && to > here;
  });
}

type Package = { name?: string; time?: string; require?: Record<string, string> };
const said = <T>(file: string, files: string[], read: (file: string) => string): Partial<T> => { try { return files.includes(file) ? (JSON.parse(read(file)) as Partial<T>) ?? {} : {}; } catch { return {}; } };

/** The PHP of a project: the one it names, else the newest that was out when its packages were locked, of those that it and they take. Old packages end on a PHP newer than they are,
 * in an error on every page (Carbon 2.57 on 8.5) or before the install is over. Where no PHP suits them all, the lowest that none finds too old. */
export function phpVersionOf(files: string[], read: (file: string) => string): string {
  const own = said<Package & { config: { platform?: { php?: string } } }>("composer.json", files, read), lock = said<{ packages: Package[]; "packages-dev": Package[] }>("composer.lock", files, read);
  const named = /^\s*(?:php-)?(\d+\.\d+)/.exec(files.includes(".php-version") ? read(".php-version") : String(own.config?.platform?.php ?? ""))?.[1];
  if (named) return (OUT.find(([v]) => placed(v) >= placed(named)) ?? OUT.at(-1)!)[0];
  const locked = lock.packages ?? [], asks = [own, ...locked].flatMap((p) => (typeof p.require?.["php"] === "string" ? [p.require["php"]] : []));
  const day = [...locked, ...(lock["packages-dev"] ?? [])].map((p) => String(p.time ?? "").slice(0, 10)).sort().at(-1) || "9999";
  const fit = OUT.filter(([v]) => asks.every((a) => takes(a, v))), modern = fit.filter(([v]) => placed(v) >= placed("8.0"));
  const its = modern.filter(([, out]) => out <= day).at(-1) ?? modern[0] ?? fit.at(-1);
  if (its) return its[0];
  return OUT[Math.max(0, ...asks.map((a) => OUT.findIndex(([v]) => takes(a, v))))]![0];
}

/** Whether a folder that holds its own packages lacks the code of one: git left it out on its author's computer (`src`, `lib`), and Composer takes the package as installed. A package whose whole
 * folder is missing it installs again by itself. */
export function halfVendored(files: string[], read: (file: string) => string): boolean {
  type Installed = Package & { "install-path"?: string | null; autoload?: Record<string, unknown> };
  const at = "vendor/composer/installed.json", all = said<Installed[] & { packages: Installed[]; "dev-package-names": string[] }>(at, files, read);
  if (!files.includes(at) || !files.includes("composer.lock")) return false;
  const there = new Set<string>();
  for (const f of files) if (f.startsWith("vendor/")) for (let p = f; p.includes("/"); p = p.slice(0, p.lastIndexOf("/"))) there.add(p);
  const normal = (path: string) => path.split("/").reduce<string[]>((to, p) => (p === ".." ? to.slice(0, -1) : p === "" || p === "." ? to : [...to, p]), []).join("/");
  const paths = (of: unknown): string[] => (typeof of === "string" ? [of] : of && typeof of === "object" ? Object.values(of).flatMap(paths) : []);
  const its = Array.isArray(all) ? (all as Installed[]) : (all.packages ?? []), dev = new Set(all["dev-package-names"] ?? []);
  return its.some((p) => {
    const top = p["install-path"] === null || dev.has(p.name!) ? undefined : normal(`vendor/composer/${p["install-path"] ?? `../${p.name}`}`), code = paths({ ...p.autoload, "exclude-from-classmap": [] }).filter((x) => !x.includes("*"));
    return top !== undefined && there.has(top) && code.length > 0 && !code.some((x) => there.has(normal(`${top}/${x}`)));
  });
}

/** The image of a PHP, as one argument says it: {@link KEEPS_PHP} sets it to the one a working app runs on. */
export const phpImage = (version: string) => [`ARG PHP=${version}`, "FROM php:$PHP-cli-alpine"];
/** The same with Composer in it, and what Composer calls. */
export const COMPOSER = ["RUN apk add --no-cache bash git patch unzip && echo memory_limit=-1 > /usr/local/etc/php/conf.d/memory.ini", "ENV COMPOSER_ALLOW_SUPERUSER=1 COMPOSER_HOME=/tmp", "COPY --from=composer/composer:2-bin /composer /usr/bin/composer"];

const LOCK_SAID = "Your composer.lock does not match composer.json: updated";
/** Where a project's composer.json asks for what its composer.lock has not, which Composer refuses: puts just that in the lock, by the names Composer itself says; the
 * new lock stays in /tmp/its.lock. A lock that is whole stays as it is. */
export const LOCKS = `if [ -f composer.lock ]; then n=$(composer install --no-scripts --dry-run --no-dev --ignore-platform-reqs 2>&1 | sed -n 's/^- Required package "\\([^"]*\\)".*/\\1/p' | sort -u); if [ -n "$n" ]; then composer update $n -W -m --no-install --no-scripts --ignore-platform-req='ext-*' --ignore-platform-req=php+ && cp composer.lock /tmp/its.lock && echo "${LOCK_SAID}" $n "here. To fix it in your project too: composer update" $n "-W -m"; fi; fi; `;

/** What {@link LOCKS} says in what Docker writes of a build, which `up` says again at its end: not the step itself, which Docker names too. */
export const lockOf = (said: string): string | undefined => new RegExp(`${LOCK_SAID} [^"\\n]* -m$`, "m").exec(said)?.[0];

/** Sets `php` to what `docker compose build` is told where the app runs on a newer PHP than `text`'s and its page answers: its code may be newer than its packages' lock. Run in the stack's folder. */
export const keepsPhp = (text: string): string => {
  const now = /^\s*ARG PHP=(\d+\.\d+)$/m.exec(text)?.[1];
  return now === undefined ? "" : String.raw`{ php=; c=$(docker compose ps -q ${/^  runtime-app:/m.test(text) ? "runtime-app" : "app"} 2> /dev/null | head -1); if [ -n "$c" ]; then v=$(docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$c" | sed -n 's/^PHP_VERSION=\([0-9]*\.[0-9]*\).*/\1/p'); if [ -n "$v" ] && [ "$v" != ${now} ] && [ "$(printf '%s\n' "$v" ${now} | sort -V | tail -1)" = "$v" ] && docker exec "$c" php -r '$its = @fopen("http://127.0.0.1:" . getenv("PORT") . "/", "r", false, stream_context_create(["http" => ["ignore_errors" => true, "follow_location" => 0, "timeout" => 10]])); exit($its && !preg_match("/^HTTP\S* 5/", stream_get_meta_data($its)["wrapper_data"][0]) ? 0 : 1);' > /dev/null 2>&1; then php="--build-arg PHP=$v"; fi; fi; } && `;
};
