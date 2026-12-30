"""``runtime-docker``: a ``docker`` command whose containers are Runtime sandboxes, for a tool that lets you choose the
``docker`` it runs. mini-swe-agent's SWE-bench is one:

    pip install mini-swe-agent withruntime
    MSWEA_DOCKER_EXECUTABLE=runtime-docker mini-extra swebench --subset verified --split test --workers 20

``run -d --rm IMAGE sleep 2h`` makes a sandbox of the image and prints its id, ``exec`` runs a command in it, and ``stop``,
``kill`` and ``rm`` delete it, and never a sandbox made any other way. The sleep is the sandbox's life: at its end it is deleted, whether or not the tool that
made it still runs. Anything else ``docker`` takes is refused by name, never ignored.

``RUNTIME_PULL_SECRET=NAME`` pulls each image by the registry login that secret holds, once, and keeps it a week.
"""
import argparse
import asyncio
import base64
import hashlib
import os
import re
import sys
from typing import Any, Dict, List, Optional

from withruntime import AsyncRuntime, NetworkRules, NotFoundError, Runtime, RuntimeApiError
from withruntime.generated._runtime import no_undo
from withruntime.adapters import GB_PER_GIB, MEMORY_GB_PER_VCPU, kept_image

UNITS = {"": 1, "s": 1, "m": 60, "h": 3600, "d": 86400}


def _life(command: List[str]) -> int:
    """The seconds ``sleep 2h`` sleeps."""
    said = re.fullmatch(r"(\d+(?:\.\d+)?)([smhd]?)", command[1]) if len(command) == 2 and command[0] == "sleep" else None
    if not said or not float(said[1]):
        raise SystemExit(f"runtime-docker: run holds a sandbox for a `sleep`, such as `sleep 2h`, not for `{' '.join(command)}`.")
    return max(60, int(float(said[1]) * UNITS[said[2]]))


def _gb(size: str) -> float:
    """``--memory``'s size as docker writes it (``4g``, ``512m``), in GB."""
    said = re.fullmatch(r"(\d+(?:\.\d+)?)([bkmg]?)b?", size.lower())
    if not said:
        raise argparse.ArgumentTypeError(f"{size} is no size, such as 4g")
    return GB_PER_GIB * float(said[1]) / 1024 ** {"": 3, "b": 3, "k": 2, "m": 1, "g": 0}[said[2]]


def _env(pairs: List[str]) -> Dict[str, str]:
    """Each ``-e NAME=value``, and each ``-e NAME`` as this process has it."""
    named = (pair.partition("=") for pair in pairs)
    return {name: value if eq else os.environ[name] for name, eq, value in named if eq or name in os.environ}


def _image(image: str) -> str:
    """What a sandbox of ``image`` is made from: the image itself, or the one kept here once pulled by your login."""
    secret = os.environ.get("RUNTIME_PULL_SECRET")
    if not secret:
        return image
    name = f"docker-{hashlib.sha256(image.encode()).hexdigest()[:32]}"
    return asyncio.run(kept_image(AsyncRuntime(), name, "docker", image=image, pull_secret=secret))


def _ours(runtime: Any, container: str) -> Any:
    """The sandbox ``run`` made by this id or name. One it did not make is yours, and no word of docker's reaches it."""
    sandbox = runtime.sandboxes.get(container)
    if (sandbox.labels or {}).get("created_by") != "docker":
        raise SystemExit(f"runtime-docker: {container} is a sandbox that `runtime-docker run` did not make, so it is left as it is.")
    return sandbox


