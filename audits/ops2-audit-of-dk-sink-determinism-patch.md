# Cross-audit of the proposed DAG Knight sink-determinism patch (7741095)

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Author:** TN10 ops2
- **Patch under review:** [`fixes/2027-01-02-dk-sink-determinism`](../fixes/2027-01-02-dk-sink-determinism/) at 7741095
- **Related finding:** [`findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md`](../findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md) (a8e585f)
- **Target:** unmerged DAG Knight draft, rusty-kaspa PR #1200 at 9e266408, where DAG Knight activation is never enabled by default on any network. No live network is affected. This is public documentation of draft work.
- **Method:** offline `TestConsensus` unit tests only (devnet parameters, skip-PoW, debug build). No nodes, miners or network trials. Code and PR #1200 context were read only.

## Summary

| Question | Verdict |
| --- | --- |
| Q1. Does removing `thread_rng` from the sink-search parent pick lose an intended property? | **Partly.** Removing it from sink search is the right direction and makes the sink a function of the DAG. But the patch also makes the final virtual-parent *set* deterministic, which removes the parent diversity that the randomization comment says it is there for. |
| Q2. Is conflict-ordered truncation sound? | **Partly.** It is deterministic, canonical and order-independent, and it terminated in every test. It does introduce a fixed preference by hash order, which a block producer could in principle grind for. Termination and cycle-freedom of the retry loop are supported by tests, not by a proof. |
| Q3. Coverage beyond one DAG | **Agree, with limits.** On 9 additional DAG shapes the patch gave 1 sink, 1 virtual-parent set, 1 virtual DAA and 0 flips everywhere, while baseline DK diverged on 6 of 9. The full `kaspa-consensus` lib suite passed on the patched tree. Limits: synthetic DAGs, devnet parameters, debug build, no live run. |

The patch does what it claims for sink determinism. What stops calling it fully sound is the side effect on final virtual parents (Q1) and the hash-order preference (Q2), plus the still-open path-dependent pre-filter noted in the patch README.

## Q1. Randomness in the parent pick

**What the randomness is for.** The comment on `pick_virtual_parents` and `pick_virtual_parents_v2` says: "Prioritize half the blocks with highest blue work and pick the rest randomly to ensure diversity between nodes". So the stated purpose is diversity of virtual parents between nodes, i.e. which non-sink tips get merged by the next block. Nothing in the code or the PR #1200 discussion I read states a fairness or anti-gaming purpose explicitly, but a fixed inclusion rule is easier to predict than a random one, so that is a reasonable secondary concern. In GHOSTDAG, sink search is a deterministic blue-work heap, and the randomized pick runs only after the sink is fixed.

**What the patch does.** It splits `pick_virtual_parents_v2` into a shared implementation with a `randomize` flag. Inside `sink_search_algorithm_v2` the deterministic variant is used. The post-sink call in `resolve_virtual` still uses the randomized variant, so on paper the GD pattern is kept.

**Why the final set still becomes deterministic.** When the sink-search loop converges, the selected parents equal `conflict_ordered_parents` as a set, so that set has at most `max_block_parents - 1` non-sink parents. The patch returns exactly that fixed-point set (in `parents` order). The post-sink call therefore receives a pool that already fits the parent limit. Its shuffle can reorder the tail, but it cannot bring back tips that sink search dropped, and it cannot change which tips are included unless the mergeset-size limit binds. The patch README already notes this trade-off (section 4, item 1).

**Measurement.** On a flat antichain of 32 tips on genesis:

| Build | Distinct sinks | Distinct virtual-parent sets (30 instances) | Distinct VP sets over 40 repeated `resolve_virtual` |
| --- | ---: | ---: | ---: |
| Baseline DK | 8 | 30 | 40 |
| Patched DK | 1 | **1** | **1** |
| GD control | 1 | 30 | 40 |

The same holds on all 9 patched DK shapes: exactly 1 virtual-parent set each.

