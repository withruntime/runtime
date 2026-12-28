"""Inspect AI's evals with each sample in a sandbox of its own:

    pip install inspect-ai withruntime
    inspect eval task.py --sandbox runtime

Inspect finds this by the package's entry point, and hands it what a task gives its Docker sandbox: a Dockerfile, a
compose file, or nothing. A task's image is built or pulled once and kept a week. One service that only waits for commands
is the sandbox itself; anything else in a compose file runs in the sandbox's own Docker, by Docker Compose. As under Docker,
a sample reaches the internet only where its compose file lets it. ``RUNTIME_PULL_SECRET=NAME`` pulls by the registry
login that secret holds. A sample's sandbox is deleted when it ends, or within ten minutes of its process dying.
"""
import base64
import hashlib
import json
import math
import os
import posixpath
import re
import shlex
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple, Union

import yaml
from inspect_ai import util
from inspect_ai.util import ExecResult, SandboxEnvironment, sandboxenv

from withruntime import AsyncRuntime, ForbiddenError, InvalidRequestError, NetworkRules, NotFoundError
from withruntime.adapters import (
    GB_PER_GIB,
    MEMORY_GB_PER_VCPU,
    AsyncLease,
    acreate,
    adelete,
    built_from,
    create_fields,
    folder_held,
    kept_disk,
    kept_image,
    must,
    once,
    packed,
)

# Inspect's newer names; an older Inspect takes the plain error each one is.
_TimedOut = getattr(util, "SandboxTimeoutError", TimeoutError)
_Unavailable = getattr(util, "SandboxUnavailableError", RuntimeError)
_NoSuchUser = getattr(util, "SandboxUserUnsupportedError", RuntimeError)

FILES = ["compose.yaml", "compose.yml", "docker-compose.yaml", "docker-compose.yml", "Dockerfile"]
AT = "/opt/inspect"
"""Where a task's compose files are in a sandbox that runs them in its Docker."""
WAIT_SECONDS = 600
STDIN_BYTES = 4 << 20
"""The most a command's input is in the call that runs it; more goes as a file."""
READ_BYTES = 512 << 10
"""The most a file is read by a command; a larger one is downloaded."""
SERVICES_GB = 2
"""The memory a sandbox of several services has beside theirs: for its Docker."""
IDLE = re.compile(r"^((/usr)?/bin/)?((ba)?sh -l?c ['\"]?)?(exec )?(tail -f /dev/null|sleep (infinity|inf|\d+\w?))['\"]?$")
"""A command that only keeps its container there to be used."""
ALONE = {
    "image", "build", "command", "init", "working_dir", "environment", "user", "cpus", "mem_limit", "deploy", "network_mode",
    "stop_grace_period", "stdin_open", "tty", "platform", "container_name",
}
"""What a service may say and still be a sandbox itself: each is done exactly. One that says more runs in Docker."""
VARIABLE = re.compile(r"\$(?:(?P<dollar>\$)|\{(?P<braced>\w+)(?:(?P<empty>:?)-(?P<other>[^{}$]*))?\}|(?P<bare>[A-Za-z_]\w*)|(?P<odd>\{))")
READ = """[ -e "$1" ] || exit 71; [ -d "$1" ] && exit 72; [ -r "$1" ] || exit 73
n=$(wc -c < "$1"); [ "$n" -gt "$2" ] && exit 74; [ "$n" -gt "$3" ] && exit 75; base64 < "$1" """
WRITE = """[ -d "$1" ] && exit 72; mkdir -p "$(dirname "$1")" 2>/dev/null; { cat > "$1"; } 2>/dev/null || exit 73"""


def _list(value: Any) -> List[Any]:
    return [] if value is None else value if isinstance(value, list) else [value]


def _pairs(value: Any) -> Dict[str, Optional[str]]:
    """Compose's ``environment``, a list or a map; one with no value is this process's own."""
    pairs = dict(e.split("=", 1) if "=" in e else (e, None) for e in value) if isinstance(value, list) else dict(value or {})
    said = {k: os.environ.get(k) if v is None else str(v).lower() if isinstance(v, bool) else str(v) for k, v in pairs.items()}
    return {k: v for k, v in said.items() if v is not None}


def _gb(size: Union[str, int, float, None]) -> float:
    """Compose's sizes (``512m``, ``2gb``, a number of bytes) as Runtime's GB."""
    if size is None:
        return 0
    said = re.match(r"^\s*([\d.]+)\s*([kmgt]?)i?b?\s*$", str(size).lower())
    if not said:
        raise ValueError(f"The memory limit {size} is no size.")
    return float(said[1]) * 1024 ** " kmgt".index(said[2] or " ") / 2**30 * GB_PER_GIB


