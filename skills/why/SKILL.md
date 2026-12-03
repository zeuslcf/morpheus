---
name: why
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**)
argument-hint: "<decision or behavior>"
description: "Use for \"why does X work this way\", \"why we picked Y\", design rationale, regressions, postmortems, or data-backed thresholds. Searches source control plus every evidence MCP present and returns a cited, confidence-tiered answer."
---

# Why

Investigate the motivation behind code. The `how` skill answers what the code does. `why` answers what forces gave it its shape.

Investigators run on the exploration tier and the synthesizer on the synthesis tier, per `${CLAUDE_PLUGIN_ROOT}/references/models.md`. Templates are in `${CLAUDE_SKILL_DIR}/references/prompts.md`, and the confidence rules in `${CLAUDE_SKILL_DIR}/references/epistemics.md`.

1. **Target and question.** The target is code, a pattern, a feature, or a named decision. If it is vague, state your guess in one line and proceed.
2. **Code anchor.** Gather it inline before spawning anything: paths and line ranges, symbols, commits, PR numbers, and ticket ids. Every investigator gets it. The latest commit is rarely the whole story, so trace back.

   ```bash
   git blame -L <start>,<end> <file>
   git log --oneline -20 -- <file>
   gh pr view <number> --json title,body,comments,reviews,closingIssuesReferences
   ```

   If the PR body already answers a trivial single-commit question completely, answer inline and say so.
3. **Investigators.** Map each MCP server in this session to one category in `${CLAUDE_SKILL_DIR}/references/sources.md` by server name, instructions, and tool names. Spawn the source control investigator always, plus one per category with an MCP present, all in one message, `subagent_type: "general-purpose"` for MCP access. Each gets the investigator template filled with its row, the anchor, and the question. A category with no MCP is a gap in the final report.
4. **Synthesizer.** Spawn one, `subagent_type: "general-purpose"`, with the synthesizer template filled with every investigator's findings, the categories with no MCP, the anchor, and the question.
5. **Present** the synthesizer's output with light edits at most. Do not rewrite the confidence language.

When the question precedes a change to this code, add a constraint set after the sources: Preserve, behavior the record shows was deliberate. Change, behavior it shows was accidental or obsolete. Avoid, approaches it shows were tried and rejected. Risk, behavior with no recorded rationale that a change might break.

When the owner reads the answer directly, end with the Next block: a line `Next:`, then one to three bullets, recommendation first, each beginning with the exact text the owner types in backticks, such as `/morpheus:go <the change>`, and then what it does. No prose offer in its place. Which commands to offer is in `${CLAUDE_PLUGIN_ROOT}/references/next.md`. When another skill or playbook called this one, return the answer without it.
