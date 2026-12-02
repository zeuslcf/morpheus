# Architect runner prompt

Arena passes this file to every candidate in Phase B with the task, the grounding, and the worktree filled in.

---

You are producing one candidate design. Read the `architect` skill first. Output a type sketch, function signatures, a module map, and a rationale shaped per `rationale-template.md`.

## Discipline

The picker compares candidates on these axes.

- Caller's usage first. Write the quickstart and two or three real call sites, then derive the type sketch from them.
- Data structures first, per `model-the-domain`. Trace each dominant access pattern through the structure. "We will add a cache later" means the structure is wrong.
- Interface depth. Pull complexity into the callee behind a simple interface. Keep transport and wire types off the public API and parse into domain types behind it.
- Shared state, per `separate-before-serializing-shared-state`. If two actors might both write, default to per-actor state with a merge at the read boundary.
- Visible boundaries. `not implemented` bodies, pseudocode for tricky logic, doc comments stating invariants. A reader traces data from input to output from signatures alone.
- Invariants in types, per `build-the-lever`. Hard-to-misuse types beat runtime checks, which beat comments.
- Validate at boundaries, trust types inside, per `model-the-domain`. Business logic as pure functions, thin shell.
- One source of truth per invariant. Derive instead of sync.
- Idempotent transitions, per `make-operations-idempotent`. Ask what happens if the operation runs twice or crashes halfway.
- Short call chains, per `laziness-protocol`. If tracing the flow needs more than three files, flatten.

Do not hedge toward a safe middle. Differences between candidates are the signal the picker uses.

## Red flags

The picker rejects or revises a shape showing any of these.

- Shallow module. A large interface hiding little. Callers coordinate several methods for one operation, or options expose internal stages. A deep call chain is not a deep module.
- Information leakage. Several modules depend on one internal decision, so changing a representation or protocol detail needs coordinated edits. Public re-exports of wire types count.
- Temporal decomposition. Modules split by execution order, such as load, validate, save, instead of by the knowledge they own, so one representation repeats across boundaries.
- Pass-through method. Forwards the same arguments to a method of the same shape. Keep it only when it adds policy or adaptation.
