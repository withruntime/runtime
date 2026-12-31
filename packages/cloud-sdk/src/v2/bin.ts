#!/usr/bin/env node

process.stdout.on("error", (e: NodeJS.ErrnoException) => {
  if (e.code !== "EPIPE") throw e;
  process.exit(process.exitCode ?? 0);
});
const argv = process.argv.slice(2);
process.title = "runtime";
if (Number(process.versions.node.split(".")[0]) < 20) {
  console.error(`runtime needs Node.js 22.12 or later, and this is ${process.version}. Run it with Node.js 22, with nothing to install:\n\n  npx -y -p node@22 -p withruntime runtime ${argv[0] ?? ""}${argv.length > 1 ? " ..." : ""}`.trimEnd());
  process.exitCode = 1;
} else {
  void import("./cli.js").then(({ main }) => main(argv)).then((code) => {
    process.exitCode = code;
  });
}
