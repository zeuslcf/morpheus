# Separate before serializing shared state

When concurrent actors might share mutable state, remove the sharing first and serialize access only when one shared writer is a real invariant.

## Apply when

- Two or more actors might write the same file, branch, key, or state object.
- Sharing state between subagents, workers, or processes.
- Tempted to add a lock.

## Rule

- Before sharing state, ask what happens if another actor modifies it concurrently. If the answer is anything other than nothing, isolate.
- Default to eliminating the shared write target. Ask whether the actors need one canonical object or are publishing independent facts. Give each actor its own file, key, or branch, and merge at the read boundary.
- Two workers writing their own field into one `state.json` is still shared mutation. `indexer-state.json` plus `metrics-state.json` is not.
- Only when one shared write target is a real invariant, serialize access with a lockfile, sequential phases, a single-writer actor, or atomic compare-and-swap.
- Instructions and conventions are not concurrency control.

## Test

No two actors in the design write the same path or key, or the one shared target is guarded by a mechanism, not a sentence.
