import { chmodSync, existsSync, mkdirSync, openAsBlob, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync } from "node:fs";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { basename, dirname, join, posix, resolve } from "node:path";
import { type Live, type Route, type Transport, callRoute, chunks, framed, ofPipe, tarOf, untarred } from "../generated/runtime.js";

/** Whether `path` is a folder on this computer. */
export const folder = (path: string) => statSync(path, { throwIfNoEntry: false })?.isDirectory() === true;

/** Where a thing named `name` lands when copied to `to`: in it by its name when `to` is empty, ends in `/`, or is `.` or
 * `..`; else at `to` itself. */
const lands = (to: string, name: string) => (/(^|\/)\.{0,2}$/.test(to) ? posix.join(to, name) : to);

/** `bytes` written at `here` as they come: beside its name until it is whole, or into what is there when that is no file (`/dev/stdout`). */
export async function saved(here: string, bytes: AsyncIterable<Uint8Array>): Promise<void> {
  const into = existsSync(here) && !statSync(here).isFile() ? here : `${here}.part-${process.pid}`;
  try {
    await writeFile(into, bytes);
    if (into !== here) renameSync(into, here);
  } catch (e) {
    if (into !== here) rmSync(into, { force: true });
    throw e;
  }
}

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
  const id = (from ?? to)![1]!;
  const route = (verb: string) => { const its = routes[`sandboxes.${verb}`]!; return of === "volume" ? { ...its, path: its.path.replace("/v2/sandboxes/", "/v2/volumes/") } : its; };
  const call = (verb: string, a: Record<string, unknown>) => callRoute(t, route(verb), { id, ...a });
  const read = (verb: string, a: Record<string, unknown>) => chunks(() => callRoute(t, route(verb), { id, ...a }, undefined, true) as Promise<Live>);
  /** What is at `path` there, a link followed to what it points to. */
  const look = async (path: string, its = id): Promise<[string, At]> => {
    for (let hop = 0; hop < 16; hop++) {
      const at = (await call("stat", { id: its, path })) as At;
      if (at.type !== "symlink" || !at.symlinkTarget) return [path, at];
      path = posix.isAbsolute(at.symlinkTarget) ? at.symlinkTarget : `${posix.dirname(path)}/${at.symlinkTarget}`;
    }
    throw new Error(`${args[0] ?? path}: its links lead nowhere.`);
  };
  if (to && !from) {
    // What is piped to this is one file's bytes: its path says its name.
    if (args[0] === "-") {
      const path = to[2]!;
      if (/(^|\/)\.{0,2}$/.test(path) || (await look(path))[1].type === "directory") throw new Error(`${args[1]}: what is piped here has no name of its own: end the path with one.`);
      await call("write", { path, data: await ofPipe(process.stdin) });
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
  const name = posix.basename(asked).replace(/^\.\.?$/, "");
  if (to) {
    const [id, into] = [to[1]!, lands(to[2]!, name || "all")];
    if (at.type === "directory") await call("uploadFolder", { id, path: into, data: () => framed(read("downloadFolder", { path, gzip: true })) });
    else {
      const there = (await look(into, id))[1].type === "directory" ? posix.join(into, name) : into;
      await call("write", { id, path: there, ...(at.mode && { mode: (Number.parseInt(at.mode, 8) & 0o777).toString(8) }), data: () => framed(read("read", { path })) });
    }
    return 0;
  }
  if (args[1] === "-") {
    if (at.type === "directory") throw new Error(`${args[0]} is a folder: name a folder here for it to go to.`);
    for await (const part of read("read", { path })) if (!process.stdout.write(part)) await once(process.stdout, "drain");
    return 0;
  }
  let here = lands(args[1]!, name);
  if (at.type === "directory") {
    // The sandbox packs it, and what runs there may be anyone's: unpacked over files of yours, a link left by one copy
    // would carry the next one's files out of the folder.
    if (existsSync(here) && !(folder(here) && readdirSync(here).length === 0)) throw new Error(`${here} is there already: a folder is copied to a new path, or into one by its name (${posix.join(here, "/")}).`);
    await untarred(read("downloadFolder", { path, gzip: true }), here);
    return 0;
  }
  if (folder(here)) here = posix.join(here, name);
  mkdirSync(dirname(here), { recursive: true });
  if (existsSync(here)) here = realpathSync(here);
  await saved(here, read("read", { path }));
  if (at.mode) chmodSync(here, Number.parseInt(at.mode, 8) & 0o777);
  return 0;
}
