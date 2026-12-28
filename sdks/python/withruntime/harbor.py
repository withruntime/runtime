"""Harbor's benchmarks (Terminal-Bench, SWE-bench and every other dataset it runs) with each trial in a sandbox of its own:

    pip install harbor withruntime
    harbor run -d terminal-bench@2.0 -a oracle --env withruntime.harbor:RuntimeEnvironment

A trial's sandbox boots the task's own image with the CPUs, memory and disk the task asks for, and is deleted when the
trial ends, or within ten minutes of the process that made it dying. A task with a Dockerfile and no published image is
built once for every task that has the same one, its image kept a week for the runs after it. ``--ek create='{"cpu": "max"}'`` adds any field of
``sandboxes.create``, and ``--ek pull_secret=NAME`` pulls each task's image, and what its Dockerfile starts from, by the registry login that secret holds.
"""
import asyncio
import base64
import hashlib
import math
import shlex
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Union

from harbor.environments.base import BaseEnvironment, ExecResult
from harbor.environments.capabilities import EnvironmentCapabilities, EnvironmentResourceCapabilities
from harbor.environments.tar_transfer import (
    extract_dir_from_bytes,
    pack_dir_to_bytes,
    remote_pack_command,
    remote_unpack_command,
)
from harbor.models.task.config import NetworkMode, NetworkPolicy

from withruntime import AsyncRuntime, ImageFile, NetworkRules
from withruntime.adapters import GB_PER_GIB, MEMORY_GB_PER_VCPU, AsyncLease, adelete, create_fields, kept_image

COPY_SECONDS = 600
INLINE_FILES, INLINE_BYTES = 256, 1 << 20
"""The most files, and bytes of them, an image's create takes in the call itself."""
_building: Dict[str, "asyncio.Task[str]"] = {}
"""The images this process builds or found, by name: a task's trials start together and share one build."""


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


