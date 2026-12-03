### Plan

Work that spans several contracts. The contracts are the plan. Write them, do not build.

1. Skip the plan when one contract holds the work. Say so and route to Change.
2. Write a falsifiable definition of done. One sentence a run could prove false, with the command or artifact that proves it.
3. Quantify scope. Paths in, names out, the number of contracts, and the metric the program must move when one exists.
4. Settle each open question by Prototype before any contract depends on it.
5. Explore with delegates. Each returns file pointers, conventions, test commands, and entry points. No inlined dumps.
6. Decompose riskiest unknown first. The contract that could sink the program is the first, not the last.
7. Harness before features. A metric, fixture, or driver the later contracts verify against is its own first contract.
8. Ask the owner for the delivery mode and grants, then `morpheus-ledger propose` each contract per `references/contract.md`.
   - `scope.in` is disjoint across contracts that will run in parallel.
9. Record dependency order in each proposal's title prefix, such as `2/5`, and list it in the reply.
10. Hand back every contract in full with its code. The owner approves the set in one message, with `away` when Run should take the queue.

Program checklist, only when a contract cannot hold it.

- Perf gate. Metric, trunk baseline measured first, and the number that fails.
- Alternatives rejected, each with why it lost.
- Risks, each tied to the contract it lands in.

**Reply:** the definition of done, the contracts in dependency order with their codes, what the prototypes proved and what stays unproven, and the Next block with the approve line written out.
