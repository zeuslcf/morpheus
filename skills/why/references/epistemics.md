# Epistemics

Investigators and the synthesizer both follow this file. Code does not carry its own motivation. Why it exists lives in commits, PRs, tickets, docs, and chat, all incomplete. What code does is never evidence of why it exists.

## Confidence tiers

Every claim sits in one tier, and the tier decides the phrasing. "Because", "the reason is", "was designed to", "fixes", and "the team decided" belong only to direct and supported claims, with the citation adjacent.

| Tier | What it is | Phrasing |
|---|---|---|
| Direct | A written statement that answers the question. | Confident, citation adjacent. |
| Supported | Several indirect items converge. | "The evidence points to X", then the items. |
| Inferred | A reasonable reading with no explicit support. | "Appears to", "likely", "is consistent with". Name the chain: given A and B, C seems likely because D. |
| Speculative | Thin evidence and equally good alternatives. | "One possibility is X, but we found no direct evidence." Lives in competing hypotheses. |
| Unknown | You looked and did not find out. | Name what you searched, the queries, and what came back. A valid outcome. |

## Traps

- Rationalization. Code that makes sense today may have been written for reasons that no longer apply. Do not fit a clean rationale onto messy history or assume a repeated pattern was intentional.
- Embedded hypotheses. When the user asks "I assume for performance?", the guess is one candidate, confirmed only with citations.
- Contradictions. When two sources disagree, present both with citations and let the user decide.

## Calibration check

Before finalizing, for every claim:

1. It has a citation, or it moves down a tier.
2. Its phrasing matches its tier.
3. Code is not cited as evidence for its own intent.
4. The output names specific gaps. An empty gaps section is suspicious.
5. An embedded hypothesis was checked, not just confirmed.
