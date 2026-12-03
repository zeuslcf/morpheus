---
name: interrogate
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**)
argument-hint: "[diff, branch, or PR]"
description: "Use for /interrogate, \"try to break this diff\", \"what could this break\", or \"adversarial review\". Four reviewers with distinct lenses attack a change, then a lead verdict buckets the findings."
---

# Interrogate

Four reviewers adversarially review a code change. Each gets the same diff and rubric and a distinct lens, per the panel mechanics in the `arena` skill. The deliverable is a verdict. Do not auto-apply changes.

1. **Scope.** The files or diff the user points at, else `git diff main...HEAD` against the base branch, plus the surrounding files the reviewers need.
2. **Intent.** One paragraph on what the change is meant to do, from the user's message, commits, the PR body, and the code. If unclear, ask.
3. **Reviewers.** Spawn all four in one message, `subagent_type: "general-purpose"`, each a fresh context, tiers per `${CLAUDE_PLUGIN_ROOT}/references/models.md`. Build each prompt from `${CLAUDE_SKILL_DIR}/references/reviewer.md` with the intent, the diff, the seat's lens, and `{PRINCIPLES_DIR}` set to `${CLAUDE_PLUGIN_ROOT}/references/principles`.

   | Seat | Lens | Tier |
   |---|---|---|
   | A | Correctness | Synthesis |
   | B | Maintainability and code quality | Code delegate |
   | C | Adversarial inputs and security | Exploration |
   | D | Safety fact | Code delegate |

   Seat D owns the blast radius. It finds the one fact the change is safe because of and proves it by running real code. For a wide change, run seat D's question through `arena` in coverage shape instead.
4. **Judge.** Deduplicate and mark consensus per the panel mechanics in `arena`. You are the lead, not an aggregator: the reviewers saw a diff and one paragraph, and you have the whole conversation.

## Filtering

- Dismiss, with a one-line reason: a hypothetical no caller can reach (trace the call site), a preference with no concrete problem, a finding on untouched code or on a pattern consistent with the codebase, an abstraction the code does not yet need.
- A seat whose findings are all nits means the code is probably fine. Say so.
- Be slow to dismiss what two seats flagged independently, anything naming a concrete execution path, and any security finding, correctness bug, or proven breakage, even from one seat.
- If seat D got no further than pointing at the line, the change is unproven, not safe. That is an act-on item naming the cheapest test that would settle it.

## Verdict

- Intent. The paragraph from step 2.
- Reviewers. One line per seat: lens, tier, finding count.
- Safety fact. The fact, the proof ladder step reached, and the proof or the word unproven.
- Act on. Correctness, security, maintainability, or breakage beyond the diff that would block a PR. More than five items means filter harder.
- Consider. Legitimate, but the cost of addressing it now is unclear. Name the tradeoff.
- Noted. Valid but not actionable.
- Dismissed. One-line rationale each, so the user can override you.

Each finding names the seats that raised it.

When the owner reads the verdict directly, end with the Next block: a line `Next:`, then one to three bullets, recommendation first, each beginning with the exact text the owner types in backticks, such as `/morpheus:go fix <the blockers>`, and then what it does. No prose offer in its place. Which commands to offer is in `${CLAUDE_PLUGIN_ROOT}/references/next.md`. When another skill or playbook called this one, return the verdict without it.
