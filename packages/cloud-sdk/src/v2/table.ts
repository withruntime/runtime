/* The CLI's commands, read from the API's description shipped in the package (`commands.json`: the spec it was built from,
   each call once): no command reads the network for it. GET /v2/openapi.json, which the API serves whole (4,638,381 bytes,
   no ETag), would be a second connection and 0.84-1.0 s from Denver before each command's own call. */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Route } from "../generated/runtime.js";
import { type Json, arr, num, obj, str, strs } from "./json.js";

/** One flag: a field of a verb's query or body, or a shortcut's argument. */
export interface Flag {
  flag: string;
  field: string;
  type: string;
  list: boolean;
  /** A command (text run by bash -lc, or a list run without a shell): what follows `--` on the command line. */
  command?: boolean;
  /** A secret (writeOnly): read from standard input or --from-file, or given on the line, which shell history may keep. */
  secret?: boolean;
  /** The values it takes, when its schema lists them. */
  choices?: string[];
  /** An object's fields, by name, each one it can do without ending in `?`. */
  fields?: string[];
  /** An object whose one field, sent as text in its place, is enough (`--run 'npm start'`). */
  text?: boolean;
  /** Bytes, given in base64. */
  bytes?: boolean;
  required: boolean;
  doc: string;
}

/** `runtime <product> <verb>`, or a shortcut's `runtime <name>`. */
export interface Command {
  /** `sandboxes.create`, or the shortcut's name. */
  name: string;
  product: string;
  verb: string;
  doc: string;
  /** Its positional arguments: its path's parts, in order. */
  args: string[];
  flags: Flag[];
  /** The one field it takes bare, after its path's: the spec's `Verb::bare`, and a create's name where that is none. */
  bare?: string;
  /** Its body is the bytes on standard input. */
  stdin: boolean;
  /** It deletes what it names. */
  deletes?: boolean;
  shortcut?: Shortcut;
  /** The route it is called at in place of its own: a domain added at its service's (`service domain add ID HOST`). */
  at?: Partial<Route>;
  /** A machine's call of files that is made of a volume's, whatever it is mounted in. */
  volume?: true;
}

export interface Step {
  verb: string;
  args: Record<string, { arg: string } | { step: number; field: string }>;
  always: boolean;
}

export interface Shortcut {
  name: string;
  description: string;
  steps: Step[];
  answer: number;
}

/** `getNetwork` as `get-network`. */
export function kebab(name: string): string {
  let said = kebabs.get(name);
  if (said === undefined) kebabs.set(name, (said = name.replace(/MiB/g, "Mib").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()));
  return said;
}
const kebabs = new Map<string, string>();

