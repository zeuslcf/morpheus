---
name: architect
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**)
argument-hint: "<feature to design>"
description: "Use for /architect, \"architect this\", or \"design the types and modules first\". Produces a sketch of types, signatures, and module boundaries, with no implementation, for the owner to agree."
---

# Architect

Design before implementing. Sketch types, signatures, and module boundaries with `not implemented` bodies and pseudocode, synthesized across several candidates. The Change playbook implements against the chosen sketch. Candidate runners are the design sketch role in `${CLAUDE_PLUGIN_ROOT}/references/models.md`.

## Start

Open a task list with one entry per phase. Ground, Sketch, Agree, Scrap.

## Phase A. Ground the problem

Run the `how` skill over every subsystem the new code touches and produce the traced model it prescribes. If the design redefines ownership or layering, also run `why` on the existing shape so the rationale becomes a constraint. Skip only for greenfield work.

## Phase B. Sketch

Run the `arena` skill in its synthesis shape with the design task and the grounding. Each candidate gets `${CLAUDE_SKILL_DIR}/references/runner-prompt.md` and produces a package shaped per `${CLAUDE_SKILL_DIR}/references/rationale-template.md`. Arena owns spawning, isolation, the cross-judge, and the pick.

Require at least two structurally distinct candidates, per `experience-first`. Whole-shape alternatives, not point fixes inside one shape. Screen each against the red flags in `${CLAUDE_SKILL_DIR}/references/runner-prompt.md`, then compare on interface depth. Arena's pick and grafts fill the rationale's synthesis decision section.

## Phase C. Agree, on request

Default. Hand the design to implementation with no checkpoint. When the invoker asks, with "/architect with checkpoint" or "stop and show me first", present the design and pause for sign-off.

Save the chosen sketch to `.morpheus/designs/<kebab-case-name>.md` in the project, the whole rationale as presented, and say the path in the reply. A redesign overwrites the same file. Skip the file only when the project is not a git repository or a contract is waiting for approval, and say so. A contract in force allows this path whatever its scope.

The synthesis can ship as its own commit either way, per `sequence-verifiable-units`. For adversarial pressure first, run `interrogate` on the sketch. If the human pushes back on the shape, treat that as Phase A evidence and re-run Phase B.

## Phase D. Scrap when the architecture is wrong

The sketch is implementation's contract, and deviations are signal. A parameter the sketch did not anticipate means the sketch was wrong, a requirement was missed, or the implementation is overreaching.

If friction the sketch cannot absorb keeps appearing, throw the sketch out rather than bolt on fixes, per `laziness-protocol` and `fix-root-causes`. The signal is a pattern, not one instance. The same workaround across unrelated code, several edge cases each needing a special branch, types that need `any` or casts to compile, a lock reflex where the sketch said state was not shared, callers needing the abstraction's internal rules, or two deviations of the same shape.

When you scrap, re-run `how` over what has been built, redesign as if the new constraints were day-one assumptions, subtract before adding, then return to Phase B.

## Next

When the owner reads this result directly, end with the Next block: a line `Next:`, then one to three bullets, recommendation first, each beginning with the exact text the owner types in backticks, such as `/morpheus:go implement the <name> sketch`, and then what it does. No prose offer in its place. Which commands to offer is in `${CLAUDE_PLUGIN_ROOT}/references/next.md`. When another skill or playbook called this one, return the result without it.
