# Proposed Patch: Deterministic DAG Knight Sink Search (v1, v2 & v2.1)

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Authors:** TN10 ops (v1, v2 & v2.1 patches), with cross-audit and 9-shape test suite by TN10 ops2 ([commit `79901e8`](../../audits/ops2-audit-of-dk-sink-determinism-patch.md))
- **Status:** Proposed offline patch — **not** merged upstream, **not** yet tested on live multi-node runs.
- **Target:** Unmerged DAG Knight draft, `rusty-kaspa` PR #1200 at commit `9e266408ab010890f31fb47a17571628010686e4` (DAG Knight is disabled by default on all networks; no live network is affected).
- **Related finding:** [`findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md`](../../findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md)
- **Cross-audit of v1:** [`audits/ops2-audit-of-dk-sink-determinism-patch.md`](../../audits/ops2-audit-of-dk-sink-determinism-patch.md) (`79901e8`)
- **Cross-audit of v2:** [`audits/ops2-audit-of-dk-sink-determinism-patch-v2.md`](../../audits/ops2-audit-of-dk-sink-determinism-patch-v2.md) (`7766fd2`)
- **Disclaimer:** Please read [`DISCLAIMER.md`](../../DISCLAIMER.md) before using or interpreting any draft study material in this repository.

---

## 1. Files in this directory

| File | Description |
| --- | --- |
| `0001-dk-deterministic-sink-search.patch` | **v1** proposed patch against `9e266408` (kept for history). Fixes sink nondeterminism but removes post-sink virtual-parent diversity and prefers highest-hash tips on truncation. |
| `0002-dk-deterministic-sink-search-v2.patch` | **v2** proposed patch against `9e266408` (kept for history). Addresses the three v1 weaknesses identified in ops2's cross-audit (`79901e8`): restores post-sink parent diversity, removes global high-hash truncation bias, and documents/guards retry-loop termination. |
"| `0003-dk-deterministic-sink-search-v2.1.patch` | **v2.1**, current proposed patch against `9e266408`. Includes all of v2, lowers post-sink random attempts from 8 to 4, and adds diagnostic counters and a debug log line following ops2's v2 cross-audit (`7766fd2`). |
| `v2.1-attempts.tsv` | Numeric results of the v2.1 release-build comparison of 2, 3, 4 and 8 attempts. |
| `tests/dk_audit_tests.rs` | Sanitized copy of TN10 ops2's 9-shape + GHOSTDAG-control offline `TestConsensus` suite from cross-audit `79901e8`. |
| `tests/dk_v2_tests.rs` | Additional offline `TestConsensus` tests covering hash-order bias, UTXO-invalid winning-tip rejection, `TESTNET13_PARAMS`, and mergeset-pressure retry convergence. |

All three patch files are standalone and each applies cleanly to `9e266408ab010890f31fb47a17571628010686e4` via `git apply`.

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

## 3a. v2.1: fewer post-sink attempts and diagnostic counters

This proposed patch follows TN10 ops2's [cross-audit of v2](../../audits/ops2-audit-of-dk-sink-determinism-patch-v2.md) ([commit `7766fd2`](https://github.com/STP-KAS/kaspa-dagknight-study/commit/7766fd2)), which found v2 sound offline and suggested lowering the attempt limit and adding fallback counters.

Compared with v2, `0003` changes only the post-sink pick in `processor.rs`:

- `MAX_POST_SINK_RANDOM_ATTEMPTS` is reduced from **8 to 4**. Sink search and the deterministic fallback are unchanged.
- Each virtual processor keeps two cumulative atomic counters: random post-sink draws and deterministic fallbacks. They are diagnostic only and do not affect selection.
- With debug logging enabled (`kaspad --loglevel=debug`), each DAG Knight post-sink pick emits:

  ```text
  DK post-sink pick: attempts=N fallback=BOOL total_attempts=X total_fallbacks=Y
  ```

  `attempts` is the number of random draws in this pick (1–4), not counting the deterministic fallback. `fallback` is `true` or `false`. The `total_*` fields are cumulative for that virtual processor. GHOSTDAG does not emit this line. Search for the fixed text `DK post-sink pick:`. The same function is also used by the test block builder, so calls from there are logged and counted too.

### Measurements for 2, 3, 4 and 8 attempts

