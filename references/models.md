# Model tiers

Pass `model` on every Agent call. Pick by role.

| Role | Model |
|---|---|
| Judgment, synthesis, cross-judge, design sketch, hardest code | `fable` |
| Code delegates: feature, bug fix, refactor, perf | `opus` |
| Exploration, investigation, coverage workers | `sonnet` |
| Mechanical edits, bulk parsing | `haiku` |

Use `inherit` when the parent already runs the tier the role needs. `morpheus-agent` defaults to `opus`, and the `model` you pass overrides it.

Panels (interrogate, arena cross-judge) get diversity from independent contexts and distinct lenses. Spread seats across `fable`, `opus`, and `sonnet` so at least two tiers weigh in.

Subagents cannot spawn subagents. A delegate that would fan out owns the whole diff instead.
