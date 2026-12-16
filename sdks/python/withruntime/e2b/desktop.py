"""withruntime.e2b.desktop: e2b-desktop's Sandbox on a Runtime desktop. Change `from e2b_desktop import` to `from withruntime.e2b.desktop import`; RUNTIME_API_KEY replaces E2B_API_KEY, which is never read or sent. Its screen is 1280x800, always shown through noVNC (stream.get_url)."""

from withruntime.generated.dropins.e2b_desktop import *  # noqa: F401,F403
