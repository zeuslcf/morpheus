# Model the domain

Encode the domain in data structures and types so invalid states cannot be built and each decision lives in one place.

## Apply when

- Writing stateful logic, or choosing core types before writing logic.
- Code branches a lot, or repeats the same shape assumption across files.
- A cast, `any`, null check, or "should never happen" throw appears in a diff.

## Rule

- Define the core types early and pick structures that match the dominant access paths.
- Use a state machine instead of scattered booleans, a typed object instead of loose parameters, and a map or discriminated union instead of branching spread across files.
- Make illegal states unrepresentable. A completed flag beside an optional completion date admits a completed record with no date. A union of open and done variants does not.
- Brand semantic primitives so a user id and an order id cannot be swapped.
- Parse external data through one function at the boundary that returns the typed model. Inside, do not re-check what the boundary proved.
- Make matching exhaustive so the compiler fails when a variant is added. Never cast past a check the compiler cannot verify.
- Organize a module around one body of domain knowledge, not around execution order.
- Keep boring code when the shape is clear and local. Look up the language's idiom for each rule above in its current documentation.

## Test

No new feature grows an if/else chain by one branch, and every cast traces to a boundary parse.
