# Sequence verifiable units

Order work as small units that each end in a checkable state, and finish a migration by deleting the old path in the same wave.

## Apply when

- Sweeps, migrations, planned rewrites, or runs of similar edits.
- Stacking commits, or deciding whether to build scaffold or the first feature.
- Introducing a new internal API while old callers exist.

## Rule

- Verify each change before starting the next. Each unit is a bracket of known-good state, one change, and one check.
- Rebase onto clean trunk first so every check measures against the real baseline.
- Subtract before scaffolding, per `laziness-protocol`. Then, if CI, linting, or shared types help every later phase, land them before the first feature.
- Keep commits small and single-purpose, stacked in the order that proves the work. Failing test, then the fix. Baseline capture, then the treatment.
- In a migration, optimize for the verified end state. Treat a compatibility adapter as exceptional and time-boxed.
- Declare in the plan where intermediate breakage is allowed, and require full static and runtime verification at completion.
- Inventory the callers of the old API, migrate them with a script per `build-the-lever`, and delete the old API in the same wave, along with tests that only protect the old implementation.
- Do this only when no external users depend on backward compatibility.

## Test

A reviewer can replay the commits and watch each check go red, then green, and a grep for the old API name returns nothing.
