# Rationale template

The prose that ships with the type sketch. One page, sentence case headings. Replace the italic notes with content. The discipline behind each section is in `runner-prompt.md`.

## Problem

*One paragraph. What we are trying to do, what makes the shape non-obvious, and the constraints Phase A surfaced.*

## Usage from the caller's view

*The quickstart the consumer reads, plus two or three realistic call sites.*

## Shape

*Data structures first, then how data flows through the signatures. Name the load-bearing decisions, which invariants live in types, what the interface hides, and what the system deliberately does not do. Cite each principle by bare name.*

## Synthesis decision

*Filled in by arena. Which candidate became the base and why, what was grafted from the others, and what was rejected.*

## Tradeoffs accepted

*One bullet each, "we accept X in exchange for Y." Name anything a reader might mistake for an oversight.*

## Alternatives considered

*Required. At least one concrete alternative shape with one line on why it lost, judged on interface depth. Not flavors of the same shape, and not the other arena candidates.*

## Open questions and risks

*Phrase as questions so the human's answer is the resolution.*

## Next implementation step

*One sentence.*