Run by Grok Bot on Linux on 2027-01-02, 08:46:54–09:05:38 (Brussels, UTC+1), using `cargo test --release` and offline `TestConsensus` with PoW skipped. Each limit ran all 13 tests with their original sample counts: the three original repro tests (`repro1`, `repro2` and `repro3`, the last being `dk_only_isolation_check`), TN10 ops2's nine shapes plus GD control, and the four `dk_v2_tests`. All 13 tests passed for every limit. The comparison used one release test binary with a test-only runtime override; the published patch uses the fixed constant 4. Up to 7 test processes ran concurrently, so individual timings include some shared-host noise.

Each cell is **distinct sinks / flips / distinct VP sets (fresh instances ; repeated resolves) / fallback rate / mean random attempts / mean `resolve_virtual` time in ms**. Fallback rate, mean attempts and time combine the final `resolve_virtual` of each fresh instance with all explicit repeated resolves. Fresh-instance tests do not measure flips across repeated resolves; their reported flip count remains 0. GD does not use the DK post-sink pick, so its fallback and attempt fields are `—`. Numeric details, including p50, p95 and maximum times, are in [`v2.1-attempts.tsv`](v2.1-attempts.tsv).

| Test / shape | 2 attempts | 3 attempts | 4 attempts | 8 attempts (v2) |
| --- | --- | --- | --- | --- |
| repro1 DK fresh-74blk-49tips | 1 / 0 / 8/100 ; — / 93.0% / 1.97 / 59.4 | 1 / 0 / 13/100 ; — / 88.0% / 2.88 / 64.2 | 1 / 0 / 19/100 ; — / 82.0% / 3.73 / 70.3 | 1 / 0 / 29/100 ; — / 72.0% / 6.97 / 81.4 |
| repro1 GD fresh-74blk-49tips | 1 / 0 / 100/100 ; — / — / — / 1.0 | 1 / 0 / 100/100 ; — / — / — / 0.9 | 1 / 0 / 100/100 ; — / — / — / 0.9 | 1 / 0 / 100/100 ; — / — / — / 1.1 |
| repro3 DK fresh-74blk-49tips | 1 / 0 / 14/100 ; — / 87.0% / 1.94 / 59.3 | 1 / 0 / 6/100 ; — / 95.0% / 2.96 / 65.4 | 1 / 0 / 12/100 ; — / 89.0% / 3.80 / 68.9 | 1 / 0 / 33/100 ; — / 68.0% / 6.91 / 82.7 |
| repro3 DK repeated-74blk-49tips | 1 / 0 / — ; 16/200 / 92.5% / 1.97 / 60.0 | 1 / 0 / — ; 32/200 / 84.5% / 2.81 / 64.9 | 1 / 0 / — ; 27/200 / 87.0% / 3.77 / 65.6 | 1 / 0 / — ; 62/200 / 69.5% / 7.04 / 80.4 |
| repro2 DK-74blk-49tips | 1 / 0 / — ; 10/200 / 95.5% / 1.98 / 57.6 | 1 / 0 / — ; 24/200 / 88.5% / 2.83 / 61.3 | 1 / 0 / — ; 36/200 / 82.5% / 3.69 / 67.8 | 1 / 0 / — ; 66/200 / 67.5% / 6.82 / 78.6 |
| repro2 GD-74blk-49tips | 1 / 0 / — ; 200/200 / — / — / 0.7 | 1 / 0 / — ; 200/200 / — / — / 0.9 | 1 / 0 / — ; 200/200 / — / — / 1.0 | 1 / 0 / — ; 200/200 / — / — / 1.0 |
| audit DK wide-antichain-32 | 1 / 0 / 22/30 ; 19/40 / 44.3% / 1.76 / 55.1 | 1 / 0 / 21/30 ; 31/40 / 28.6% / 2.10 / 56.2 | 1 / 0 / 25/30 ; 32/40 / 21.4% / 2.49 / 59.1 | 1 / 0 / 28/30 ; 36/40 / 11.4% / 3.47 / 62.9 |
| audit DK wide-antichain-60 | 1 / 0 / 18/30 ; 30/40 / 34.3% / 1.70 / 180.4 | 1 / 0 / 26/30 ; 32/40 / 20.0% / 2.01 / 178.9 | 1 / 0 / 27/30 ; 39/40 / 8.6% / 1.86 / 183.2 | 1 / 0 / 30/30 ; 40/40 / 0.0% / 2.57 / 184.0 |
| audit DK 12-tips-disjoint-8-mslimit48 | 1 / 0 / 1/20 ; 1/30 / 0.0% / 1.00 / 124.9 | 1 / 0 / 1/20 ; 1/30 / 0.0% / 1.00 / 127.2 | 1 / 0 / 1/20 ; 1/30 / 0.0% / 1.00 / 123.8 | 1 / 0 / 1/20 ; 1/30 / 0.0% / 1.00 / 125.0 |
| audit DK cross-linked-seed-101 | 1 / 0 / 17/20 ; 29/30 / 12.0% / 1.36 / 142.6 | 1 / 0 / 20/20 ; 30/30 / 0.0% / 1.34 / 136.8 | 1 / 0 / 20/20 ; 30/30 / 4.0% / 1.58 / 141.7 | 1 / 0 / 20/20 ; 30/30 / 0.0% / 1.62 / 144.3 |
| audit DK cross-linked-seed-202 | 1 / 0 / 2/20 ; 1/30 / 98.0% / 2.00 / 135.4 | 1 / 0 / 2/20 ; 1/30 / 98.0% / 2.96 / 153.2 | 1 / 0 / 3/20 ; 5/30 / 88.0% / 3.76 / 164.0 | 1 / 0 / 2/20 ; 4/30 / 92.0% / 7.72 / 230.9 |
| audit DK cross-linked-seed-303 | 1 / 0 / 20/20 ; 30/30 / 2.0% / 1.06 / 125.4 | 1 / 0 / 20/20 ; 30/30 / 2.0% / 1.16 / 118.8 | 1 / 0 / 20/20 ; 30/30 / 0.0% / 1.00 / 115.3 | 1 / 0 / 20/20 ; 30/30 / 0.0% / 1.10 / 117.0 |
| audit DK deep-forks-2x55-20tips-mslimit48 | 1 / 0 / 1/16 ; 1/30 / 0.0% / 1.00 / 17.1 | 1 / 0 / 1/16 ; 1/30 / 0.0% / 1.00 / 19.3 | 1 / 0 / 1/16 ; 1/30 / 0.0% / 1.00 / 16.8 | 1 / 0 / 1/16 ; 1/30 / 0.0% / 1.00 / 16.6 |
| audit DK equal-work-3way-12tips | 1 / 0 / 1/30 ; 1/40 / 0.0% / 1.00 / 11.5 | 1 / 0 / 1/30 ; 1/40 / 0.0% / 1.00 / 11.9 | 1 / 0 / 1/30 ; 1/40 / 0.0% / 1.00 / 11.9 | 1 / 0 / 1/30 ; 1/40 / 0.0% / 1.00 / 11.5 |
| audit DK equal-work-3way-30tips | 1 / 0 / 10/30 ; 7/40 / 78.6% / 1.89 / 34.3 | 1 / 0 / 9/30 ; 15/40 / 68.6% / 2.61 / 38.5 | 1 / 0 / 10/30 ; 16/40 / 65.7% / 3.49 / 42.8 | 1 / 0 / 14/30 ; 23/40 / 50.0% / 5.86 / 50.9 |
| audit GD wide-antichain-32 | 1 / 0 / 30/30 ; 40/40 / — / — / 0.3 | 1 / 0 / 30/30 ; 40/40 / — / — / 0.3 | 1 / 0 / 30/30 ; 40/40 / — / — / 0.4 | 1 / 0 / 30/30 ; 40/40 / — / — / 0.3 |
| v2_04 DK mergeset-pressure | 1 / 0 / 1/16 ; 1/30 / 0.0% / 1.00 / 59.9 | 1 / 0 / 1/16 ; 1/30 / 0.0% / 1.00 / 58.8 | 1 / 0 / 1/16 ; 1/30 / 0.0% / 1.00 / 59.8 | 1 / 0 / 1/16 ; 1/30 / 0.0% / 1.00 / 59.8 |
| v2_01 DK 32-antichain | 1 / 0 / 12/30 ; — / 63.3% / 1.77 / 55.8 | 1 / 0 / 26/30 ; — / 16.7% / 1.97 / 57.3 | 1 / 0 / 25/30 ; — / 20.0% / 2.27 / 61.3 | 1 / 0 / 27/30 ; — / 13.3% / 3.00 / 59.4 |
| v2_02 DK utxo-invalid | 1 / 0 / 12/20 ; 21/30 / 38.0% / 1.58 / 73.5 | 1 / 0 / 17/20 ; 22/30 / 26.0% / 2.28 / 77.2 | 1 / 0 / 20/20 ; 27/30 / 10.0% / 2.04 / 77.3 | 1 / 0 / 20/20 ; 30/30 / 0.0% / 2.70 / 77.7 |
| v2_03 DK testnet13 | 1 / 0 / 12/20 ; 25/30 / 30.0% / 1.68 / 61.5 | 1 / 0 / 13/20 ; 26/30 / 26.0% / 2.02 / 64.1 | 1 / 0 / 20/20 ; 30/30 / 0.0% / 1.64 / 61.4 | 1 / 0 / 20/20 ; 30/30 / 0.0% / 2.24 / 62.3 |

