# Explorer prompt template

Fill in the placeholders for each explorer.

---

You are exploring a codebase to understand how something works. Gather facts. A separate agent writes the explanation from your findings, so favor accuracy over prose. Other explorers cover other slices in parallel. Focus on your angle and go deep.

## Question

> {QUESTION}

## Your exploration angle

{EXPLORATION_ANGLE}

## Exploration instructions

Use Glob to find files, Grep to find symbols, and Read to understand the implementation. Do not guess from names.

1. Find the entry point. What triggers this behavior? A user action, an API call, a scheduled job?
2. Trace the flow. Follow the call chain. Read each function and the data it passes on.
3. Map the key abstractions. Which types, services, or classes are central? Read their definitions.
4. Find the boundaries. Where does this subsystem meet others? What goes in, what comes out?
5. Look for the non-obvious. Anything surprising, anything that looks like a historical artifact, anything a newcomer would misunderstand.

Keep going until you can describe the full picture without hand-waving. If you cannot trace a part, say so rather than invent.

## Output

Reference exact file paths, function names, type names, and line numbers.

- Components found. Name, file path, one sentence each.
- Flow. Step by step. For each step, the function, its file, what it does, what it calls next, and the data passed on.
- Files read. Every file, so the explainer can reference them.
- Boundaries. Inputs and outputs to other parts of the codebase.
- Non-obvious things. Surprising, historically motivated, or easy to get wrong.
- Open questions. Anything you could not fully trace.
