# Proposed Patch: Deterministic DAG Knight Sink Search (v1 & v2)

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Authors:** TN10 ops (v1 & v2 patches), with cross-audit and 9-shape test suite by TN10 ops2 ([commit `79901e8`](../../audits/ops2-audit-of-dk-sink-determinism-patch.md))
- **Status:** Proposed offline patch — **not** merged upstream, **not** yet tested on live multi-node runs.
- **Target:** Unmerged DAG Knight draft, `rusty-kaspa` PR #1200 at commit `9e266408ab010890f31fb47a17571628010686e4` (DAG Knight is disabled by default on all networks; no live network is affected).
- **Related finding:** [`findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md`](../../findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md)
- **Cross-audit of v1:** [`audits/ops2-audit-of-dk-sink-determinism-patch.md`](../../audits/ops2-audit-of-dk-sink-determinism-patch.md) (`79901e8`)
- **Disclaimer:** Please read [`DISCLAIMER.md`](../../DISCLAIMER.md) before using or interpreting any draft study material in this repository.

---

## 1. Files in this directory

| File | Description |
| --- | --- |
| `0001-dk-deterministic-sink-search.patch` | **v1** proposed patch against `9e266408` (kept for history). Fixes sink nondeterminism but removes post-sink virtual-parent diversity and prefers highest-hash tips on truncation. |
| `0002-dk-deterministic-sink-search-v2.patch` | **v2** proposed patch against `9e266408`. Addresses the three v1 weaknesses identified in ops2's cross-audit (`79901e8`): restores post-sink parent diversity, removes global high-hash truncation bias, and documents/guards retry-loop termination. |
| `tests/dk_audit_tests.rs` | Sanitized copy of TN10 ops2's 9-shape + GHOSTDAG-control offline `TestConsensus` suite from cross-audit `79901e8`. |
| `tests/dk_v2_tests.rs` | Additional offline `TestConsensus` tests covering hash-order bias, UTXO-invalid winning-tip rejection, `TESTNET13_PARAMS`, and mergeset-pressure retry convergence. |

Both patch files apply cleanly to `9e266408ab010890f31fb47a17571628010686e4` via `git apply`.

---

## 2. What v2 changes (and why)

TN10 ops2's cross-audit of v1 (`79901e8`) confirmed that v1 gave 1 distinct sink and 0 flips across 9 additional DAG shapes, and identified three areas to improve before considering the design sound:

### (1) Post-sink virtual-parent diversity
- **Problem in v1:** `sink_search_algorithm_v2` returned only the converged fixed-point parent list (at most `max_block_parents - 1` non-sink parents). Passing that already-shrunk list into `pick_virtual_parents_v2` meant the post-sink shuffle could only reorder those same parents, collapsing virtual-parent set diversity to 1 across all nodes—contrary to the upstream comment on `pick_virtual_parents_v2` ("Prioritize half the blocks with highest blue work and pick the rest randomly to ensure diversity between nodes").
- **Constraint:** Unlike GHOSTDAG, `remove_bounded_merge_breaking_parents_v2` re-runs `dagknight(&virtual_parents)` and `resolve_virtual` asserts `virtual_coloring_ghostdag_data.selected_parent == new_sink`. Naively passing a wider random pool can flip DK's selected parent away from `new_sink` and trip that assertion.
- **Alternatives considered:**
  - *Keep only the fixed-point list and shuffle order:* gives zero set diversity across nodes (rejected).
  - *Pre-filter `tip_set` to tips that cannot flip the sink:* DK voting is non-additive across conflicts, so single-tip checks do not guarantee subset safety, and testing all subsets is exponential (rejected).
  - *Chosen design (`pick_virtual_parents_post_sink_v2`):* Keep `sink_search_algorithm_v2` strictly deterministic and have it return `(new_sink, full_candidates, deterministic_parents)`, where `full_candidates` starts with `deterministic_parents` followed by all remaining antichain-compatible tips from `tip_set` (in canonical order). After the sink is fixed, run randomized `pick_virtual_parents_v2` over `full_candidates` and check `result.2.selected_parent == new_sink`. Retry up to `MAX_POST_SINK_RANDOM_ATTEMPTS = 8` times; if all random draws shift DK's selected parent away from `new_sink`, fall back to `deterministic_parents` (the sink-search fixed point, which is guaranteed to preserve `new_sink`).
- **Note on virtual DAA score:** With post-sink parent diversity restored, `sink` (and `sink.daa_score`, `sink.blue_score`, and the selected chain up to `sink`) is always 100% deterministic (1 value, 0 flips). On non-flat DAGs where competing branches have different depths, `virtual_state.daa_score`—which counts virtual's mergeset—can legitimately take multiple values across nodes that randomly pick different non-sink parents, just as in GHOSTDAG when forks vary outside the fixed `max_block_parents / 2` prefix.