/** A schema, followed through its `$ref` within `doc`. */
function resolve(doc: Json, v: unknown): Json {
  const s = obj(v);
  const ref = str(s["$ref"]);
  return ref === undefined
    ? s
    : ref
        .replace(/^#\//, "")
        .split("/")
        .reduce((o, k) => obj(o[k]), doc);
}

function flagsOf(doc: Json, props: Json, required: string[], skip: string[]): Flag[] {
  return Object.entries(props)
    .filter(([name]) => !skip.includes(name))
    .map(([name, v]) => {
      // An object given as text too (the spec's `Field::text`) is the object, and its flag takes either.
      // So is a list of objects each given as text too (`Field::pairs`), and its flag takes each one's text: the rest of it may
      // be a secret, which no command line holds.
      const either = arr(obj(v)["oneOf"]).map(obj).find((o) => o["$ref"] || obj(o["items"])["oneOf"]);
      const s = either ?? obj(v);
      const item = obj(s["items"]);
      const one = s["type"] === "array" ? obj(arr(item["oneOf"])[0] ?? item) : s;
      const shape = one["$ref"] ? resolve(doc, one) : undefined;
      return {
        flag: kebab(name),
        field: name,
        // Its one value's type, a list's item's: each flag's value is typed by it (cli.ts `value`).
        type: one["additionalProperties"]
          ? "map"
          : one["$ref"]
            ? "object"
            : (str(one["type"]) ?? (Object.keys(one).some((k) => k !== "description") ? "string" : "json")),
        // A command's schema is text or a list (oneOf): given as its program and arguments, after `--`.
        list: s["type"] === "array" || Array.isArray(s["oneOf"]),
        command: Array.isArray(s["oneOf"]),
        secret: s["writeOnly"] === true,
        text: either?.["$ref"] !== undefined,
        bytes: s["contentEncoding"] === "base64",
        ...(Array.isArray(one["enum"])
          ? { choices: arr(one["enum"]).map((c) => String(c as string | number | boolean)) }
          : {}),
        ...(shape ? { fields: Object.keys(obj(shape["properties"])).map((k) => (strs(shape["required"]).includes(k) ? k : `${k}?`)) } : {}),
        required: required.includes(name),
        doc: str(s["description"]) ?? str(shape?.["description"]) ?? "",
      };
    });
}

const named = (p: Json) => str(p["name"]) ?? "";

function queried(doc: Json, params: Json[]): Flag[] {
  const query = params.filter((p) => p["in"] === "query");
  const props = Object.fromEntries(query.map((p) => [named(p), { ...obj(p["schema"]), description: p["description"] }]));
  return flagsOf(doc, props, query.filter((p) => p["required"] === true).map(named), []);
}

/** Every command a document names: each operation, then each shortcut. */
export function commandsOf(doc: Json): Command[] {
  const out: Command[] = [];
  for (const methods of Object.values(obj(doc["paths"]))) {
    for (const [method, v] of Object.entries(obj(methods))) {
      const op = obj(v);
      const id = str(op["operationId"]);
      if (id === undefined || !id.includes(".")) continue;
      const [product = "", verb = ""] = id.split(".");
      const params = arr(op["parameters"]).map(obj);
      const content = obj(obj(op["requestBody"])["content"]);
      const body = () => resolve(doc, obj(content["application/json"])["schema"]);
      let flags: Flag[] | undefined;
      out.push({
        name: id,
        product,
        verb: kebab(verb),
        doc: str(op["summary"]) ?? "",
        args: params.filter((p) => p["in"] === "path").map(named),
        get flags() {
          return (flags ??= [...queried(doc, params), ...flagsOf(doc, obj(body()["properties"]), strs(body()["required"]), [])]);
        },
        bare: str(op["x-bare"]) ?? (verb === "create" && "name" in obj(body()["properties"]) ? "name" : undefined),
        deletes: method === "delete",
        stdin: "application/octet-stream" in content,
      });
    }
  }
  for (const v of arr(doc["x-shortcuts"])) {
    const s = shortcutOf(obj(v));
    if (!s) continue;
    const input = obj(obj(v)["inputSchema"]);
    out.push({
      name: s.name,
      product: s.name,
      verb: "",
      doc: s.description,
      args: [],
      flags: flagsOf(doc, obj(input["properties"]), strs(input["required"]), []),
      bare: str(obj(v)["bare"]),
      stdin: false,
      shortcut: s,
    });
  }
  return out;
}

/** Every product a document names, and what it is, in the API's words. */
export function productsOf(doc: Json): [string, string][] {
  return arr(doc["tags"]).map(obj).map((t) => [str(t["name"]) ?? "", str(t["description"]) ?? ""]);
}

/** A shortcut as the document names it, or undefined when it is not one. */
function shortcutOf(s: Json): Shortcut | undefined {
  const name = str(s["name"]);
  const answer = num(s["answer"]);
  if (name === undefined || answer === undefined) return undefined;
  const steps: Step[] = [];
  for (const t of arr(s["steps"]).map(obj)) {
    const verb = str(t["verb"]);
    if (verb === undefined) return undefined;
    const args: Step["args"] = {};
    for (const [k, a] of Object.entries(obj(t["args"]))) {
      const from = obj(a);
      const arg = str(from["arg"]);
      const step = num(from["step"]);
      const field = str(from["field"]);
      if (arg !== undefined) args[k] = { arg };
      else if (step !== undefined && field !== undefined) args[k] = { step, field };
      else return undefined;
    }
    steps.push({ verb, args, always: t["always"] === true });
  }
  return { name, description: str(s["description"]) ?? "", steps, answer };
}

/** `doc` with each call it says once for the products you run (`/v2/{product}/...`) as each of theirs that has it. */
export function whole(doc: Json): Json {
  const paths: Json = {};
  for (const [path, methods] of Object.entries(obj(doc["paths"]))) {
    if (!path.startsWith("/v2/{product}")) {
      paths[path] = { ...obj(paths[path]), ...obj(methods) };
      continue;
    }
    for (const [method, op] of Object.entries(obj(methods)).map(([m, v]) => [m, obj(v)] as const)) {
      const which = arr(op["parameters"]).map(obj).find((x) => x["name"] === "product");
      const have = arr(obj(which?.["schema"])["enum"]);
      for (const p of arr(doc["x-products"]).map(obj).filter((x) => have.includes(x["path"]))) {
        const its = path.replace("{product}", str(p["path"]) ?? "");
        paths[its] = { ...obj(paths[its]), [method]: {
          ...op,
          operationId: str(op["operationId"])?.replace(/^product\./, `${str(p["name"])}.`),
          summary: str(op["summary"])?.replaceAll("a `product`", str(p["a"]) ?? ""),
          parameters: arr(op["parameters"]).filter((x) => obj(x)["name"] !== "product"),
        } };
      }
    }
  }
  return { ...doc, paths };
}

/** The API's description shipped in the package: beside this file once built, at the package's root from source. */
export function document(): Json {
  const here = dirname(fileURLToPath(import.meta.url));
  for (const p of [
    join(here, "commands.json"),
    join(here, "../../commands.json"),
  ]) {
    try {
      return whole(obj(JSON.parse(readFileSync(p, "utf8"))));
    } catch {
      // the next place
    }
  }
  return {};
}