class _Task:
    """What a task gives its sandbox, read: its services, and the files and folders on this computer they name."""

    def __init__(self, config: Any, metadata: Dict[str, str]) -> None:
        self.metadata = {f"SAMPLE_METADATA_{k.replace(' ', '_').upper()}": str(v) for k, v in (metadata or {}).items()}
        self.texts: Dict[Path, str] = {}
        self.services: Dict[str, Dict[str, Any]] = {}
        self.said: Dict[str, Any] = {}
        self.builds: Set[Path] = set()
        self.mounts: Set[Path] = set()
        self.variables: Dict[str, str] = {}
        self.odd = False
        idle = {"command": "tail -f /dev/null", "network_mode": "none"}
        self.file: Optional[Path] = None
        if config is None:
            self.services = {"default": idle}
        elif isinstance(config, str):
            path = Path(os.path.abspath(config))
            if "Dockerfile" in path.name and path.is_file():
                self.services = {"default": {**idle, "build": {"context": str(path.parent), "dockerfile": path.name}}}
                self.file = path
            elif path.suffix in (".yaml", ".yml"):
                self._read(path, path.read_text(encoding="utf-8"))
                self.file = path
            else:
                self.services = {"default": {**idle, "image": config}}
        else:  # Inspect's own ComposeConfig, its paths absolute
            text = yaml.safe_dump(config.model_dump(exclude_none=True, by_alias=True), sort_keys=False)
            self.file = Path(os.getcwd(), "inspect-compose.yaml")
            self._read(self.file, text)
        named = [f.parent for f in self.texts] + [p if p.is_dir() else p.parent for p in self.builds | self.mounts]
        self.root = Path(os.path.commonpath(named)) if named else Path.cwd()
        if self.root == Path(self.root.anchor) and not isinstance(config, (str, type(None))) and named[1:]:
            # One written in code is no file here, so it goes beside what it names.
            self.root = Path(os.path.commonpath(named[1:]))
            self.file, self.texts = self.root / "inspect-compose.yaml", {self.root / "inspect-compose.yaml": text}

    def value(self, name: str) -> Optional[str]:
        return self.metadata.get(name, os.environ.get(name))

    def _filled(self, said: Any) -> Any:
        """What a compose file says with its variables filled in: each in its own value, so none can change the file's shape."""
        if isinstance(said, dict):
            return {key: self._filled(value) for key, value in said.items()}
        if isinstance(said, list):
            return [self._filled(value) for value in said]
        return VARIABLE.sub(self._variable, said) if isinstance(said, str) else said

    def _variable(self, found: "re.Match[str]") -> str:
        if found["dollar"]:
            return "$"
        if found["odd"]:
            self.odd = True
            return found[0]
        name = found["braced"] or found["bare"]
        held = self.value(name)
        if held is not None:
            self.variables[name] = held
        return found["other"] or "" if held is None or found["empty"] and not held else held

    def _read(self, file: Path, text: str) -> None:
        if file in self.texts:
            return
        self.texts[file] = text
        said = self._filled(yaml.safe_load(text) or {})
        if not isinstance(said, dict) or not isinstance(said.get("services") or {}, dict):
            raise ValueError(f"{file} is no compose file.")
        self.said = self.said or said
        at = lambda path: Path(os.path.abspath(file.parent / os.path.expanduser(str(path))))  # noqa: E731
        env = file.parent / ".env"
        if env.is_file():
            self.mounts.add(env)
            self.odd = True  # Compose reads it itself
        for held in _list(said.get("include")):
            held = held if isinstance(held, dict) else {"path": held}
            self.mounts.update(at(p) for p in _list(held.get("env_file")))
            for path in map(at, _list(held.get("path"))):
                self._read(path, path.read_text(encoding="utf-8"))
        for held in [*(said.get("secrets") or {}).values(), *(said.get("configs") or {}).values()]:
            if isinstance(held, dict) and held.get("file"):
                self.mounts.add(at(held["file"]))
        for name, service in (said.get("services") or {}).items():
            service = service or {}
            self.services.setdefault(name, service)
            build = service.get("build")
            if build is not None:
                build = build if isinstance(build, dict) else {"context": build}
                context = str(build.get("context") or ".")
                if "://" not in context and not context.startswith("git@"):
                    self.builds.add(at(context))
                    if build.get("dockerfile"):
                        self.builds.add(Path(os.path.abspath(at(context) / build["dockerfile"])))
            extends = service.get("extends")
            if isinstance(extends, dict) and extends.get("file"):
                self._read(at(extends["file"]), at(extends["file"]).read_text(encoding="utf-8"))
            self.mounts.update(at(f["path"] if isinstance(f, dict) else f) for f in _list(service.get("env_file")))
            for volume in _list(service.get("volumes")):
                source = volume.get("source") if isinstance(volume, dict) and volume.get("type") == "bind" else None
                if isinstance(volume, str) and re.match(r"[.~/]", volume) and ":" in volume:
                    source = volume.split(":")[0]
                # A path of the machine's own (/var/run/docker.sock, /dev/shm) is its sandbox's.
                if source and (not str(source).startswith("/") or at(source).is_relative_to(file.parent)):
                    self.mounts.add(at(source))

    @property
    def main(self) -> str:
        """The service a sample's commands run in."""
        said = [name for name, service in self.services.items() if service.get("x-default")]
        return said[0] if said else "default" if "default" in self.services else next(iter(self.services))

    def size(self) -> Dict[str, Any]:
        """The CPUs and memory its services ask for together, in what ``create`` takes; {} where they name none."""
        cpus = memory = 0.0
        for service in self.services.values():
            limits = ((service.get("deploy") or {}).get("resources") or {}).get("limits") or {}
            cpus += float(service.get("cpus") or limits.get("cpus") or 0)
            memory += _gb(service.get("mem_limit") or limits.get("memory"))
        size: Dict[str, Any] = {"memory_gb": max(1, memory)} if memory else {}
        if cpus or memory > 2 * MEMORY_GB_PER_VCPU:
            size["vcpu"] = max(1, math.ceil(cpus), math.ceil(memory / MEMORY_GB_PER_VCPU))
        return size

    def gpu(self) -> Optional[str]:
        """The service that asks for a GPU."""
        for name, service in self.services.items():
            held = ((service.get("deploy") or {}).get("resources") or {}).get("reservations") or {}
            if service.get("gpus") or service.get("runtime") == "nvidia" or held.get("devices"):
                return name
        return None

    def alone(self) -> Optional[Dict[str, Any]]:
        """Its one service, where that only waits for commands and says nothing a sandbox does not do itself."""
        if len(self.services) != 1 or self.odd or set(k for k in self.said if not k.startswith("x-")) - {"services", "version", "name"}:
            return None
        [service] = self.services.values()
        said = {k for k in service if not k.startswith("x-")}
        command = service.get("command")
        command = " ".join(map(str, command)) if isinstance(command, list) else command
        deploy = service.get("deploy") or {}
        build = service.get("build")
        if (
            said - ALONE
            or not (command and IDLE.match(command.strip()))
            or service.get("network_mode") not in (None, "none", "bridge")
            or service.get("platform") not in (None, "linux/amd64")
            or not re.match(r"^\w*$", str(service.get("user") or ""))
            or set(deploy) - {"resources"}
            or set(deploy.get("resources") or {}) - {"limits"}
            or isinstance(build, dict) and set(build) - {"context", "dockerfile"}
            or build is not None and not self._local(build)
        ):
            return None
        return service

    def _local(self, build: Any) -> bool:
        """Whether ``build`` is of a folder here whose Dockerfile starts nothing of its own."""
        context, dockerfile = self.dockerfile(build)
        return dockerfile.is_file() and not re.search(r"^\s*ENTRYPOINT\s", dockerfile.read_text(encoding="utf-8"), re.M | re.I)

    def dockerfile(self, build: Any) -> Tuple[Path, Path]:
        build = build if isinstance(build, dict) else {"context": build}
        context = Path(os.path.abspath((self.file.parent if self.file else Path.cwd()) / str(build.get("context") or ".")))
        return context, Path(os.path.abspath(context / (build.get("dockerfile") or "Dockerfile")))

    def files(self, building: bool) -> Dict[str, Any]:
        """What Docker Compose reads in the sandbox: the compose files and what they mount, and what they build from."""
        if self.root == Path(self.root.anchor):
            raise ValueError(f"{self.file} names files that share no folder with it, so none of it was sent to a sandbox.")
        there = lambda path: path.relative_to(self.root).as_posix()  # noqa: E731
        paths = self.mounts | (self.builds if building else set())
        given: Dict[str, Any] = {there(path): path for path in sorted(paths) if path.exists()}
        for file, text in self.texts.items():
            given[there(file)] = text.replace(f"{self.root}/", f"{AT}/").encode()
        return given

    def compose(self) -> str:
        assert self.file
        return f"docker compose -p inspect -f {shlex.quote(f'{AT}/{self.file.relative_to(self.root).as_posix()}')}"

    def exports(self) -> str:
        return "".join(f"export {name}={shlex.quote(value)}\n" for name, value in sorted(self.variables.items()))

    def name(self) -> str:
        """The disk its services' images are kept as, by what they are built and pulled from: a sample's other variables
        name no other, so the samples of a task share one."""
        said = {name: [s.get("image"), s.get("build"), s.get("platform")] for name, s in sorted(self.services.items())}
        held = hashlib.sha256(json.dumps(said, sort_keys=True, default=str).encode())
        for path in sorted(self.builds):
            held.update(folder_held(path) if path.is_dir() else path.read_bytes() if path.is_file() else b"")
        return f"inspect-{held.hexdigest()[:32]}"


