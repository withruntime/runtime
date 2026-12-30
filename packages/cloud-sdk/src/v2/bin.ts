#!/usr/bin/env node
/* The `runtime` and `withruntime` commands. This file only runs the CLI: npx starts it by a link named for the
   command (node_modules/.bin/withruntime), so cli.ts never guesses from its own name whether it was started
   (1.0.0's guard matched /runtime and /cli.js, and `npx withruntime ...` did nothing at all). */

// exitCode, never exit(): a pipe's stdout on macOS is written after the call returns, and exit() cut --help at 64 KiB.
// A reader that closed its end (`runtime ... | head`) has all it wanted.
process.stdout.on("error", (e: NodeJS.ErrnoException) => {
  if (e.code !== "EPIPE") throw e;
  process.exit(process.exitCode ?? 0);
});
const argv = process.argv.slice(2);
// What `ps` shows of this process while it runs: its name, never a secret or a variable's value it was given.
process.title = "runtime";
if (Number(process.versions.node.split(".")[0]) < 20) {
  console.error(`runtime needs Node.js 22.12 or later, and this is ${process.version}. Run it on one, with nothing to install:\n\n  npx -y -p node@22 -p withruntime runtime ${argv[0] ?? ""}${argv.length > 1 ? " ..." : ""}`.trimEnd());
  process.exitCode = 1;
} else {
  void import("./cli.js").then(({ main }) => main(argv)).then((code) => {
    process.exitCode = code;
  });
}
