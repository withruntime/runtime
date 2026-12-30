"""Harbor's benchmarks (Terminal-Bench, SWE-bench and every other dataset it runs) with each trial in a sandbox of its own:

    pip install harbor withruntime
    harbor run -d terminal-bench@2.0 -a oracle --env withruntime.harbor:RuntimeEnvironment

A trial's sandbox boots the task's own image with the CPUs, memory and disk the task asks for, and is deleted when the
trial ends, or within ten minutes of the process that made it dying. A task with a Dockerfile and no published image is
built once for every task that has the same one, its image kept a week for the runs after it. A task of several
services (a docker-compose.yaml) runs them in its sandbox's own Docker. ``--ek create='{"cpu": "max"}'`` adds any field of
``sandboxes.create``, and ``--ek pull_secret=NAME`` pulls each task's image, and what its Dockerfile starts from, by the registry login that secret holds.
"""
import asyncio
import hashlib
import math
import re
import shlex
import tempfile
import uuid
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Union

from harbor.environments.base import BaseEnvironment, ExecResult
from harbor.environments.capabilities import EnvironmentCapabilities, EnvironmentResourceCapabilities
from harbor.environments.compose_service_ops import ComposeServiceOpsMixin
from harbor.environments.definition import should_use_prebuilt_docker_image
from harbor.environments.dind_compose import DinDComposeOps
from harbor.environments.docker import (
    COMPOSE_BUILD_PATH,
    COMPOSE_PREBUILT_PATH,
    RESOURCES_COMPOSE_NAME,
    self_bind_mount,
    write_mounts_compose_file,
    write_resources_compose_file,
)
from harbor.environments.docker.compose_env import ComposeInfraEnvVars, legacy_log_mount_env_vars, merge_compose_env
from harbor.models.task.config import NetworkMode, NetworkPolicy

try:
    from harbor.environments.docker import ENV_COMPOSE_NAME
except ImportError:
    # Before 0.22 (SkyRL's is 0.14) a service starts with what its compose file says, and each command carries the task's own.
    ENV_COMPOSE_NAME = ""

try:
    from harbor.environments.options import EnvironmentOptions
    from pydantic import Field

    class RuntimeOptions(EnvironmentOptions):
        """What ``--ek`` takes, checked before a trial starts."""

        create: Optional[Dict[str, Any]] = Field(default=None, description='Fields of sandboxes.create to add, such as {"cpu": "max"}.')
        pull_secret: Optional[str] = Field(default=None, description="The secret that holds the registry login each image is pulled by.")
except ImportError:
    # A Harbor before its options takes any.
    RuntimeOptions = None

from withruntime import AsyncRuntime, NetworkRules, RuntimeApiError
from withruntime.adapters import (
    DISK_GB_PER_MEMORY_GB,
    GB_PER_GIB,
    MEMORY_GB_PER_MAX_VCPU,
    MEMORY_GB_PER_VCPU,
    AsyncLease,
    acreate,
    adelete,
    built_from,
    create_fields,
    folder_held,
    kept_disk,
    kept_image,
    logger,
    once,
    packed,
    unpacked,
)

COPY_SECONDS = 600
FILE_SYSTEM = 1.02
"""A disk's GB for each GB of files it holds: its file system takes the rest."""
SERVICES_GB = 2
"""The memory a sandbox of several services has beside its task's own: for its Docker and the services."""
SERVICES_AT = "/opt/harbor"
COMPOSE = "docker-compose.yaml"


def _above(environment: Path, line: str = "") -> bool:
    """Whether the task's compose file names a folder above its environment, on a ``line`` such as ``context:``."""
    compose = environment / COMPOSE
    return compose.exists() and re.search(rf"^\s*(- )?{line}[^#\n]*(\.\./|/\.\.)", compose.read_text(encoding="utf-8"), re.M) is not None


