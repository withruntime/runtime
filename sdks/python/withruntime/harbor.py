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
import base64
import hashlib
import math
import re
import shlex
import shutil
import tempfile
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Union

from harbor.environments.base import BaseEnvironment, ExecResult
from harbor.environments.capabilities import EnvironmentCapabilities, EnvironmentResourceCapabilities
from harbor.environments.compose_service_ops import ComposeServiceOpsMixin
from harbor.environments.definition import should_use_prebuilt_docker_image
from harbor.environments.dind_compose import DinDComposeOps
from harbor.environments.docker import (
    COMPOSE_BUILD_PATH,
    COMPOSE_PREBUILT_PATH,
    ENV_COMPOSE_NAME,
    RESOURCES_COMPOSE_NAME,
    self_bind_mount,
    write_mounts_compose_file,
    write_resources_compose_file,
)
from harbor.environments.docker.compose_env import ComposeInfraEnvVars, legacy_log_mount_env_vars, merge_compose_env
from harbor.environments.tar_transfer import (
    extract_dir_from_bytes,
    pack_dir_to_bytes,
    remote_pack_command,
    remote_unpack_command,
)
from harbor.models.task.config import NetworkMode, NetworkPolicy

from withruntime import AsyncRuntime, ImageFile, NetworkRules, NotFoundError
from withruntime.adapters import GB_PER_GIB, IMAGE_SECONDS, MEMORY_GB_PER_VCPU, AsyncLease, adelete, create_fields, kept_image

COPY_SECONDS = 600
SERVICES_GB = 2
"""The memory a sandbox of several services has beside its task's own: for its Docker and the services."""
BUILDER = {"vcpu": 4, "memory_gb": 16, "disk_gb": 120}
"""The sandbox that builds a task's services. A trial started from its disk has as large a one, and the memory its own task
asks for."""
UNPACKED = """python3 - <<'X'
import json
path = "/etc/docker/daemon.json"
said = json.load(open(path))
said["features"] = {**said.get("features", {}), "containerd-snapshotter": False}
json.dump(said, open(path, "w"), indent=2)
X"""
"""Docker's classic store, which holds a layer once: its other packs each layer as it is built and keeps both. One build of
PyTorch took 145 s and 14 GB of disk against 381 s and 32 GB (4 vCPUs, 28 December 2026)."""
SERVICES_AT = "/opt/harbor"
COMPOSE = "docker-compose.yaml"
INLINE_FILES, INLINE_BYTES = 256, 1 << 20
"""The most files, and bytes of them, an image's create takes in the call itself."""
_building: Dict[str, "asyncio.Task[str]"] = {}
"""The images this process builds or found, by name: a task's trials start together and share one build."""


def _above(environment: Path, line: str = "") -> bool:
    """Whether the task's compose file names a folder above its environment, on a ``line`` such as ``context:``."""
    compose = environment / COMPOSE
    return compose.exists() and re.search(rf"^\s*(- )?{line}[^#\n]*(\.\./|/\.\.)", compose.read_text(encoding="utf-8"), re.M) is not None


def _held(folder: Path) -> bytes:
    """What names a build of ``folder``: each file's path, size, bytes and whether it runs."""
    held = hashlib.sha256()
    for file in sorted(f for f in folder.rglob("*") if f.is_file()):
        held.update(f"{file.relative_to(folder)} {file.stat().st_mode & 0o111} {file.stat().st_size}\n".encode() + file.read_bytes())
    return held.digest()


