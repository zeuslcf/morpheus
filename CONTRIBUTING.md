# Contributing

Thanks for helping. Morpheus is small on purpose, so the bar for a change is that it makes the contract harder to escape, the workflow lighter, or the text shorter.

## Setup

```bash
git clone https://github.com/zeuslcf/morpheus.git
cd morpheus
node --test scripts/ledger.test.mjs
claude plugin validate . --strict
```

Node 20 or later and git. There are no dependencies, and a change should not add one. To try your checkout in a session, run `claude --plugin-dir .`.

## Layout

| Path | What it is |
|---|---|
| `scripts/ledger.mjs` | The ledger CLI and every hook |
| `scripts/guard.mjs` | Classifies shell commands, paths, and MCP tools into hard-block classes |
| `scripts/learn.mjs` | Records recurring friction |
| `scripts/ledger.test.mjs` | The test suite |
| `skills/morpheus/SKILL.md`, `playbooks/`, `references/` | What the agent reads |
| `skills/`, `agents/` | Skills and agents usable on their own |
| `docs/how-it-works.md` | Diagrams of the lifecycle, guardrails, and learning loop |
| `evals/` | Cases that score a skill with and without the plugin: `claude plugin eval . --case <name>` |

## Rules for a change

1. **A test for every behavior change in `scripts/`.** A fix for an escape from the contract starts with a test that reproduces the escape.
2. **Enforcement fails closed.** In a session bound to a contract, an error in a hook denies. It never allows.
3. **Only the owner loosens.** Nothing an agent can run may approve, widen, or abandon a contract. Those happen only through words the owner types.
4. **Stack neutral.** No language or framework documentation, and no product names in prose. Command names inside `guard.mjs` are the exception, because the guard has to recognise them.
5. **Prose gets shorter.** State a rule once, in the file that owns it. If a hook enforces something, the docs do not also ask for it.
6. **A skill edit is measured.** Add or update a case under `evals/` and include the with and without scores in the PR. Evals cost model usage, so they run on your machine, not in CI.
7. **Docs match the code.** A test fails when a doc names a ledger command that does not exist. A command or flag you add, change, or remove is updated in `references/contract.md`, and in `docs/how-it-works.md` when the flow changes.

## Pull requests

- One change per PR, with a title in the form `type(scope): summary`, for example `fix(guard): classify git push through env`.
- The body says what changed, why, and how you verified it.
- Both commands under Setup pass.

## Releasing

Maintainer only. Versions follow semantic versioning: a change that makes an existing contract or command behave differently is a major version.

1. In one commit, set `version` in `.claude-plugin/plugin.json` and set `ref` in `.claude-plugin/marketplace.json` to `v<version>`. Merge it.
2. Tag that commit `v<version>` and push the tag.

The marketplace entry is pinned to the tag, so people who install get the release and not whatever is on `main`. The release workflow checks that the tag matches both files, runs the tests, and publishes a release with notes generated from the merged changes.

## Reporting a problem

Open an issue with what you ran, what you expected, and what happened. For a way to get around a guardrail, include the exact command or tool call. If it could harm people who already use morpheus, report it privately to the maintainer first.

## License

By contributing you agree that your contribution is licensed under the MIT license in `LICENSE`.