def _run(runtime: Any, asked: argparse.Namespace) -> int:
    life = _life(asked.command)
    memory = max(1.0, asked.memory)
    fields: Dict[str, Any] = {"labels": {"created_by": "docker", **({"workdir": asked.workdir} if asked.workdir else {})}}
    if asked.name:
        fields["name"] = asked.name
    if asked.network == "none":
        fields["network"] = NetworkRules(allow_outbound=[])
    made = runtime.sandboxes.create(
        image=_image(asked.image),
        user=asked.user,
        env=_env(asked.env),
        vcpu=max(1, asked.cpus, int(-(-memory // MEMORY_GB_PER_VCPU))),
        memory_gb=memory,
        disk_gb=asked.disk,
        delete_after_seconds=life,
        **fields,
    )
    print(made.id)
    return 0


def _exec(runtime: Any, asked: argparse.Namespace) -> int:
    sandbox = _ours(runtime, asked.container)
    given = {"stdin": sys.stdin.buffer.read()} if asked.interactive else {}
    ran = runtime.sandboxes.exec_stream(
        sandbox.id,
        cmd=asked.command,
        cwd=asked.workdir or sandbox.labels.get("workdir"),
        env=_env(asked.env),
        user=asked.user,
        output_encoding="base64",
        **given,
    )
    for chunk in ran:
        out = sys.stderr.buffer if chunk.stream == "stderr" else sys.stdout.buffer
        out.write(base64.b64decode(chunk.base64) if chunk.base64 is not None else chunk.text.encode())
        out.flush()
    code = ran.wait().exit_code
    if ran.truncated:
        raise RuntimeError(f"{ran.dropped_bytes} bytes of the command's output were lost, so this is not all it wrote")
    return 137 if code is None else code


def _delete(runtime: Any, asked: argparse.Namespace) -> int:
    for container in asked.containers:
        try:
            with no_undo():
                runtime.sandboxes.delete(_ours(runtime, container).id)
        except NotFoundError:
            pass
        print(container)
    return 0


def _reads() -> argparse.ArgumentParser:
    reads = argparse.ArgumentParser(prog="runtime-docker", description="docker's run -d, exec, stop, kill and rm, on Runtime sandboxes.", allow_abbrev=False)
    verbs = reads.add_subparsers(dest="verb", required=True)
    run = verbs.add_parser("run", allow_abbrev=False, help="a sandbox of an image, held for a sleep: run -d --rm IMAGE sleep 2h")
    run.add_argument("-d", "--detach", action="store_true", required=True)
    run.add_argument("--rm", action="store_true", required=True, help="a sandbox stopped is deleted, so say so")
    run.add_argument("--name")
    run.add_argument("--cpus", type=int, default=2, help="whole CPUs (default 2)")
    run.add_argument("-m", "--memory", type=_gb, default=4.0, help="such as 8g (default 4g)")
    run.add_argument("--disk", type=float, default=20, help="GB of disk, which docker has no flag for (default 20)")
    run.add_argument("--network", choices=["none", "bridge"], help="none: no way out")
    run.add_argument("--platform", choices=["linux/amd64"])
    run.add_argument("image")
    execs = verbs.add_parser("exec", allow_abbrev=False, help="a command in it: exec -w DIR ID COMMAND")
    execs.add_argument("-i", "--interactive", action="store_true", help="gives the command this command's input")
    execs.add_argument("container")
    for verb in (run, execs):
        verb.add_argument("-w", "--workdir")
        verb.add_argument("-e", "--env", action="append", default=[])
        verb.add_argument("-u", "--user", default="root")
        verb.add_argument("command", nargs=argparse.REMAINDER)
    for name in ("stop", "kill", "rm"):
        ends = verbs.add_parser(name, allow_abbrev=False, help="deletes it")
        ends.add_argument("-f", "--force", action="store_true")
        ends.add_argument("containers", nargs="+")
    return reads


def main(argv: Optional[List[str]] = None) -> int:
    asked = _reads().parse_args(argv)
    try:
        return {"run": _run, "exec": _exec}.get(asked.verb, _delete)(Runtime(), asked)
    except (RuntimeApiError, RuntimeError) as error:
        print(f"runtime-docker: {error}", file=sys.stderr)
        return 125  # docker's own word for "docker failed", apart from the command's


if __name__ == "__main__":
    sys.exit(main())
