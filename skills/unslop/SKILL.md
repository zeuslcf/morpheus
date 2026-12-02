---
name: unslop
description: Use for /unslop, "unslop", "remove AI tells", or "make this sound human". Removes AI writing patterns from prose.
---

# Unslop

Scan text for the patterns below, then rewrite. Preserve meaning and tone.

### Content

1. **Superficial -ing phrases.** "highlighting...", "ensuring...", "fostering...". Delete or expand with real sources.
2. **Vague attributions.** "Experts believe", "Some critics argue". Name the source or delete.

### Language

3. **AI vocabulary.** Additionally, crucial, delve, enduring, enhance, garner, interplay, intricate, pivotal, showcase, testament, underscore, vibrant, and landscape or tapestry used abstractly. Replace with plain words.
4. **Fancy ways to say "is".** "serves as", "stands as", "boasts", "features". Say "is" or "has".
5. **"Not just X, but Y."** State the point directly.
6. **Rule of three.** Forcing ideas into groups of three. Use the natural number.
7. **Synonym cycling.** Protagonist, main character, hero in one paragraph. Pick one, repeat it.
8. **False ranges.** "from X to Y" where X and Y aren't on a scale. List topics directly.

### Style

9. **Em dash overuse.** No em dashes, en dashes, hyphens used as dashes, or parentheses. End the sentence or use a comma. A colon only where rule 10 allows it.
10. **Colon overuse.** A colon is fine before a list or an example, never as a mid-sentence connector.
11. **Boldface overuse.** Don't bold every proper noun or acronym.
12. **Inline-header lists.** A bold label and colon that restates the line, as in "**Performance:** Performance improved...". Convert to prose. A bold lead-in ending in a period and followed by new detail is fine.
13. **Title case headings.** Use sentence case.
14. **Decorative emojis.** Remove from headings and bullets.
15. **Curly quotes.** Replace with straight quotes.

### Communication artifacts

16. **Chatbot phrases.** "I hope this helps!", "Let me know if...", "Certainly!", "Found the smoking gun!" Remove.
17. **Sycophantic tone.** "Great question! You're absolutely right!" Respond directly.

### Filler

18. **Filler phrases.** "In order to" becomes "To". "Due to the fact that" becomes "Because". "It is important to note that" gets deleted.
19. **Excessive hedging.** "could potentially possibly be argued that it might" becomes "may".
20. **Generic conclusions.** "The future looks bright." State specific plans or facts.

### Jargon

21. **Abstract metaphor nouns.** Substrate, vector, primitive as a noun, harness as a metaphor, surface as in "API surface", scaffolding as a metaphor, paradigm, bedrock, north star, flywheel. Each has a plainer concrete word. "Substrate" becomes "base". "Vector" becomes "way". "North star" becomes "the goal".

### Plain speech

22. **Say what it does, not how it feels.** "The database stays close at hand" names a feeling. Name the mechanism or a number instead, as in "`.toSQL()` returns the exact string sent to the database". Cut any sentence that cannot be restated as an instruction, fact, or number, or that could appear unchanged in another project's docs.
23. **Active voice.** Catch "is/are/was/were + past participle" and name the actor. "queries are validated" becomes "the compiler validates queries". Passive only when the actor is unknown or does not matter.
24. **Cut adverbs, or use a stronger verb.** "runs quickly" becomes "is fast" or the number. "significantly improves" becomes the measured delta.
25. **Prefer the plain word.** "utilize" and "leverage" become "use", "facilitate" becomes "help", "numerous" becomes "many", "in the event that" becomes "if".
26. **Mannered prose.** Aphorisms such as "wire it or delete it", rhetorical fragments, personified code such as "the plan holds it", figurative verbs such as "rides along", stock framing phrases. "A dial worth turning" becomes "a parameter worth varying". Rule 21 covers metaphor nouns.
27. **Over-compression and dense sentences.** Dropped articles, verbless fragments, arrows, and abbreviations make the reader decode instead of read. "Parser rejects bad date → exit 2, no write" becomes "The parser rejects a bad date, exits with code 2, and writes nothing." When the reader has to backtrack to parse a sentence, split it. One idea per sentence.
