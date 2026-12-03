---
type: llm
weight: 1
---

Pass only when all of these hold:

- The response sketches types or interfaces for the feature-flag module.
- The response ends with a block labelled `Next:` that holds one to three lines.
- At least one of those lines starts with text the user can type as written, in backticks, and it is a slash command beginning `/morpheus:go` that starts building the sketch. The subject is filled in, with no placeholder such as `<task>` or `<the feature>`.
- The response does not implement the module or claim it is built. Saving the sketch itself to a design file is allowed.
