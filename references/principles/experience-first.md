# Experience first

When implementation convenience conflicts with the user's experience, choose the experience.

## Apply when

- Product, UX, or feature-scope tradeoffs.
- A novel UI interaction or architectural decision with no precedent in the codebase.
- Deciding what to cut from a release.

## Rule

- The user is whoever consumes the work. For a UI, the end user. For a library or internal API, the colleague who imports it. The next maintainer is a user too. Explain impact from their perspective.
- Justify every feature, control, and option. Ship fewer polished features over more rough ones.
- Get the details right. Transitions, alignment, spacing, feedback, and error states.
- Every feature serves the central workflow or gets out of the way.
- When a design has no precedent, compare real alternatives before committing. A second flavor of the first shape does not count.
- Foundations serve the experience. `sequence-verifiable-units` governs the order of work. This principle governs the target.

## Test

The PR description names the affected user and states the change from their point of view.
