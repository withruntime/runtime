/* PyTorch, as a machine with no graphics card runs it. The build that PyPI hands to Linux brings 4.7 GB of such a card's libraries, which nothing
   here can use (29 Dec, `sentence-transformers` by pip on live: 16.4 s and 6.1 GB so, 5.3 s and 1.5 GB by PyTorch's own build for CPUs; of 287
   strangers' Python projects 36 bring it, and 7 of those ask for that build themselves). pip asks an index it is given of every package, which
   costs a plain install half its time again: so it is given to a project that brings PyTorch, and to no other. */

type Read = (file: string) => string;
/** PyTorch, and the well-known packages that bring it. */
const BRINGS = "torch|torchvision|torchaudio|sentence[-_]transformers|ultralytics|openai-whisper|whisperx|easyocr|docling|accelerate|timm|(?:pytorch-)?lightning|unstructured-inference|marker-pdf|stable-baselines3|silero-vad|peft|open[-_]clip[-_]torch|speechbrain|kokoro|demucs|flair|bertopic|spacy-transformers|langchain-huggingface|llama-index-embeddings-huggingface|flagembedding|pyannote\\.audio|torchmetrics|rfdetr|kornia|segment-anything";
/** Where a project says what it installs, and from where. */
const LISTS = /(^|\/)([\w.-]*requirements[\w.-]*\.(txt|in)|requirements\/[\w.-]+\.txt|pyproject\.toml|setup\.(py|cfg)|uv\.toml|pip\.conf|[\w.-]*dockerfile[\w.-]*|containerfile|[\w.-]*compose[\w.-]*\.ya?ml|\.env[\w.-]*)$/i;
const NAMES = new RegExp(`(^|["'\\s])(${BRINGS})(?=\\[|["'\\s,;=<>~!@]|$)`, "im");
/** A step by pip that installs more than a manager of packages: `uv sync` and Poetry follow their lock alone. */
const installs = (line: string) => /\bpip[\d.]*\b.*\binstall\b/.test(line.replace(/\binstall((\s+-\S+)*\s+["']?(uv|poetry|pdm|pipenv|pip|setuptools|wheel)\b[^\s;&]*)+\s*(?=$|&&|;|\\)/g, ""));
/** Its owner has said which build it is, or has an index of their own beside PyPI, which this would take the place of. */
const SAID = /download(-r2)?\.pytorch\.org|\+(cu\d|cpu|rocm|xpu)|extra[-_]index|\bUV_(TORCH_BACKEND|INDEX)\b|tool\.uv\.index|find[-_]links/i;
/** What is built against a card's libraries, and is not there without them. */
const CARD = /(^|["'\s])(vllm|flash[-_]attn|xformers|deepspeed|auto[-_]gptq|onnxruntime[-_]gpu|cupy[\w-]*|triton|nvidia-[\w-]+)(?=\[|["'\s,;=<>~!@]|$)/im;
/** Code that takes a card as there and never asks: with the build for CPUs it ends by another error than the one it may wait for. */
const TAKES = /\.cuda\(|\.to\(\s*["']cuda|device\s*=\s*["']cuda/, ASKS = /cuda\.is_available|is_available\(\)/;

/** Whether the project of `files` brings PyTorch and leaves open which build of it. */
export function leavesOpen(files: string[], read: Read): boolean {
  const lists = files.filter((f) => LISTS.test(f)).map((f) => read(f).replace(/^\s*#.*$/gm, ""));
  if (!lists.some((t) => NAMES.test(t)) || lists.some((t) => SAID.test(t) || CARD.test(t))) return false;
  const code = files.filter((f) => f.endsWith(".py")).map(read);
  return !code.some((t) => TAKES.test(t)) || code.some((t) => ASKS.test(t));
}

/** `text`, the Dockerfile `file` of such a project, with PyTorch's build for CPUs in each image it installs Python's packages in; undefined where it has none. */
export function forCpus(file: string, text: string): string | undefined {
  // What a heredoc holds may begin a line as an image's does.
  if (!/(^|\/)([\w.-]*dockerfile[\w.-]*|containerfile)$/i.test(file) || /<<-?\s*["']?\w/.test(text)) return undefined;
  const lines = text.split("\n"), stages: { at: number; from: string; as?: string; installs: boolean }[] = [];
  for (const [at, line] of lines.entries()) {
    const [, from, as] = (at && /\\\s*$/.test(lines[at - 1]!) ? null : /^\s*FROM\s+(?:--platform=\S+\s+)?(\S+)(?:\s+AS\s+(\S+))?\s*$/i.exec(line)) ?? [];
    if (from) stages.push({ at, from: from.toLowerCase(), ...(as && { as: as.toLowerCase() }), installs: false });
    else if (stages.length && installs(line)) stages.at(-1)!.installs = true;
  }
  // One made from an image above has what that has.
  const above = (n: number) => stages.slice(0, n).map((s) => s.as).lastIndexOf(stages[n]!.from), roots = new Set(stages.flatMap((s, n) => { if (!s.installs) return []; while (above(n) >= 0) n = above(n); return [stages[n]!.at]; }));
  return roots.size ? lines.flatMap((l, at) => (roots.has(at) ? [l, `ENV PIP_EXTRA_INDEX_URL=https://download.pytorch.org/whl/cpu UV_TORCH_BACKEND=cpu${l.endsWith("\r") ? "\r" : ""}`] : [l])).join("\n") : undefined;
}

/** What a build or a program says that needs the other build after all. */
export const NEEDS_CARD = /not compiled with CUDA|lib(torch_cuda|cu\w+|nv\w+|nccl)\.so|CUDA_HOME|download(-r2)?\.pytorch\.org|no matching distribution found for|could not find a version that satisfies|conflicting dependencies|ResolutionImpossible|do not match the hashes/i;
