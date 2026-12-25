// What version each SDK ships at, decided once per landing by the line (cli.ts `next` and `due`, run by
// facts/line/line/src/sdks.rs) and carried by the record it signs (`due=<target>:<X.Y.Z>,...`), which
// the mirror's publish workflow publishes exactly. A version is a counter whose one home is the registry: no pull
// request names one or says how far it moves (Marc, 26 Nov, `sdks` and `nomajor`).
//
// - From: the registry's newest live version, alone (a deprecated or yanked one is not live; no number is reused). A record the mirror holds is no version: on 30 Nov 57 records were refused
//   and never published, and counting them sent npm from 1.1.2 to 1.4.58 (2 Dec; Marc: "Yes, republish 1.2.0").
// - Against: the mirror's tree of the release that published the registry's newest (the tag whose due line names
//   that version), the one record of what that version holds; none found, the package is due.
// - Step: minor only when a client gains something to call, send or read since that release's description of the API
//   (a path, an operation, a parameter, a field, an enum's value, a header, a shortcut: the set's `spec-gen step`,
//   compat.rs `gained`, the one classifier), or none is found; else patch: words, examples, a fix in an SDK's own code
//   (Marc, 9 Dec: "every thing goes up by 0.x.0 instead of 0.0.x even if it's very small"). Never major: a break
//   never ships (`nomajor`).
// - One line: js, Python, Ruby and Java share one version, the highest of their counts ([`LINE`]); each ships only
//   when its own code changed, so one unchanged skips a number (Marc, 5 Dec: "only when things change"); Go keeps its own.
// - Due: only a package whose tree differs from that release's, its version lines aside: nothing changed, nothing
//   published. An upload that failed leaves it due, so the next landing tags the same code again at the same number
//   (counted from tags, one failing run per landing sent 0.34.21 to 0.34.55 on 29 Nov).
//
// Node runs this file in the mirror with its types stripped, so it imports nothing and uses no syntax that has to be
// compiled.

export type Pkg = "js" | "python" | "ruby" | "go" | "java" | Integration;

/** The framework adapters on PyPI, each `<name>-withruntime`, each a package of its own: committed as it ships (export.sh
 * copies it), its version counted from its registry as every SDK's is and written into its files by `due` ([`stamp`]).
 * Each is its own line: nothing changed, nothing published. openai-agents-withruntime is not one yet: it is still built
 * on withruntime 0.x and goes out once it is not. */
export type Integration = "langchain" | "pydantic-ai" | "google-adk" | "smolagents";
export const INTEGRATIONS: readonly Integration[] = ["langchain", "pydantic-ai", "google-adk", "smolagents"];

/** An integration's entry: its folder, its one job, its pyproject.toml and the module that says `__version__`. */
function integration(dir: string, target: string, module: string) {
  return { dir, targets: [target], versioned: ["pyproject.toml", module], named: /^version = "([^"]*)"$/m };
}

/** Each SDK: its folder in the public tree (sdks/release.sh writes it), its publish workflow's jobs, its files whose
 * version lines release.sh writes (each line naming a version is that package's version, so a diff that is only
 * those lines is no change), and the line of the first that names it. */
export const SDKS: Record<Pkg, { dir: string; targets: readonly string[]; versioned: readonly string[]; named: RegExp }> = {
  js: { dir: "packages/cloud-sdk", targets: ["npm", "mcp"], versioned: ["package.json", "server.json"], named: /^ {2}"version": "([^"]*)",$/m },
  python: { dir: "sdks/python", targets: ["pypi"], versioned: ["pyproject.toml", "withruntime/_version.py"], named: /^version = "([^"]*)"$/m },
  ruby: { dir: "sdks/ruby", targets: ["rubygems"], versioned: ["lib/withruntime/version.rb"], named: /^ {2}VERSION = "([^"]*)"$/m },
  go: { dir: "sdks/go", targets: ["go"], versioned: ["client.go"], named: /^const Version = "([^"]*)"$/m },
  java: { dir: "sdks/java", targets: ["maven"], versioned: ["pom.xml"], named: /^ {2}<version>([^<]*)<\/version>$/m },
  langchain: integration("sdks/python/integrations/langchain-withruntime", "langchain", "langchain_withruntime/_version.py"),
  "pydantic-ai": integration("integrations/pydantic-ai", "pydantic-ai", "pydantic_ai_withruntime/__init__.py"),
  "google-adk": integration("integrations/google-adk", "google-adk", "google_adk_withruntime/__init__.py"),
  smolagents: integration("integrations/smolagents", "smolagents", "smolagents_withruntime/__init__.py"),
};
export const PKGS = Object.keys(SDKS) as Pkg[];
/** The SDKs that share one version: each release names the same number for all of them, the highest any of their
 * registries' counts gives, and all of them ship whenever one is due (Marc, 2 Dec: "Yes, move to 1.2.0", after Maven
 * sat at 0.34.x beside 1.x). Go keeps its own line: its version is its import path (withruntime.com/go/v2). */