class _Host:
    """The commands and files of a sandbox itself: a task's one container."""

    def __init__(self, sandbox: Any) -> None:
        self._sandbox = sandbox

    async def exec(
        self,
        command: str,
        cwd: Optional[str] = None,
        env: Optional[Dict[str, str]] = None,
        timeout_sec: Optional[int] = None,
        user: Union[str, int, None] = None,
    ) -> ExecResult:
        ran = await self._sandbox.exec(
            ["bash", "-c", command], cwd=cwd, env=env or None, timeout_seconds=timeout_sec, user="root" if user is None else str(user)
        )
        # 124 is what `timeout` says of a command it stopped.
        return ExecResult(stdout=ran.stdout, stderr=ran.stderr, return_code=124 if ran.exit_code is None else ran.exit_code)

    async def must(self, command: str, timeout_sec: int = COPY_SECONDS, **given: Any) -> None:
        ran = await self.exec(command, timeout_sec=timeout_sec, **given)
        if ran.return_code:
            raise RuntimeError(f"{command} ended {ran.return_code}: {(ran.stderr or ran.stdout or '')[-4000:]}")

    async def upload_file(self, source_path: Union[Path, str], target_path: str) -> None:
        await self._sandbox.files.write(target_path, Path(source_path).read_bytes())

    async def upload_dir(self, source_dir: Union[Path, str], target_dir: str, bare: Iterable[str] = ()) -> None:
        there, target = f"/tmp/.up-{uuid.uuid4().hex}.tar.gz", shlex.quote(target_dir)
        await self._sandbox.files.write(there, await asyncio.to_thread(packed, {".": Path(source_dir)}, bare))
        await self.must(f"mkdir -p {target} && tar -xozf {there} -C {target} && rm -f {there}")

    async def download_file(self, source_path: str, target_path: Union[Path, str]) -> None:
        Path(target_path).parent.mkdir(parents=True, exist_ok=True)
        Path(target_path).write_bytes(await self._sandbox.files.read(source_path))

    async def download_dir(self, source_dir: str, target_dir: Union[Path, str]) -> None:
        there = f"/tmp/.down-{uuid.uuid4().hex}.tar.gz"
        # 1 is tar's word for a file written to as it was read, a log's; an archive cut short does not unpack.
        await self.must(f"cd {shlex.quote(source_dir)} && {{ tar -czf {there} .; [ $? -le 1 ]; }}")
        await asyncio.to_thread(unpacked, await self._sandbox.files.read(there), Path(target_dir))
        await self.must(f"rm -f {there}")


