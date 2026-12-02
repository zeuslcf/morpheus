---
name: no-comments
description: Use for "strip the comments", "no comments", /no-comments, or when a diff carries narration, banners, or suppression comments. Spawns the comment-reviewer agent, applies accepted deletions, and offers encodings for claimed constraints.
---

# No comments

The reviewer reports. This skill deletes.

## Scope

The caller's files or diff, else the current diff against the base branch, default `main`, including the working tree.

## Steps

1. Spawn the `Agent` tool with `subagent_type: "morpheus:comment-reviewer"`. Pass the scope. Do not restate its rules.
2. Audit the report before applying it.
   - Reject entries outside the scope. A keep without a named exception becomes a delete.
   - Before accepting a thin `IMPORTANT` or `do not remove` verdict, read the code around its symbol. An ambiguous delete stands. An ambiguous keep becomes a delete.
   - Grep the scope for lint and TypeScript suppressions the report missed. A correctness or safety suppression is a `MUST KILL`.
   - Rerun the reviewer once with the failure named when the report is unusable. Fail on a second.
3. Delete every accepted entry and every accepted suppression.
4. Fix each `MUST KILL` with the smallest root-cause change in scope, per `fix-root-causes` and `laziness-protocol`. Report out-of-scope root causes open. Never add a symptom guard.
5. For constraint comments such as `do not remove` or `talk to X before changing`, offer the cheapest in-scope type, runtime, test, or CI lint. Wait for interactive approval, or caller pre-approval on unattended runs. Encode then delete when approved. Otherwise delete and report the constraint open.
6. Report the deletion count, restored comments, reruns, fixes, encodings, and open work.
