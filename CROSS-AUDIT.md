# Cross-audit of the source reading

Experimental. [Disclaimer](DISCLAIMER.md).

Independent pass of the two pins in [README.md](README.md), completed before any node was started. Each line is a reading of those files. Nothing here was watched on a running process.

The pass held the activation serde, the devnet-versus-reserved-suffix constants, the integer rank search, the missing-rank reroute skip, cascade acceptance from a non-negative virtual score, the square-root deficit inside that score, the absence of the note's unit-count allowance on the live path, the baseline-debugging gate, the conjectured witness cap, the absence of the 30 Sep weak-conflict cut, the pruning deletions, and the mainnet panic.

One draft claim **failed**. The draft said this pin stops Diamond search on a saturated packet. `run_anchor_search` says a full packet does not end the search by itself, and a test requires a later root to beat the first saturated anchor. The single-parent return and the score cutoff are in that function. The single-parent return keys off one parent, not a maximal-parent reduction.

Three facts the draft had understated, now held:

- A block whose selected-parent chain bypasses the conflict root reuses the free coloring. Reroute (`k` above a stored rank) is a second, separate return of the free coloring. A missing rank skips reroute.
- The tie-break's extra comparison width is the winning rank plus one, not the next dyadic band.
- Proof application does not run DAG Knight on proof headers. It recomputes both GHOSTDAG results, then overwrites blue score and blue work from the header. The virtual state built at that moment copies one plain GHOSTDAG result into both fields. A later UTXO-import path does call the DAG Knight function on the single pruning-point parent.

Header fields, held from the template and the header checks: blue work is the topology store (free GHOSTDAG, selected parent is max blue work). Blue score is the coloring store (fixed-width count along the DAG Knight selected parent). Both stores use the block-rate `ghostdag_k`.

Closed network, agreed by both readings: `--devnet` plus [override-dk.json](override-dk.json). The suffix the branch reserved for its unpublished test network is a different genesis and a different subsidy history. This study does not use that id.

There is no info log that the v2 sink search is on. DAG Knight is shown when a block's coloring selected parent differs from its topology selected parent. Matching sinks on an uncontested chain do not show that. Agreement between two nodes is the same sink and the same selected parent. The full parent vector is not the check.
