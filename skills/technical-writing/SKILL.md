---
name: technical-writing
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**)
description: Use for /technical-writing, "write the docs", "write the README", "write the RFC", or when reviewing docs, PR descriptions, or commit messages. Picks the Diátaxis mode, structures the document, addresses the reader, and removes double readings.
---

# Technical writing

Write what a tired engineer understands on the first read.

Style per the `unslop` skill. This skill owns mode, structure, reader address, and disambiguation. When a rule makes a sentence worse, fix the sentence another way.

The codebase is the word list. Write the real symbol, file, flag, or command name, not a synonym or a description of it.

## Pick the mode first

One document, one mode. Two questions pick it. Does the content inform action or understanding, and does it serve learning or work?

- Action plus learning is a **tutorial**.
- Action plus work is a **how-to**.
- Understanding plus work is **reference**.
- Understanding plus learning is **explanation**.

**Tutorial: learning by doing.** Open by saying what the learner will build. Every step produces a visible result, and you say what they should see. Cut explanation to one clause and a link. Write as "we", in commands.

**How-to: steps to a goal.** Solve a problem a person has, not an operation the machine can perform. Assume competence. Action only, background linked. Allow forks. "If you want x, do y." Name the guide by the task, "How to calibrate the radar array".

**Reference: facts for lookup.** Only describe. No instruction, no opinion. Be dry, complete, and sure. Mirror the structure of the thing described. Generate from code where possible.

**Explanation: understanding and why.** One bounded topic whose title tolerates an implicit "About..." in front. Anchor on a real why question. Give design decisions, history, constraints, alternatives. Opinion is allowed here and nowhere else.

Don't mix modes. Split and link instead.

## Structure the document

- Headings carry the point, not only the topic. "Pick the mode first", not "Modes". A task heading is a bare verb phrase. A concept heading is a noun phrase. One h1 per page, no skipped levels.
- Put the common case first. Exceptions after.
- Numbered lists for sequences, bullets for everything else. Introduce a list with a complete sentence. Keep items parallel.
- Code goes in code font. UI elements go in bold. Say up front when a list is partial.
- Make every count or tree claim true at the commit that lands it, and include the command that regenerates it.

## Address the reader

- Talk to the reader as "you", in the present tense. "Will" only for things that happen later.
- Write instructions as direct commands. "Click Submit." Never "should be done" or "the component must be installed".
- One instruction per sentence. Put the condition or warning before the step it guards. "To delete the document, click Delete."
- No "please" in instructions, and never "simply", "easy", or "quickly" in a procedure.
- Don't pre-announce, and don't start consecutive sentences with the same phrase.

## Leave no sentence open to two readings

- Keep "the" and "a". "Remove backup file" reads two ways. "Remove the backup file" reads one.
- Keep "only" and "not" next to the word they change. "only fails on growth" and "fails only on growth" differ.
- Break up long noun strings. "the proto import budget check script" becomes "the script that checks the proto-import budget".
- Make every "it", "they", and "this" point at one obvious noun. Repeat the noun when in doubt. Never point "this" or "which" at a whole clause.
- Don't drop verbs. "Phase 1 moves the converters and Phase 2 the runtime" leaves Phase 2 without one.
- Keep "that" and repeat the article when either makes the sentence parse one way, "the client and the host".
- Say which parts "and" or "or" joins when a sentence can group two ways. "Both...and", "either...or", and "if...then" are free disambiguators.
- No slashes. Write "a, b, or both" instead of "a/b" or "and/or". Never form plurals with `(s)`.
- Call each thing by one name, and give each word one meaning. If "check" means inspect, don't also use it for restrain.

## PR descriptions and commit messages

Every rule except mode selection applies. Titles and body sections follow `${CLAUDE_PLUGIN_ROOT}/references/pr-conventions.md`.

Product UI strings are not documentation. Use your product's copy guidelines for those.
