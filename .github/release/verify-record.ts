// The publish workflow's first step in every job (publish.yml): it publishes only a copy the line made and signed
// (Marc, 14 October 2026). Anyone who can push a tag to the public mirror could start this workflow, so it takes
// nothing on their word: the tag `publish/<commit>` carries a record signed by the line key (ARCHITECTURE.md
// `signing`, `linekey`), checked here with the public halves in lands.pub beside it, the file every server pins
// (engines/three/image/lands.pub, which export.sh copies with each copy of .github): a signature by any key it lists holds, so a rotation's two keys both do. The record names the commit of Runtime's main
// repository the copy came from (its "Copied from" line), the mirror tree it publishes, exactly, and each package's
// version (`due=`), and is at most 30 minutes old.
import { createHash, createPublicKey, verify, type KeyObject } from "node:crypto";

export const SDKS_TARGET = "sdks";
/** A tag waits for runners: longer than a push takes, still short. */
export const RECORD_MAX_AGE_MS = 30 * 60_000;

const FULL_SHA = /^[0-9a-f]{40}$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/** The line's records (engines/three/crates/line/src/sdks.rs `record`): one for the landed commit, the mirror
 * tree it pushes and the versions due, signed by each line key over `runtime sdk record v1\ncommit <sha>\nsha256
 * <the record's sha256>\n`. The tag's message is the record, then a line for each signature, as a landing carries
 * them (line_key.rs `Sig::line`): `sig=` Ed25519, `sig-rsa=` RSA PKCS#1 v1.5 with SHA-256, `sig-p256=` P-256 DER. */
export const BUILT_SIGNS_AS = "runtime sdk record";
const SIG_LINES: [prefix: string, algorithm: string | null][] = [
  ["sig=", null],
  ["sig-rsa=", "sha256"],
  ["sig-p256=", "sha256"],
];
const BUILT_FIELDS = ["target", "sha", "tree", "due", "at"];
/** A record signed after the step's tests is pushed in seconds: one dated ahead of the runner's clock by more than
 * this is no record of ours. */
const SKEW_MS = 5 * 60_000;

/** The line keys a pin file lists (lands.pub: one PEM `PUBLIC KEY` block each). */
export function lineKeys(pem: string): KeyObject[] {
  const blocks = pem.match(/-----BEGIN PUBLIC KEY-----[\s\S]*?-----END PUBLIC KEY-----/g) ?? [];
  if (!blocks.length) throw new Error("no PUBLIC KEY block");
  return blocks.map((b) => createPublicKey(b));
}

/** Why a record the line signed does not publish this copy (`commit`, the mirror commit's `tree`), or its due line
 * when it does: a line key's signature over the record and the landed commit, each field exactly, and at most 30
 * minutes old. */
export function checkBuilt(
  text: string,
  input: { commit: string; tree?: string; pubs: KeyObject[]; now: Date },
): { refused: string } | { due: string } {
  const why = refusal(text, input);
  if (why) return { refused: why };
  return { due: text.split("\n").find((l) => l.startsWith("due=")) ?? "due=" };
}

