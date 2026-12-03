# Start and next

Two tables. The first says what the owner types to begin. The second says what you offer when a step ends. Together they mean the owner never has to work out which command comes next.

## Where to start

Show this table when `/morpheus:go` is typed with no task, or when the owner asks what to run. Keep only the rows that fit the repo in front of you.

| Situation | The owner types | What happens |
|---|---|---|
| New project, empty or near-empty repo | `/morpheus:go plan <what you are building>` | Plan splits it into ordered contracts, with the harness first. Nothing is built yet. |
| New project, stack or shape undecided | `/morpheus:go prototype <the open question>` | A throwaway sketch settles the question. Then plan. |
| Existing code you do not know yet | `/morpheus:how <subsystem>` | A mental model with file references. Read-only. |
| New feature that fits one PR | `/morpheus:go <the feature>` | One contract. You approve it, it is built and proven. |
| New feature with a new module or public interface | `/morpheus:architect <the feature>` | Types and module boundaries to agree first. Then `/morpheus:go <the feature>`. |
| New feature too large for one PR | `/morpheus:go plan <the feature>` | Several contracts in dependency order. |
| Anything you want built hands-free | `/morpheus:go goal <the end state you want>` | It asks questions, writes acceptance criteria, and you approve once. Then it builds until every criterion passes. |
| Bug | `/morpheus:go fix <symptom, and how to reproduce it>` | Reproduced first, then fixed against a failing test. |
| Slow path | `/morpheus:go speed up <what>, target <number>` | Baseline, fix, same measurement again. |
| Refactor | `/morpheus:go refactor <what>` | Behavior pinned first, then changed. |
| Why the code is the way it is | `/morpheus:why <the decision>` | A cited answer from history. Read-only. |
| A diff you want attacked before it ships | `/morpheus:interrogate` | Four reviewers and a verdict. |
| Finished work to ship | `/morpheus:go deliver` | Commit, PR, or stack, as the contract says. |
| A task from an earlier session | `attach <task>` | Binds this session to its contract. |
| The session-start line mentions recurring friction | `/morpheus:reflect` | Proposes a fix for each pattern. |

## The Next block

Every reply that ends a step ends with a `Next:` block. A step ends when you stop and the owner must act or choose: a contract shown, a task done, a task blocked, a plan handed back, a standalone skill finished.

```
Next:
- `approve 3fa9` locks this contract and starts the build. Add `away` to leave it unattended.
- `release` drops it.
```

- One to three lines, your recommendation first.
- Each line starts with the exact text to type, in backticks, with the real code, task id, PR number, or subject filled in. No placeholders. Then what it does, and when to pick it if that is not obvious.
- Nothing comes before the backticked text. A condition goes after it: `` `/morpheus:go implement the limiter sketch` builds it, once the open questions are answered ``, not "Answer the questions, then type ...".
- Offer only what the owner types: a slash command or an owner word. `morpheus-ledger` commands are yours and never appear.
- Offer, do not run. You continue without asking only where the playbook's own next step says so, or under `away`.
- Choose rows by the state the step ended in. Drop a row whose condition is false. Add a line the table lacks when the work calls for it.
- When nothing follows, write `Next: nothing. <the final state in one clause>`.
- A delegate or a skill called by another skill returns no Next block. Only the reply the owner reads carries one.

| The step ended with | Offer |
|---|---|
| A contract proposed | `approve <code>`, with `away` when the checks are all commands. `release` to drop it. When the owner wants it changed, they say what and you propose again. |
| A set of contracts from Plan | `approve <code> <code> ... away` in dependency order, to run the queue unattended. `approve <first code>` to take them one at a time. |
| A goal proposed | `approve <code>`, once, for the whole goal. `release` to drop it. When a criterion is wrong, they say which and you propose again. |
| A goal done | The PR URLs or commits to review. `/morpheus:go goal <the next end state>` when the work exposed one. |
| A goal blocked | For each blocked part, what it needs from the owner, then `resume <part>`. `resume <goal>` to let the build continue. `release <goal>` to stop there. |
| A loosening amendment pending | `approve <new code>` to accept it. `release <task>` to stop. Say what continues if they reject it. |
| A task blocked | What you need from the owner, then `resume <task>`. `release <task>` to abandon it. |
| A task done, delivery `commit`, not pushed | `/morpheus:go deliver` when they want it pushed or turned into a PR. The next piece of work, as `/morpheus:go <it>`, when the task exposed one. |
| A PR open and green | The PR URL to review and merge. `/steward` to have the session watch it. The next contract in the queue when there is one. |
| A PR open and not green | What is failing and whose move it is. `/steward` when it is waiting on CI or review. |
| A stack stopped at its ceiling | The PR that holds it and what it waits on. |
| Paused by Handoff | `attach <task>` in the new session. `resume <task>` when it was blocked. |
| A pickup finished | The playbook the remaining work goes to, as `/morpheus:go <the remaining work>`. |
| Plan found one contract is enough | `/morpheus:go <the task>`. |
| A prototype presented | `/morpheus:go <build the variant you recommend>`. `/morpheus:go plan <it>` when the result is larger than one contract. Another round when no variant won. |
| Skill playbook, edit measured | `/morpheus:go deliver` when it lands. The failing case to look at when it does not. |
| `how` answered | `/morpheus:go <the change>` when the question preceded one. `/morpheus:why <the decision>` when the surprise is a design choice. `/morpheus:how <the neighbour>` to go deeper. |
| `why` answered | `/morpheus:go <the change>`, carrying the constraint set. `/morpheus:how <subsystem>` when the mechanism is still unclear. |
| `architect` sketch saved | `/morpheus:go <implement the sketch, naming its file under .morpheus/designs/>`. `/morpheus:go plan <it>` when the sketch spans several contracts. |
| `arena` returned a candidate | `/morpheus:go <build it>`. `/morpheus:interrogate` when the pick was close. |
| `arena` returned a coverage report | `/morpheus:go fix <the top finding>`, or `/morpheus:go plan <the findings>` when there are several. |
| `interrogate` verdict with blockers | `/morpheus:go fix <the blockers>`. |
| `interrogate` verdict clean | `/morpheus:go deliver`. |
| `reflect` proposed fixes | `promote <code>` or `dismiss <n>` for each, and `approve <code>` for each mechanism task. |
| `no-comments` finished | `/morpheus:go deliver` when the file belongs to work in progress. Otherwise nothing. |
