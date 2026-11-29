# CI/CD

Run a repository's checks on a machine with git, Docker, Node, Bun and Python, or as a GitHub Actions runner.

A machine that runs a repository's checks to their end (its `run`) with git, Docker, Node, Bun, Python and a compiler, and is stopped then. As an Actions runner, it starts GitHub's runner for the one job of its just-in-time configuration (`run` `runtime-runner`, `RUNNER_JITCONFIG` in its environment) and stops with it; a job of a GitHub account connected through Runtime's GitHub App gets one by itself.

| Default | Value |
| --- | --- |
| vCPUs | 4 |
| Memory | 16 GiB |
| Disk | 16 GiB, or its image's size when larger |
| Image | `runtime/ci` |

[`POST /v2/ci`](./reference/ci#create-a-ci) takes the same [SandboxCreate](./reference/sandboxes#sandboxcreate) as a [sandbox](./sandboxes); every field overrides a default above. A run costs $0.001 per vCPU-minute while it runs, with 4 GB of memory per vCPU included, billed by the second, and nothing once it ends.

## Run a repository's checks

Give the checks as [`run`](./reference/sandboxes#sandboxcreate), or run them with [`POST /v2/ci/{id}:exec`](./reference/ci#exec) as here.

```ts
import { Runtime } from "withruntime";

const runtime = new Runtime();
const ci = await runtime.ci.create();
try {
  const checks = await ci.exec(
    "git clone --depth 1 https://github.com/python/typing_extensions /workspace/typing_extensions && cd /workspace/typing_extensions/src && python3 -m unittest -q test_typing_extensions && echo checks passed",
    { timeoutSeconds: 300 },
  );
  console.log(checks.exitCode, checks.stdout.trim().split("\n").at(-1)); // 0 checks passed
  if (checks.exitCode !== 0) throw new Error(checks.stderr);
} finally {
  await ci.delete();
}
```

## Run GitHub Actions jobs

In a clone of a private GitHub repository, run:

```bash
npx withruntime ci connect
```

Or name the repository (`npx withruntime ci connect owner/name`), or select **Connect GitHub** in the console's Actions runners page. The command logs this computer in if it has no key, and opens each page that needs you in your browser: Runtime's GitHub App's install page on GitHub, with the repository to choose, and GitHub's approval that its jobs run in your Runtime organization. You must be an owner of the GitHub account and able to create keys in the Runtime organization.

Runtime's GitHub App never changes a workflow file. The command commits the change with this computer's own git and pushes it as the branch `runtime/run-ci-on-runtime`, without touching your working tree or your branch; over HTTPS, your GitHub credentials need the `workflow` scope (`gh auth refresh -s workflow`). The console shows the same change as a patch to push yourself. Runtime then opens a pull request from that branch, **Run CI on Runtime**, that changes only `runs-on` lines: each GitHub-hosted Linux x64 runner (`ubuntu-latest`, `ubuntu-24.04`, `ubuntu-22.04`, `ubuntu-20.04`, `ubuntu-slim`) becomes `runtime`. macOS, Windows and ARM jobs, runner groups, and labels set by an expression are left as they are, and the pull request lists each with the reason. Its description gives the last 30 days of the repository's jobs that it moves, priced on GitHub and on Runtime. The pull request's own checks run on Runtime; the command prints its link and its first check's, then exits. Merge it to run every job on Runtime.

To change a workflow by hand instead, set `runs-on` to a Runtime size:

```yaml
jobs:
  test:
    runs-on: runtime # was: ubuntu-latest
```

| `runs-on` | vCPUs | Memory | Disk |
| --- | --- | --- | --- |
| `runtime`, `runtime-2cpu` | 2 | 8 GB | 40 GB |
| `runtime-4cpu` | 4 | 16 GB | 80 GB |
| `runtime-8cpu` | 8 | 32 GB | 160 GB |
| `runtime-16cpu` | 16 | 64 GB | 160 GB |

`self-hosted`, `linux` and `x64` may be listed beside the size, and a label of Blacksmith, BuildJet, Depot, WarpBuild, Ubicloud, Namespace or RunsOn for Linux on x64 runs unchanged on the nearest Runtime size. Jobs run only for private repositories: anyone can open a pull request on a public one. Each queued job gets a CI machine of its own, with none of your organization's secrets (the job's secrets come from GitHub), named `github-job-<random>`; it runs one job, whichever queued job of its labels GitHub gives it, and is deleted when that job completes. The connection is a key named `GitHub Actions (<account>)` in your organization, which may only create and delete CI machines and spends at most $100 in any 24 hours until you raise its cap ([keys](./keys)). Revoking it disconnects the account, as does removing the App on GitHub.

A job that calls the Runtime API needs no Runtime key stored in the repository: give it `permissions: id-token: write` and a key's ID in `RUNTIME_KEY_ID`, and the CLI and SDKs get a key for an hour with the job's own OpenID Connect token ([keys for GitHub Actions jobs](./keys#keys-for-github-actions-jobs)).

## Checks without a workflow

In a repository with no workflow, Runtime's GitHub App runs the checks itself and reports them as a check run named `Runtime` on each pull request from the repository (not from a fork) and on each queue group. It runs them only if the pull request's base branch has a file `.runtime/checks.sh`, or has no files in `.github/workflows` and no configuration of another CI (such as `.circleci/`, `.travis.yml` or `Jenkinsfile`), so no change is checked twice.

The checks run in a copy of the repository's warm machine, which is kept at the default branch's last commit with its dependencies installed, so a check builds only the change. In the copy, the App checks out the commit and runs `.runtime/checks.sh` from it. Without that file, it runs the commands the repository's files call for, stopping at the first that fails:

| File | Commands |
| --- | --- |
| `Cargo.toml` | `cargo test --workspace` (`--locked` with a `Cargo.lock`) |
| `package.json` with a `test` script | The install command of its lockfile's package manager (npm, pnpm, Yarn or Bun), then its `test` script |
| `go.mod` | `go test ./...` |
| A Python project with `tests/`, `test/`, `conftest.py` or `pytest.ini` | `uv run pytest` with a `uv.lock`; otherwise `python3 -m pytest`, after `pip3 install -r requirements.txt` if there is one |

`.runtime/checks.sh` runs in the repository's root with these variables set:

| Variable | Value |
| --- | --- |
| `RUNTIME_COMMIT` | The commit being checked. |
| `RUNTIME_BASE` | The commit of the base branch it is compared to. |
| `RUNTIME_CHANGED` | A file that lists the paths the commit changed from `RUNTIME_BASE`, one per line. |
| `RUNTIME_TOUCH` | A path where the checks may write what the change touched, as `{"crates": [...], "files": [...]}`. The App publishes it as the check run `runtime/touch`, which the queue reads to land a group without testing it again after an unrelated change. |

Exit status 0 passes the check; any other status fails it. The check run shows the commands, how long they took and the last lines of their output. When a command fails, the App runs each test that failed twice more (the whole command when its test names cannot be read from its output, as with `.runtime/checks.sh`): if every one passes both times, the check passes and names them as flaky. More than five failed tests are never run again. To run it again, select **Re-run** on the check in GitHub. A check runs for at most an hour. When no server has room, or your organization is at its running vCPU limit, the check stays queued and starts when there is room. Its copy is deleted when it ends, and its time is billed as any CI machine's.

## Merge pull requests in a queue

Runtime's GitHub App can merge pull requests through a queue on any GitHub plan, so a branch is never broken by two changes that pass on their own but fail together. The queue is off in a repository until a pull request there has the `runtime-queue` label; until then the App does nothing new in it.

1. Run your checks on the queue's branches as well as on pull requests:

```yaml
on:
  pull_request:
  merge_group: # GitHub's own merge queue, if you use it
  push:
    branches: ['runtime-queue/**']
```

2. If a ruleset or branch protection rule restricts pushes to the branch, add Runtime's GitHub App to its bypass list. The App moves the branch only to a commit whose checks passed.
3. Add the label `runtime-queue` to a pull request to queue it, or `runtime-queue-urgent` to queue it ahead of the others.

Each branch that pull requests merge into has a queue of its own, set by that branch's own settings file. The App queues a pull request only if it comes from a branch of the same repository (not a fork), was labeled by someone with write access, and is mergeable under your rules: its required reviews and checks pass.

The App merges up to 10 queued pull requests, oldest first, into a group on a branch named `runtime-queue/<branch>/...`, and your workflow runs on it once. Each group is merged onto the group ahead of it, so it is tested with every change that lands before it, and up to 4 groups are tested at once. An urgent pull request is merged onto the branch's tip alone and lands first. When every required status check of the branch passes on a group (every check, if none is required) and the groups ahead of it have landed, the App fast-forwards the branch to it, and GitHub marks each of its pull requests as merged. If a check fails, the App tests the first half of the group alone, and so on, until it finds the pull request that fails; that pull request leaves the queue, with a comment that names the failed check, and the groups behind it are merged again without it. A pull request that does not merge cleanly leaves the queue the same way. A new push to a queued pull request starts its group again, and the groups behind it.

The App makes its merges on a branch named `runtime-queue-building/<branch>/merges`, whose every commit says `[skip ci]`, so no workflow runs there.

### Queue settings

A file `.github/runtime-queue.json` on the branch sets its queue, as in `{"group": 1, "fromBase": [".github/", "ci/"]}`. The App reads it from the branch alone, never from a pull request. Each field is optional.

| Field | Default | What it does |
| --- | --- | --- |
| `group` | `10` | The most pull requests in one group, 1 to 10. |
| `auto` | `false` | Every ready pull request from the repository waits in the queue, labeled or not. |
| `workflow` | Every check | The one workflow whose checks judge a group, such as `.github/workflows/ci.yml`. |
| `fromBase` | None | Paths whose files a group's checks take from the branch, never from its pull requests: your workflow and the scripts that judge a change. A folder ends in `/`. The `workflow` is always among them. |
| `approvers` | None | Logins, one of whom must approve exactly a pull request's head before it lands when it changes `.github/` or another path that judges a change. |

With `fromBase`, a group's branch holds one more commit, `Checks from <branch>'s <paths> at <commit>`, in which those paths are as they are on the branch: your workflow runs the branch's workflow and scripts on the change, so a pull request cannot change or skip its own checks. The group under that commit is what lands, with the pull request's own versions of those paths, which judge the groups after it.

The queue needs the App's read access to commit statuses (for a CI that reports statuses rather than check runs). Installations from before the queue are asked by GitHub to accept it.

To run a job on a machine you create yourself, create a CI machine with [`run`](./reference/sandboxes#sandboxcreate) set to `runtime-runner` and the job's just-in-time configuration from GitHub (`POST /repos/{owner}/{repo}/actions/runners/generate-jitconfig`) in `RUNNER_JITCONFIG` ([`env`](./reference/sandboxes#sandboxcreate)). It runs that one job, then stops.

## Next steps

- Every call on a CI machine: [Ci](./reference/ci).
- Run checks on a schedule: [jobs](./jobs).

## Over MCP

An agent with [Runtime's MCP server](./mcp) makes one with `runtime_machines_create` and `"product": "ci"`, runs a command in it with `runtime_machines_exec` (`cmd`: text, run by `bash -lc`, or `sh -lc` in an image without bash), and puts a file in it with `runtime_machines_write` (`path`, and `text`, or `data` in base64). `runtime_machines_delete` deletes it.

## Give this to your agent

Paste this into your coding agent:

> Read https://withruntime.com/docs/ci.md. Run this repository's tests on a Runtime CI machine: create it with `run` set to clone the repository and run the tests, wait for it to stop, and print its exit code and the last lines of its output.
>
> This page as Markdown: https://withruntime.com/docs/ci.md
