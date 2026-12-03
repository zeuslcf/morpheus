<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo/mark-dark.svg">
    <img src="assets/logo/mark-light.svg" width="96" height="96" alt="morpheus logo">
  </picture>
</p>

# morpheus

A contract-bound software factory for Claude Code. The agent proposes what it will build and how each part is proven. You approve it. Hooks then hold the agent to that contract until every item has recorded proof.

Use it when you want an agent to finish real work without drifting out of scope, weakening tests, or calling it done early.

## Install

```bash
claude plugin marketplace add zeuslcf/morpheus
claude plugin install morpheus@morpheus
```

This installs the latest [release](https://github.com/zeuslcf/morpheus/releases). To update later: `claude plugin marketplace update morpheus`, then `claude plugin update morpheus@morpheus`.

Needs `node` 20+ and `git`. `gh` only for PR delivery. No packages. Tested on macOS and Linux.

## How it works

```mermaid
stateDiagram-v2
    direction LR
    [*] --> proposed: /morpheus#colon;go your task
    proposed --> running: you type approve CODE
    running --> blocked: agent needs you
    blocked --> running: you type resume
    running --> done: every check re-runs, diff audited
    done --> [*]
```

Until you approve, the agent cannot edit a file. After that it cannot leave the contract's scope, edit tests the contract does not name, stop with items unproven, or run destructive git, deploys, outbound messages, or dependency changes without a grant you gave.

## Where to start

| You have | Type |
|---|---|
| A new project, empty repo | `/morpheus:go plan <what you are building>` |
| A new project, stack or shape undecided | `/morpheus:go prototype <the open question>`, then plan |
| Code you do not know yet | `/morpheus:how <subsystem>` |
| A feature that fits one PR | `/morpheus:go <the feature>` |
| A feature with a new module or public interface | `/morpheus:architect <the feature>`, then `/morpheus:go <the feature>` |
| A feature too large for one PR | `/morpheus:go plan <the feature>` |
| Something you want built hands-free | `/morpheus:go goal <the end state you want>` |
| A bug | `/morpheus:go fix <symptom, and how to reproduce it>` |
| Finished work to ship | `/morpheus:go deliver` |
| A task from an earlier session | `attach <task>` |

Type `/morpheus:go` alone to see this table in the session. `/go` is the short form when no other plugin has a command of that name. After that you do not need it: every reply ends with a `Next:` block that gives the exact text to type, with the recommended option first.

```
Next:
- `approve 3fa9` locks this contract and starts the build. Add `away` to leave it unattended.
- `release` drops it.
```

The full map of what follows each step is in [references/next.md](references/next.md).

## Hands-free builds

`/morpheus:go goal <the end state you want>` is for work you do not want to supervise. The agent asks you questions until the end state is testable, then shows one goal: the acceptance criteria, each with the command or proof that decides it, the paths it may touch, and how it delivers. You type `approve <code>` once.

After that it splits the goal into contracts, starts each one itself, and keeps going until every criterion passes. A part it cannot finish is marked blocked with the reason, and it carries on with the rest. It still cannot leave the goal's paths, weaken a criterion, or run a blocked class of action you did not grant. Changing the goal itself always comes back to you.

Progress is kept in `.morpheus/goals/<goal-id>.md`: the criteria, each part, and what is done, blocked, or remaining. To continue in a fresh session, type `attach <goal-id>`.

## What you type

| Type | Effect |
|---|---|
| `/morpheus:go` | Show where to start. |
| `/morpheus:go <task>` | Start. The agent shows a contract and a code. |
| `approve <code>` | Lock the contract. Add `away` to let it run unattended. |
| `resume` | Restart a task the agent blocked. |
| `attach <task>` | Pick a task up in a new session. |
| `release` | Drop the contract. |
| `promote <code>` / `dismiss <n>` | Accept or reject something it learned. |

## What it runs on your machine

- Hooks run `node scripts/ledger.mjs` at session start and end, on each prompt, before each file edit, shell command, or MCP call, after a failed tool call or a denied permission, and when the agent tries to stop.
- `morpheus-ledger` is added to the PATH of the agent's shell. It runs the check commands a contract names, and `git` to audit the diff.
- The plugin makes no network requests. `gh` is called by the agent only for PR delivery, under your own login.
- State is written to the repo's `.git/morpheus/` and to the plugin's data directory. Files in the working tree are written only as described in [where state lives](docs/how-it-works.md#where-state-lives).

## More

- [How it works, in four diagrams](docs/how-it-works.md): lifecycle, who does what, guardrails, learning loop.
- [The contract and the agent's commands](references/contract.md).
- Skills usable alone as `/morpheus:<name>`: `how`, `why`, `architect`, `arena`, `interrogate`, `reflect`, `unslop`, `technical-writing`, `no-comments`.

Contributions are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). MIT, see `LICENSE`.
