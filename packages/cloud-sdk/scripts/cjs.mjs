import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, posix } from "node:path";
import { Script } from "node:vm";

const ts = createRequire(join(process.cwd(), "package.json"))("typescript");
const [from = "dist", to = "dist/cjs"] = process.argv.slice(2);
const { exports } = JSON.parse(readFileSync("package.json", "utf8"));
const source = (at) => [".js", ".ts"].map((end) => join(from, at + end)).find(existsSync);
const imports = (text) => ts.preProcessFile(text, true, true).importedFiles.map((f) => f.fileName).filter((name) => name.startsWith("."));
const seen = new Set();
const reach = (at) => {
  if (seen.has(at)) return;
  seen.add(at);
  for (const file of [source(at), join(from, `${at}.d.ts`)].filter((f) => f && existsSync(f)))
    for (const name of imports(readFileSync(file, "utf8"))) reach(posix.join(posix.dirname(at), name.replace(/\.js$/, "")));
};
for (const one of Object.values(exports)) reach(one.default.replace(/^\.\/dist\/|\.js$/g, ""));

for (const at of seen) {
  const out = join(to, at), read = source(at), types = join(from, `${at}.d.ts`);
  mkdirSync(dirname(out), { recursive: true });
  if (existsSync(types)) cpSync(types, `${out}.d.ts`);
  if (!read) continue;
  const itself = `(typeof __filename === "string" ? new URL("${"../".repeat(at.split("/").length)}${at}.js", process.getBuiltinModule("node:url").pathToFileURL(__filename)).href : undefined)`;
  const refused = () => (file) => {
    const look = (node) => {
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) throw new Error(`${out}.js still calls import(), which Jest cannot run`);
      ts.forEachChild(node, look);
    };
    look(file);
    return file;
  };
  const text = ts.transpileModule(readFileSync(read, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }, transformers: { after: [refused] } }).outputText.replaceAll("import.meta.url", itself);
  new Script(`(function (exports, require, module, __filename, __dirname) {${text}\n})`, { filename: `${out}.js` });
  writeFileSync(`${out}.js`, text);
}
writeFileSync(join(to, "package.json"), '{ "type": "commonjs" }\n');
