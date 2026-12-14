"""Runtime sandbox integration for LangChain Deep Agents.

Runtime (https://withruntime.com) runs each sandbox isolated, with its own kernel, memory and disk.
`RuntimeSandbox` is a Deep Agents `BaseSandbox`, so the agent's `execute`,
`ls`, `read_file`, `write_file`, `edit_file`, `glob` and `grep` tools run in
the sandbox::

    from deepagents import create_deep_agent
    from withruntime import Sandbox

    from langchain_withruntime import RuntimeSandbox

    with Sandbox.create() as sbx:  # deleted when the block ends
        agent = create_deep_agent(backend=RuntimeSandbox(sbx))

`RuntimeProvider` creates and deletes sandboxes for Deep Agents Code
(`dcode --sandbox runtime`).
"""

from langchain_withruntime._version import __version__
from langchain_withruntime.provider import RuntimeProvider
from langchain_withruntime.sandbox import RuntimeSandbox

__all__ = ["RuntimeProvider", "RuntimeSandbox", "__version__"]
