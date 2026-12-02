# Review rubric

Review through the sections that apply. Principles cited by bare name live in the plugin's references/principles/. Read the file when its section applies.

## Correctness

Edge cases, error handling, off-by-one, coercion, encoding, races, stale closures. Runs twice or crashes halfway, per `make-operations-idempotent`. Shared mutable state, per `separate-before-serializing-shared-state`. For every potential bug, show the call chain.

## Root causes versus symptoms

Per `fix-root-causes`. Read callers and sibling modules before judging the layer. Guard clauses masking an invariant violation, retries hiding a broken contract, casts silencing a modeling error, a fix in module A that belongs in module B, a comment where a type or check would make the wrong thing impossible, per `build-the-lever`.

## Structural integrity

Per `model-the-domain`. Validate once at the boundary, then trust inside. Orchestration mixed with detail. Structures that do not match access patterns. Code that would look different had the requirement been known from the start. A new API beside the old one with no external consumers means migrate and delete in the same change.

## Verification

Per `prove-it-works` and `test-behavior-not-implementation`. A bug fix has a test for the bug. Integration boundaries have the full path tested. The real thing checked, not a proxy. Delegated or async work verified by output, not self-report.

## Complexity budget

Per `laziness-protocol`. Abstractions with one call site, configuration for cases that do not exist, dead code, compatibility paths kept after the migration finished. Three lines of duplication beat an abstraction that serves one caller. This is the simplicity criterion, and a proposed restructure must improve it.

## Code quality

Every seat applies this, the maintainability seat deepest. Look for reframings that make whole branches, helpers, modes, or layers disappear. Deleting complexity beats rearranging it.

- File size. A change does not push a file past 1,000 lines without a structural reason.
- Tangled growth. Ad-hoc conditionals and one-off branches in unrelated flows are a design problem, not a style nit.
- Direct over magical. Generic mechanisms hiding simple data-shape assumptions, thin wrappers, pass-through helpers.
- Types and boundaries. Unnecessary optionality, `any`, casts, or a silent fallback covering an unclear invariant.
- Canonical layer. Feature logic in shared paths, details leaking through APIs, one-offs beside an existing utility.
- Orchestration. Independent work serialized for no reason. Related updates that can leave state half-applied.

Report structural regressions first, then tangled branching, then boundary and type concerns. Each item above is a presumptive blocker unless the author justifies it. Do not soften a structural issue into "maybe rename this".

## Security

Trace the input path for every finding. User input reaching SQL, shell, eval, or innerHTML. Auth gaps in new endpoints. Secrets in code, logs, or errors. Time-of-check to time-of-use.
