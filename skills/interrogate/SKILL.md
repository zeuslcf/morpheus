---
name: interrogate
description: "Use for \"interrogate\", \"adversarial review\", \"challenge this\", \"stress test this code\", \"blast radius of X\", \"what could this break\", or \"tear this apart\". Four independent reviewers with distinct lenses challenge a change, then a lead judgment filters the findings."
---

# Interrogate

Spawn four reviewers to adversarially review a code change. Each gets the same diff and rubric and a distinct lens, per the panel mechanics in the `arena` skill. The deliverable is a synthesized verdict. Do not auto-apply changes. Seats spread across tiers per `${CLAUDE_PLUGIN_ROOT}/references/models.md`.

## Step 1. Determine scope

Use the files or diff the user points at, or `git diff main...HEAD` against the base branch. Package the diff plus the surrounding files the reviewers need.

## Step 2. State the intent

Write one paragraph stating what the change is meant to do, from the user's message, commits, the PR body, and the code. If unclear, ask.

## Step 3. Spawn reviewers

Spawn all four in one message with the Agent tool, `subagent_type: "general-purpose"`, each a fresh context.

| Seat | Lens | Tier |
|---|---|---|
| A | Correctness | Synthesis |
| B | Maintainability and code quality | Code delegate |
| C | Adversarial inputs and security | Exploration |
| D | Safety fact | Code delegate |

Build each prompt from `references/reviewer-prompt.md` with the intent, the diff, `references/rubric.md`, and the seat's lens. Seat D owns the blast radius. It finds the one fact the change is safe because of and proves it by running real code. For a wide change, run seat D's question through `arena` in coverage shape instead.

## Step 4. Judge

Deduplicate and mark consensus per the panel mechanics in `arena`, weighting lone findings by lens. Then filter, bucket, and report per `references/lead-judgment.md`.
