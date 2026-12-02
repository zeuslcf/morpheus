# Prove it works

Verify every task output by checking the real artifact, not a proxy, a self-report, or a clean compile.

## Apply when

- Before declaring any task done.
- A delegate reports success.
- A verification result surprises you.

## Rule

- Run the feature, read the actual value, or inspect the diff. Do not infer from file mtimes, output freshness, cached screenshots, or an agent's summary.
- Check process liveness directly, not through derived state.
- When verification fails, suspect the observation method before the system.
- Keep the evidence in the contract through the ledger, and cite it in the reply. The contract is the auditable trail.
- When the check can be scripted, `build-the-lever` owns how, and `sequence-verifiable-units` decides when each check runs.

## Test

The reply names the command or observation that produced the evidence, and a reviewer can repeat it.
