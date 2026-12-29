/* A project's own setup as its author's Windows wrote it, read and sent as every other machine takes it. PowerShell writes a list (`pip freeze > requirements.txt`)
   in UTF-16, where no other tool finds a name in it, and the list holds packages made for Windows alone, which end the install of all of them anywhere else
   (29 Dec: 16 and 3 of 317 strangers' Python projects). The owner's folder stays as it is. */
import { holdsSettings } from "./keys.js";

/** Whether `bytes` say of themselves that they are UTF-16: its two bytes at their start, in the order they are written. */
const wide = (bytes: Buffer) => bytes.length % 2 === 0 && bytes.length > 1 && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff));
/** The text of a file's `bytes`, whichever way they say it is written. */
export const textOf = (bytes: Buffer) => (!wide(bytes) ? bytes.toString("utf8") : bytes[0] === 0xff ? bytes.toString("utf16le") : Buffer.from(bytes).swap16().toString("utf16le")).replace(/^\ufeff/, "");

const LIST = /(^|\/)([\w.-]*(requirements|constraints)[\w.-]*\.(txt|in)|requirements\/[\w.-]+\.txt)$/i;
/** The files its own tools read by their name, each of which takes UTF-8 alone. */
const SETUP = /(^|\/)(Procfile|[\w.-]*Dockerfile[\w.-]*|\.dockerignore|package\.json|pyproject\.toml|Pipfile|\.python-version|runtime\.txt|(docker-)?compose[\w.-]*\.ya?ml)$/i;
/** A line of a list that names a package made for Windows alone, with no word of where it is wanted; what follows it, a note or a line's going on, apart. */
const WINDOWS = /^([ \t]*(pywin32|pypiwin32|pywinpty|wmi|winshell|win10toast|windows-curses|winrt(?:-[\w.-]+)?|pyaudiowpatch)[ \t]*(?:\[[^\]\n]*\])?[ \t]*(?:[=<>~!][^;#\\\r\n]*?)?)([ \t]*(?:\\|[ \t]#.*|--hash.*)?\r?)$/gim;

export const isSetup = (file: string) => LIST.test(file) || SETUP.test(file) || holdsSettings(file);

/** `file`, one of a project's setup, as it is sent where that is not as it stands: `wide`, whether it was UTF-16, and `left`, its packages for Windows alone, which
 * are asked for there alone from now on. */
export function asSent(file: string, bytes: Buffer): { data: Buffer; wide: boolean; left: string[] } | undefined {
  const left: string[] = [], was = wide(bytes), text = was || LIST.test(file) ? textOf(bytes) : "";
  const to = LIST.test(file) ? text.replace(WINDOWS, (_, its: string, name: string, after: string) => (left.push(name), `${its} ; sys_platform == "win32"${after}`)) : text;
  return was || left.length ? { data: Buffer.from(to), wide: was, left } : undefined;
}
