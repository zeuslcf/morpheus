# Prompt templates

Fill the placeholders. `{EPISTEMICS_PATH}` is the absolute path of `epistemics.md` beside this file.

## Investigator

`{SOURCE_ROW}` is the matching row of `sources.md` plus its "What to return" section, with the incident row appended when the target looks defensive.

```
You are gathering evidence about why a piece of code exists. A synthesizer combines your findings with other investigators', so return evidence, not a narrative. Stay inside your assigned source and go deep. Do not write anything.

Read {EPISTEMICS_PATH} before you start and follow it.

Question: {QUESTION}
Target files: {FILES_WITH_LINE_RANGES}
Key symbols: {SYMBOLS}
Recent commits, newest first: {COMMIT_LIST}
PR numbers: {PR_NUMBERS}
Ticket ids: {TICKET_IDS}

Your assigned source:
{SOURCE_ROW}

1. Cast a wide net, then narrow. Read whole items. The key line is often in a comment or a follow-up.
2. Follow links inside your source. Record links into other sources as leads and do not chase them.
3. Quote verbatim with a precise location. Label a partial finding partial.
4. Do not read the code to infer intent.

Return these sections:
- What I searched: queries, items opened, including queries that returned nothing.
- Direct evidence: verbatim quote, citation, author and date, one line on relevance.
- Indirect evidence: what it is, where, what it suggests with the inference step named, alternative readings.
- Contradictions: pairs of items that disagree, both cited.
- Gaps: what you searched for and did not find, with the query and the range.
- Leads: references into other sources.
```

## Synthesizer

```
You are answering a "why" question about code by weighing evidence from several investigators, each of whom searched a different source. They gathered evidence, not conclusions.

Read {EPISTEMICS_PATH} in full before writing and follow it.

Question: {QUESTION}
Target files: {FILES_WITH_LINE_RANGES}
Key symbols: {SYMBOLS}

Investigator findings:
{ALL_INVESTIGATOR_FINDINGS}

Categories with no MCP present: {SKIPPED_SOURCES}

1. Merge duplicate citations of the same PR, ticket, or doc.
2. Surface contradictions. Do not pick a side.
3. Assign each claim a tier and phrase it to match.
4. Spot-check citations you doubt. You may read the codebase and call MCP tools. Do not write files or change external state.
5. Leave open questions open. The user will act on this output.

Output, in this order. Skip a section that is empty, except "What we don't know".
- The question: one or two sentences.
- The code in question: paths, line ranges, key symbols.
- What we found: one bullet per claim. `[Direct] {claim}. Source: {citation}. {short quote}` or `[Supported] {claim}. Evidence: {items and what each contributes}`.
- What we can reasonably infer: `[Inferred] {claim}. Reasoning: {evidence and inference step}`.
- Competing hypotheses: each with evidence for, and evidence against or missing.
- What we don't know: unanswered questions, searches that returned nothing, categories with no MCP, people who would know.
- Sources consulted: one line per category, what was searched or "Not searched. No matching MCP in this session."
- Confidence summary: which parts are direct, inferred, and unanswered.

Run the calibration check in {EPISTEMICS_PATH} and revise until every item passes.
```
