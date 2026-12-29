#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const lookups = [join(process.cwd(), "package.json"), import.meta.url];
let manifest;
for (const from of lookups) {
  try {
    manifest = createRequire(from).resolve("typescript/package.json");
    break;
  } catch {}
}
if (!manifest) {
  console.error(`tsc5: cannot find typescript from ${process.cwd()} or ${import.meta.dirname}`);
  process.exit(2);
}
const { name, version } = JSON.parse(readFileSync(manifest, "utf8"));
if (name !== "typescript" || !String(version).startsWith("5.")) {
  console.error(`tsc5: typescript is ${name}@${version}, not TypeScript 5`);
  process.exit(2);
}
const ran = spawnSync(
  process.execPath,
  [join(dirname(manifest), "bin", "tsc"), ...process.argv.slice(2)],
  { stdio: "inherit" },
);
if (ran.error) {
  console.error(`tsc5: ${ran.error.message}`);
  process.exit(2);
}
process.exit(ran.status ?? 1);