class RuntimeEnvironment(BaseEnvironment):
    def __init__(self, *args: Any, create: Optional[Dict[str, Any]] = None, pull_secret: Optional[str] = None, **kwargs: Any) -> None:
        super().__init__(*args, **kwargs)
        self._create, self._pull_secret, self._sandbox, self._lease = create, pull_secret, None, None

    @staticmethod
    def type() -> str:
        return "runtime"

    @classmethod
    def resource_capabilities(cls) -> EnvironmentResourceCapabilities:
        """A task's CPUs and memory are the most its sandbox has; ``--cpus guarantee`` is refused before a trial starts."""
        return EnvironmentResourceCapabilities(cpu_limit=True, memory_limit=True)

    @property
    def capabilities(self) -> EnvironmentCapabilities:
        return EnvironmentCapabilities(
            disable_internet=True, network_allowlist=True, network_allowlist_hostnames=True, dynamic_network_policy=True
        )

    def _validate_definition(self) -> None:
        if (self.environment_dir / "docker-compose.yaml").exists():
            raise ValueError("This task's docker-compose.yaml runs several services; a trial here is one container.")
        if not self.task_env_config.docker_image and not (self.environment_dir / "Dockerfile").is_file():
            raise ValueError("This task has neither a docker_image in its task.toml nor an environment/Dockerfile.")

    async def _image(self, force_build: bool) -> str:
        folder, pulls = self.environment_dir, self.task_env_config.docker_image
        if pulls and not (force_build and (folder / "Dockerfile").is_file()):
            if not self._pull_secret:
                return pulls
            source: Dict[str, Any] = {"image": pulls, "pull_secret": self._pull_secret}
            held = hashlib.sha256(pulls.encode())
        else:
            source, held = _built_from(folder), hashlib.sha256()
            if self._pull_secret:
                source["pull_secret"] = self._pull_secret
            for file in sorted(f for f in folder.rglob("*") if f.is_file()):
                held.update(f"{file.relative_to(folder)} {file.stat().st_mode & 0o111} {file.stat().st_size}\n".encode() + file.read_bytes())
        # By what it holds, never by its task: the 9,644 tasks of code-contests share one environment, so one build.
        name = f"harbor-{held.hexdigest()[:32]}"
        making = _building.get(name)
        if making is None or making.done() and (making.cancelled() or making.exception()):  # a failed one is made again
            _building[name] = asyncio.ensure_future(kept_image(AsyncRuntime(), name, "harbor", force_build, **source))
        return await asyncio.shield(_building[name])

    @staticmethod
    def _reach(policy: NetworkPolicy) -> Optional[List[str]]:
        """What the sandbox may reach: None is everything, and an empty list nothing."""
        return None if policy.network_mode == NetworkMode.PUBLIC else list(policy.allowed_hosts or [])

    async def _apply_network_policy(self, network_policy: NetworkPolicy) -> None:
        await self._sandbox.network.set(allow_outbound=self._reach(network_policy))

    async def start(self, force_build: bool) -> None:
        asked = self.task_env_config
        memory = max(1, (asked.memory_mb or 2048) / 1024 * GB_PER_GIB)
        size: Dict[str, Any] = {
            "vcpu": max(1, int(asked.cpus or 1), math.ceil(memory / MEMORY_GB_PER_VCPU)),
            "memory_gb": memory,
            "disk_gb": max(10, (asked.storage_mb or 10240) / 1024 * GB_PER_GIB),
        }
        reach = self._reach(self.network_policy)
        if reach is not None:
            size["network"] = NetworkRules(allow_outbound=reach)
        fields, renew = create_fields({"image": await self._image(force_build), "user": "root", **size, **(self._create or {})}, "harbor")
        self._sandbox = await AsyncRuntime().sandboxes.create(**fields)
        self._lease = AsyncLease(self._sandbox) if renew else None
        await self.ensure_dirs(self._mount_targets(writable_only=True))
        await self._upload_environment_dir_after_start()

    async def stop(self, delete: bool) -> None:
        sandbox, lease = self._sandbox, self._lease
        self._sandbox = self._lease = None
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
        user = self._resolve_user(user)
        ran = await self._sandbox.exec(
            ["bash", "-c", command],
            cwd=cwd or self.task_env_config.workdir,
            env=self._merge_env(env) or None,
            timeout_seconds=timeout_sec,
            user="root" if user is None else str(user),
        )
        # 124 is what `timeout` says of a command it stopped.
        return ExecResult(stdout=ran.stdout, stderr=ran.stderr, return_code=124 if ran.exit_code is None else ran.exit_code)

    async def _copy(self, command: str) -> None:
        ran = await self.exec(command, timeout_sec=COPY_SECONDS, user="root")
        if ran.return_code:
            raise RuntimeError(f"{command} ended {ran.return_code}: {ran.stderr or ran.stdout}")

    async def upload_file(self, source_path: Union[Path, str], target_path: str) -> None:
        await self._sandbox.files.write(target_path, Path(source_path).read_bytes())

    async def upload_dir(self, source_dir: Union[Path, str], target_dir: str) -> None:
        there = f"/tmp/.up-{uuid.uuid4().hex}.tar.gz"
        packed = await asyncio.to_thread(pack_dir_to_bytes, source_dir, compress=True)
        await self._sandbox.files.write(there, packed.getvalue())
        await self._copy(f"{remote_unpack_command(there, target_dir, no_same_owner=True)} && rm -f {shlex.quote(there)}")

    async def download_file(self, source_path: str, target_path: Union[Path, str]) -> None:
        Path(target_path).parent.mkdir(parents=True, exist_ok=True)
        Path(target_path).write_bytes(await self._sandbox.files.read(source_path))

    async def download_dir(self, source_dir: str, target_dir: Union[Path, str]) -> None:
        there = f"/tmp/.down-{uuid.uuid4().hex}.tar.gz"
        await self._copy(remote_pack_command(source_dir, there))
        await asyncio.to_thread(extract_dir_from_bytes, await self._sandbox.files.read(there), target_dir)
        await self._copy(f"rm -f {shlex.quote(there)}")
