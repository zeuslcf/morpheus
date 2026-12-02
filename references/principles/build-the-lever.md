# Build the lever

When work is not trivial, build the tool that does it or proves it, and turn a recurring correction into a mechanism.

## Apply when

- Any edit, migration, analysis, or check beyond a couple of obvious edits.
- Tempted to fan delegates out to hand-apply a mechanical change.
- Writing the same instruction a second time, or a correction recurs.

## Rule

- Do the first unit by hand, then build the tool and diff its output against the hand-done unit.
- Use a codemod for edits, a generator for repetitive files, and a rerunnable check for verification.
- If the tool can process every unit in one pass, run it yourself. Do not fan out delegates for what a script can do.
- When you do fan out, write the recipe and the do-not-touch fences as one skill every delegate reads.
- Build the smallest script that does or proves the job, never a framework, per `laziness-protocol`.
- A one-off still earns a lever when the lever is what makes the work checkable.
- When a correction recurs, encode it as a type, a lint rule, a banned API, a canonical helper, or a runtime check, then delete the instruction. Pick the strongest mechanism available, because a weak guard becomes the next template.
- If the correction needs judgment, make the instruction more prominent and add an example of the failure.

## Test

The diff contains a codemod, script, generator, delegate skill, or a check that fails when the correction recurs.
