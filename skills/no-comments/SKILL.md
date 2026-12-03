---
name: no-comments
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**)
description: Use for /no-comments, "strip the comments", "no comments", or when a diff carries narration, banners, or suppression comments. Deletes them and offers an encoding for each claimed constraint.
---

# No comments

Scope is the caller's files or diff, else the current diff against the base branch, default `main`, including the working tree. For a large scope, hand steps 1 and 2 to one read-only `general-purpose` agent with this file and apply its report yourself.

1. **Classify every comment and suppression in scope.** Delete narration, banners, commented-out blocks, and workaround justifications. When unsure, delete. The only keeps are:
   - Legal or license headers.
   - Non-obvious behavior forced by a dependency, platform, or protocol the code cannot reshape.
   - Formatter-ignore markers, and lint suppressions whose rule is faulty, pedantic, or style-only.
   - Doc comments that define a public API contract.
   - Issue or RFC links that explain a constraint code cannot express.
2. **Flag `MUST KILL`.** A comment explaining a surprise in our own code is not a keep: name the symbol and the rename, extract, type, or restructure that makes the behavior obvious. Look up the rule behind every lint or type-checker suppression, and flag the guilty symbol when the rule protects correctness or safety. `IMPORTANT` and `do not remove` are claims, so read the code around them and keep only a proven external gotcha on a live path.
3. **Delete** every comment and suppression not kept.
4. **Fix each `MUST KILL`** with the smallest root-cause change in scope, per `fix-root-causes` and `laziness-protocol` in `${CLAUDE_PLUGIN_ROOT}/references/principles`. Report out-of-scope root causes open. Never add a symptom guard.
5. **Constraint comments**, such as `do not remove` or `ask someone before changing`: offer the cheapest in-scope type, runtime check, test, or lint that encodes the constraint. Wait for approval, or the caller's pre-approval on unattended runs. Encode then delete when approved. Otherwise delete and report the constraint open.
6. **Report** the deletion count, each keep with its exception, fixes, encodings, and open work. When the owner reads the report directly, end with the Next block: a line `Next:`, then one to three bullets, each beginning with the exact text the owner types in backticks, such as `/morpheus:go deliver`, and then what it does, or `Next: nothing. <the final state>`. No prose offer in its place. Which commands to offer is in `${CLAUDE_PLUGIN_ROOT}/references/next.md`.
