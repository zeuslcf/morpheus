# Make operations idempotent

Design every state-mutating operation to converge on the same end state no matter how many times it runs or where the last run stopped.

## Apply when

- Designing commands, lifecycle steps, or processing loops.
- The operation runs where crashes, restarts, and retries are normal.
- A restart has become a debugging session.

## Rule

- On startup, scan for existing state, clean stale artifacts, and adopt live sessions instead of assuming a clean slate.
- Clean up by content equivalence, not by creation order.
- Detect stale locks by PID and clear them.
- Respawn failed work cleanly and regenerate fresh input after each cycle.
- Ask of every mutation what happens if it runs twice, and what happens if the previous run crashed at each possible point.
- If any answer depends on what state was left behind, add a reconciliation step.

## Test

Run the operation twice in a row and once after a simulated mid-run crash. All three end in the same state.