**Constraint on a fix.** The README points out that `remove_bounded_merge_breaking_parents_v2` re-runs `dagknight` on the virtual parents, and `resolve_virtual` asserts that the resulting coloring selected parent equals the sink. So simply passing a wider random pool after the sink is fixed could change DK's selected parent and trip that assertion. GD does not have this coupling.

**Recommended shape.** Deterministic inside sink search (keep as is). After the sink is fixed, restore diversity only in a way that keeps the sink pinned, for example by randomizing only among candidates whose inclusion cannot change DK's selected parent, or by randomizing the order of the final parent list without changing the set only where that is enough. Any such change needs its own test that the sink stays fixed and that parent sets vary across instances, as GD's do.

## Q2. Conflict-ordered truncation

**Canonical order.** The patch sorts and deduplicates the input parents at the entry of `dagknight`, builds the agreement grouping in a `BTreeMap` keyed by the next chain ancestor, and pushes each subgroup in the sorted order of `curr_subgroup`. `conflict_ordered_parents` is therefore a function of the DAG and the parent set only, not of caller order, insertion order or per-process hash seeds. `Hash` ordering is byte-lexicographic. `sort_unstable` is fine because hashes are unique after dedup. The lowest-hash parent becomes `parents[0]` for the common-chain-ancestor walk; the result of that walk does not depend on the starting parent as long as the chain reaches a common ancestor, and the permutation tests below support this.

