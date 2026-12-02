# Test behavior, not implementation

A test calls the code the way its users do and asserts the observed result against a literal expected value.

## Apply when

- Writing, changing, or keeping a test.
- A test asserts which calls the code made or restates a constant the code contains.
- Reviewing a suite for tests that cannot fail.

## Rule

- Before keeping a test, ask whether it would still pass if every function it imports returned `undefined`. If yes, it observes no behavior. Rewrite the assertion or delete the test.
- Five shapes still pass under that check.
  - No `expect`, or only `toBeDefined`, `toBeTruthy`, `not.toThrow`, or `toBeInstanceOf`.
  - Only `toHaveBeenCalled`, `toBeUndefined`, an empty-collection matcher, or `not.toBe` against a wrong value.
  - An expected value computed by the code under test.
  - An assertion that restates a hand-maintained constant, config default, table row, or prompt string.
  - An assertion that reads data the test built while the subject never runs inside the body.
- Call the subject inside the test body with one concrete input and assert the literal output or the observable effect.
- For an absence, assert the presence on the other input in the same test.
- For a mock, assert the payload it received or the state after the call, not that it was called.

## Test

Stub every import to return `undefined`. Each remaining test fails.
