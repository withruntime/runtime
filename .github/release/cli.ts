// The SDK release's steps. In the public mirror, the publish workflow's (publish.yml), run by Node from
// .github/release/ at the mirror's root:
//
//   node .github/release/cli.ts record          the tag's record checked against lands.pub beside it;
//                                               due=<its line> on stdout (for $GITHUB_OUTPUT); exit 1 refuses
//   node .github/release/cli.ts decide <target> version=X and do=publish|skip on stdout, from DUE (the record's
//                                               due line); exit 1 refuses
//   node .github/release/cli.ts wait [target]   until the registry lists DUE's version of it; none named: every one of
//                                               DUE's, the last step of the line's release (sdks.rs)
//
// and on the line, from its checkout of the landed commit, before and after export.sh writes the copy
// (runtime-line sdks, facts/line/line/src/sdks.rs):
//
//   bun scripts/public-sdk/release/cli.ts next MIRROR SPEC
//                                               each SDK's next version (`js=X python=X ruby=X go=X java=X`),
//                                               for export.sh's SDK_VERSIONS; SPEC is the API's description the
//                                               landed commit's set holds (openapi-v2.json), SPEC_GEN its spec-gen,
//                                               whose `step` says what SPEC gained since each release's
//   bun scripts/public-sdk/release/cli.ts due MIRROR OUT js=X python=X ...
//                                               each SDK in OUT whose tree is the release of its registry's newest
//                                               (versions.ts), its version lines aside, put back as that release has
//                                               it; the due line of the rest on stdout
//
// SDK_REGISTRY_LISTS, JSON of each target's versions, stands in for the registries (the tests').
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REGISTRIES, type Target, TARGETS, decide } from "./registries.ts";
import { INTEGRATIONS, PKGS, SDKS, type Pkg, type Step, dueLine, oneLine, dueOf, nested, newest, next, releaseOf, stamp, stepFor, unversioned } from "./versions.ts";
import { checkBuilt, copiedFrom, fromTag, lineKeys } from "./verify-record.ts";

function refuse(why: string): never {
  console.error(`REFUSED: ${why}`);
  process.exit(1);
}

function target(name: string | undefined): Target {
  if (!TARGETS.includes(name as Target)) refuse(`no target ${name}; one of ${TARGETS.join(", ")}`);
  return name as Target;
}

/** The version the record's due line names for `t`, or undefined when it names none. */
const dueVersion = (t: Target) => dueOf(process.env.DUE ?? "").get(t);

const git = (dir: string, ...args: string[]) => {
  try {
    // Node's 1 MiB default cut every release since the SDKs passed it (ENOBUFS, read as no answer); the mirror's own size bounds it.
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", maxBuffer: 1 << 30 }).trim();
  } catch {
    return undefined;
  }
};

const read = (path: string) => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
};

/** Every file under `dir`, relative to it, sorted, but those under `skip` (other packages' folders inside it). */
function files(dir: string, skip: readonly string[] = [], at = ""): string[] {
  if (!existsSync(join(dir, at))) return [];
  return readdirSync(join(dir, at))
    .sort()
    .filter((n) => !skip.includes(join(at, n)))
    .flatMap((n) => (statSync(join(dir, at, n)).isDirectory() ? files(dir, skip, join(at, n)) : [join(at, n)]));
}

const [command, arg, arg2] = process.argv.slice(2);

/** Each package's registry listing (its first target's), with `withTaken` every number it has used, and the mirror's tag of the release that published its newest
 * version, if any (versions.ts): the registry says what is out, the mirror's tags only where its files are. A package whose
 * every registry is withheld is left out: it counts toward no version and is never due, its code copied as written. */
async function baselines(mirror: string, withTaken = false) {
  const lists = process.env.SDK_REGISTRY_LISTS ? (JSON.parse(process.env.SDK_REGISTRY_LISTS) as Record<string, string[]>) : undefined;
  const tags = (git(mirror, "for-each-ref", "refs/tags/publish", "--sort=-creatordate", "--format=%(refname:short)%00%(contents)%00") ?? "")
    .split("\0\n")
    .map((r) => r.replace(/^\n/, "").split("\0"))
    .filter(([tag]) => tag)
    .map(([tag = "", body = ""]) => ({ tag, due: body.split("\n").find((l) => l.startsWith("due=")) ?? "" }));
  const out = new Map<(typeof PKGS)[number], { listed: string[]; taken: string[]; release: string | undefined }>();
  for (const pkg of PKGS) {
    if (SDKS[pkg].targets.every((t) => REGISTRIES[t as Target].withheld)) continue;
    const t = SDKS[pkg].targets[0] as Target;
    const listed = lists ? (lists[t] ?? []) : await REGISTRIES[t].read(fetch);
    if (!Array.isArray(listed)) refuse(listed.unread);
    // Every number it has used, for `next` alone (a withdrawn one is never used again).
    const taken = !withTaken ? [] : lists ? (lists[`${t}-taken`] ?? listed) : await (REGISTRIES[t].taken ?? REGISTRIES[t].read)(fetch);
    if (!Array.isArray(taken)) refuse(taken.unread);
    out.set(pkg, { listed, taken, release: releaseOf(tags, t, newest(listed)) });
  }
  return out;
}