class _Services(DinDComposeOps):
    """A task's services, run by Docker Compose in its sandbox: Harbor's own operations on them, over a ``_Host``."""

    _SELF_BIND_LOG_DIRS = True
    _MAIN_LOGIN_SHELL = False
    _CP_FILE_TIMEOUT_SEC = _CP_DIR_TIMEOUT_SEC = COPY_SECONDS

    def __init__(self, env: "RuntimeEnvironment", sandbox: Any, force_build: bool) -> None:
        asked = env.task_env_config
        self._env, self._host = env, _Host(sandbox)
        self._stage_file_to_host, self._stage_dir_to_host = self._host.upload_file, self._host.upload_dir
        self._fetch_file_from_host, self._fetch_dir_from_host = self._host.download_file, self._host.download_dir
        self._pulls = should_use_prebuilt_docker_image(env.environment_dir, docker_image=asked.docker_image, force_build=force_build)
        self._context = f"{SERVICES_AT}/task/{env.environment_dir.name}"
        self._mounts = [self_bind_mount(m) if m.get("type") == "bind" else m for m in env._mounts]
        infra = ComposeInfraEnvVars(
            main_image_name="harbor-main",
            context_dir=self._context,
            prebuilt_image_name=asked.docker_image if self._pulls else None,
            cpus=asked.cpus,
            memory=f"{asked.memory_mb}M" if asked.memory_mb else None,
        ).to_env_dict()
        infra.update(legacy_log_mount_env_vars(self._mounts, host_value="target"))
        self._vars = merge_compose_env(user_env=env.starts_with(), infra_env=infra, logger=env.logger)
        files = [RESOURCES_COMPOSE_NAME, (COMPOSE_PREBUILT_PATH if self._pulls else COMPOSE_BUILD_PATH).name]
        if (env.environment_dir / COMPOSE).exists():
            files.append(f"../task/{env.environment_dir.name}/{COMPOSE}")
        # In Harbor's own order: a later file wins.
        files += [f"extra-{n}.yaml" for n in range(len(env.extra_docker_compose_paths))] + ["mounts.json"] + [ENV_COMPOSE_NAME] * bool(ENV_COMPOSE_NAME)
        self._command = ["docker", "compose", "-p", "harbor", "--project-directory", self._context]
        for file in files:
            self._command += ["-f", f"{SERVICES_AT}/compose/{file}"]

    async def _host_exec(self, command: str, timeout_sec: Optional[int] = None) -> ExecResult:
        return await self._host.exec(command, timeout_sec=timeout_sec)

    async def _compose_exec(self, subcommand: List[str], timeout_sec: Optional[int] = None) -> ExecResult:
        return await self._host.exec(shlex.join([*self._command, *subcommand]), env=self._vars, timeout_sec=timeout_sec)

    async def _stage(self) -> None:
        """The task's files in the sandbox, and its Docker started."""
        asked = self._env.task_env_config
        with tempfile.TemporaryDirectory() as held:
            here = Path(held)
            for path in (COMPOSE_BUILD_PATH, COMPOSE_PREBUILT_PATH):
                (here / path.name).write_bytes(path.read_bytes())
            for n, path in enumerate(self._env.extra_docker_compose_paths):
                (here / f"extra-{n}.yaml").write_bytes(Path(path).read_bytes())
            write_resources_compose_file(here / RESOURCES_COMPOSE_NAME, cpu_limit=asked.cpus, memory_limit_mb=asked.memory_mb)
            write_mounts_compose_file(here / "mounts.json", self._mounts)
            await self._host.must(f"sudo enable-docker && rm -rf {SERVICES_AT}")
            await self._host.upload_dir(here, f"{SERVICES_AT}/compose")
        if ENV_COMPOSE_NAME:
            await self._stage_env_compose_file(f"{SERVICES_AT}/compose")
        environment = self._env.environment_dir
        if _above(environment):
            # The task's folder as Docker finds it beside Harbor, its answers and its checks empty: no agent may read them.
            await self._host.upload_dir(environment.parent, f"{SERVICES_AT}/task", bare=("solution", "tests"))
        else:
            await self._host.upload_dir(environment, self._context)
        logs = shlex.join(m["source"] for m in self._mounts if m["type"] == "bind")
        if logs:
            await self._host.must(f"mkdir -p {logs} && chmod 777 {logs}")

    async def _must(self, *subcommand: str, seconds: Optional[int] = COPY_SECONDS) -> None:
        ran = await self._compose_exec([*subcommand], timeout_sec=seconds)
        if ran.return_code:
            raise RuntimeError(f"docker compose {subcommand[0]} ended {ran.return_code}: {(ran.stderr or ran.stdout or '')[-4000:]}")

    async def build(self) -> None:
        """Every image the services run, built or pulled, and nothing of the task beside them."""
        await self._stage()
        seconds = round(self._env.task_env_config.build_timeout_sec)
        await self._must("build", seconds=seconds)
        await self._must("pull", "--ignore-buildable", "--policy", "missing", seconds=seconds)
        await self._host.must(f"rm -rf {SERVICES_AT}")

    async def up(self) -> None:
        await self._stage()
        await self._must("up", "-d", "--no-build")
        for _ in range(60):
            if (await self._compose_exec(["exec", "-T", "main", "true"], timeout_sec=30)).return_code == 0:
                return
            await asyncio.sleep(1)
        said = await self._compose_exec(["logs", "--tail", "40"], timeout_sec=30)
        raise RuntimeError(f"The task's main service did not start: {said.stdout}{said.stderr}")