def _built_from(folder: Path) -> Dict[str, Any]:
    """What ``images.create`` builds ``folder``'s Dockerfile from: its files in the call itself where they fit it, else
    the folder uploaded."""
    held = sorted(folder.rglob("*"))
    files = [f for f in held if f.is_file() and f != folder / "Dockerfile"]
    whole = not any(f.is_symlink() or f.name == ".dockerignore" or f.is_dir() and not any(f.iterdir()) for f in held)
    if not whole or len(files) > INLINE_FILES or sum(f.stat().st_size for f in files) > INLINE_BYTES:
        return {"pack": lambda: pack_dir_to_bytes(folder, compress=True).getvalue()}
    given = [
        ImageFile(path=f.relative_to(folder).as_posix(), content=base64.b64encode(f.read_bytes()).decode(), encoding="base64", mode=f.stat().st_mode & 0o777)
        for f in files
    ]
    return {"dockerfile": (folder / "Dockerfile").read_text(encoding="utf-8"), **({"files": given} if given else {})}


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

    async def upload_dir(self, source_dir: Union[Path, str], target_dir: str) -> None:
        there = f"/tmp/.up-{uuid.uuid4().hex}.tar.gz"
        packed = await asyncio.to_thread(pack_dir_to_bytes, source_dir, compress=True)
        await self._sandbox.files.write(there, packed.getvalue())
        await self.must(f"{remote_unpack_command(there, target_dir, no_same_owner=True)} && rm -f {shlex.quote(there)}")

    async def download_file(self, source_path: str, target_path: Union[Path, str]) -> None:
        Path(target_path).parent.mkdir(parents=True, exist_ok=True)
        Path(target_path).write_bytes(await self._sandbox.files.read(source_path))

    async def download_dir(self, source_dir: str, target_dir: Union[Path, str]) -> None:
        there = f"/tmp/.down-{uuid.uuid4().hex}.tar.gz"
        await self.must(remote_pack_command(source_dir, there))
        await asyncio.to_thread(extract_dir_from_bytes, await self._sandbox.files.read(there), target_dir)
        await self.must(f"rm -f {shlex.quote(there)}")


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
        self._vars = merge_compose_env(user_env=env._startup_env(), infra_env=infra, logger=env.logger)
        files = [RESOURCES_COMPOSE_NAME, (COMPOSE_PREBUILT_PATH if self._pulls else COMPOSE_BUILD_PATH).name]
        if (env.environment_dir / COMPOSE).exists():
            files.append(f"../task/{env.environment_dir.name}/{COMPOSE}")
        # In Harbor's own order: a later file wins.
        files += [f"extra-{n}.yaml" for n in range(len(env.extra_docker_compose_paths))] + ["mounts.json", ENV_COMPOSE_NAME]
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
        await self._stage_env_compose_file(f"{SERVICES_AT}/compose")
        environment = self._env.environment_dir
        if _above(environment):
            with tempfile.TemporaryDirectory() as held:
                # The task's folder as Docker finds it beside Harbor, its answers and its checks empty: no agent may read them.
                hidden = [str(environment.parent / name) for name in ("solution", "tests")]
                bare = lambda folder, names: names if folder in hidden else []  # noqa: E731
                await asyncio.to_thread(shutil.copytree, environment.parent, f"{held}/task", symlinks=True, ignore=bare)
                await self._host.upload_dir(Path(held, "task"), f"{SERVICES_AT}/task")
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
        await self._host.must(UNPACKED)
        await self._stage()
        seconds = round(self._env.task_env_config.build_timeout_sec)
        await self._must("build", seconds=seconds)
        await self._must("pull", "--ignore-buildable", "--policy", "missing", seconds=seconds)
        await self._host.must(f"docker builder prune -af && rm -rf {SERVICES_AT} && systemctl stop docker.socket docker containerd && sync")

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
            held = hashlib.sha256(f"services {force_build} {pulls} {sorted(self._startup_env().items())}\n".encode())
            for path in self.extra_docker_compose_paths:
                held.update(Path(path).read_bytes())
            source = {}
        elif pulls and not (force_build and (folder / "Dockerfile").is_file()):
            if not self._pull_secret:
                return pulls
            source: Dict[str, Any] = {"image": pulls, "pull_secret": self._pull_secret}
            held = hashlib.sha256(pulls.encode())
        else:
            source, held = _built_from(folder), hashlib.sha256()
            if self._pull_secret:
                source["pull_secret"] = self._pull_secret
        if self._uses_compose or "image" not in source:
            # The whole task where a service is built from above its environment.
            held.update(_held(folder.parent if _above(folder, r"(build|context|dockerfile)\s*:") else folder))
        # By what it holds, never by its task: the 9,644 tasks of code-contests share one environment, so one build.
        name = f"harbor-{held.hexdigest()[:32]}"
        making = _building.get(name)
        if making is None or making.done() and (making.cancelled() or making.exception()):  # a failed one is made again
            made = kept_image(AsyncRuntime(), name, "harbor", force_build, **source) if source else self._kept_services(name, force_build)
            _building[name] = asyncio.ensure_future(made)
        return await asyncio.shield(_building[name])

    async def _kept_services(self, name: str, again: bool) -> str:
        """The disk of a sandbox that has the images this task's services run, kept as an image each of its trials starts from."""
        if not again:
            try:
                return (await AsyncRuntime().images.get(name)).id
            except NotFoundError:
                pass
        # A login scoped to this label is what pulls them's alone: no trial carries it.
        login = {"secrets": [self._pull_secret]} if self._pull_secret else {}
        fields, _ = create_fields({"user": "root", **BUILDER, **login}, "harbor-builder")
        sandbox = await AsyncRuntime().sandboxes.create(**fields)
        lease = AsyncLease(sandbox)
        try:
            await _Services(self, sandbox, again).build()
            return (await sandbox.snapshot(image=name, delete_after_seconds=IMAGE_SECONDS, labels={"created_by": "harbor"})).id
        finally:
            lease.end()
            await adelete(sandbox)

    @staticmethod
    def _reach(policy: NetworkPolicy) -> Optional[List[str]]:
        """What the sandbox may reach: None is everything, and an empty list nothing."""
        return None if policy.network_mode == NetworkMode.PUBLIC else list(policy.allowed_hosts or [])

    async def _apply_network_policy(self, network_policy: NetworkPolicy) -> None:
        await self._sandbox.network.set(allow_outbound=self._reach(network_policy))

    async def start(self, force_build: bool) -> None:
        asked, services = self.task_env_config, self._uses_compose
        memory = max(1, (asked.memory_mb or 2048) / 1024 * GB_PER_GIB) + (SERVICES_GB if services else 0)
        size: Dict[str, Any] = {
            "vcpu": max(1, int(asked.cpus or 1), math.ceil(memory / MEMORY_GB_PER_VCPU)),
            "memory_gb": memory,
            "disk_gb": max(10, (asked.storage_mb or 10240) / 1024 * GB_PER_GIB),
        }
        reach = self._reach(self.network_policy)
        image = await self._image(force_build)
        if reach is not None:
            size["network"] = NetworkRules(allow_outbound=reach)
        fields, renew = create_fields({"image": image, "user": "root", **size, **(self._create or {})}, "harbor")
        self._sandbox = await AsyncRuntime().sandboxes.create(**fields)
        self._lease = AsyncLease(self._sandbox) if renew else None
        if services:
            self._main = _Services(self, self._sandbox, force_build)
            await self._main.up()
        else:
            self._main = _Host(self._sandbox)
        await self.ensure_dirs(self._mount_targets(writable_only=True))
        await self._upload_environment_dir_after_start()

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
