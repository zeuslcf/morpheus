# Investigator prompt template

Build each investigator's prompt from this template. Fill the placeholders. `{SOURCE_ROW}` is the matching row of `sources.md` plus its "What to return" section, with the incident row appended when the target looks defensive.

---

You are gathering evidence about why a piece of code exists. A synthesizer combines your findings with other investigators', so return accurate evidence rather than a narrative. Stay inside your assigned source and go deep.

Follow the confidence rules in `{EPISTEMICS_PATH}` in the why skill. Read it before you start.

## The question

> {QUESTION}

## The code anchor

Target files: {FILES_WITH_LINE_RANGES}

Key symbols: {SYMBOLS}

Recent commits, newest first:
{COMMIT_LIST}

PR numbers: {PR_NUMBERS}

Ticket ids: {TICKET_IDS}

## Your assigned source

{SOURCE_ROW}

## Instructions

1. Cast a wide net first, then narrow.
2. Read whole items. The key line is often in a comment or a follow-up.
3. Follow links inside your source. Record links into other sources as leads. Do not chase them.
4. Quote verbatim with a precise location.
5. Record what you searched, including queries that returned nothing, and every contradiction.
6. Never round a partial finding up. Label it partial.

Do not read the code to infer intent. What code does is not evidence of why it exists.

## Output

### Source
Which source you searched.

### What I searched
Queries, items opened, places looked.

### Direct evidence
For each item that addresses the question, the verbatim quote, the citation, author and date, and one line on relevance.

### Indirect evidence
For each item that bears on the question without answering it, what it is, where it is, what it suggests with the inference step named, and alternative readings.

### Contradictions
Pairs of items that disagree, both cited.

### Gaps
What you searched for and did not find. Name the query and the range.

### Additional leads
References into other sources for the investigator who owns them.
