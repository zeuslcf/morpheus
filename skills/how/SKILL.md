---
name: how
description: "Use for \"how does X work\", \"teach me X\", \"explain this to me\", code walkthroughs before changing something, and placement questions such as \"where should this live\". Explains subsystem architecture and runtime flow. Use why for motivation."
---

# How

Explore the codebase to answer "how does X work". The result is a working mental model for a senior engineer new to the subsystem, not annotated source.

Explorers run on the exploration tier and the explainer on the synthesis tier, per `${CLAUDE_PLUGIN_ROOT}/references/models.md`.

## Step 1. Assess complexity

If the scope is ambiguous, state your interpretation and proceed.

- Simple. One module, a small utility, or a narrow question. Go to Step 2b.
- Complex. A subsystem spanning several files or services, or a full overview. Go to Step 2a.

## Step 2a. Explore complex questions

Split the question into 2 to 4 angles, each a distinct slice. Spawn all explorers in one message, `subagent_type: "Explore"`, each with `references/explorer-prompt.md` filled in for its angle. Then go to Step 3.

## Step 2b. Explain simple questions directly

Read the code yourself, following the exploration instructions in `references/explorer-prompt.md`, and answer in the output shape of `references/explainer-prompt.md`. Spawn nothing. Go to Step 4.

## Step 3. Synthesize complex questions

Once every explorer has returned, spawn one `Explore` agent with `references/explainer-prompt.md`, explorer block included and every finding filled in.

## Step 4. Present

Present the explanation. Edit an explainer agent's output lightly at most.

## Teach mode

When the user says "teach me" or "explain this to me", the goal is that they understand it. Run the steps above, plus the `why` skill when the reasons matter, keeping its confidence language intact. Then rewrite the output as teaching.

Start with a plain definition, the way a senior engineer would say it out loud, then tie it to the case at hand. Give the smallest complete answer first and add layers when asked.

One idea per paragraph, in plain words. No bullet dumps, no labels such as "the key insight", no announcing that a part is tricky.

Build the picture diagram by diagram. For three or more moving parts, draw a series where each diagram redraws the last and adds one part. A single point needs no figure.

Offer to go deeper or move on. No quizzes. With no live human, put the offer at the end.
