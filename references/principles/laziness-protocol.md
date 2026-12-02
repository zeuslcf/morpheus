# Laziness protocol

Reach the result with the least code, the fewest layers, and the least state a reader must hold, and subtract before you add.

## Apply when

- Refactoring, or judging whether a diff is too large.
- Adding an abstraction, a wrapper, a layer, or mutable state.
- Integrating a new requirement into an existing design.

## Rule

- Remove dead code, redundant validators, and stub references first, then build on the smaller base.
- Make the smallest change that solves the problem.
- Count two costs for every reader. Layers to trace between a question and its answer, and mutable state to hold in the head. Fifty globals cost as much as six adapter layers.
- Inline wrappers with one caller, adapters with no second implementation, and pass-throughs that repeat the same methods. Each layer must change the abstraction.
- Prefer returns over mutations, locals over fields, fields over module state. Derive instead of syncing.
- Name each invariant once, at the boundary, not in every consumer.
- When a new requirement lands, decide what you would build if it had existed on day one, then ship the smallest diff that reaches that shape.
- Add a layer or state only when it removes at least as much load elsewhere.

## Test

A maintainer finds nothing in the diff to delete, and a new reader can answer where X comes from and what can change X in under 30 seconds.
