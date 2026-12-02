# Epistemics

Investigators and the synthesizer both follow this file.

Code does not carry its own motivation. Why it exists lives in commits, PRs, tickets, docs, and chat, all incomplete and sometimes missing. Pretending otherwise produces confident guesses that mislead the user.

## Confidence tiers

Every claim sits in one tier. The tier decides the output section and the phrasing. Words that claim evidence, such as "because", "the reason is", "was designed to", "fixes", and "the team decided", belong only to the direct and supported tiers, with a citation adjacent. Never write "obviously", "clearly", "of course", "just", or "I think".

### Direct

An explicit, written statement that answers the question. A comment that says "clamp to 100 because the upstream API rejects larger values".

Phrasing. Confident, present tense, citation adjacent.

### Supported

Several indirect items converge. The PR title says "improve performance", the ticket carries a `perf` label, and neighboring commits touch the same hot path.

Phrasing. Confident but derived. "The evidence points to X" followed by the items.

### Inferred

A reasonable reading of context with no explicit support. The PR says nothing, but the incident channel was active that day and the fix merged within hours, so it was likely a hotfix.

Phrasing. Hedged. "Appears to", "likely", "suggests", "is consistent with", "may have been". Name the chain. "Given A and B, C seems likely because D."

### Speculative

A plausible hypothesis with thin evidence and equally good alternatives.

Phrasing. "One possibility is X, but we found no direct evidence." Lives in competing hypotheses.

### Unknown

You looked and did not find out. A valid outcome. Name what you searched, the queries, and what came back.

## Traps

Rationalization. Code that makes sense today may have been written for reasons that no longer apply. Do not fit a clean rationale onto messy history or assume a repeated pattern was intentional.

Embedded hypotheses. When the user asks "why is it this way, I assume for performance?", treat the guess as one candidate and confirm it only with citations.

Contradictions. When two sources disagree, present both with citations. Both can be true. Let the user decide.

Missing evidence. An honest "we don't know" tells the user the answer is not in the obvious places and names who to ask. A confident guess in its place harms them because they will act on it.

## Calibration check

Before finalizing, review every claim in what we found and what we can reasonably infer:

1. Does the claim have a citation? If not, add one or move it down a tier.
2. Does the phrasing match the tier? Direct claims may say "because". Inferred claims may not.
3. Is code cited as evidence for its own intent? Remove or reclassify.
4. Does the output name specific gaps? An empty gaps section is suspicious.
5. Was an embedded hypothesis checked rather than confirmed?