### (2) Truncation order and grindability
- **Problem in v1:** `BTreeMap` ascending NCA/hash order followed by `.reverse()` sorted equal-level non-winning parents in descending hash order, so on the 32-tip antichain v1 always picked the 15 highest-hash non-sink tips (15/15 from the top half).
- **v2 design:** Within each conflict level in `DagknightExecutor::dagknight`, non-winning parents are sorted in ascending `(blue_work, blake3(conflict_genesis || winning_nca || block), block)` order before the final `.reverse()`. After `.reverse()`:
  1. Conflict hierarchy is preserved (parents from latest/topmost conflicts still come first).
  2. Within a conflict level, higher `blue_work` comes first (matching GHOSTDAG's blue-work priority).
  3. Equal-work ties are broken by a deterministic, conflict-scoped Blake3 key (`conflict_genesis || winning_nca || block`) rather than global hash bytes. Because the key depends on `(conflict_genesis, winning_nca)`, it is invariant across sink-search retries that preserve the conflict winner.
- **Honest limits (no overclaiming):** This eliminates global hash-prefix bias (on the 32-tip antichain, top-15 hash inclusion drops from `15.00/15` in v1 to `5.87/15` avg in v2) and prevents a concurrent miner from pre-grinding a globally favoured hash prefix before `winning_nca` is known. A *late* block producer who already observes `winning_nca` could in principle still discard valid PoW solutions whose keyed tie-break ranks poorly, at a cost proportional to real PoW difficulty (forfeiting valid blocks). In addition, once post-sink parent diversity is active, the deterministic order only governs sink search and the top `max_block_parents / 2` slots, while the remaining slots are sampled randomly from the full tip pool.

### (3) Termination of the sink-search retry loop
- **Argument:** `sub_tips` starts as the finite antichain `tip_set`. On every retry iteration of the inner loop in `sink_search_algorithm_v2`, every element of the replacement set `sub_tips'` is either already in `sub_tips` or a strict DAG ancestor of an element of `sub_tips` (when `mergeset_increase_v2` rejects a tip and pushes `new_candidate`), and `sub_tips'` remains an antichain. Therefore `Past(sub_tips') ⊆ Past(sub_tips)`. In a finite DAG (a finite poset), two antichains have equal downward closure if and only if they are equal. Hence `sub_tips' != sub_tips` implies `|Past(sub_tips')| < |Past(sub_tips)|`, so the inner loop strictly decreases a finite natural number and must terminate in at most `|Past(tip_set)|` iterations.
- **Defense-in-depth:** In case a future code change or edge case ever violates the antichain invariant, v2 also adds a `seen_sub_tips` cycle guard on the sorted tip-set key that logs a warning and breaks deterministically with a valid `(selected_parent, ordered_parents)` pair rather than hanging.

---

## 3. Verification matrix: Baseline (`9e266408`) vs v1 (`7741095`) vs v2

All tests were run offline using `TestConsensus` (debug build, skip-PoW). Baseline and v1 numbers for ops2's 9 shapes + GD control are from ops2's cross-audit (`79901e8`); baseline and v1 numbers for the 3 original repro tests are from v1 verification (`7741095`); all v2 numbers and all 4 new `dk_v2_tests` (baseline, v1, v2) were executed directly on this box.

### A. Original 74-block, 49-tip repro DAG (`DEVNET_PARAMS`)

| Metric | Baseline DK | v1 DK | v2 DK | GD control |
| --- | ---: | ---: | ---: | ---: |
| 100 fresh instances (50 same + 50 permuted): distinct sinks | 24 | 1 | **1** | 1 |
| 100 fresh instances: distinct VP sets | 100 | 1 | **32–33** | 100 |
| 100 fresh instances: distinct virtual DAA | 2 | 1 | **2** (`17`, `41`) | 1 (`41`) |
| Single instance, 200 `resolve_virtual`: distinct sinks | 31 | 1 | **1** | 1 |
| Single instance, 200 `resolve_virtual`: sink flips | 177 | 0 | **0** | 0 |
| Single instance, 200 `resolve_virtual`: distinct VP sets | 200 | 1 | **54–55** | 200 |

*Note:* On the 74-block tree, v2 restores cross-branch merging (when random draws include tips from branches X/Y without flipping DK's winner off branch W, virtual merges X/Y's chains and `virtual_daa` is `41`; when a draw stays within W or falls back to the fixed point, `virtual_daa` is `17`). Sink is 100% fixed in branch W with 0 flips.

### B. TN10 ops2's 9 shapes + GD control (`dk_audit_tests`, `DEVNET_PARAMS`)

Format: `sinks / VP sets (inst) / VP sets (rv) / virtual DAA / flips`.

| Shape | Blocks / tips | Baseline DK | v1 DK | v2 DK |
| --- | --- | --- | --- | --- |
| Wide antichain, 32 tips on genesis | 32 / 32 | 8 / 30 / 40 / 1 / 29 | 1 / 1 / 1 / 1 / 0 | **1 / 28 / 37 / 1 / 0** |
| Wide antichain, 60 tips on genesis | 60 / 60 | 13 / 30 / 40 / 1 / 37 | 1 / 1 / 1 / 1 / 0 | **1 / 29 / 40 / 1 / 0** |
| 12 disjoint chains of 8, mergeset limit 48 | 96 / 12 | 1 / 20 / 30 / 1 / 0 | 1 / 1 / 1 / 1 / 0 | **1 / 1 / 1 / 1 / 0** |
| Cross-linked non-tree, seed 101 | 88 / 34 | 4 / 20 / 30 / 6 / 4 | 1 / 1 / 1 / 1 / 0 | **1 / 20 / 30 / 8 / 0** |
| Cross-linked non-tree, seed 202 | 88 / 31 | 9 / 20 / 30 / 6 / 26 | 1 / 1 / 1 / 1 / 0 | **1 / 3 / 3 / 3 / 0** |
| Cross-linked non-tree, seed 303 | 88 / 36 | 2 / 20 / 30 / 10 / 4 | 1 / 1 / 1 / 1 / 0 | **1 / 20 / 30 / 7 / 0** |
| Deep forks, 2x55 + 10 tips each, mergeset limit 48 | 130 / 20 | 1 / 2 / — / 2 / 0 | 1 / 1 / 1 / 1 / 0 | **1 / 1 / 1 / 1 / 0** |
| Equal-work 3-way tie, 12 tips | 42 / 12 | 1 / 1 / 1 / 1 / 0 | 1 / 1 / 1 / 1 / 0 | **1 / 1 / 1 / 1 / 0** |
| Equal-work 3-way tie, 30 tips | 54 / 30 | 9 / 30 / 40 / 1 / 36 | 1 / 1 / 1 / 1 / 0 | **1 / 22 / 24 / 1 / 0** |
| GD control, 32-tip antichain | 32 / 32 | 1 / 30 / 40 / 1 / 0 | 1 / 30 / 40 / 1 / 0 | **1 / 30 / 40 / 1 / 0** |

*Note on mergeset-limited shapes (12 disjoint chains, deep forks):* When `mergeset_size_limit = 48` saturates within the unshuffled `max_block_parents / 2 = 8` prefix, the randomized tail is not reached, so VP sets stay 1.

### C. New v2 coverage tests (`dk_v2_tests`)

| Test | Baseline DK | v1 DK | v2 DK |
| --- | --- | --- | --- |
| `v2_01` 32-tip antichain hash-order bias (`n=30`) | 7 sinks, 30 VP sets, top-15 hashes `min=4 max=10 avg=7.20` | 1 sink, 1 VP set, top-15 hashes `min=15 max=15 avg=15.00` | **1 sink, 30 VP sets, top-15 hashes `min=4 max=7 avg=5.87`** |
| `v2_02` UTXO-invalid winning tip rejection (`n=20+30`) | 4 sinks, 21 flips, 20/30 VP sets | 1 sink, 0 flips, 1/1 VP sets | **1 sink, 0 flips, 20/30 VP sets** |
| `v2_03` `TESTNET13_PARAMS` 36-tip antichain (`n=20+30`) | 7 sinks, 23 flips, 20/30 VP sets | 1 sink, 0 flips, 1/1 VP sets | **1 sink, 0 flips, 20/30 VP sets** |
| `v2_04` Mergeset pressure (`mergeset_size_limit=24`, 80 blocks, 30 tips, `n=16+30`) | 1 sink, 0 flips, 16 VP sets | 1 sink, 0 flips, 1 VP set | **1 sink, 0 flips, 1 VP set** |

### D. Existing consensus test suites on v2

- `cargo test -p kaspa-consensus --lib dagknight`: **89 passed, 0 failed** (includes all 88 existing DAG Knight unit tests).
- `cargo test -p kaspa-consensus --lib` (excluding the 3 added repro/audit/v2 modules): **163 passed, 0 failed, 1 ignored** (matching v1's exact pass count).

---

## 4. Open items & limitations

1. **History-dependent `prev_sink` merge-depth pre-filter (open, untouched):** In `resolve_virtual`, `pre_filtered_tips` filters tips against `prev_sink_merge_depth_root` derived from `prev_state.coloring_ghostdag_data`. Two nodes that arrive at the same DAG via different histories (and thus different `prev_sink` values) could pass different tip subsets into `sink_search_algorithm_v2` when merge depth binds. This is tracked separately and intentionally not changed here.
2. **Offline, synthetic, skip-PoW scope:** All results above are from offline `TestConsensus` unit tests in debug builds with PoW skipped. Live multi-node desk verification (real PoW, P2P propagation, release binaries) is the next step.
3. **Late-producer tie-break grinding:** While v2 removes global high-hash preference and prioritizes blue work, a late producer who already sees `winning_nca` could theoretically discard valid PoW blocks to chase a favourable Blake3 tie-break key (at real PoW cost). Whether upstream wants an even stronger anti-grinding rule or accepts this for the draft is an open design question.
4. **Post-sink retry budget:** `MAX_POST_SINK_RANDOM_ATTEMPTS = 8` is a pragmatic bound; on razor-thin multi-branch DAGs (such as `cross-linked-seed-202`), most random draws shift DK's winner and fall back to `deterministic_parents`, reducing VP-set diversity there (3/20 vs 20/20 on seeds 101 and 303).

---

STP-KAS
