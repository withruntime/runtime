/* The mirrors a project's files fetch its packages from, each beside the source it copies. Their author chose them for a connection far from the
   source; a machine here is far from the mirror (29 Dec: 76 of 974 strangers' projects name one, 6 to 200 times slower here than its source, and
   builds that took 10 s ended at no answer after 5 minutes). What a lock says of each package's bytes stays, so a package's manager checks them. */

const IN_CHINA = String.raw`mirrors?\.(?:aliyun\.com|tuna\.tsinghua\.edu\.cn|ustc\.edu\.cn|(?:cloud\.)?tencent\.com|163\.com|huaweicloud\.com|bfsu\.edu\.cn|sjtu\.edu\.cn|nju\.edu\.cn|zju\.edu\.cn)`;
/** Where an address ends: what follows it is its path, or no part of it. */
const END = String.raw`(?=[/"'\s|,;)}<]|$)`;
const at = (host: string) => new RegExp(String.raw`https?(\\?):\/\/(?:${host})${END}`, "g");
/** The packages' own addresses first, then the lists of them. */
const SOURCES: [is: RegExp, source: string][] = [
  [/https?:\/\/registry\.(?:npm\.taobao\.org|nlark\.com)\/((?:@[^/\s"']+\/)?[^/\s"'@]+)\/download\/(?:@[^/\s"']+\/)?([^/\s"'?]+\.tgz)(?:\?[^\s"']*)?/g, "https://registry.npmjs.org/$1/-/$2"],
  [/https?:\/\/cdn\.npmmirror\.com\/packages\/((?:@[^/\s"']+\/)?[^/\s"'@]+)\/[^/\s"']+\/([^/\s"'?]+\.tgz)/g, "https://registry.npmjs.org/$1/-/$2"],
  [at(String.raw`registry\.npmmirror\.com|registry\.npm\.taobao\.org|${IN_CHINA}\/npm|(?:mirrors|repo)\.huaweicloud\.com\/repository\/npm`), "https://registry.npmjs.org"],
  [at(String.raw`(?:pypi\.tuna\.tsinghua\.edu\.cn|pypi\.mirrors\.ustc\.edu\.cn|pypi\.douban(?:io)?\.com|${IN_CHINA}\/pypi(?:\/web)?|(?:mirrors|repo)\.huaweicloud\.com\/repository\/pypi)\/packages`), "https://files.pythonhosted.org/packages"],
  [at(String.raw`(?:pypi\.tuna\.tsinghua\.edu\.cn|pypi\.mirrors\.ustc\.edu\.cn|pypi\.douban(?:io)?\.com|${IN_CHINA}\/pypi(?:\/web)?|(?:mirrors|repo)\.huaweicloud\.com\/repository\/pypi)\/simple`), "https://pypi.org/simple"],
  [at(String.raw`goproxy\.(?:cn|io)|proxy\.golang\.com\.cn|mirrors\.aliyun\.com\/goproxy`), "https://proxy.golang.org"],
  [at(String.raw`maven\.aliyun\.com\/(?:repository\/(?:public|central|jcenter)|nexus\/content\/(?:groups\/public|repositories\/(?:central|jcenter)))|(?:mirrors|repo)\.huaweicloud\.com\/repository\/maven|mirrors\.(?:cloud\.)?tencent\.com\/nexus\/repository\/maven-public`), "https://repo1.maven.org/maven2"],
  [at(String.raw`maven\.aliyun\.com\/(?:repository\/google|nexus\/content\/repositories\/google)`), "https://dl.google.com/dl/android/maven2"],
  [at(String.raw`maven\.aliyun\.com\/(?:repository\/gradle-plugin|nexus\/content\/repositories\/gradle-plugin)`), "https://plugins.gradle.org/m2"],
  [at(String.raw`mirrors\.(?:cloud\.)?tencent\.com\/gradle|mirrors\.aliyun\.com\/(?:macports\/distfiles\/)?gradle|mirrors\.huaweicloud\.com\/gradle`), "https$1://services.gradle.org/distributions"],
  // Debian and Ubuntu sign what they serve, and Ubuntu serves it by http alone.
  [at(String.raw`${IN_CHINA}\/debian-security`), "http://deb.debian.org/debian-security"],
  [at(String.raw`${IN_CHINA}\/debian`), "http://deb.debian.org/debian"],
  [at(String.raw`${IN_CHINA}\/ubuntu-ports`), "http://ports.ubuntu.com/ubuntu-ports"],
  [at(String.raw`${IN_CHINA}\/ubuntu`), "http://archive.ubuntu.com/ubuntu"],
  [at(String.raw`${IN_CHINA}\/alpine`), "https://dl-cdn.alpinelinux.org/alpine"],
  // A step that writes the mirror over the source in a system's own list writes the source over itself.
  [new RegExp(String.raw`(\bs([|/@#,~]))((?:https?:(?:\\?\/){2})?(?:deb|security|archive|ports|dl-cdn)\\?\.(?:debian|ubuntu|alpinelinux)\\?\.(?:org|com))([^\n]{0,12}?)\2(?:https?:(?:\\?\/){2})?${IN_CHINA}(?=[^\n]{0,12}?\2)`, "g"), "$1$3$4$2$3"],
  [new RegExp(String.raw`(\b(?:APK|ALPINE)\w*=["']?)(?:https?:\/\/)?${IN_CHINA}(?=["'\s]|$)`, "gm"), "$1dl-cdn.alpinelinux.org"],
  // Images, by the names their own registries have.
  [/(?<![\w./-])(?:docker\.m\.daocloud\.io|docker\.1ms\.run|docker\.1panel\.live|docker\.xuanyuan\.me|hub\.rat\.dev)\/(?=[\w-])/g, "docker.io/"],
  [/(?<![\w./-])swr\.cn-north-4\.myhuaweicloud\.com\/ddn-k8s\/(?=(?:docker|gcr|ghcr|quay|registry\.k8s)\.io\/)/g, ""],
  [/(?<![\w./-])(gcr|ghcr|quay)\.m\.daocloud\.io\/(?=[\w-])/g, "$1.io/"],
  [/(?<![\w./-])mcr\.m\.daocloud\.io\/(?=[\w-])/g, "mcr.microsoft.com/"],
];
/** The name alone of a mirror, which a step of the same file puts in its system's list in place of the source it names there. */
const NAMED = new RegExp(String.raw`(\bAPT\w*=["']?(?:https?:\/\/)?)${IN_CHINA}(?=["'\s]|$)`, "gm");
/** The files that say where packages come from. */
const SAYS = /(^|\/)([\w.-]*dockerfile[\w.-]*|containerfile|[\w.-]*compose[\w.-]*\.ya?ml|package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lock|\.npmrc|\.yarnrc(\.yml)?|bunfig\.toml|uv\.(lock|toml)|pyproject\.toml|[\w.-]*requirements[\w.-]*\.txt|pip\.conf|pom\.xml|settings\.xml|[\w.-]+\.gradle(\.kts)?|gradle-wrapper\.properties)$/i;
export const holdsSources = (file: string) => SAYS.test(file);
const MIRROR = new RegExp(String.raw`(?:${IN_CHINA}|registry\.npmmirror\.com|cdn\.npmmirror\.com|registry\.npm\.taobao\.org|registry\.nlark\.com|pypi\.tuna\.tsinghua\.edu\.cn|pypi\.mirrors\.ustc\.edu\.cn|pypi\.douban(?:io)?\.com|repo\.huaweicloud\.com|goproxy\.(?:cn|io)|proxy\.golang\.com\.cn|maven\.aliyun\.com|(?:docker|gcr|ghcr|quay|mcr)\.m\.daocloud\.io|docker\.(?:1ms\.run|1panel\.live|xuanyuan\.me)|hub\.rat\.dev|swr\.cn-north-4\.myhuaweicloud\.com\/ddn-k8s)`, "g");
/** A login of a repository, which goes to the address it was given for and to no other. */
const LOGIN = /:_(auth|password|authToken)\b|npmAuth|<password>|\bcredentials\s*[({]/;

/** `text`, a file `file` of a project, fetching from the sources themselves, and the mirrors it named for them; undefined where it names none. */
export function nearer(file: string, text: string, has: (file: string) => boolean): { text: string; mirrors: string[] } | undefined {
  if (!holdsSources(file)) return undefined;
  const named = new Set(text.replace(/^\s*#.*$/gm, "").match(MIRROR));
  // Poetry's lock and PDM's are of their project's own list of sources: with another they install nothing.
  if (!named.size || LOGIN.test(text) || (file.endsWith("pyproject.toml") && ["poetry.lock", "pdm.lock"].some((l) => has(file.replace(/pyproject\.toml$/, l))))) return undefined;
  const system = /\b(deb\.debian\.org|archive\.ubuntu\.com)\b/.exec(text)?.[1];
  const its = SOURCES.reduce((t, [is, source]) => t.replace(is, source), system ? text.replace(NAMED, `$1${system}`) : text), left = new Set(its.replace(/^\s*#.*$/gm, "").match(MIRROR));
  if (its === text) return undefined;
  const gone = [...named].filter((m) => !left.has(m));
  return { text: its, mirrors: gone.length ? gone : [...named] };
}
