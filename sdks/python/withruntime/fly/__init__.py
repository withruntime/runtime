"""withruntime.fly: Fly's Sprites on Runtime. Change `from sprites import` to `from withruntime.fly import`; RUNTIME_API_KEY replaces SPRITE_TOKEN, which is never read or sent. A sprite is a Runtime sandbox found by its name; a run's stdout and stderr are text."""

from withruntime.generated.dropins.fly import *  # noqa: F401,F403
