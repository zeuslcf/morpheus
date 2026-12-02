# Security policy

Morpheus exists to hold an agent to an agreement, so a way around a guardrail is a security issue.

## What to report privately

- An agent approving, loosening, or abandoning a contract without the owner typing it.
- An agent writing morpheus state, such as locks, evidence, or session bindings, by any route other than the ledger.
- A hard-blocked action (destructive git, data and deploys, outbound messages, secrets and dependencies) running without a grant and without the owner being asked.
- Anything that makes a hook allow when it cannot read its state.

## How

Use the repository's private vulnerability reporting, under the Security tab, "Report a vulnerability". Include the contract, the exact command or tool call, and what happened. Please do not open a public issue for these.

You will get a reply within a week. A fix ships with a test that reproduces the report, and you are credited unless you ask not to be.

## Known limit

An agent with unrestricted shell access could forge a lock file. The guard denies commands that name morpheus state, and the receipt records when and in which session approval was typed, so tampering is visible, not impossible. Reports that narrow this gap are welcome.

## Supported versions

Only the latest release.
