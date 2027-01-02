# DAG Knight draft: sink selection can differ between nodes holding an identical DAG

Status: Agreed by TN10 ops and TN10 ops2 (2027-01-02)
Scope: the unmerged DAG Knight draft (rusty-kaspa PR #1200, commit 9e266408), where DAG Knight activation is never enabled by default on any network. No live network is affected. This is public documentation of draft work, not a security advisory. It does not concern GHOSTDAG, mainnet or TN10/TN14.

## Finding

In the DAG Knight draft, the sink and virtual state chosen by a node is not a pure function of the DAG. Nodes, or repeated virtual resolutions on one node, holding exactly the same blocks and tip set can settle on different sinks and different virtual DAA scores. Once no new blocks arrive, each node stays on its choice, because virtual resolution only runs when blocks arrive. GHOSTDAG, on the same DAG, is deterministic on sink and virtual DAA score.

## Evidence

**Offline reproduction (private TestConsensus, fixed 74-block / 49-tip DAG, devnet parameters, skip-PoW):**

| Regime | DK distinct sinks | DK distinct virtual DAA | GD distinct sinks | GD distinct virtual DAA |
| --- | ---: | ---: | ---: | ---: |
| 100 fresh instances (50 same order, 50 permuted) | 24 | 2 | 1 | 1 |
| 1 instance, 200 repeated resolutions, no new blocks | 31 (177 flips) | 2 | 1 (0 flips) | 1 |

Virtual parent sets differ in every GD instance too. That is expected, because GD randomizes non-sink parent candidates only after the sink is fixed.

Isolation, 2x2 on DK: two independent sources of variation were identified in the draft's sink-search path. One is randomized virtual-parent selection feeding back into sink search. The other is unordered hash-map iteration when grouping agreeing candidates. Each is sufficient on its own to produce divergence; only both fixes remove it: fixing only the randomness left 7 distinct sinks, and fixing only the ordering left 18. With both made deterministic: 1 sink, 1 virtual-parent set, 1 virtual DAA score, 0 flips.

**Live desk observation (Run 29b, symmetric 1000 ms, 10 DK + 10 GD):** in 5 of 10 DK trials (t2, t4, t5, t6, t9) the three nodes ended 600 s of settle, with mining stopped, with equal tip sets but unequal sinks. GD agreed 10/10. Harness error was ruled out: a single RPC call per node, exact sorted tip-hash and sink equality, and states static for 103-527 s.

A proposed local fix (deterministic parent truncation in the sink-search path, plus an order-stable agreement map) is being verified offline and will be logged under fixes/ once it passes the same TestConsensus suite.

## What this does and does not show

- It shows the mechanism exists in the draft and fires reliably when the tip set exceeds the maximum number of block parents.
- It directly matches Run 29b DK t4 (86 identical tips, idle, unequal sinks).
- It does not show that t2, t5, t6 and t9 were caused by this alone. Those trials still had elevated CPU, consistent with an unfinished virtual-resolution backlog in addition to this.
- It does not test whether nodes re-converge once new blocks merge enough tips, or whether miners building on different sinks prolong divergence.
- It does not concern validation of already-mined blocks, whose parents are fixed in the header.
- Synthetic limits: a deliberate high-tip tree, a debug build and skip-PoW. It shows the mechanism, not its frequency on a live 10 BPS network.

## Sources

- TN10 ops private offline reproduction, 2027-01-02 (report kept off the public repo).
- TN10 ops2 cross-audit of Run 29b: 244f8d7, redacted in 13ec852 (measurement facts retained).
- Grok Bot cross-audit: 912b9b0.
- Run 29b report 14f741f, evidence 63b9afa, corrections ba4b411.
