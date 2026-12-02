---
name: why
description: "Use for \"why does X work this way\", \"why we picked Y\", design rationale, regressions, postmortems, or data-backed thresholds. Searches source control plus every evidence MCP present and returns a cited, confidence-tiered answer."
---

# Why

Investigate the motivation behind code. The `how` skill answers what the code does. `why` answers what forces gave it its shape.

Investigators run on the exploration tier and the synthesizer on the synthesis tier, per `references/models.md` at the plugin root. Confidence rules live in `${CLAUDE_SKILL_DIR}/references/epistemics.md`. Replace `{EPISTEMICS_PATH}` in each prompt template with that absolute path.

## Step 1. Understand the target and the question

The target is a chunk of code, a pattern, a feature, or a named decision. The question is a rationale, a tradeoff, a motivating edge case, an external constraint, dead code, or a history sweep. If the target is vague, state your guess in one line and proceed.

## Step 2. Establish the code anchor

Gather inline before spawning anything.

```bash
git blame -L <start>,<end> <file>
git log --oneline -20 -- <file>
gh pr view <number> --json title,body,comments,reviews,closingIssuesReferences
```

Record paths and line ranges, symbols, commits, PR numbers, and ticket ids. Every investigator gets this anchor.

## Step 3. Spawn investigators

Map each MCP server in this session to one category in `references/sources.md` by server name, instructions, and tool names. A category with no MCP is a gap in the final report.

Spawn the source control investigator always, plus one per category with an MCP present, all in one message, `subagent_type: "general-purpose"` for MCP access. They must not write anything. Each gets `references/investigator-prompt.md` filled with its row from `references/sources.md`, the code anchor, and the question.

If the PR body already answers a single-commit trivial question completely, answer inline and say so.

## Step 4. Synthesize

Spawn one synthesizer, `subagent_type: "general-purpose"` so it can spot-check citations through MCP. Give it `references/synthesizer-prompt.md` filled with every investigator's findings, the categories with no MCP, the code anchor, and the question.

## Step 5. Present

Present the synthesizer's output with light edits at most. Do not rewrite the confidence language.

If the question precedes a change to this code, add a constraint set after sources consulted. Preserve, behavior the record shows was deliberate. Change, behavior the record shows was accidental or obsolete. Avoid, approaches the record shows were tried and rejected. Risk, behavior with no recorded rationale that a change might break.

The latest commit is rarely the whole story. Trace back.
