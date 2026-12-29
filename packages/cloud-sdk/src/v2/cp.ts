import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, openAsBlob, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync } from "node:fs";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, posix, resolve } from "node:path";
import { type Live, type Route, type Transport, callRoute, chunks } from "../generated/runtime.js";

/** `dir`'s files `names` as a tar, gzipped, and nothing beneath one that is a folder; all `dir` holds when none are given. */
export function tarOf(dir: string, names?: string[]): Uint8Array {
  return execFileSync("tar", ["-czf", "-", "-C", dir, ...(names ? ["--no-recursion"] : []), "--null", "-T", "-"], { input: (names ?? ["."]).join("\0"), maxBuffer: 2 ** 31 - 1, env: { ...process.env, COPYFILE_DISABLE: "1" } });
}

/** Whether `path` is a folder on this computer. */
export const folder = (path: string) => statSync(path, { throwIfNoEntry: false })?.isDirectory() === true;

/** Where a thing named `name` lands when copied to `to`: in it by its name when `to` is empty, ends in `/`, or is `.` or
 * `..`; else at `to` itself. */
const lands = (to: string, name: string) => (/(^|\/)\.{0,2}$/.test(to) ? posix.join(to, name) : to);

type At = { exists: boolean; type?: string; mode?: string; symlinkTarget?: string };

/** `runtime cp <from> <to>`, one of the two `<sandbox>:<path>`: a file with its mode, a folder's contents, or `-`, what is piped to this or to the next. */
export async function cp(t: Transport, routes: Record<string, Route>, args: string[], of: "sandbox" | "volume" = "sandbox"): Promise<number> {
  // A folder is copied whole with no word for it, which `scp` and `cp` want one for.
  args = args.filter((a) => !/^(-[rRap]+|--recursive|--archive)$/.test(a));
  const [from, to] = args.map((a) => /^([^/:\\]{2,}):(.*)$/s.exec(a));
  if (args.length !== 2 || (!from && !to)) {
    process.stderr.write(`Usage: runtime ${of === "volume" ? "volume " : ""}cp <from> <to>, one of the two <${of}>:<path>, or both\n`);
    return 2;
  }
  // From one to another: by a folder of this computer's, gone after.
  if (from && to) {
    const here = mkdtempSync(join(tmpdir(), "runtime-cp-")), one = join(here, posix.basename(from[2]!).replace(/^\.\.?$/, "") || "all");
    try {
      return (await cp(t, routes, [args[0]!, one], of)) || (await cp(t, routes, [one, args[1]!], of));
    } finally {
      rmSync(here, { recursive: true, force: true });
    }
  }
  const id = (from ?? to)![1]!;
  const route = (verb: string) => { const its = routes[`sandboxes.${verb}`]!; return of === "volume" ? { ...its, path: its.path.replace("/v2/sandboxes/", "/v2/volumes/") } : its; };
  const call = (verb: string, a: Record<string, unknown>) => callRoute(t, route(verb), { id, ...a });
  /** What is at `path` there, a link followed to what it points to. */
  const look = async (path: string): Promise<[string, At]> => {
    for (let hop = 0; hop < 16; hop++) {
      const at = (await call("stat", { path })) as At;
      if (at.type !== "symlink" || !at.symlinkTarget) return [path, at];
      path = posix.isAbsolute(at.symlinkTarget) ? at.symlinkTarget : `${posix.dirname(path)}/${at.symlinkTarget}`;
    }
    throw new Error(`${args[0] ?? path}: its links lead nowhere.`);
  };
  if (to) {
    // What is piped to this is one file's bytes: its path says its name.
    if (args[0] === "-") {
      const path = to[2]!;
      if (/(^|\/)\.{0,2}$/.test(path) || (await look(path))[1].type === "directory") throw new Error(`${args[1]}: what is piped here has no name of its own: end the path with one.`);
      await call("write", { path, data: readFileSync(0) });
      return 0;
    }
    const [file, name] = [args[0]!, basename(resolve(args[0]!))];
    let path = lands(to[2]!, name);
    if (folder(file)) await call("uploadFolder", { path, data: tarOf(file) });
    else {
      const stat = statSync(file);
      // A pipe's length, or a kernel's own file's, is known once it is read.
      const [mode, data] = [(stat.mode & 0o777).toString(8), stat.isFile() && stat.size > 0 ? await openAsBlob(file) : readFileSync(file)];
      if ((await look(path))[1].type === "directory") path = posix.join(path, name);
      await call("write", { path, mode, data });
    }
    return 0;
  }
  const asked = from![2] || ".";
  const [path, at] = await look(asked);
  if (!at.exists) throw new Error(`${args[0]}: no such file or folder.`);
  if (args[1] === "-") {
    if (at.type === "directory") throw new Error(`${args[0]} is a folder: name a folder here for it to go to.`);
    for await (const part of chunks(() => callRoute(t, route("read"), { id, path }, undefined, true) as Promise<Live>)) if (!process.stdout.write(part)) await once(process.stdout, "drain");
    return 0;
  }
  const name = posix.basename(asked).replace(/^\.\.?$/, "");
  let here = lands(args[1]!, name);
  if (at.type === "directory") {
    // The sandbox packs it, and what runs there may be anyone's: unpacked over files of yours, a link left by one copy
    // would carry the next one's files out of the folder.
    if (existsSync(here) && !(folder(here) && readdirSync(here).length === 0)) throw new Error(`${here} is there already: a folder is copied to a new path, or into one by its name (${posix.join(here, "/")}).`);
    const data = (await call("downloadFolder", { path, gzip: true })) as Uint8Array;
    mkdirSync(here, { recursive: true });
    execFileSync("tar", ["-xzf", "-", "-C", here, "--no-same-owner", "--no-same-permissions"], { input: data });
    return 0;
  }
  if (folder(here)) here = posix.join(here, name);
  mkdirSync(dirname(here), { recursive: true });
  if (existsSync(here)) here = realpathSync(here);
  // Beside its name until it is whole, or into what is there when that is no file (`/dev/stdout`).
  const into = existsSync(here) && !statSync(here).isFile() ? here : `${here}.part-${process.pid}`;
  try {
    await writeFile(into, chunks(() => callRoute(t, route("read"), { id, path }, undefined, true) as Promise<Live>));
    if (into !== here) renameSync(into, here);
  } catch (e) {
    if (into !== here) rmSync(into, { force: true });
    throw e;
  }
  if (at.mode) chmodSync(here, Number.parseInt(at.mode, 8) & 0o777);
  return 0;
}
