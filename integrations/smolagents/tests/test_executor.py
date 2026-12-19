"""RuntimeExecutor against a fake sandbox whose interpreter answers in the
shapes withruntime 1.x gives (CodeRun, CodeResult, CodeError)."""
import base64
import gc
import io
import unittest
from types import SimpleNamespace

import PIL.Image
from smolagents import CodeAgent, FinalAnswerTool
from smolagents.models import ChatMessage, MessageRole, Model
from smolagents.utils import AgentError

import smolagents_withruntime as module
from smolagents_withruntime import RuntimeExecutor


def png():
    out = io.BytesIO()
    PIL.Image.new("RGB", (2, 2)).save(out, format="PNG")
    return base64.b64encode(out.getvalue()).decode()


def result(main=True, **forms):
    fields = dict.fromkeys(["text", "html", "markdown", "json", "png", "jpeg", "svg", "latex"])
    return SimpleNamespace(main=main, **{**fields, **forms})


def ran(results=(), stdout="", status="ok", error=None):
    return SimpleNamespace(status=status, stdout=stdout, stderr="", results=list(results), error=error)


def failed(name, value, traceback=""):
    return ran(status="error", error=SimpleNamespace(name=name, value=value, traceback=traceback))


class FakeSandbox:
    def __init__(self, answers=()):
        self.id, self.runs, self.answers, self.deleted, self.respond = "sbx-1", [], list(answers), 0, None

    def run_code(self, code, *, language=None, timeout_seconds=None):
        self.runs.append((code, language, timeout_seconds))
        if self.respond:
            return self.respond(code)
        return self.answers.pop(0) if self.answers else ran()

    def update(self, **fields):
        return self

    def delete(self):
        self.deleted += 1


class Made:
    """Sandbox.create stood in for, handing out `made` and keeping the fields it was given."""

    def __init__(self, made):
        self.made, self.fields = made, None

    def __enter__(self):
        self.original = module.Sandbox
        module.Sandbox = type("S", (), {"create": staticmethod(self.create)})
        return self

    def create(self, **fields):
        self.fields = fields
        return self.made

    def __exit__(self, *exc):
        module.Sandbox = self.original


class Executor(unittest.TestCase):
    def test_the_main_result_and_logs(self):
        sbx = FakeSandbox([ran([result(text="42")], stdout="hi\n")])
        out = RuntimeExecutor(sandbox=sbx)("x * 21")
        self.assertEqual((out.output, out.logs, out.is_final_answer), ("42", "hi\n", False))
        self.assertEqual(sbx.runs[-1][1:], ("python", 50))

    def test_a_figure_without_a_main_result_comes_back_as_an_image(self):
        sbx = FakeSandbox([ran([result(main=False, png=png())])])
        self.assertIsInstance(RuntimeExecutor(sandbox=sbx)("plt.show()").output, PIL.Image.Image)

    def test_json_results_are_values(self):
        sbx = FakeSandbox([ran([result(json='{"a": 1}', text="{'a': 1}")])])
        self.assertEqual(RuntimeExecutor(sandbox=sbx)("d").output, {"a": 1})

    def test_an_error_raises_with_its_traceback(self):
        sbx = FakeSandbox([failed("ZeroDivisionError", "division by zero", "Traceback ...\n")])
        with self.assertRaisesRegex(AgentError, "ZeroDivisionError\ndivision by zero\nTraceback"):
            RuntimeExecutor(sandbox=sbx)("1/0")

    def test_a_step_past_its_time_raises(self):
        sbx = FakeSandbox([ran(status="timeout")])
        with self.assertRaisesRegex(AgentError, "did not finish: timeout"):
            RuntimeExecutor(sandbox=sbx, timeout_seconds=600)("while True: pass")
        self.assertEqual(sbx.runs[-1][2], 50)

    def test_the_final_answer_exception_is_the_answer(self):
        executor = RuntimeExecutor(sandbox=FakeSandbox())
        executor.send_tools({"final_answer": FinalAnswerTool()})
        from smolagents.serialization import SafeSerializer
        executor.sandbox.answers.append(failed("FinalAnswerException", SafeSerializer.dumps("done", allow_pickle=False)))
        out = executor("final_answer('done')")
        self.assertEqual((out.output, out.is_final_answer), ("done", True))

    def test_packages_install_into_the_interpreters_python(self):
        sbx = FakeSandbox()
        executor = RuntimeExecutor(["numpy", "pillow"], sandbox=sbx)
        self.assertEqual(executor.installed_packages, ["numpy", "pillow"])
        self.assertIn("[sys.executable, '-m', 'pip', 'install', '--quiet', *['numpy', 'pillow']]", sbx.runs[0][0])
        # 2 October 2026: without it the package was installed but not importable.
        self.assertIn("site.addsitedir(site.getusersitepackages())", sbx.runs[0][0])

    def test_cleanup_deletes_only_a_sandbox_it_created(self):
        given = FakeSandbox()
        RuntimeExecutor(sandbox=given).cleanup()
        self.assertEqual(given.deleted, 0)
        made = FakeSandbox()
        with Made(made) as m:
            executor = RuntimeExecutor(vcpu=2, memory_mib=4096)
            executor.cleanup()
            executor.cleanup()
        self.assertEqual(made.deleted, 1)
        self.assertEqual(m.fields, {"vcpu": 2, "memory_gb": 4.294967296, "delete_after_seconds": 600,
                                    "labels": {"created_by": "smolagents"}})

    def test_garbage_collection_deletes_the_sandbox_it_made(self):
        made = FakeSandbox()
        with Made(made):
            executor = RuntimeExecutor()
        del executor
        gc.collect()
        self.assertEqual(made.deleted, 1)

    def test_a_failed_install_deletes_the_sandbox_it_made(self):
        made = FakeSandbox([failed("RuntimeError", "pip install exited with 1")])
        with Made(made), self.assertRaises(AgentError):
            RuntimeExecutor(["nosuchpackagezz"])
        self.assertEqual(made.deleted, 1)


class ScriptedModel(Model):
    def __init__(self, replies):
        super().__init__(model_id="scripted")
        self.replies = list(replies)

    def generate(self, messages, stop_sequences=None, **kwargs):
        return ChatMessage(role=MessageRole.ASSISTANT, content=self.replies.pop(0))


class InACodeAgent(unittest.TestCase):
    def test_a_code_agent_runs_its_steps_in_the_executor_and_its_cleanup_deletes_the_sandbox(self):
        from smolagents.serialization import SafeSerializer
        made = FakeSandbox()
        made.respond = lambda code: (
            failed("FinalAnswerException", SafeSerializer.dumps(42, allow_pickle=False))
            if code.strip() == "final_answer(6 * 7)" else ran())
        with Made(made):
            executor = RuntimeExecutor()
        with CodeAgent(tools=[], model=ScriptedModel(["<code>\nfinal_answer(6 * 7)\n</code>"]),
                       executor=executor, max_steps=2) as agent:
            self.assertEqual(agent.run("6 times 7?"), 42)
        self.assertTrue(any("final_answer(6 * 7)" in code for code, _, _ in made.runs))
        self.assertEqual(made.deleted, 1)


if __name__ == "__main__":
    unittest.main()
