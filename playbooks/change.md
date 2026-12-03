### Change

One spine for a feature, a bug, a perf fix, a refactor, or a visual migration. The lane decides which steps run. The table adds each variant's first step, gate, and reply.

1. Understand the code you will touch. Deep runs the `how` skill. Quick and standard read it directly, and standard runs `how` when the code is unfamiliar.
2. Ask the owner for the delivery mode and any grant the work needs. Propose the contract per `references/contract.md` and wait for `approve`.
3. Deep lane only. Design with the `architect` skill.
4. Build. Deep delegates one coupled slice per delegate, and the brief names the items that slice turns green. Quick edits directly. Standard edits directly unless the slices can run in parallel.
5. `morpheus-ledger run <task>` after each slice.
6. Drive each manual item on the real surface, save the artifact outside the repo, then `morpheus-ledger pass`.
7. Standard and deep. Pass the `review` item per the Review section of `${CLAUDE_PLUGIN_ROOT}/skills/morpheus/SKILL.md`.
8. `morpheus-ledger done <task>`.
9. Deliver per `playbooks/deliver.md`.

| Variant | First step, before step 1 | Extra gate | Reply adds |
|---|---|---|---|
| Bug | Reproduce on the surface, eliminate hypotheses with runtime evidence, write the failing test and mark its item `--red`. | The original repro passes on the same surface. | Root cause, failing-then-passing output verbatim. |
| Perf | Baseline with a named method and sample count. A fix earns an attempt only when the trace shows its signal. | Post-fix measurement with the same method and count. | Baseline, post-fix, delta with unit, artifact path. |
| Feature | Name the data shape and its organizing structure. Several valid shapes go through the `arena` skill. | Shared-primitive changes ported to every consumer and verified. | What you chose and why, open decisions. |
| Refactor | Pin behavior with a characterization check. Type check and lint are not a pin. Propose with `--no-red` when nothing fails today. | The pin stays green, the diff lowers reader load, no new behavior. | The pin, the equivalence proof, what got reverted. |
| Visual parity | Screenshot the current component across its states before any migration. That baseline is the spec and you do not touch it. | One item per component whose check is an image diff of zero. No harness edits, no restructuring to make a diff pass. | The diff result per component and the harness location. |

A bug or feature found mid-refactor splits out. Sustained improvement against a metric is Run.

**Reply:** the receipt, the amendments, the variant's row, and the Next block.
