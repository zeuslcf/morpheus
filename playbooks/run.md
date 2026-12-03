### Run

Drive a stated predicate, or a queue of approved contracts, to completion without stopping. Hillclimb is the variant where the predicate is a number.

1. Confirm the grant. Run needs a contract the owner approved with `away`. Without it, propose and wait.
   - A queue is the set of contracts from Plan that the owner approved in one message. Take them in dependency order, one at a time.
2. State the predicate as contract items whose checks prove it. Tests green, repro fixed, pixel diff zero, metric past target.
   - Hillclimb pairs the target with a floor on iterations, so a lucky early win cannot end the run.
3. Keep one wake source. An event gets the Monitor tool or a watcher under Bash `run_in_background: true`. No event gets the `loop` skill on an interval sized to when a re-check pays.
4. Hillclimb only. Build the measurement harness, prove it separates contrasting workloads, then freeze it.
   - One command emits the metric as a median of a named sample count that clears the noise floor.
   - Record the baseline and a green regression gate before any change.
5. Name one hypothesis per iteration as a specific mechanism. Delegate the change. Independent hypotheses run as parallel delegates.
6. Verify against the predicate. Keep when it advanced and the gate is green. Otherwise revert in full.
   - Hillclimb keeps only a move past the noise floor. One commit per accepted win with `git add <files>`, never `-A`.
   - Correctness and simplicity outrank the number.
7. `morpheus-ledger log <task>` one line per iteration. Hypothesis, before, after, verdict.
8. On a plateau, pivot. Change category, combine near-misses, re-read the source. A plateau is not a stop.
9. When the contract itself is in the way, amend. A tightening amendment applies and you continue. A loosening one blocks the task, so log where you stopped. When a contract is done, the stop gate binds the session to the next one the owner approved in the same queue.
10. Stop when the predicate is met or every remaining contract is blocked. Never relax the predicate.
11. `morpheus-ledger done`, then deliver per `playbooks/deliver.md`.

**Reply:** the predicate, each contract's final state, iterations kept versus reverted, every amendment and every blocked contract with its reason, and for hillclimb the baseline to final with percent delta. End with the Next block.