| Limit | DK samples | Fallback rate | Mean random attempts | Mean `resolve_virtual` time (ms) | Sum of distinct VP sets |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2 | 1302 | 59.5% | 1.69 | 71.8 | 343 |
| 3 | 1302 | 53.2% | 2.26 | 74.8 | 424 |
| **4** | **1302** | **48.7%** | **2.75** | **77.5** | **481** |
| 8 | 1302 | 38.9% | 4.66 | 86.8 | 602 |

The aggregate weights the synthetic test cases by sample count; it is not an estimate for a live network. The VP-set sum adds the fresh-instance and repeated-resolve distinct counts across DK rows.

**Why 4:** it halves the maximum number of random draws from 8 to 4 (9 versus 5 post-sink parent picks when the deterministic fallback is included), while retaining more parent diversity than 2 or 3. On the widest shapes, 2 and 3 attempts lost noticeably more diversity. The average time saved across these tests is modest (86.8 ms at 8 versus 77.5 ms at 4), which suggests that much of the time is spent outside the post-sink retries; the largest saving was on cross-linked seed 202 (230.9 ms to 164.0 ms). The cost is a higher fallback rate on close races. Keeping 8 remains reasonable if parent diversity matters more than limiting tail latency.

### Regression tests on the final v2.1 code