async def _image(task: _Task, service: Dict[str, Any]) -> Optional[str]:
    """What the sandbox of a task's one service boots: None is Runtime's own image."""
    pull_secret = os.environ.get("RUNTIME_PULL_SECRET")
    source: Dict[str, Any]
    if service.get("build") is not None:
        context, dockerfile = task.dockerfile(service["build"])
        source = built_from(context, dockerfile)
        held = hashlib.sha256(folder_held(context) + dockerfile.read_bytes())
    elif service.get("image") and pull_secret:
        source, held = {"image": service["image"]}, hashlib.sha256(service["image"].encode())
    else:
        return service.get("image")
    if pull_secret:
        source["pull_secret"] = pull_secret
    name = f"inspect-{held.hexdigest()[:32]}"
    return await once(name, lambda: kept_image(AsyncRuntime(), name, "inspect", **source))


async def _disk(task: _Task) -> str:
    """The disk that holds the images of a task's services, built and pulled once."""

    async def build(sandbox: Any) -> None:
        await _stage(task, sandbox, True)
        do = f"cd {AT} && {task.exports()}{task.compose()}"
        await must(sandbox, f"{do} build && {task.compose()} pull --ignore-buildable --policy missing && cd / && rm -rf {AT}", 3600)

    name = task.name()
    return await once(name, lambda: kept_disk(AsyncRuntime(), name, "inspect", build, pull_secret=os.environ.get("RUNTIME_PULL_SECRET")))


