import { copiesOf } from "./authors.js";
import { drawnOf, envOf, exampleOf, GUARDS, pairs, written } from "./needs.js";

/** The files of settings that a Compose file, `text`, hands its containers (`env_file`) and will not start without, each by its path beside it; none outside its folder. */
export function handedOf(text: string): string[] {
  const its = text.replace(/\r/g, "").replace(/^\s*#.*\n/gm, "").replace(/\$\{\w+:?-([^{}]*)\}/g, "$1");
  return [...new Set([...its.matchAll(/^([ \t]*)env_file:[ \t]*(.*)((?:\n(?:\1[ \t]+\S|\1-).*)*)/gm)].flatMap(([, , inline, block]) => (/^[^\s#]/.test(inline!) ? inline!.replace(/^\[|\]\s*(#.*)?$/g, "").split(/,(?![^{]*\})/) : block!.split(/^[ \t]*-[ \t]+/m)))
    .filter((one) => !/\brequired:\s*false\b/.test(one))
    .map((one) => (/\bpath:\s*([^\s,}]+)/.exec(one)?.[1] ?? one.replace(/\s#.*$/gm, "").trim()).replace(/^["']|["']$/g, "").replace(/^(\.\/)+/, ""))
    .filter((f) => /^[\w.@-][\w./@-]*$/.test(f) && !f.split("/").includes("..")))];
}

export type Dotenv = { file: string; text: string; from?: string; given: string[]; told?: string[]; values: Record<string, string>; of?: string };
/** A Compose project whose files of settings are made: `all` that is in its folder and `own`, those of them that are read here (no link that leads out of it); `pre` the path of its Compose file's folder; `more`,
 * files its program reads beside those; `insists`, the names its Compose file will not start without; `lacks`, values made for what a program said it lacks; `online`, whether it ever
 * answered; `held`, a file as an `up` before left it there; `plain`, the values that are not random of `pre`'s .env; `serves`, what its example says of its services
 * as its Compose file runs them ([`servedBy`]). */
export type Asks = {
  all: string[]; own: string[]; read: (file: string) => string; stack: string; pre: string; more: string[]; insists: string[]; lacks: Record<string, string>; online: boolean;
  held: (file: string) => Promise<string | undefined>; plain: (example: string, was: string) => Promise<Record<string, string>>; draw: () => string;
  serves?: (example: string, was: string) => Promise<{ text: string; held: string; of?: string }>;
};

/** What each file of settings is made of, as its project's own page says (`cp .env.example api/.env`), else the example of its name. */
export function sourcesOf(all: string[], own: string[], read: (file: string) => string): (file: string) => string | undefined {
  const copies = copiesOf(own, read);
  return function from(file, seen: string[] = []): string | undefined {
    const its = copies.get(file);
    return its && !seen.includes(its) && its !== file && (all.includes(its) ? own.includes(its) : from(its, [...seen, file])) ? its : own.find((f) => exampleOf(f) === file);
  } as (file: string) => string | undefined;
}

/** The one maker of the files of settings a Compose project reads and its folder lacks: `named`, else each that its containers are handed, its Compose file's own .env and `more`.
 * One made of .env, or of what .env is made of, is .env again; in any other a line its author filled stays as it is, and a value to be drawn is the one .env has for that name, else
 * one draw for all. Laravel's own key, which its example leaves empty and its first page is an error without, is drawn in its own shape. What stands on the machine stays: every value of a file made before, and in a copy of .env what guards a program that has been online, where the two were not the same. */
export async function dotenvsOf({ all, own, read, stack, pre, more, insists, lacks, online, held, plain, draw, serves }: Asks, named?: string[]): Promise<Dotenv[]> {
  const main = `${pre}.env`, tops = [...new Set([main, ".env"])], from = sourcesOf(all, own, read), handed = named ?? handedOf(stack).map((f) => pre + f);
  const laravel = own.some((f) => /(^|\/)artisan$/.test(f));
  const drawn = new Map<string, string>(), made = new Map<string, Promise<Dotenv | undefined>>(), was = new Map<string, Promise<string | undefined>>();
  const before = (file: string) => was.get(file) ?? was.set(file, held(file)).get(file)!;
  const chain = (file: string): string[] => { const its = all.includes(file) ? undefined : from(file); return its && its !== file ? [file, ...chain(its)] : [file]; };
  const textOf = async (file: string) => (all.includes(file) ? (own.includes(file) ? read(file) : "").replace(/\r/g, "") : (await make(file))?.text ?? "");
  const make = (file: string) => made.get(file) ?? made.set(file, makes(file)).get(file)!;
  const makes = async (file: string): Promise<Dotenv | undefined> => {
    const its = from(file), there = await before(file), hands = handed.includes(file), its_ = [...(file === main ? insists : []), ...(its && laravel && /^APP_KEY=[ \t]*$/m.test(read(its)) ? ["APP_KEY"] : [])];
    if (!its && !(hands ? there !== undefined || !online : its_.length)) return undefined;
    const filled = (text: string) => (hands ? `${text}${Object.entries({ ...Object.fromEntries(written(there ?? "")), ...lacks }).filter(([k]) => !new RegExp(`^(?:export\\s+)?${k}[ \\t]*=`, "m").test(text)).map(([k, v]) => `${k}=${v}\n`).join("")}` : text);
    const top = its && (tops.includes(its) || !all.includes(its) ? its : tops.find((e) => e !== file && !chain(e).includes(file) && from(e) === its && (file !== main || all.includes(e))));
    const beside = new Map<string, string>(), taken = new Set<string>();
    for (const e of tops) if (e !== file && !chain(e).includes(file) && (all.includes(e) || !tops.includes(file))) for (const [k, v] of written(await textOf(e))) if (pairs(`${k}=${v}`)[0]?.[1]) beside.set(k, v);
    const random = (k: string) => (beside.has(k) ? (taken.add(k), beside.get(k)!) : drawn.get(k) ?? drawn.set(k, k === "APP_KEY" && laravel ? `base64:${Buffer.from(draw(), "hex").toString("base64")}` : drawnOf(stack, k, draw())).get(k)!);
    const more_ = async (names: string[]) => (names.length ? envOf("", names, there ?? "", random, "", await plain("", there ?? "")).text.trim() : "");
    if (top) {
      const [now, then] = [there ?? "", (await before(top)) ?? ""].map((text) => new Map<string, string>(written(text))) as [Map<string, string>, Map<string, string>];
      const text = (await textOf(top)).replace(/^(?:export\s+)?([A-Z][A-Z0-9_]*)[ \t]*=.*$/gm, (line, k: string) => (online && GUARDS(k) && now.get(k) && now.get(k) !== then.get(k) ? `${k}=${now.get(k)}` : line));
      return { file, from: its, text: filled([text.replace(/\n$/, ""), await more_(its_.filter((k) => !new RegExp(`^(?:export\\s+)?${k}[ \\t]*=`, "m").test(text)))].filter(Boolean).map((part) => `${part}\n`).join("")), given: [], values: {} };
    }
    if (!its && !its_.length) return { file, text: there && !there.endsWith("\n") ? filled(`${there}\n`) : filled(there ?? ""), given: [], values: {} };
    const { text: example, held: stands, of } = its && serves && file === main ? await serves(read(its), there ?? "") : { text: its ? read(its) : "", held: there ?? "", of: undefined }, values = file === main ? await plain(example, there ?? "") : {};
    const { text, given, told } = envOf(example, its_, `${stands}${hands ? Object.entries(lacks).map(([k, v]) => `\n${k}=${v}`).join("") : ""}`, random, its ? stack : "", values);
    return { file, ...(its && { from: its }), text: filled(its ? text : text.trim() && `${text.trim()}\n`), given: given.filter((k) => !taken.has(k)), ...(told && { told }), values, ...(of && { of }) };
  };
  const all_ = [];
  for (const file of new Set(named ?? [...tops, ...more, ...handed])) if (!all.includes(file)) all_.push(await make(file));
  return all_.filter((s) => s !== undefined);
}
