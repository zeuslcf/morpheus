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

Needs `node` 20+ and `git`. `gh` only for PR delivery. No packages.

## How it works

```mermaid
stateDiagram-v2
    direction LR
    [*] --> proposed: /morpheus your task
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
| A new project, empty repo | `/morpheus plan <what you are building>` |
| A new project, stack or shape undecided | `/morpheus prototype <the open question>`, then plan |
| Code you do not know yet | `/morpheus:how <subsystem>` |
| A feature that fits one PR | `/morpheus <the feature>` |
| A feature with a new module or public interface | `/morpheus:architect <the feature>`, then `/morpheus <the feature>` |
| A feature too large for one PR | `/morpheus plan <the feature>` |
| A bug | `/morpheus fix <symptom, and how to reproduce it>` |
| Finished work to ship | `/morpheus deliver` |
| A task from an earlier session | `attach <task>` |

Type `/morpheus` alone to see this table in the session. After that you do not need it: every reply ends with a `Next:` block that gives the exact text to type, with the recommended option first.

```
Next:
- `approve 3fa9` locks this contract and starts the build. Add `away` to leave it unattended.
- `release` drops it.
```

The full map of what follows each step is in [references/next.md](references/next.md).

## What you type

| Type | Effect |
|---|---|
| `/morpheus` | Show where to start. |
| `/morpheus <task>` | Start. The agent shows a contract and a code. |
| `approve <code>` | Lock the contract. Add `away` to let it run unattended. |
| `resume` | Restart a task the agent blocked. |
| `attach <task>` | Pick a task up in a new session. |
| `release` | Drop the contract. |
| `promote <code>` / `dismiss <n>` | Accept or reject something it learned. |

## More

- [How it works, in four diagrams](docs/how-it-works.md): lifecycle, who does what, guardrails, learning loop.
- [The contract and the agent's commands](references/contract.md).
- Skills usable alone as `/morpheus:<name>`: `how`, `why`, `architect`, `arena`, `interrogate`, `reflect`, `unslop`, `technical-writing`, `no-comments`.

Contributions are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). MIT, see `LICENSE`.