export const LINE: readonly Pkg[] = ["js", "python", "ruby", "java"];

/** `versions` with every package on [`LINE`] at the highest of their versions, one not counted (its registry withheld)
 * too, Go's kept. Pure. */
export function oneLine(versions: ReadonlyMap<Pkg, string>): Map<Pkg, string> {
  const top = newest(LINE.map((p) => versions.get(p)).filter((v): v is string => v !== undefined));
  return new Map([...versions, ...(top ? LINE.map((p): [Pkg, string] => [p, top]) : [])]);
}

export const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** A version's three numbers, or undefined when it is not X.Y.Z (a leading v allowed, as Go's tags have). */
const nums = (v: string) => (SEMVER.test(v.replace(/^v/, "")) ? v.replace(/^v/, "").split(".").map(Number) : undefined);

/** The newest X.Y.Z of `versions`, or undefined. */
export function newest(versions: readonly string[]): string | undefined {
  let best: number[] | undefined;
  for (const v of versions) {
    const n = nums(v);
    if (n && (!best || cmp(n, best) > 0)) best = n;
  }
  return best?.join(".");
}
const cmp = (a: number[], b: number[]) => a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!;

export type Step = "minor" | "patch";

/** `version` moved by `step`. */
export function bumped(version: string, step: Step): string {
  const n = nums(version);
  if (!n) throw new Error(`${version} is not X.Y.Z`);
  return step === "minor" ? `${n[0]}.${n[1]! + 1}.0` : `${n[0]}.${n[1]}.${n[2]! + 1}`;
}

/** A package's next version: its registry's newest live version moved by `step`, then by patches past any number it
 * has `taken` (a withdrawn one is never used again); an SDK the registry lists none of starts at 1.0.0. */
export function next(registry: readonly string[], step: Step, taken: readonly string[] = []): string {
  const from = newest(registry);
  let v = from ? bumped(from, step) : "1.0.0";
  while (taken.includes(v)) v = bumped(v, "patch");
  return v;
}

/** The release that published `version` to `target`: the newest of `tags` (newest first, each its name and its record's
 * due line) whose due line names it, or undefined. */
export function releaseOf(tags: readonly { tag: string; due: string }[], target: string, version: string | undefined): string | undefined {
  return version === undefined ? undefined : tags.find((t) => dueOf(t.due).get(target) === version)?.tag;
}

/** The versions a record's due line names, by target (`due=npm:1.2.0,mcp:1.2.0,...`). */
export function dueOf(line: string): Map<string, string> {
  const out = new Map<string, string>();
  const body = line.trim().replace(/^due=/, "");
  for (const pair of body.split(",").filter(Boolean)) {
    const [t = "", v = ""] = pair.split(":");
    if (/^[a-z][a-z-]*$/.test(t) && SEMVER.test(v)) out.set(t, v);
  }
  return out;
}

/** The due line for `due` packages at their versions: every job of each, sorted. */
export function dueLine(due: readonly { pkg: Pkg; version: string }[]): string {
  const pairs = due.flatMap((d) => SDKS[d.pkg].targets.map((t) => `${t}:${d.version}`)).sort();
  return `due=${pairs.join(",")}`;
}

/** A versioned file's text with every version on a line that names one put aside, so two trees that differ only in
 * the version they were written at compare equal. */
export const unversioned = (text: string) =>
  text.replace(/^(.*(?:version|VERSION|Version).*?)\d+\.\d+\.\d+/gm, "$1X.Y.Z");

/** The step a due package takes: an SDK's what the API gained since its release (`spec-gen step`; minor when no
 * release's description is found); an integration's minor when no release here holds its registry's newest (its first
 * from this line), else patch. */
export const stepFor = (pkg: Pkg, gained: Step | undefined, release: string | undefined): Step =>
  (INTEGRATIONS as readonly Pkg[]).includes(pkg) ? (release === undefined ? "minor" : "patch") : (gained ?? "minor");

/** The folders of other packages inside `pkg`'s (langchain-withruntime in sdks/python), relative to it: each its own
 * package, never compared or put back as part of `pkg`. */
export const nested = (pkg: Pkg): string[] =>
  PKGS.filter((p) => p !== pkg && SDKS[p].dir.startsWith(`${SDKS[pkg].dir}/`)).map((p) => SDKS[p].dir.slice(SDKS[pkg].dir.length + 1));

/** An integration's versioned file with its version set to `version`: pyproject's `version = "X"` and the module's
 * `__version__ = "X"`, nothing else. Pure. */
export const stamp = (text: string, version: string) =>
  text.replace(/^((?:version|__version__) = ")[^"]*(")$/gm, `$1${version}$2`);
