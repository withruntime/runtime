export type Target = "npm" | "mcp" | "pypi" | "maven" | "rubygems" | "go" | "langchain" | "pydantic-ai" | "google-adk" | "smolagents";
export const TARGETS: readonly Target[] = ["npm", "mcp", "pypi", "maven", "rubygems", "go", "langchain", "pydantic-ai", "google-adk", "smolagents"];

export const MAVEN = "https://withruntime.com/maven";

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export type Registry = {
  pkg: "js" | "python" | "ruby" | "go" | "java" | "langchain" | "pydantic-ai" | "google-adk" | "smolagents";
  label: string;
  read(fetcher: Fetch): Promise<string[] | { unread: string }>;
  taken?(fetcher: Fetch): Promise<string[] | { unread: string }>;
};

export const READ_TRIES = 3;
export const READ_TIMEOUT = 30_000;
export const reading = { pause: (ms: number) => new Promise<void>((r) => setTimeout(r, ms)) };

async function get(
  fetcher: Fetch,
  url: string,
  as: "json" | "text",
): Promise<{ missing: true } | { unread: string } | { body: any }> {
  for (let attempt = 1; ; attempt++) {
    const last = attempt >= READ_TRIES;
    try {
      const response = await fetcher(url, {
        signal: AbortSignal.timeout(READ_TIMEOUT),
        headers: { accept: as === "json" ? "application/json" : "text/plain, application/xml" },
      });
      if (response.status === 404 || response.status === 410) return { missing: true as const };
      if ((response.status >= 500 || response.status === 429) && !last) {
        await reading.pause(1000 * attempt);
        continue;
      }
      if (!response.ok) return { unread: `${url} answered ${response.status}` };
      return { body: as === "json" ? ((await response.json()) as any) : await response.text() };
    } catch (error) {
      if (last) throw error;
      await reading.pause(1000 * attempt);
    }
  }
}

function reader(url: string, as: "json" | "text", parse: (body: any) => unknown) {
  return async (fetcher: Fetch): Promise<string[] | { unread: string }> => {
    try {
      const r = await get(fetcher, url, as);
      if ("missing" in r) return [];
      if ("unread" in r) return { unread: r.unread };
      const list = parse(r.body);
      if (!Array.isArray(list) || list.some((v) => typeof v !== "string"))
        return { unread: `${url} answered something else` };
      return list as string[];
    } catch (error) {
      return { unread: `${url}: ${(error as Error).message}` };
    }
  };
}

const goVersions = reader("https://github.com/withruntime/go.git/info/refs?service=git-upload-pack", "text", (b) =>
  [...String(b).matchAll(/refs\/tags\/v(\d+\.\d+\.\d+)$/gm)].map((m) => m[1]),
);

const javaTags = reader("https://github.com/withruntime/runtime.git/info/refs?service=git-upload-pack", "text", (b) =>
  [...String(b).matchAll(/refs\/tags\/java-v(\d+\.\d+\.\d+)$/gm)].map((m) => m[1]),
);

const MCP_NAME = "com.withruntime/runtime";

async function mcpVersions(fetcher: Fetch): Promise<string[] | { unread: string }> {
  const versions: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 10; page++) {
    const url = `https://registry.modelcontextprotocol.io/v0/servers?search=${encodeURIComponent(MCP_NAME)}&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    try {
      const r = await get(fetcher, url, "json");
      if ("missing" in r) return versions;
      if ("unread" in r) return { unread: r.unread };
      const servers = r.body?.servers;
      if (!Array.isArray(servers)) return { unread: `${url} answered something else` };
      for (const s of servers) {
        const server = s?.server ?? s;
        const status = s?._meta?.["io.modelcontextprotocol.registry/official"]?.status;
        if (server?.name === MCP_NAME && typeof server.version === "string" && status !== "deprecated" && status !== "deleted")
          versions.push(server.version);
      }
      cursor = r.body?.metadata?.nextCursor || r.body?.metadata?.next_cursor || undefined;
      if (!cursor) return versions;
    } catch (error) {
      return { unread: `${url}: ${(error as Error).message}` };
    }
  }
  return { unread: "the MCP registry listed more than 10 pages" };
}

function pypi(pkg: Registry["pkg"], project: string): Registry {
  return {
    pkg,
    label: `PyPI ${project}`,
    read: reader(`https://pypi.org/pypi/${project}/json`, "json", (b) =>
      Object.entries(b?.releases ?? {})
        .filter(([, files]) => !Array.isArray(files) || files.length === 0 || files.some((f: any) => !f?.yanked))
        .map(([v]) => v),
    ),
    taken: reader(`https://pypi.org/pypi/${project}/json`, "json", (b) => Object.keys(b?.releases ?? {})),
  };
}

export const REGISTRIES: Record<Target, Registry> = {
  npm: {
    pkg: "js",
    label: "npm withruntime",
    read: reader("https://registry.npmjs.org/withruntime", "json", (b) =>
      Object.entries(b?.versions ?? {})
        .filter(([, m]) => !(m as any)?.deprecated)
        .map(([v]) => v),
    ),
    taken: reader("https://registry.npmjs.org/withruntime", "json", (b) => [
      ...new Set([...Object.keys(b?.versions ?? {}), ...Object.keys(b?.time ?? {}).filter((k) => k !== "created" && k !== "modified")]),
    ]),
  },
  mcp: { pkg: "js", label: "the MCP registry (com.withruntime/runtime)", read: mcpVersions },
  pypi: pypi("python", "withruntime"),
  maven: {
    pkg: "java",
    label: "Java com.withruntime:withruntime",
    read: reader(
      `${MAVEN}/com/withruntime/withruntime/maven-metadata.xml`,
      "text",
      (b) => [...String(b).matchAll(/<version>([^<]+)<\/version>/g)].map((m) => m[1]),
    ),
    taken: javaTags,
  },
  rubygems: {
    pkg: "ruby",
    label: "RubyGems withruntime",
    read: reader("https://rubygems.org/api/v1/versions/withruntime.json", "json", (b) =>
      Array.isArray(b) ? b.map((v) => v?.number) : undefined,
    ),
  },
  go: {
    pkg: "go",
    label: "Go withruntime.com/go",
    read: goVersions,
  },
  langchain: pypi("langchain", "langchain-withruntime"),
  "pydantic-ai": pypi("pydantic-ai", "pydantic-ai-withruntime"),
  "google-adk": pypi("google-adk", "google-adk-withruntime"),
  smolagents: pypi("smolagents", "smolagents-withruntime"),
};

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function compare(a: string, b: string): number {
  const parse = (v: string) => {
    const [core = "", pre] = v.replace(/^v/, "").split(/-(.*)/s);
    return { nums: core.split(".").map((n) => Number(n) || 0), pre };
  };
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) {
    const d = (x.nums[i] ?? 0) - (y.nums[i] ?? 0);
    if (d) return Math.sign(d);
  }
  if (x.pre === y.pre) return 0;
  if (x.pre === undefined) return 1;
  if (y.pre === undefined) return -1;
  return x.pre < y.pre ? -1 : 1;
}

export type Decision = { do: "publish" } | { do: "skip" } | { refused: string };

export function decide(
  version: string,
  published: readonly string[],
  label = "the registry",
): Decision {
  if (!SEMVER.test(version)) return { refused: `${version} is not X.Y.Z` };
  if (published.includes(version)) return { do: "skip" };
  const newest = [...published].sort(compare).at(-1);
  if (newest !== undefined && compare(version, newest) <= 0)
    return {
      refused: `${version} is not newer than ${newest}, the newest ${label} has: bump the version past it`,
    };
  return { do: "publish" };
}