if (command === "record") {
  let pubs;
  try {
    pubs = lineKeys(readFileSync(new URL("./lands.pub", import.meta.url), "utf8"));
  } catch {
    refuse("the mirror's .github/release/lands.pub lists no line key");
  }
  const ref = process.env.GITHUB_REF ?? "";
  const main = "refs/remotes/origin/main";
  git(".", "fetch", "-q", "--no-tags", "origin", `+${ref}:${ref}`, `+refs/heads/main:${main}`);
  const head = git(".", "rev-parse", "HEAD") ?? "";
  const tagged = fromTag({
    ref,
    type: git(".", "cat-file", "-t", ref) ?? "",
    tag: git(".", "cat-file", "-p", ref) ?? "",
    tagged: git(".", "rev-parse", `${ref}^{commit}`) ?? "",
    head,
    onMain: git(".", "merge-base", "--is-ancestor", head, main) !== undefined,
  });
  if ("refused" in tagged) refuse(tagged.refused);
  const copied = copiedFrom(git(".", "log", "-1", "--format=%B", "HEAD") ?? "");
  if (copied !== tagged.commit)
    refuse(`this mirror commit is a copy of ${copied?.slice(0, 9) ?? "nothing"}, not ${tagged.commit.slice(0, 9)}`);
  const verdict = checkBuilt(tagged.record, {
    commit: tagged.commit,
    tree: git(".", "rev-parse", "HEAD^{tree}"),
    pubs: pubs!,
    now: new Date(),
  });
  if ("refused" in verdict) refuse(verdict.refused);
  console.error(`The signed record holds for ${tagged.commit}: ${verdict.due}`);
  console.log(`due=${verdict.due.replace(/^due=/, "")}`);
} else if (command === "decide") {
  const t = target(arg);
  const version = dueVersion(t);
  if (REGISTRIES[t].withheld) {
    console.error(`${REGISTRIES[t].label}: ${REGISTRIES[t].withheld}: skipped.`);
    console.log("do=skip");
    process.exit(0);
  }
  if (!version) {
    console.error(`${REGISTRIES[t].label}: not in this release: skipped.`);
    console.log("do=skip");
    process.exit(0);
  }
  const published = await REGISTRIES[t].read(fetch);
  if (!Array.isArray(published)) refuse(published.unread);
  const d = decide(version, published, REGISTRIES[t].label);
  if ("refused" in d) refuse(d.refused);
  console.error(
    d.do === "skip" ? `${REGISTRIES[t].label} has ${version} already: skipped.` : `${REGISTRIES[t].label}: ${version} goes out.`,
  );
  console.log(`version=${version}\ndo=${d.do}`);
} else if (command === "wait") {
  const due = [...dueOf(process.env.DUE ?? "")].map(([t, v]) => [target(t), v] as const).filter(([t]) => (arg ? t === target(arg) : !REGISTRIES[t].withheld));
  if (arg && !due.length) refuse(`the release names no version of ${arg}`);
  const lists = process.env.SDK_REGISTRY_LISTS ? (JSON.parse(process.env.SDK_REGISTRY_LISTS) as Record<string, string[]>) : undefined;
  const lacks = await Promise.all(due.map(async ([t, version]) => {
    for (let i = lists ? 600 : 0; ; i++) {
      const listed = lists ? (lists[t] ?? []) : await REGISTRIES[t].read(fetch);
      if (Array.isArray(listed) && listed.includes(version)) return [];
      if (i >= 600) return [`${REGISTRIES[t].label} does not list ${version}`];
      await new Promise((r) => setTimeout(r, 2_000));
    }
  }));
  if (lacks.flat().length) refuse(`after 20 minutes ${lacks.flat().join("; ")}`);
} else if (command === "next") {
  const mirror = arg ?? refuse("next MIRROR SPEC");
  const specAt = arg2 ?? refuse("next MIRROR SPEC");
  const spec = read(specAt) ?? refuse(`${specAt} is no API description`);
  const steps = new Map<string, Step | undefined>();
  /** What SPEC gained since `release`'s description, by the set's spec-gen (compat.rs, the one classifier): the same
   * text gains nothing; none found, undefined. */
  const gained = (release: string): Step | undefined => {
    const was = git(mirror, "show", `${release}:${SDKS.js.dir}/openapi.json`);
    if (was === undefined) return undefined;
    if (was.trim() === spec.trim()) return "patch";
    const old = join(mkdtempSync(join(tmpdir(), "sdk-step-")), "openapi.json");
    writeFileSync(old, was);
    const lines = execFileSync(process.env.SPEC_GEN ?? refuse("SPEC_GEN names no spec-gen"), ["step", old, specAt], { encoding: "utf8" }).trim().split("\n");
    // Each gain, then the step.
    const said = lines.pop();
    console.error(`Since ${release}: ${lines.length ? lines.join("; ") : "nothing gained"}.`);
    return said === "minor" || said === "patch" ? said : refuse(`spec-gen step said ${said}`);
  };
  const counted = new Map<Pkg, string>();
  for (const [pkg, { listed, taken, release }] of await baselines(mirror, true)) {
    if (release !== undefined && !steps.has(release)) steps.set(release, gained(release));
    const step: Step = stepFor(pkg, release === undefined ? undefined : steps.get(release), release);
    console.error(`${pkg}: the registry's newest is ${newest(listed) ?? "none"}, released by ${release ?? "no record here"}: a ${step} step.`);
    counted.set(pkg, next(listed, step, taken));
  }
  // A number another registry of the line has taken is stepped past too: the line's one number is free on each.
  console.log([...oneLine(counted)].map(([p, v]) => `${p}=${v}`).join(" "));
} else if (command === "due") {
  const mirror = arg ?? refuse("due MIRROR OUT");
  const out = arg2 ?? refuse("due MIRROR OUT");
  // The versions export.sh wrote, as `next` printed them.
  const versions = new Map(process.argv.slice(5).map((w) => w.split("=") as [string, string]));
  const due: { pkg: (typeof PKGS)[number]; version: string }[] = [];
  const tmp = mkdtempSync(join(tmpdir(), "sdk-due-"));
  const kept: { pkg: Pkg; a: string; b: string }[] = [];
  for (const [pkg, { release }] of await baselines(mirror)) {
    const { dir, versioned } = SDKS[pkg];
    const [a, b] = [join(tmp, pkg, dir), join(out, dir)];
    if (release) {
      mkdirSync(join(tmp, pkg), { recursive: true });
      // Through a file, never a buffer: the TypeScript SDK's archive is 3.5 MB, past Node's 1 MiB default (2-5 Dec, every release red).
      execFileSync("git", ["-C", mirror, "archive", "-o", join(tmp, pkg, "a.tar"), release, "--", dir]);
      execFileSync("tar", ["-x", "-C", join(tmp, pkg), "-f", join(tmp, pkg, "a.tar")]);
    }
    const same = release !== undefined && (() => {
      const [fa, fb] = [files(a, nested(pkg)), files(b, nested(pkg))];
      if (fa.join("\n") !== fb.join("\n")) return false;
      return fb.every((f) => {
        const [x, y] = [readFileSync(join(a, f), "utf8"), readFileSync(join(b, f), "utf8")];
        return x === y || (versioned.includes(f) && unversioned(x) === unversioned(y));
      });
    })();
    if (same) {
      kept.push({ pkg, a, b });
      continue;
    }
    due.push({ pkg, version: versions.get(pkg) ?? refuse(`no version of ${pkg} among ${process.argv.slice(5).join(" ")}`) });
  }
  // Each ships only when its own code changed (Marc, 5 Dec: "only when things change"); the line's one number skips it.
  for (const { pkg, a, b } of kept) {
    // Nothing changed since the release the registry holds: the copy keeps that release's files and version, and the
    // packages inside its folder (langchain-withruntime in sdks/python) keep their own.
    const held = join(tmp, `held-${pkg}`);
    for (const n of nested(pkg)) if (existsSync(join(b, n))) cpSync(join(b, n), join(held, n), { recursive: true });
    rmSync(b, { recursive: true, force: true });
    cpSync(a, b, { recursive: true });
    for (const n of nested(pkg)) {
      rmSync(join(b, n), { recursive: true, force: true });
      if (existsSync(join(held, n))) cpSync(join(held, n), join(b, n), { recursive: true });
    }
  }
  // A due integration ships at its version: export.sh copied it as committed, so its version lines are written here.
  for (const { pkg, version } of due)
    if ((INTEGRATIONS as readonly Pkg[]).includes(pkg))
      for (const f of SDKS[pkg].versioned) {
        const path = join(out, SDKS[pkg].dir, f);
        writeFileSync(path, stamp(readFileSync(path, "utf8"), version));
      }
  rmSync(tmp, { recursive: true, force: true });
  console.log(dueLine(due));
} else refuse("usage: cli.ts record | decide <target> | wait <target> | next MIRROR SPEC | due MIRROR OUT VERSIONS...");