function refusal(
  text: string,
  input: { commit: string; tree?: string; pubs: KeyObject[]; now: Date },
): string | undefined {
  const all = text.replace(/\n$/, "").split("\n");
  const first = all.findIndex((l) => SIG_LINES.some(([p]) => l.startsWith(p)));
  if (first < 0) return "the record carries no line key's signature";
  const record = all.slice(0, first).map((l) => `${l}\n`).join("");
  const sigs = all.slice(first).map((l) => {
    const [prefix, algorithm] = SIG_LINES.find(([p]) => l.startsWith(p)) ?? ["", undefined];
    const b64 = l.slice(prefix.length);
    return algorithm === undefined || !BASE64.test(b64) ? undefined : { algorithm, sig: Buffer.from(b64, "base64") };
  });
  if (sigs.some((s) => !s)) return "a signature line of the record does not read";
  if (!input.pubs.length) return "the workflow pins no line key";
  const lines = record.slice(0, -1).split("\n");
  const fields = new Map(lines.map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
  if (lines.length !== BUILT_FIELDS.length || lines.some((l, i) => !l.startsWith(`${BUILT_FIELDS[i]}=`)))
    return `the record's fields are not ${BUILT_FIELDS.join(", ")}`;
  const hex = createHash("sha256").update(record).digest("hex");
  const signed = `${BUILT_SIGNS_AS} v1\ncommit ${input.commit}\nsha256 ${hex}\n`;
  const holds = (key: KeyObject, s: { algorithm: string | null; sig: Buffer }) => {
    try {
      return verify(s.algorithm, Buffer.from(signed), key.asymmetricKeyType === "ec" ? { key, dsaEncoding: "der" } : key, s.sig);
    } catch {
      return false;
    }
  };
  if (!sigs.some((s) => input.pubs.some((k) => holds(k, s!))))
    return `the line key's signature does not hold for this record and ${input.commit.slice(0, 9)}`;
  if (fields.get("target") !== SDKS_TARGET) return `the record is for ${fields.get("target")}, not ${SDKS_TARGET}`;
  if (fields.get("sha") !== input.commit)
    return `the record names ${fields.get("sha")?.slice(0, 9)}, not ${input.commit.slice(0, 9)}`;
  if (fields.get("tree") !== input.tree)
    return `the record names the tree ${fields.get("tree")?.slice(0, 9)}, not this copy's ${(input.tree ?? "(unread)").slice(0, 9)}`;
  const when = Date.parse(fields.get("at") ?? "");
  if (!Number.isFinite(when)) return "the record names no time";
  const age = input.now.getTime() - when;
  if (age > RECORD_MAX_AGE_MS) return `the record is ${Math.round(age / 60_000)} minutes old`;
  if (age < -SKEW_MS) return "the record is dated ahead of this runner's clock";
  return undefined;
}

/** The tags the line publishes with: `publish/<commit>`. */
export const PUBLISH_TAG = "refs/tags/publish/";

/** The commit and record a pushed `publish/<commit>` tag carries, or why it carries none. `tag` is `git cat-file
 * -p` of the tag object (only an annotated tag has a message), `tagged` the commit it names, `head` the commit
 * checked out (the run's), and `onMain` whether `head` is on the mirror's main: a tag elsewhere publishes nothing.
 * The record is then checked by [checkBuilt]. */
export function fromTag(input: {
  ref: string;
  type: string;
  tag: string;
  tagged: string;
  head: string;
  onMain: boolean;
}): { commit: string; record: string } | { refused: string } {
  if (!input.ref.startsWith(PUBLISH_TAG)) return { refused: `${input.ref} is not a publish tag` };
  const commit = input.ref.slice(PUBLISH_TAG.length);
  if (!FULL_SHA.test(commit)) return { refused: "the tag names no full commit" };
  if (input.type.trim() !== "tag")
    return { refused: "the tag is not annotated: it carries no record" };
  if (!FULL_SHA.test(input.head) || input.tagged !== input.head)
    return { refused: "the tag does not name the commit checked out" };
  if (!input.onMain) return { refused: "the tagged commit is not on the mirror's main" };
  const at = input.tag.indexOf("\n\n");
  if (at < 0) return { refused: "the tag carries no message" };
  return { commit, record: input.tag.slice(at + 2).trim() + "\n" };
}

/** The line the line's copy commit carries, naming its source. */
export const copiedLine = (sha: string) => `Copied from ${sha}`;

/** The one source commit a copy's message names, or undefined. */
export function copiedFrom(message: string): string | undefined {
  const found = [...message.matchAll(/^Copied from ([0-9a-f]{40})$/gm)];
  return found.length === 1 ? found[0]![1] : undefined;
}
