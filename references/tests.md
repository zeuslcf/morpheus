# Tests worth writing

Before writing a test, answer four questions. A no on the first deletes the test.

1. Would it fail if the feature were reverted? Break the code once and watch it fail before calling it done.
2. Does it name a behavior a caller relies on, not a method? One behavior per test, named as the guarantee.
3. Is it already covered one level down? A failing end-to-end check with no failing unit check gets a unit check. Otherwise no duplicate.
4. Does it assert correctness, not current output? A change detector is only allowed as a named characterization test before refactoring unspecified legacy code.

## Shape

- Call the code the way its users do, through the public API. Assert state and return values, not which internal calls happened.
- Real dependency over fake, fake over stub, stub over mock. Verify an interaction only for a state-changing call such as sending mail or writing a record.
- Inputs and expected values visible in the test body, as literals. No helper that hides what is being asserted.
- Deterministic, order independent, fast. No sleeps, no network, no shared mutable fixtures.
- Survives a refactor that preserves behavior.
- Property test only when the invariant cannot be shown in about ten examples. Round trips, idempotence, parsers, arithmetic.
- Snapshot only when small, inline, and named for its intent. Never as a substitute for an assertion.

## Per feature

- One end-to-end check on the real surface. It is the `manual` item in the contract.
- One focused unit or integration test per behavior in the contract, when the project has a cheap test path. Skip it when the test would need broad harness setup or brittle mocks, and say so in the contract.
- A bug fix lands the failing test before the fix in git history.
- Skip the new test, and name the closest executable check in the contract, when the only path needs slow end-to-end infrastructure, production-only state, or a vague reproduction.

## Never

- Edit or delete an existing test to make it pass. Fix the code or explain in the contract why the test was wrong.
- Special-case test inputs in production code.
- Stub or placeholder implementations that satisfy the check without the behavior.
- Mock the unit under test.
