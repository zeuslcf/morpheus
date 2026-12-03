# Task contract

A contract is the agreement for one task: the behaviors, the check that proves each, the files it may touch, how it is delivered, and what the owner granted. The agent proposes it. Only the owner locks it.

## Lifecycle

1. `morpheus-ledger propose` validates the contract and prints it with a four-character code.
2. Show the owner the whole contract. They type `approve <code>`, or `approve <code> away` to grant autonomy. Several codes in one message approve a queue.
3. The session that received the approval is bound to the task. A new session is told which tasks are open, and binds when the owner types `attach <task>`.
4. `run` and `pass` record evidence. `done` re-runs every command check, audits the diff, and prints the receipt.
5. The owner types `release <task>` to abandon it, or `resume <task>` to restart one the agent blocked.

Between propose and approve, file edits in the proposing session are denied. Propose needs a repository with at least one commit. Files already modified when the contract is proposed are listed in it, and are audited only if they change again.

## Propose

```
morpheus-ledger propose "Add OAuth sign-in" \
  --lane standard --delivery pr \
  --item callback="Callback exchanges the code for a session"::"npm test -- oauth-callback" \
  --item types="Typecheck clean"::"npm run typecheck" \
  --item e2e="User signs in from the login page"::manual \
  --red callback \
  --scope-in src/auth --scope-in src/routes.ts --scope-out billing \
  --test tests/login.test.ts
```

- `--lane`: `quick` takes 1 to 3 items, `standard` 3 to 8, `deep` 5 to 12. Standard and deep add a `review` item.
- `--delivery`: `commit`, `pr`, or `stack`. Required. It is the owner's choice.
- `--item id="what"::check`: one behavior a user or caller observes, and a shell command that exits 0 only when it holds, or `manual`.
- `--red id`: the check fails today. Propose runs it and rejects the contract when it already passes. Standard and deep need at least one. Work with no failing-first check, such as a pure refactor, passes `--no-red "<reason>"` instead, and the owner sees the reason in the contract.
- `--scope-in`: path prefixes the task may change. Empty means anywhere. New test files are allowed anywhere.
- `--scope-out`: paths or directory names it must not touch.
- `--test`: existing test files the task may edit. Every other existing test is read-only.
- `--grant git|data|outbound|secrets`, `--merge`: lift a hard block or allow merging. Propose these only when the owner asked for them.

Propose rejects a check that proves nothing, such as `true`, `echo`, or anything ending in `|| true`.

## Goals

A goal is a contract in the `goal` lane. Its items are the acceptance criteria for a whole piece of work, 1 to 20 of them, and it carries no `review` item. The owner approves it once, and it is always autonomous.

```
morpheus-ledger propose "Checkout works end to end" --lane goal --delivery pr \
  --item pay="A card payment creates an order"::"npm test -- checkout" --red pay \
  --item types="Typecheck clean"::"npm run typecheck" \
  --scope-in src/checkout --scope-in src/orders --scope-out billing

morpheus-ledger propose "Order model" --goal <goal-id> --lane standard --item ... --scope-in src/orders
```

- A part proposed with `--goal` locks at once, without the owner, when it stays inside the goal: the same delivery, no grant the goal lacks, `scope-in` under the goal's, and no existing test the goal does not allow. It inherits the goal's `scope-out`. Otherwise propose rejects it.
- A loosening amendment to a part applies at once while the result stays inside the goal. Past the goal it waits for the owner, and the part is blocked.
- When a part is done or blocked, the stop gate moves the session to the next running part, or to the goal, and holds it there while criteria are unproven.
- `done <goal>` re-runs every criterion and refuses while a part is still running. `block <goal>` ends the run when every remaining part is blocked.
- Amending the goal itself always needs the owner.

## Writing items

- One item per behavior, not per file or step.
- A command item names a test that would fail if the change were reverted. See `references/tests.md`.
- A user-facing change carries one `manual` item proven end to end on the real surface, in any lane.
- When the project has a build, typecheck, or static analysis, it is an item.

## Evidence

```
morpheus-ledger run <task> [<item>]      runs command checks, records exit code and output tail
morpheus-ledger pass <task> <item> --artifact <path> --note "<one line>"
morpheus-ledger status [<task>]          exit 1 while any item is unproven; --all includes finished tasks
morpheus-ledger done <task>
```

A manual artifact must exist, be non-empty, and be newer than the approval. Keep artifacts outside the repo or in an ignored directory, because `done` rejects manual proof recorded before a later change to the tree and names the files that changed. A long suite can exceed the Bash tool's default timeout, so raise it or run in the background.

## Amend

```
morpheus-ledger amend <task> --reason "<why>" [--item ...] [--drop <id>] [--lane <l>] [--scope-in <p>] [--scope-out <p>] [--test <path>] [--grant <class>] [--merge] [--delivery <d>] [--no-red "<reason>"]
```

Adding an item or adding to `scope.out` tightens the contract and applies at once. Everything else, including a lane change, loosens it and waits for the owner to type the new code. Under autonomy a loosening amendment blocks the task until they return. To change a check, drop the item and add its replacement.

## Other commands

```
morpheus-ledger log <task> "<one line>"     one line per session or iteration
morpheus-ledger block <task> "<reason>"     cannot go on without the owner; only they resume it
morpheus-ledger receipt <task>              the summary for a PR body or commit trailer
morpheus-ledger init --receipt commit       this repo also commits each receipt to .morpheus/tasks/
morpheus-ledger learnings                   recurring friction, and this repo's rules and facts
morpheus-ledger rule --from <n> --pattern "<regex>" --action ask|deny --why "<line>"
morpheus-ledger fact "<line>" [--from <n>] [--replace <line number>]
```

## Where state lives

Contracts, evidence, and session bindings live in the git directory, shared by every worktree and never committed. Locks live in the plugin's data directory. Nothing is written to the working tree unless the repo opted into committed receipts, or the owner promoted a rule or fact, which live in `.morpheus/guards.json` and `.morpheus/facts.md` and can be committed. Do not read or write these files. The ledger also keeps `.morpheus/goals/<goal-id>.md` for every approved goal: its criteria, its parts, and what is done, blocked, or remaining. It can be committed, and you never edit it. The one exception is `.morpheus/designs/*.md`, where the `architect` skill saves its sketches. You write those, and a contract allows the path whatever its scope. The ledger is the interface.
