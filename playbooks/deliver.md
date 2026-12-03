### Deliver

Take finished work out in the mode the contract records. A task is finished when `morpheus-ledger done` printed its receipt. Hooks deny a merge, a push to trunk, or a force-push the contract did not grant, so do not try another route.

Before any mode, once: `/simplify` over the diff, then write titles and bodies per `references/pr-conventions.md`.

**commit**

1. Commit on the working branch in small ordered commits. The last commit body ends with the receipt from `morpheus-ledger receipt <task>`.
2. Push only when the owner asked for it.

**pr**

1. Rebase on trunk, push the branch, and open the PR ready with `gh pr create`. The body ends with the receipt.
2. Watch with `gh pr checks <n> --watch` under Bash `run_in_background: true`. The owner can type `/steward` to have the session babysit it instead.
3. Classify a CI failure before any retrigger. A flake earns one fresh run. A failure in code the diff never touched is a stale base, so rebase. Only a failure in the diff's own code gets a commit.
4. Triage review comments per `references/review-bot-triage.md`. Replying on a thread needs the `outbound` grant.
5. Stop at green and mergeable. Run `gh pr view <n>` before stating its status. Merge with `gh pr merge <n> --squash` only when the contract grants it.

**stack**

1. One branch and one PR per contract. The root targets trunk and each child targets its parent's branch with `gh pr create --base <parent-branch>`.
2. Fix a finding on the branch that owns the code, then rebase the children above it and push each with `git push --force-with-lease`.
3. Land bottom-up, one PR at a time. After each merge, fetch trunk, retarget the new bottom with `gh pr edit <n> --base <trunk>`, rebase it, and wait for its checks before the next.
4. The first PR that is not green and approved is the ceiling. Stop there.

**Reply:** the mode, the commit or PR links as `https://github.com/<owner>/<repo>/pull/<n>`, what was fixed versus dismissed in review, what merged, and what waits on the owner as the Next block.