async def _stage(task: _Task, sandbox: Any, building: bool) -> None:
    there = f"/tmp/.{uuid.uuid4().hex}.tar.gz"
    await sandbox.files.write(there, packed(task.files(building)))
    await must(sandbox, f"mkdir -p {AT} && tar xzf {there} -C {AT} --no-same-owner && rm {there}")


async def _up(task: _Task, sandbox: Any) -> Dict[str, Tuple[str, str]]:
    """The containers of the services that run, by name: each one's id and working directory."""
    await _stage(task, sandbox, False)
    compose = task.compose()
    # Its exit is no answer: it is not 0 where a service has done its work and ended.
    said = await must(sandbox, f"""{task.exports()}sudo enable-docker >&2
{compose} up -d --no-build --wait --wait-timeout {WAIT_SECONDS} > /tmp/.up 2>&1
for name in $({compose} ps --services --status running); do
  id=$({compose} ps -q "$name" | head -1)
  printf '%s\\t%s\\t%s\\n' "$name" "$id" "$(docker inspect -f '{{{{.Config.WorkingDir}}}}' "$id")"
done""", WAIT_SECONDS + 60)
    running = {name: (container, folder or "/") for name, container, folder in (line.split("\t") for line in said.splitlines())}
    if task.main not in running:
        why = await must(sandbox, f"{task.exports()}tail -n 20 /tmp/.up; {compose} logs --tail 40 {shlex.quote(task.main)} 2>&1")
        raise RuntimeError(f"The task's service {task.main} did not start: {why[-4000:]}")
    return running


