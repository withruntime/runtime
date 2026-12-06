"""withruntime.blaxel: Blaxel's SyncSandboxInstance on Runtime. Change `from blaxel.core import` to `from withruntime.blaxel import`; RUNTIME_API_KEY replaces BL_API_KEY, which is never read or sent. Blaxel's async SandboxInstance is SyncSandboxInstance's methods awaited as .aio(...)."""

from withruntime.generated.dropins.blaxel import *  # noqa: F401,F403