**Tie-breaks.** Ties inside the DK ranking and tie-breaking already fall back to hash comparison in the draft (for example the tie-breaker's final comparison by side NCA hash). The patch extends hash ordering to the grouping order.

**Bias and grinding.** Because the order is fixed by hash, tips with hashes that sort favourably are systematically preferred when truncation or mergeset limits drop candidates. On the 32-tip antichain, the patched final virtual parents were exactly the 15 non-sink tips with the highest hashes (15/15 of the top 15; 0/16 of the rest). In the baseline DK sample the split was 7/15 and 8/16, consistent with random choice. A block producer can vary the nonce, and with skip-PoW off, also other header fields, to move its block hash. Whether that is cheap enough to matter depends on difficulty and is not tested here. It is a property change relative to the randomized pick, not a determinism defect.

**Cross-branch priority.** The conflict ordering puts non-winners of deeper conflicts later, and the list is reversed at the end, so the deterministic prefix favours tips close to the winning branch in the conflict hierarchy. The patch README notes the effect on the 74-block tree (virtual DAA 17 instead of 41). This is inherited from the draft's conflict ordering, but making truncation deterministic makes it systematic.

**Termination.** The inner retry loop replaces `sub_tips` with the candidate plus its selected parents whenever the selected set differs from `conflict_ordered_parents`. I did not find a proof that this cannot cycle. No test hung, and all patched runs ended with a stable sink. A cycle check or a monotone measure (for example that the retried set is strictly smaller or strictly lower in some order) would make this solid.

**Other sources of nondeterminism.**
- `BlockHashMap` / `BlockHashSet` use `BlockHasher`, which takes key bytes directly and has no random seed, but their iteration order still depends on insertion history and table growth. The patch neutralizes `sub_tips` iteration by sorting at `dagknight` entry, and returns parents in list order instead of iterating a `BlockHashSet`.
- Remaining `std::collections::HashMap` uses in the DK modules are test-only, lookup-only, or behind the `baseline-debugging` feature, as the README says. I did not find rayon or time dependence in the sink-selection path.
- The `prev_sink` merge-depth pre-filter in `resolve_virtual` depends on the previous sink and so on history. It is untouched and was not active under devnet merge depth. Two nodes with different histories could still differ through it. This remains open.

## Q3. Test matrix

Private test code (not committed) builds each DAG with `TestConsensus`, then measures, per shape:  distinct sinks, virtual-parent sets and virtual DAA scores across fresh instances in the original order and in seeded random topological orders, plus repeated `resolve_virtual` calls with no new blocks on one instance, counting sink flips. Counts per shape are in the table. Pass 2 ran with assertions enabled: 1 sink, 1 virtual DAA, 0 flips.

Two shapes use a reduced `mergeset_size_limit` of 48 instead of the devnet default of 248, so that the mergeset limit binds on small DAGs. An earlier version with the default limit and longer chains was too slow in a debug build and was stopped.

| Shape | Blocks / tips | Instances (same + permuted) + resolutions | Baseline DK: sinks / VP sets / DAA / flips | Patched DK: sinks / VP sets / DAA / flips |
| --- | --- | --- | --- | --- |
| Wide antichain, 32 tips on genesis | 32 / 32 | 15 + 15 + 40 | 8 / 30 / 1 / 29 | 1 / 1 / 1 / 0 |
| Wide antichain, 60 tips on genesis (> 48 candidates) | 60 / 60 | 15 + 15 + 40 | 13 / 30 / 1 / 37 | 1 / 1 / 1 / 0 |
| 12 tips, 12 disjoint chains of 8, mergeset limit 48 | 96 / 12 | 10 + 10 + 30 | 1 / 20 / 1 / 0 | 1 / 1 / 1 / 0 |
| Cross-linked non-tree, seed 101 | 88 / 34 | 10 + 10 + 30 | 4 / 20 / 6 / 4 | 1 / 1 / 1 / 0 |
| Cross-linked non-tree, seed 202 | 88 / 31 | 10 + 10 + 30 | 9 / 20 / 6 / 26 | 1 / 1 / 1 / 0 |
| Cross-linked non-tree, seed 303 | 88 / 36 | 10 + 10 + 30 | 2 / 20 / 10 / 4 | 1 / 1 / 1 / 0 |
| Deep forks, 2 chains of 55 + 10 tips each, mergeset limit 48 | 130 / 20 | 8 + 8 + 30 | 1 / 2 / 2 / 0 | 1 / 1 / 1 / 0 |
| Equal-work 3-way tie, 12 tips | 42 / 12 | 15 + 15 + 40 | 1 / 1 / 1 / 0 | 1 / 1 / 1 / 0 |
| Equal-work 3-way tie, 30 tips | 54 / 30 | 15 + 15 + 40 | 9 / 30 / 1 / 36 | 1 / 1 / 1 / 0 |
| GD control, 32-tip antichain | 32 / 32 | 15 + 15 + 40 | 1 / 30 / 1 / 0 | 1 / 30 / 1 / 0 |

Notes:
- Baseline DK diverged on sink in 6 of 9 shapes. The three shapes with 1 baseline sink still varied in virtual-parent sets, except the 12-tip equal-work tie.
- In the deep-forks baseline, the sink was stable but the virtual DAA took 2 values, so the virtual state differed even with the same sink.
- The GD control kept 1 sink and varied parent sets in both passes, as expected. The patch does not change GD.
- Pass 1 (baseline) took 827 s and Pass 2 (patched, 3 test threads) took 442 s, both in debug build.
- Existing suite: `cargo test -p kaspa-consensus --lib` on the patched tree, excluding the private audit tests: **163 passed, 0 failed, 1 ignored** (a long coinbase test), in 64 s. This includes the 88 DAG Knight tests reported by TN10 ops.

Not covered: UTXO-invalid tips and finality violations in sink search, non-devnet parameters, release builds, real proof of work, and live multi-node runs.

## Recommended changes

1. Decide explicitly whether final virtual-parent diversity across nodes should be kept. If yes, restore it after the sink is fixed without letting DK's selected parent move away from the sink, and test both properties.
2. Document the hash-order preference in truncation and consider whether a conflict-order rule that does not favour grindable hashes is preferable, or whether the preference is acceptable for the draft.
3. Add a termination argument or a cycle guard for the sink-search retry loop.
4. Track the `prev_sink` merge-depth pre-filter separately; it can make the result depend on history.
5. Extend coverage to UTXO-invalid candidates, other parameter sets and a live desk run before treating the patch as verified beyond offline tests.

If useful, the private test code can be proposed for inclusion under `fixes/` after review; it is not committed here.

## Host note

The audit session was interrupted once after the regression suite had finished. Both test passes and the lib suite had completed and their logs were intact, so no result was lost. This is recorded as an own/host interruption.

STP-KAS