@sandboxenv(name="runtime")
class RuntimeSandboxEnvironment(SandboxEnvironment):
    def __init__(self, sandbox: Any, folder: str, user: Optional[str] = None, env: Optional[Dict[str, str]] = None, container: Optional[str] = None) -> None:
        super().__init__()
        self.sandbox = sandbox
        self._folder, self._user, self._env, self._container = folder, user, env or {}, container
        self._lease: Optional[AsyncLease] = None

    @classmethod
    def config_files(cls) -> List[str]:
        return FILES

    @classmethod
    def is_docker_compatible(cls) -> bool:
        return True

    @classmethod
    async def task_init(cls, task_name: str, config: Any) -> None:
        """A task's image made before its first sample; one that a sample's own metadata names is made by that sample."""
        task = _Task(config, {})
        gpu = task.gpu()
        if gpu:
            raise ValueError(f"The service {gpu} asks for a GPU, which a Runtime sandbox does not have.")
        if any("SAMPLE_METADATA" in text for text in task.texts.values()):
            return
        service = task.alone()
        await (_disk(task) if service is None else _image(task, service))

    @classmethod
    async def sample_init(cls, task_name: str, config: Any, metadata: Dict[str, str]) -> Dict[str, SandboxEnvironment]:
        task = _Task(config, metadata)
        service, size = task.alone(), task.size()
        if service is None:
            asked: Dict[str, Any] = {"image": await _disk(task), "user": "root", **size}
            asked["memory_gb"] = max(8, size.get("memory_gb", 0) + SERVICES_GB)
            asked["vcpu"] = max(2, size.get("vcpu", 0), math.ceil(asked["memory_gb"] / MEMORY_GB_PER_VCPU))
        else:
            image = await _image(task, service)
            asked = {**({"image": image} if image else {}), **size}
            if service.get("network_mode") == "none":
                asked["network"] = NetworkRules(allow_outbound=[])
        fields, _ = create_fields(asked, "inspect")
        sandbox = await acreate(AsyncRuntime(), **fields)
        lease = AsyncLease(sandbox)
        try:
            if service is None:
                running = await _up(task, sandbox)
                names = [task.main, *(name for name in running if name != task.main)]
                made = {name: cls(sandbox, running[name][1], container=running[name][0]) for name in names}
            else:
                folder, user = service.get("working_dir"), str(service.get("user") or "") or None
                if folder:
                    await must(sandbox, f"mkdir -p {shlex.quote(folder)}")
                else:
                    folder = (await sandbox.exec(["pwd"], user=user)).stdout.strip() or "/"
                made = {task.main: cls(sandbox, folder, user, _pairs(service.get("environment")))}
        except BaseException:
            lease.end()
            await adelete(sandbox)
            raise
        made[task.main]._lease = lease
        return made  # type: ignore[return-value]

    @classmethod
    async def sample_cleanup(cls, task_name: str, config: Any, environments: Dict[str, SandboxEnvironment], interrupted: bool) -> None:
        for made in environments.values():
            if isinstance(made, cls) and made._lease:
                made._lease.end()
                await adelete(made.sandbox)

    @classmethod
    async def cli_cleanup(cls, id: Optional[str]) -> None:
        if not id:
            print("Each sample's sandbox ends with its sample, or within ten minutes of its run. To delete one now, give its id.")
            return
        sandbox = await AsyncRuntime().sandboxes.get(id)
        if (sandbox.labels or {}).get("created_by") != "inspect":
            raise ValueError(f"{id} was not made by an Inspect run, so it was left as it is.")
        await adelete(sandbox)
        print(f"Deleted {id}.")

    async def connection(self, *, user: Optional[str] = None) -> Any:
        shell = f"npx withruntime ssh {self.sandbox.id}"
        if self._container:
            shell += " " + shlex.quote(shlex.join(["docker", "exec", *(["-u", user] if user else []), "-it", self._container, "sh"]))
        return util.SandboxConnection(type="runtime", command=shell)

    def _at(self, path: Optional[str]) -> str:
        return posixpath.normpath(posixpath.join(self._folder, path or "."))

    async def _run(
        self, cmd: List[str], input: Union[str, bytes, None] = None, cwd: Optional[str] = None, env: Optional[Dict[str, str]] = None,
        user: Optional[str] = None, timeout: Optional[float] = None,
    ) -> Any:
        """The command's process in its container, or in the sandbox where that is the task's one service."""
        data = input.encode() if isinstance(input, str) else input
        given: Dict[str, Any] = {"cwd": self._at(cwd), "env": {**self._env, **(env or {})} or None, "user": user or self._user, "timeout_seconds": timeout}
        if self._container:
            flags = ["-w", given["cwd"], *(["-i"] if data is not None else []), *(["-u", user] if user else [])]
            for name, value in (env or {}).items():
                flags += ["-e", f"{name}={value}"]
            # Docker leaves a command running when the one that asked for it is stopped, so what ends it is beside it.
            stop = ["/usr/bin/timeout", "-k", "5", str(timeout)] if timeout else []
            cmd = ["docker", "exec", *flags, self._container, *stop, *cmd]
            given = {"user": "root", "timeout_seconds": timeout + 10 if timeout else None}
        there = f"/tmp/.{uuid.uuid4().hex}" if data and len(data) > STDIN_BYTES else None
        if there:
            await self.sandbox.files.write(there, data)
            cmd, data = ["sh", "-c", 'exec "$@" < "$0"', there, *cmd], None
        try:
            return await self.sandbox.exec(cmd, stdin=data or None, **given)
        finally:
            if there:
                await self.sandbox.exec(["rm", "-f", there], user="root")

    async def exec(
        self, cmd: List[str], input: Union[str, bytes, None] = None, cwd: Optional[str] = None, env: Optional[Dict[str, str]] = None,
        user: Optional[str] = None, timeout: Optional[int] = None, timeout_retry: bool = True, concurrency: bool = True,
    ) -> ExecResult[str]:
        since = time.monotonic()
        try:
            ran = await self._run(cmd, input, cwd, env, user, timeout)
        except ForbiddenError as error:
            if "did not start" in str(error):
                raise PermissionError(str(error)) from None
            raise
        except InvalidRequestError as error:
            if user and "no user" in str(error):
                raise _NoSuchUser(str(error)) from None
            raise
        except NotFoundError as error:
            if "did not start" in str(error) or "no such folder" in str(error):
                return ExecResult(False, 127, "", str(error))
            raise _Unavailable(str(error)) from None
        out, err, code = ran.stdout or "", ran.stderr or "", ran.exit_code or 0
        code = 128 - code if code < 0 else code
        late = self._container and timeout and code in (124, 137, 143) and time.monotonic() - since >= timeout
        if ran.state == "timed_out" or late:
            raise _TimedOut(f"{cmd[0]} ran past {timeout} seconds", (out + err) or None)
        # What Docker says of a command it did not start, and `timeout` of one it could not: on either stream.
        said = (err or out).strip() if self._container and code in (1, 126, 127) else ""
        if said.startswith(("Error response from daemon", "OCI runtime exec failed", "/usr/bin/timeout: failed to run", "timeout: failed to run")):
            if "unable to find user" in said:
                raise _NoSuchUser(said)
            if "is not running" in said or "No such container" in said:
                raise _Unavailable(said)
            if "ermission denied" in said:
                raise PermissionError(said)
        return ExecResult(code == 0, code, out, err)

    @staticmethod
    def _refused(code: Optional[int], file: str) -> None:
        if code == 71:
            raise FileNotFoundError(2, "No such file or directory", file)
        if code == 72:
            raise IsADirectoryError(21, "Is a directory", file)
        if code == 73:
            raise PermissionError(13, "Permission denied", file)

    async def write_file(self, file: str, contents: Union[str, bytes], *, user: Optional[str] = None) -> None:
        done = await self.exec(["sh", "-c", WRITE, "sh", self._at(file)], input=contents, user=user)
        self._refused(done.returncode, file)
        if not done.success:
            raise RuntimeError(f"{file} was not written: {done.stderr or done.stdout}")

    async def read_file(self, file: str, text: bool = True, *, user: Optional[str] = None) -> Any:
        limits, path = getattr(util, "SandboxEnvironmentLimits", None), self._at(file)
        most = limits.MAX_READ_FILE_SIZE if limits else 100 << 20
        done = await self.exec(["sh", "-c", READ, "sh", path, str(most), str(READ_BYTES)], user=user)
        self._refused(done.returncode, file)
        if done.returncode == 74:
            raise util.OutputLimitExceededError(limits.MAX_READ_FILE_SIZE_STR if limits else "100 MiB", None)
        if done.success:
            data = base64.b64decode(done.stdout)
        elif done.returncode in (75, 127):  # large, or an image with no base64
            data = await self._download(path)
        else:
            raise RuntimeError(f"{file} was not read: {done.stderr or done.stdout}")
        return data.decode() if text else data

    async def _download(self, path: str) -> bytes:
        if not self._container:
            return await self.sandbox.files.read(path)
        there = f"/tmp/.{uuid.uuid4().hex}"
        await must(self.sandbox, f"docker cp -L {shlex.quote(f'{self._container}:{path}')} {there}")
        try:
            return await self.sandbox.files.read(there)
        finally:
            await must(self.sandbox, f"rm -f {there}")