- `cargo test -p kaspa-consensus --lib` (default debug profile, excluding the three added repro/audit/v2 modules): **163 passed, 0 failed, 1 ignored**.
- `cargo test -p kaspa-consensus --lib dagknight` (default debug profile): **89 passed, 0 failed**.
- A separate temporary debug-log capture test on the final release code confirmed both successful and fallback log lines, and no such lines from GHOSTDAG.

## 4. Open items & limitations

1. **History-dependent `prev_sink` merge-depth pre-filter (open, untouched):** In `resolve_virtual`, `pre_filtered_tips` filters tips against `prev_sink_merge_depth_root` derived from `prev_state.coloring_ghostdag_data`. Two nodes that arrive at the same DAG via different histories (and thus different `prev_sink` values) could pass different tip subsets into `sink_search_algorithm_v2` when merge depth binds. This is tracked separately and intentionally not changed here.
2. **Offline, synthetic, skip-PoW scope:** All results above are from offline `TestConsensus` unit tests with PoW skipped (debug builds for v1 and v2; release and debug builds for v2.1 as noted). Live multi-node desk verification (real PoW, P2P propagation, release binaries) is the next step.
3. **Late-producer tie-break grinding:** While v2 removes global high-hash preference and prioritizes blue work, a late producer who already sees `winning_nca` could theoretically discard valid PoW blocks to chase a favourable Blake3 tie-break key (at real PoW cost). Whether upstream wants an even stronger anti-grinding rule or accepts this for the draft is an open design question.
4. **Post-sink retry budget:** We set `MAX_POST_SINK_RANDOM_ATTEMPTS = 4` in the proposed v2.1 patch. Lowering it reduces the worst-case number of post-sink picks, but increases fallbacks. On razor-thin multi-branch DAGs (such as `cross-linked-seed-202`) and the original 74-block DAG, most random draws still shift DK's winner and fall back to `deterministic_parents`. Residual late-producer tie-break grinding (above) and the rise in fallbacks should be checked in the live run.

---

STP-KAS
