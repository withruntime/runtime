#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const PINNED = "7.0.2";
const manifest = createRequire(import.meta.url).resolve("typescript7/package.json");
const { name, version } = JSON.parse(readFileSync(manifest, "utf8"));
if (name !== "typescript" || version !== PINNED) {
  console.error(`tsgo: typescript7 is ${name}@${version}, not typescript@${PINNED}`);
  process.exit(2);
}
const ran = spawnSync(
  process.execPath,
  [join(dirname(manifest), "bin", "tsc"), ...process.argv.slice(2)],
  {
    stdio: "inherit",
  },
);
if (ran.error) {
  console.error(`tsgo: ${ran.error.message}`);
  process.exit(2);
}
process.exit(ran.status ?? 1);
