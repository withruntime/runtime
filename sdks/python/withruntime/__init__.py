"""Runtime Cloud's Python SDK: ``Runtime()`` and ``AsyncRuntime()``, with type hints for the whole API."""

from typing import TYPE_CHECKING, Any

from . import generated as _generated
from ._version import VERSION as __version__
from .generated import __all__  # noqa: F401

if TYPE_CHECKING:
    from .generated import *  # noqa: F401,F403


def __getattr__(name: str) -> Any:
    """A name of the package, read from where it is made at its first use: a product's module loads then, not before."""
    if name in __all__:
        value = globals()[name] = getattr(_generated, name)
        return value
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


def __dir__() -> Any:
    return sorted(set(globals()) | set(__all__))
