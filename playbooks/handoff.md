### Handoff

Pause cleanly, or pick up another agent's work. Steps 1 to 4 pause, only on an explicit pause, a compaction warning, or a session about to end. Steps 5 to 9 pick up.

1. Stop at a safe boundary. Finish or back out the current atomic step. Start nothing new. TaskStop running delegates.
2. Take no irreversible action to pause. No PR and no push unless one was already out.
3. Commit uncommitted edits as one `wip:` commit on the working branch, never trunk. Squash it before delivery. A broken tree says so in the commit body.
4. Write the resume note with `morpheus-ledger log <task>`, one line. Where you stopped, what is verified, the first action on resume, the gotcha.
   - Waiting on something outside the task also means `morpheus-ledger block <task> "<reason>"`.
5. Ask the owner to type `attach <task>`, which binds this session to the contract. `morpheus-ledger status <task>` says what is proven. A blocked task runs again only when the owner types `resume <task>`.
6. Read `git log` and `git diff` against the base. Do not re-derive what the trail already says.
7. Read the newest transcript per `references/transcripts.md`, last messages first. Delegate the parsing of a long one and keep the reduced timeline.
8. Re-verify only the final claim, on the real artifact. A prior self-report is not proof. Do not redo passing items.
9. Route the remaining work to its playbook. Handoff ends here.

**Reply:** on pause, what is on disk versus still in your head, whether the tree is clean, and the first action on resume. On pickup, where the prior agent stopped, what you inherited versus redid, and the resume point. Both end with the Next block.