class RuntimeEnvironment(ComposeServiceOpsMixin, BaseEnvironment):
    options_model = RuntimeOptions

    def __init__(self, *args: Any, create: Optional[Dict[str, Any]] = None, pull_secret: Optional[str] = None, **kwargs: Any) -> None:
        super().__init__(*args, **kwargs)
        self._create, self._pull_secret, self._sandbox, self._lease, self._main = create, pull_secret, None, None, None

    @staticmethod
    def type() -> str:
        return "runtime"

    @classmethod
    def resource_capabilities(cls) -> EnvironmentResourceCapabilities:
        """A task's CPUs and memory are the most its sandbox has; ``--cpus guarantee`` is refused before a trial starts."""
        return EnvironmentResourceCapabilities(cpu_limit=True, memory_limit=True)

    def starts_with(self) -> Dict[str, str]:
        """The variables of the task and the trial."""
        return self._startup_env() if hasattr(self, "_startup_env") else dict(self._persistent_env)

    @property
    def _uses_compose(self) -> bool:
        return bool(self.extra_docker_compose_paths) or (self.environment_dir / COMPOSE).exists()

    @property
    def capabilities(self) -> EnvironmentCapabilities:
        return EnvironmentCapabilities(
            disable_internet=True, network_allowlist=True, network_allowlist_hostnames=True, dynamic_network_policy=True, docker_compose=True
        )

    def _validate_definition(self) -> None:
        if not self._uses_compose and not self.task_env_config.docker_image and not (self.environment_dir / "Dockerfile").is_file():
            raise ValueError("This task has no docker_image in its task.toml, environment/Dockerfile or environment/docker-compose.yaml.")

    async def _image(self, force_build: bool) -> str:
        folder, pulls = self.environment_dir, self.task_env_config.docker_image
        if self._uses_compose:
            # Its environment too: a docker-compose.yaml may give it to what it builds.
            held = hashlib.sha256(f"services {force_build} {pulls} {sorted(self.starts_with().items())}\n".encode())
            for path in self.extra_docker_compose_paths:
                held.update(Path(path).read_bytes())
            source = {}
        elif pulls and not (force_build and (folder / "Dockerfile").is_file()):
            if not self._pull_secret:
                return pulls
            source: Dict[str, Any] = {"image": pulls, "pull_secret": self._pull_secret}
            held = hashlib.sha256(pulls.encode())
        else:
            source, held = built_from(folder), hashlib.sha256()
            if self._pull_secret:
                source["pull_secret"] = self._pull_secret
        if self._uses_compose or "image" not in source:
            # The whole task where a service is built from above its environment.
            held.update(folder_held(folder.parent if _above(folder, r"(build|context|dockerfile)\s*:") else folder))
        # By what it holds, never by its task: the 9,644 tasks of code-contests share one environment, so one build.
        name = f"harbor-{held.hexdigest()[:32]}"
        runtime = AsyncRuntime()
        if source:
            return await once(name, lambda: kept_image(runtime, name, "harbor", force_build, **source))
        build = lambda sandbox: _Services(self, sandbox, force_build).build()  # noqa: E731
        return await once(name, lambda: kept_disk(runtime, name, "harbor", build, force_build, self._pull_secret))

    @staticmethod
    def _reach(policy: NetworkPolicy) -> Optional[List[str]]:
        """What the sandbox may reach: None is everything, and an empty list nothing."""
        return None if policy.network_mode == NetworkMode.PUBLIC else list(policy.allowed_hosts or [])

    async def _apply_network_policy(self, network_policy: NetworkPolicy) -> None:
        await self._sandbox.network.set(allow_outbound=self._reach(network_policy))

    async def start(self, force_build: bool) -> None:
        asked, services = self.task_env_config, self._uses_compose
        memory = max(1, (asked.memory_mb or 2048) / 1024 * GB_PER_GIB) + (SERVICES_GB if services else 0)
        storage = (asked.storage_mb or 10240) / 1024 * GB_PER_GIB
        most = MEMORY_GB_PER_MAX_VCPU if (self._create or {}).get("cpu") == "max" else MEMORY_GB_PER_VCPU
        size: Dict[str, Any] = {
            "vcpu": max(1, int(asked.cpus or 1), math.ceil(memory / most)),
            "memory_gb": memory,
            "disk_gb": max(storage, memory * DISK_GB_PER_MEMORY_GB),
        }
        reach = self._reach(self.network_policy)
        image = await self._image(force_build)
        if reach is not None:
            size["network"] = NetworkRules(allow_outbound=reach)
        fields, renew = create_fields({"image": image, "user": "root", **size, **(self._create or {})}, "harbor")
        self._sandbox = await acreate(AsyncRuntime(), **fields)
        self._lease = AsyncLease(self._sandbox) if renew else None
        if services:
            self._main = _Services(self, self._sandbox, force_build)
            await self._main.up()
        else:
            self._main = _Host(self._sandbox)
        used = await self._ready()
        if used and "disk_gb" not in (self._create or {}):
            await self._hold((used + storage) * FILE_SYSTEM)
        await self._upload_environment_dir_after_start()

    async def _ready(self) -> float:
        """The GB its image fills, read by the call that makes the folders of Harbor's ``ensure_dirs``."""
        dirs = " ".join(shlex.quote(str(at)) for at in self._mount_targets(writable_only=True))
        ran = await self.exec((f"mkdir -p {dirs} && chmod 777 {dirs}; " if dirs else "") + "df -Pk / | tail -1", user="root")
        said = (ran.stdout or "").split()
        return int(said[2]) * 1024 / 1e9 if len(said) > 2 and said[2].isdigit() else 0

    async def _hold(self, disk_gb: float) -> None:
        """A task's storage is what it may write beside its image, whose size only the started sandbox tells."""
        if disk_gb <= self._sandbox.disk_gb:
            return
        try:
            await self._sandbox.update(disk_gb=disk_gb)
        except RuntimeApiError as error:
            logger.warning("Runtime: sandbox %s keeps its disk of %s GB, its task may need %.1f: %s", self._sandbox.id, self._sandbox.disk_gb, disk_gb, error)

    async def stop(self, delete: bool) -> None:
        sandbox, lease = self._sandbox, self._lease
        self._sandbox = self._lease = self._main = None
        if lease:
            lease.end()
        if sandbox and delete:
            await adelete(sandbox)

    async def exec(
        self,
        command: str,
        cwd: Optional[str] = None,
        env: Optional[Dict[str, str]] = None,
        timeout_sec: Optional[int] = None,
        user: Union[str, int, None] = None,
    ) -> ExecResult:
        cwd = cwd or self.task_env_config.workdir
        return await self._main.exec(command, cwd=cwd, env=self._merge_env(env), timeout_sec=timeout_sec, user=self._resolve_user(user))

    async def upload_file(self, source_path: Union[Path, str], target_path: str) -> None:
        await self._main.upload_file(source_path, target_path)

    async def upload_dir(self, source_dir: Union[Path, str], target_dir: str) -> None:
        await self._main.upload_dir(source_dir, target_dir)

    async def download_file(self, source_path: str, target_path: Union[Path, str]) -> None:
        await self._main.download_file(source_path, target_path)

    async def download_dir(self, source_dir: str, target_dir: Union[Path, str]) -> None:
        await self._main.download_dir(source_dir, target_dir)

    def _compose_service_transport(self, service: Optional[str]) -> "_Services":
        if not isinstance(self._main, _Services):
            raise self._compose_unsupported(service)
        return self._main
