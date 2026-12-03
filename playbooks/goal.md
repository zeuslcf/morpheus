### Goal

Build to acceptance criteria the owner approved once, without coming back for each contract. The goal is the only thing the owner approves. Every part inside it locks on its own.

Steps 1 to 4 happen with the owner. Steps 5 to 10 run unattended.

1. Ask until the end state is testable. Use the AskUserQuestion tool, at most three rounds. Settle what a user or caller can do when it is finished, what must not change, the delivery mode, and which hard-blocked classes the work needs. Ask nothing a read of the code answers.
2. Write the acceptance criteria. Each is one behavior the owner would check, with a command that exits 0 only when it holds, or `manual` for a surface only a person or a browser can judge. At least one fails today. The project's build, typecheck, and test suite are criteria when they exist.
3. Draw the boundary. `scope-in` holds every path the whole goal may touch, `scope-out` what it must not, and `--test` each existing test file it may edit. Grants are only what the owner named in step 1.
4. Propose the goal and wait for one approval.
   ```
   morpheus-ledger propose "<goal>" --lane goal --delivery commit|pr|stack \
     --item <id>="<criterion>"::<check> ... --red <id> \
     --scope-in <path> ... --scope-out <path> ... [--test <path>] [--grant <class>]
   ```
   Show it in full. The owner types `approve <code>`. A goal is always autonomous, so `away` is not needed.
5. Split the goal into parts, riskiest unknown first, and a harness before the features that are verified against it, as in `playbooks/plan.md`. Keep the list in the task list. Do not show it for approval.
6. For each part, propose it with `--goal <goal-id>` and the lane its size calls for. It locks at once and binds this session.
   - A part's scope, grants, and delivery stay inside the goal's, or the ledger rejects it. Narrow the part.
   - A part may edit a test only when the goal allows that file or an earlier part of this goal created it.
7. Build and prove the part per `playbooks/change.md` from step 4 on. `morpheus-ledger done <part>`, deliver it per `playbooks/deliver.md` in the goal's mode, then `morpheus-ledger run <goal>`.
8. When a part's contract is too tight, amend it. An amendment that stays inside the goal applies at once. One that would reach past the goal blocks the part.
9. When a part cannot pass, `morpheus-ledger block <part> "<reason>"` and go on with every part that does not depend on it. Do not stop and do not ask.
10. Stop in one of two ways.
    - Every criterion passes: `morpheus-ledger done <goal>`.
    - Every remaining part is blocked: `morpheus-ledger block <goal> "<what is blocked and why>"`.

Never loosen a criterion to finish. When a criterion is wrong, amend the goal, which blocks it until the owner decides.

A fresh session picks the goal up when the owner types `attach <goal-id>`. `morpheus-ledger status` lists the goal, each part, and what is proven. The ledger keeps the same picture in `.morpheus/goals/<goal-id>.md` for the owner to read. Do not edit that file.

**Reply:** each criterion with its proof, each part as done or blocked with its reason, every amendment that applied without the owner, what was delivered, and the Next block.
