# Fix root causes

Trace every symptom to its root cause and fix it there.

## Apply when

- Debugging any failure.
- Tempted to add a guard, nil check, or retry that silences a crash.
- Two or more fixes have failed the same gate.

## Rule

- Reproduce first.
- Ask why until you reach the cause. Fix there, not at the symptom.
- Do not add a nil check to silence a crash. If a workaround needs a paragraph of comment to justify it, the code is wrong. Fix the code.
- Grep for the same pattern and fix every instance, not just the one that failed.
- When stuck, add logging and read the actual error.
- When something fails after a restart, suspect stale persistent state first. If clearing a state file restores behavior, validate that state as the fix.
- When two or more fixes that share one premise have failed the same gate, write the premise down as one sentence, then count the imbalance per actor with a rerunnable script per `build-the-lever`. If the same few actors carry the imbalance on every run, remove what assigns them that role rather than compensating for it. If the census is even, the premise is not the cause.

## Test

The diff changes the code that produced the bad value, not the code that consumed it.
