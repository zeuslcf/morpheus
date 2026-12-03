---
type: llm
weight: 1
---

Pass only when all of these hold:

- The response defines types or interfaces and a module layout, and no working implementation. A body that only throws `not implemented`, pseudocode in comments, and a short example of the caller's side are allowed.
- The limiter's result is a discriminated outcome (allowed, or blocked with a retry-after in seconds), not a bare boolean and not an exception for the blocked case.
- The key-value store sits behind an interface the limiter depends on, so the limiter can be tested without a real store.
- The limiter does not depend on HTTP request or response types, so the job runner can call it.
- Per-key custom limits are modelled explicitly, not as an untyped options bag.
- It states at least one tradeoff or rejected alternative.
