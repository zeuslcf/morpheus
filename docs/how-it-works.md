# How morpheus works

Four views of one idea: the agent proposes a contract, only the owner locks or loosens it, and hooks hold the agent to it until every item is proven.

## 1. Task lifecycle

The states of a task. Bold arrows are things only the owner can do, by typing them.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> proposed: agent runs propose
    proposed --> running: OWNER types approve CODE
    running --> blocked: agent runs block, or a loosening amendment under autonomy
    blocked --> running: OWNER types resume, or approves the amendment
    running --> done: agent runs done, every check re-runs and the diff is audited
    proposed --> abandoned: OWNER types release
    running --> abandoned: OWNER types release
    blocked --> abandoned: OWNER types release
    done --> [*]
    abandoned --> [*]
```

| Lane | Size | Contract |
|---|---|---|
| quick | up to 3 files, 60 lines | 1 to 3 items |
| standard | up to 15 files | 3 to 8 items, a failing-first check, a review item |
| deep | larger, or a new interface | 5 to 12 items, a failing-first check, a review item |
| goal | a whole piece of work, built hands-free | 1 to 20 acceptance criteria, a failing-first check. Parts inside it lock without the owner |

## 2. Who does what

One task from request to receipt.

```mermaid
sequenceDiagram
    actor Owner
    participant Agent
    participant Ledger as Ledger (CLI)
    participant Hooks

    Owner->>Agent: /morpheus#colon;go add OAuth sign-in
    Agent->>Ledger: propose (items, checks, scope, delivery)
    Ledger-->>Agent: contract and a 4-character code
    Note over Hooks: file edits are denied until approval
    Agent->>Owner: shows the whole contract
    Owner->>Hooks: approve CODE
    Hooks->>Ledger: write the lock, bind this session

    loop until every item is proven
        Agent->>Hooks: edit a file or run a command
        Hooks-->>Agent: allow, ask the owner, or deny
        Agent->>Ledger: run (command checks) or pass (manual proof)
        Agent->>Hooks: tries to stop
        Hooks-->>Agent: blocked, items unproven or changes out of scope
    end

    Agent->>Ledger: done
    Ledger->>Ledger: re-run every check, audit the diff
    Ledger-->>Agent: receipt
    Agent->>Owner: receipt in the commit or PR
```

## 3. Guardrails

What happens to each action in a session bound to a contract. A session with no contract is left alone.

```mermaid
flowchart TD
    A["Agent action"] --> B{"What kind?"}

    B -->|"edit a file"| C{"Morpheus state,<br/>or outside scope,<br/>or a protected test?"}
    C -->|yes| DENY["Deny"]
    C -->|no| S{"Env file, credential,<br/>or lockfile?"}
    S -->|no| ALLOW["Allow"]
    S -->|yes| G

    B -->|"shell command<br/>or MCP write"| H{"Hard-block class?<br/>git, data and deploys,<br/>outbound, secrets and deps"}
    H -->|no| ALLOW
    H -->|yes| G{"Granted in<br/>the contract?"}
    G -->|yes| ALLOW
    G -->|"no, owner present"| ASK["Ask the owner"]
    G -->|"no, autonomy"| DENY

    B -->|"stop"| T{"Items unproven, or<br/>diff outside the contract?"}
    T -->|no| ALLOW
    T -->|yes| BLOCK["Block the stop<br/>once, or 3 times under autonomy"]
    BLOCK --> Q["Then quiet until<br/>the owner's next message"]

    B -->|"done"| D{"Every check passes now,<br/>manual proof still fresh,<br/>diff inside the contract?"}
    D -->|yes| R["Receipt"]
    D -->|no| NOT["Not done, lists what failed"]
```

The diff audit at stop and at `done` is the backstop: it compares the real git changes with the contract, so anything a command guard missed still shows up.

## 4. Learning loop

Recorded by hooks at no token cost. Nothing changes in a skill, hook, or rule without the owner.

```mermaid
flowchart LR
    F["Tool failure"] --> REC["Record<br/>keyed by command and error"]
    P["Permission denial"] --> REC
    GB["Guard block"] --> REC
    ST["Stalled stop gate"] --> REC
    REC --> N{"Seen in 2<br/>different sessions?"}
    N -->|no| OLD["Dropped after 30 days"]
    N -->|yes| SUG["Suggestion"]
    SUG --> NUDGE["One line at session start,<br/>at most once a day"]
    NUDGE --> REF["/morpheus:reflect<br/>proposes a fix"]
    REF --> O{"Owner decides"}
    O -->|"promote CODE"| FIX["A rule that asks or denies a command,<br/>or a fact shown at every session start"]
    O -->|"approves a task"| MECH["A check in the repo<br/>or a small skill edit"]
    O -->|"dismiss N"| X["Dismissed"]
    FIX --> STALE{"Rule unused<br/>for 90 days?"}
    STALE -->|yes| DROP["Suggested for removal,<br/>owner types drop-rule N"]
```

A rule must match the command that caused the friction and must not match ordinary commands such as `git status`. Facts are capped at 30 lines.

## Where state lives

| What | Where | Written by |
|---|---|---|
| Locked contract and grants | plugin data directory | the approval hook only |
| Proposals, evidence, session bindings | `.git/morpheus/`, shared by every worktree, never committed | the ledger |
| Learnings | plugin data directory | hooks |
| Repo rules and facts | `.morpheus/guards.json`, `.morpheus/facts.md`, committable | the hook, when the owner types `promote` |
| Goal progress | `.morpheus/goals/<goal-id>.md`, committable: criteria, parts, done and remaining | the ledger, on every state change |
| Design sketches | `.morpheus/designs/<name>.md`, committable | the agent, from `/morpheus:architect` |
| Receipt | commit trailer or PR body, or `.morpheus/tasks/` when the repo opts in | the agent, from `morpheus-ledger receipt` |
