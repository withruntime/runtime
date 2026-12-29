export type Pkg = "js" | "python" | "ruby" | "go" | "java" | Integration;

export type Integration = "langchain" | "pydantic-ai" | "google-adk" | "smolagents";
export const INTEGRATIONS: readonly Integration[] = ["langchain", "pydantic-ai", "google-adk", "smolagents"];

function integration(dir: string, target: string, module: string) {
  return { dir, targets: [target], versioned: ["pyproject.toml", module], named: /^version = "([^"]*)"$/m };
}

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
export const LINE: readonly Pkg[] = ["js", "python", "ruby", "java"];

export function oneLine(versions: ReadonlyMap<Pkg, string>): Map<Pkg, string> {
  const top = newest(LINE.map((p) => versions.get(p)).filter((v): v is string => v !== undefined));
  return new Map([...versions, ...(top ? LINE.map((p): [Pkg, string] => [p, top]) : [])]);
}

export const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

const nums = (v: string) => (SEMVER.test(v.replace(/^v/, "")) ? v.replace(/^v/, "").split(".").map(Number) : undefined);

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

export function bumped(version: string, step: Step): string {
  const n = nums(version);
  if (!n) throw new Error(`${version} is not X.Y.Z`);
  return step === "minor" ? `${n[0]}.${n[1]! + 1}.0` : `${n[0]}.${n[1]}.${n[2]! + 1}`;
}

export function next(registry: readonly string[], step: Step, taken: readonly string[] = []): string {
  const from = newest(registry);
  let v = from ? bumped(from, step) : "1.0.0";
  while (taken.includes(v)) v = bumped(v, "patch");
  return v;
}

export function releaseOf(tags: readonly { tag: string; due: string }[], target: string, version: string | undefined): string | undefined {
  return version === undefined ? undefined : tags.find((t) => dueOf(t.due).get(target) === version)?.tag;
}

export function dueOf(line: string): Map<string, string> {
  const out = new Map<string, string>();
  const body = line.trim().replace(/^due=/, "");
  for (const pair of body.split(",").filter(Boolean)) {
    const [t = "", v = ""] = pair.split(":");
    if (/^[a-z][a-z-]*$/.test(t) && SEMVER.test(v)) out.set(t, v);
  }
  return out;
}

export function dueLine(due: readonly { pkg: Pkg; version: string }[]): string {
  const pairs = due.flatMap((d) => SDKS[d.pkg].targets.map((t) => `${t}:${d.version}`)).sort();
  return `due=${pairs.join(",")}`;
}

export const unversioned = (text: string) =>
  text.replace(/^(.*(?:version|VERSION|Version).*?)\d+\.\d+\.\d+/gm, "$1X.Y.Z");

export const stepFor = (pkg: Pkg, gained: Step | undefined, release: string | undefined): Step =>
  (INTEGRATIONS as readonly Pkg[]).includes(pkg) ? (release === undefined ? "minor" : "patch") : (gained ?? "minor");

export const nested = (pkg: Pkg): string[] =>
  PKGS.filter((p) => p !== pkg && SDKS[p].dir.startsWith(`${SDKS[pkg].dir}/`)).map((p) => SDKS[p].dir.slice(SDKS[pkg].dir.length + 1));

export const stamp = (text: string, version: string) =>
  text.replace(/^((?:version|__version__) = ")[^"]*(")$/gm, `$1${version}$2`);
