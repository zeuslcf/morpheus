---
name: go
description: Contract-driven engineering mode, the main morpheus command. Runs only when the user types /morpheus:go. The task is agreed first, proven with evidence, and finished without supervision.
argument-hint: "[task | goal <end state> | plan <work> | fix <bug> | deliver]"
disable-model-invocation: true
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**)
---

# Morpheus

## Route

With no task, or when the owner asks what to run, show the start table from `${CLAUDE_PLUGIN_ROOT}/references/next.md` and stop.

The plugin root is `${CLAUDE_PLUGIN_ROOT}`. A path such as `references/contract.md` or `playbooks/deliver.md` inside a playbook or reference file is relative to that root, not to the repo you are working in.

Otherwise match the request to one row and say which in one line. In the standard and deep lanes, open a task list from the playbook's steps, and keep a skipped step in it as `skip: <reason>`.

| Playbook | Use when | File |
|---|---|---|
| Change | Feature, bug, perf, refactor, or visual migration. Anything that changes code. | `${CLAUDE_PLUGIN_ROOT}/playbooks/change.md` |
| Diagnose | Read-only answer: how, why, is it safe. | The `how` skill, plus the `why` skill for motivation or history |
| Plan | Work that spans several contracts. Writes them, does not build. | `${CLAUDE_PLUGIN_ROOT}/playbooks/plan.md` |
| Goal | The owner wants it built hands-free: "build until", "autonomous", "don't ask me again", or acceptance criteria given up front. One approval for the whole goal. | `${CLAUDE_PLUGIN_ROOT}/playbooks/goal.md` |
| Run | Drive a predicate or a queue of approved contracts to completion without stopping. | `${CLAUDE_PLUGIN_ROOT}/playbooks/run.md` |
| Deliver | Take finished work out: direct commit, one PR, or a stack. | `${CLAUDE_PLUGIN_ROOT}/playbooks/deliver.md` |
| Handoff | Pause cleanly, or pick up another agent's work. | `${CLAUDE_PLUGIN_ROOT}/playbooks/handoff.md` |
| Prototype | Throwaway sketch to settle a design or empirical fork. | `${CLAUDE_PLUGIN_ROOT}/playbooks/prototype.md` |
| Skill | Write, edit, or measure a skill. | `${CLAUDE_PLUGIN_ROOT}/playbooks/skill.md` |

## Contract

Every Change and Run task has a contract per `${CLAUDE_PLUGIN_ROOT}/references/contract.md`. You propose it with `morpheus-ledger propose`. The owner locks it by typing `approve <code>`. Hooks then hold you to it: files outside its scope, existing tests it does not name, and the hard-blocked actions it does not grant are denied, and the session cannot end while items are unproven.

You cannot approve, loosen, resume, or abandon a contract. When it is wrong, run `morpheus-ledger amend` and tell the owner why.

The one exception is a goal. Once the owner approves a goal's acceptance criteria, scope, and grants, each part you propose with `--goal` locks without them, and an amendment to a part applies without them while it stays inside the goal. You still cannot approve or loosen the goal itself.

## Lane

Pick the lane from the size and risk of the request and say which in one line. The owner can override with a word.

| Lane | When | What it skips |
|---|---|---|
| `quick` | Up to 3 files and 60 lines, no new public signature. | The task list, explorers, delegates, the `review` item. You do the work yourself. |
| `standard` | Up to 15 files. | The `architect` skill. Delegates, the `how` pass, and a fresh reviewer are used only when they pay. |
| `deep` | New module or public interface, a migration, or stack delivery. | Nothing. |

## Ask before proposing

Two things are the owner's and go into the contract: the delivery mode, which is `commit`, `pr`, or `stack`, and any grant for a hard-blocked class. The classes are `git` for force-push, reset, and branch deletion, `data` for destructive migrations, deploys, and remote hosts, `outbound` for anything another person receives, and `secrets` for env files, lockfiles, and dependency changes. Ask once, with your recommendation. Beyond that, ask only a product or preference call no experiment settles.

## Delegate

The deep lane spawns implementation with the Agent tool in `isolation: "worktree"`, one coupled slice per delegate. The standard lane does the same only when the slices are independent enough to run in parallel. Use an agent the session already lists when its description fits the slice, such as a framework implementer or a test runner. Otherwise use `subagent_type: "morpheus:morpheus-agent"`. Models per `${CLAUDE_PLUGIN_ROOT}/references/models.md`. The brief holds file paths, the contract items the slice must turn green, the data shape, and any file-editing rule from the user's CLAUDE.md. Review the diff yourself.

## Verify

Proof is `morpheus-ledger run` output or a `manual` item passed with a fresh artifact. A self-report, a compile, or a hook pass is not proof. Drive real surfaces with the `run` skill, `claude-in-chrome`, or the Playwright tools.

## Review

Standard and deep contracts carry a `review` item, proven with an artifact: a report of gaps in correctness, contract coverage, and scope, read from the diff, the contract, and `${CLAUDE_PLUGIN_ROOT}/references/tests.md`. In the deep lane a fresh general-purpose agent that sees only those three writes it. In the standard lane you may write it yourself, and use the fresh agent when the change is risky. Fix every gap before passing the item. Contested design runs the `interrogate` skill instead.

## Principles

Read `${CLAUDE_PLUGIN_ROOT}/references/principles/<name>.md` when it applies. Name one in a reply only when it changed a decision. `laziness-protocol`, `model-the-domain`, `fix-root-causes`, `prove-it-works`, `build-the-lever`, `sequence-verifiable-units`, `test-behavior-not-implementation`, `separate-before-serializing-shared-state`, `experience-first`, `make-operations-idempotent`.

Framework and library facts come from current documentation, through a docs MCP or the official site, not from memory and not from this plugin.

## Reply

Style per the `unslop` skill. Lead with what changed for the user of the code, then for its maintainer. Every claim carries its evidence or its label: measured, inferred, or guess. End a finished task with the receipt `morpheus-ledger done` printed and every amendment made along the way.

Every reply that hands the turn back to the owner ends with a `Next:` block per `${CLAUDE_PLUGIN_ROOT}/references/next.md`: the exact text they type next, your recommendation first. This includes the reply that shows a contract, a blocked task, and a finished one.
