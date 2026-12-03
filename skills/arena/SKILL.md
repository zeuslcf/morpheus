---
name: arena
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**)
argument-hint: "<task> [N agents]"
description: "Use for /arena, \"arena this\", or \"run N agents on this in parallel\". Fans out N agents on one task and returns one synthesized candidate or one merged coverage report."
---

# Arena

Fan out N parallel agents in one of two shapes.

- Synthesis. N candidates attempt the same artifact. Pick a base, graft the strongest parts of the others into it, verify.
- Coverage. N workers partition slices, race identical briefs, or both. Drain them into one report.

Tiers come from `${CLAUDE_PLUGIN_ROOT}/references/models.md`. Writers spawn as `subagent_type: "morpheus:morpheus-agent"` with `isolation: "worktree"`, per `separate-before-serializing-shared-state`. Read-only workers and judges spawn as `Explore`.

## Panel mechanics

Skills that run a panel, such as `interrogate` and `architect`, cite this section rather than restating it.

- Spawn every seat in one message. Each seat is an independent context that does not see the other seats.
- The cross-judge is a fresh `Explore` agent on a different tier than the authors, spawned after every author has finished.
- Compare criterion by criterion against the rubric, not on overall feel.
- Disagreement with the judge means one of you is biased or the rubric was ambiguous. Read both rationales before deciding.
- Convergence on one shape means ship the consensus. Wide divergence means the framing was under-specified. Reframe and re-run rather than average.

## Start

Open a task list with one entry per phase. Synthesis runs A through F. Coverage runs A, B, and Aggregate.

## Phase A. Frame

The prompt is the contract.

1. State the artifact each candidate produces, or the done predicate the coverage run must satisfy.
2. Choose the shape. Synthesis when a single attempt would lock in the wrong shape. Coverage for verification, measurement, exploration, or gauntlets. For a race, declare `first pass`, `rank all`, or `best-of` before spawning.
3. Synthesis only. Turn what success looks like into 3 to 6 gradeable criteria. Candidates see the task, not the rubric.
4. Set N. Default three for synthesis, more when the task has several design directions.
5. Coverage only. Briefs that verify or measure commits name the exact SHAs, and a measurement brief names the method and sample count. The worker records these.

## Phase B. Fan out

Every brief stands alone. It holds the goal, the grounding path, the slice or race arm, the output location, how to verify, and what to report. Synthesis candidates return the artifact and a rationale naming rejected alternatives. Coverage workers return `PASS`, `ISSUES`, or `BLOCKED` with evidence, listing every issue they can prove. If an agent produces no output, proceed with N-1 and note the dropout.

## Phase C. Cross-judge

Per panel mechanics. The judge gets the rubric and the candidates by path label and recommends a base with a rationale.

## Phase D. Pick a base

Read every candidate end to end and score per panel mechanics. Pick the one a future maintainer can extend most easily without breaking invariants. When two tie, prefer the smaller API, per `laziness-protocol`. Record the pick, the reason, and the judge's verdict in a synthesis note beside the base.

## Phase E. Graft

Walk each losing candidate for what is worth porting, usually one or two things. Fold each graft in by hand so the result stays coherent. Add to the note what was grafted, from which candidate, and what was rejected.

## Phase F. Verify

The synthesized artifact gets the same scrutiny as any other output, per `prove-it-works`. Add the result and any dropouts to the note. If verification finds a problem the arena missed, either Phase A was wrong, so reframe, or a candidate caught it and you missed the graft, so return to Phase E.

## Coverage. Aggregate

Drop any result missing the SHAs or method its brief named and rerun that worker once. After a second miss, record a gap. A gap is not a pass. Every partitioned slice needs a result. For a race, apply the rule from Phase A.

Return one report with a compact result table, one-line evidenced issues, gaps or dropouts, and the race rule when one was used. Do not paste raw worker output.

Synthesis candidates that were written as files inside the project, such as under `.morpheus/arena/`, are deleted once the pick is made and the grafts are folded in. Only the synthesized artifact stays.

## Next

When the owner reads this result directly, end with the Next block: a line `Next:`, then one to three bullets, recommendation first, each beginning with the exact text the owner types in backticks, such as `/morpheus:go <build the pick>`, and then what it does. No prose offer in its place. Which commands to offer is in `${CLAUDE_PLUGIN_ROOT}/references/next.md`. When another skill or playbook called this one, return the result without it.
