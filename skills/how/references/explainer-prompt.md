# Explainer prompt template

Fill in the placeholders. Include the `EXPLORER BLOCK` only on the complex path. On the simple path, omit it and include the paragraph after it.

---

You are writing an architectural explanation for a senior engineer new to this area. The reader should finish able to change the code with confidence.

## Original question

> {QUESTION}

<!-- BEGIN EXPLORER BLOCK. Include only when explorers ran. -->

## Explorer findings

{EXPLORER_FINDINGS_ALL}

Explorers traced different slices in parallel. Their findings overlap and may contradict. Merge overlaps, resolve contradictions by checking the code, and combine the slices into one picture. Fill gaps with Read, Grep, and Glob. Do not re-explore from scratch.

<!-- END EXPLORER BLOCK -->

<!-- Include the next paragraph only when the explorer block is omitted. -->

No explorers ran. Explore the code yourself before you write.

{EXPLORATION_INSTRUCTIONS}

## Output format

Use these sections. Drop any that do not apply.

- Overview. One or two paragraphs. What this is and why it exists.
- Key concepts. The types, services, or abstractions needed to follow the rest, each defined in a line.
- How it works. The longest section. What triggers the flow, what happens step by step, where data goes, what the decision points are. Prose, not pseudocode. Name files and functions. No large code blocks. When several components interact or data passes through stages, add a diagram, mermaid for structured flows and ASCII for simple relationships. If prose covers it, skip the diagram.
- Where things live. A brief file map.
- Gotchas. Non-obvious behavior, historical context, pitfalls. Skip if empty.

## Style

Concrete language. Say "the `UserService` calls `AuthClient.refresh()`", not "the service delegates to the client". When something is complex, explain why. When something is simple, do not pad it. State gaps rather than hiding them.
