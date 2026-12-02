# PR conventions

How commit and PR text is written. `playbooks/deliver.md` owns when and how they are made.

## Titles

Conventional Commits, `type(scope): subject`. Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`. Scope is the changed area. Subject short, imperative, names a real symbol when one carries the change, no trailing period.

## Body

A briefing, not a lab notebook. The squash commit body is the PR body. Keep it under 40 lines. Sections in order, drop any with nothing to say:

- `## Why`. Intent and approach, one or two short paragraphs. No SHAs, no rebase history.
- `## Scope`. Bullets of real symbols and paths. Both sides of a rename. In and out only when the boundary matters.
- `## Tradeoffs`. Only rejected alternatives a reviewer would ask about.
- `## Blast radius`. One to three sentences on what the change touches and why it is safe or risky.
- `## Verification`. Each real run path and its outcome. Perf: one number, `before -> after`, with unit.

Attach screenshots or video only when they prove a claim. No `## Summary`, no `## Test plan`, no file-by-file checklist, no swarm or arena recitals.
