# H6: Code-Level Mechanism of DAGKNIGHT Tip Storms vs GHOSTDAG (`rusty-kaspa@9e266408`)

> **Disclaimer:** Read [DISCLAIMER.md](../DISCLAIMER.md) before acting on or citing anything in this report. This is an experimental private-devnet research artifact on an active `dagknight` development branch (`9e266408ab010890f31fb47a17571628010686e4`); it is **not** a consensus bug or security vulnerability report and does **not** apply to mainnet or TN14 GHOSTDAG.

**Status:** Traced in source (`9e266408`) and corroborated in live logs across Linux (Stage 10) and Windows `desk4` (Stage 11 Run 27, in progress).  
**Pre-registration:** [`audits/mc-18-stage11-preregistration.md`](mc-18-stage11-preregistration.md) (Criterion (a) / H6).

---

## Executive Summary

At `500 ms ±15%` inter-node P2P delay and `~8 BPS` combined mining rate (`2Dλ ≈ 8`), DAGKNIGHT (`9e266408`) enters runaway tip storms (`avg_tips > 10`, `max_tips` 87–102+) and `40–85×` higher CPU per block than GHOSTDAG even when each node has **4 dedicated P-core logical CPUs** on a fast desktop CPU (`desk4`, Run 27). GHOSTDAG on the exact same binary, hardware, and delay proxy stays at `avg_tips ≈ 1.8–1.9`, `max_tips = 4`, and `~3.6 ms/blk`.

Tracing `consensus/src/pipeline/virtual_processor/processor.rs` and `consensus/src/processes/dagknight/protocol.rs` shows that the storm is **not** caused by host CPU starvation alone. It is a **4-step algorithmic + concurrency positive feedback loop** inside `VirtualStateProcessor::resolve_virtual()` that does not exist in GHOSTDAG's `sink_search_algorithm()`:

1. **Unbounded tip input to `dagknight()`:** `resolve_virtual()` passes **all** `pre_filtered_tips` (no `max_block_parents = 16` cap) into `sink_search_algorithm_v2()` -> `dagknight(&sub_tips)`.
2. **3–5+ redundant full `dagknight()` executions per single virtual update:** Whenever `tips > 16` or any tip is pruned by bounded-merge-depth, `parents_no_sp != cg_hashset` is guaranteed true, forcing a full retry loop, followed by a documented redundant `pick_virtual_parents_v2()` call (`// TODO [DK], no need to re-run this here`).
3. **Superlinear per-call cost in `DagknightExecutor::rank()`:** Every binary-search probe in `RankSearcher::search` constructs a fresh `ConflictZoneManager` and walks `future(conflict_genesis) ∩ past(all_tips)` via `fill_zone_data(all_tips)`.
4. **Single-threaded virtual worker stall + stale-template lock-in:** `VirtualStateProcessor::worker` is single-threaded and holds `virtual_stores.upgradable_read()` for the entire `resolve_virtual()` call. Concurrent `build_block_template()` calls acquire `virtual_stores.read()` **without blocking**, serving **stale `virtual_parents`** to miners while `resolve_virtual()` is stalled for seconds. Miners continue appending unmerged tips, which grows `T = pre_filtered_tips.len()` and lengthens the next `resolve_virtual()` stall further.

---

## Step-by-Step Source Trace (`rusty-kaspa@9e266408`)

### 1. Unbounded Tip Set Enters `sink_search_algorithm_v2`

In `consensus/src/pipeline/virtual_processor/processor.rs`:
- `resolve_virtual()` (lines `325–346`) collects `pre_filtered_tips` (all active DAG tips passing basic finality/merge-depth pre-filtering, **not** capped to `max_block_parents = 16`) and dispatches to `sink_search_algorithm_v2()` when `dagknight_activation` is active.
- `sink_search_algorithm_v2()` (line `1138`) invokes `dagknight(&sub_tips)` on the **entire** active tip set `T`.

**GHOSTDAG contrast:** `sink_search_algorithm()` maintains a max-`blue_work` heap over tips, caps parent selection to `max_block_parents = 16`, and evaluates fixed-`K` `ghostdag` in `O(K)` per candidate. Tip count `T` does not multiply the inner coloring walk across all `T` tips simultaneously.

### 2. 3–5+ Redundant `dagknight()` Calls Per Single `resolve_virtual()`

Inside `consensus/src/pipeline/virtual_processor/processor.rs`:
- **Call #1 (line `1138`):** `sink_search_algorithm_v2()` runs `dagknight(&sub_tips)` on all `T` tips.
- **Call #2 (line `1470`):** `sink_search_algorithm_v2()` calls `pick_virtual_parents_v2()` -> `remove_bounded_merge_breaking_parents_v2()`, which calls `dagknight()` again to prune merge-depth-breaking parents and cap parents to `16`.
- **Calls #3 and #4 (line `1152`):** `sink_search_algorithm_v2()` checks `if parents_no_sp != cg_hashset`. Whenever `T > 16` (the `max_block_parents` cap) **or** any tip was dropped by bounded-merge-depth, the capped parent set is strictly smaller than the full tip set, so `parents_no_sp != cg_hashset` is **guaranteed true**. The loop retries `sink_search_algorithm_v2`, triggering Calls #3 and #4.
- **Call #5 (line `350`):** After `sink_search_algorithm_v2()` returns, `resolve_virtual()` calls `pick_virtual_parents_v2()` **again**, directly above the inline comment `// TODO [DK], no need to re-run this here`.
- **Header-path overhead (`consensus/src/pipeline/header_processor/processor.rs:359`):** Every incoming block header also runs `dagknight(&known_direct_parents)` on its direct parents (up to 16) during header processing.

### 3. Superlinear Per-Call Cost in `DagknightExecutor::rank()`

In `consensus/src/processes/dagknight/protocol.rs` (lines `322–370`):
- `DagknightExecutor::rank()` is invoked repeatedly during `RankSearcher::search` (binary / adaptive rank search over candidate `k` values).
- Each `rank()` evaluation instantiates a fresh `ConflictZoneManager` and calls `fill_zone_data(all_tips)`, traversing `future(conflict_genesis) ∩ past(all_tips)` across the entire candidate tip set.
- As the DAG widens (`T` grows and mergeset sizes climb from `~3` to `65–129`), both the conflict zone volume `|future(cg) ∩ past(all_tips)|` and the number of `rank()` probes grow superlinearly with `T`.

### 4. Single-Threaded Stall + Lock-Free Stale-Template Amplification

In `consensus/src/pipeline/virtual_processor/processor.rs`:
- `VirtualStateProcessor::worker` (line `262`) processes virtual-state updates on a **single thread** — adding more CPU cores to `kaspad` cannot parallelize a single `resolve_virtual()` call.
- Line `293` acquires `let read_guard = self.virtual_stores.upgradable_read();` and holds that lock for the entire duration of `resolve_virtual()`.
- Meanwhile, `build_block_template()` (line `1659`) acquires `self.virtual_stores.read()`. Because `parking_lot::RwLock::upgradable_read()` **allows concurrent `read()` guards**, `build_block_template()` does **not** block while `resolve_virtual()` is stalled for seconds.
- Instead, `build_block_template()` immediately returns a template referencing the **old, stale `virtual_parents`**. Miners keep mining new blocks onto those stale parents without merging the newly arriving tips.
- Each newly mined block adds another unmerged tip to `pre_filtered_tips`, growing `T`, which makes the next `resolve_virtual()` even slower — locking the cluster into a self-sustaining tip storm until mining stops or slows sharply.

---

## Empirical Corroboration in Live Logs (Stage 10 Linux + Stage 11 `desk4`)

The 4-step mechanism makes three sharp, falsifiable predictions for node logs (`Processed ... blocks ... in the last 10.00s`):

1. **Virtual-processor stalls appear as active 10-second windows with `blocks > 0` and `0 UTXO-validated blocks`** (blocks/headers keep arriving, but `resolve_virtual()` does not finish a single virtual state transition in the 10-second window).
2. **Parent count pins at `16.00` (`max_block_parents`)** while mergesets blow up to `65–129`, guaranteeing `parents_no_sp != cg_hashset` on every virtual update.
3. **GHOSTDAG at the exact same delay and higher BPS (`~8.0 BPS`) exhibits `max_parents ≈ 2.1` and `0` windows with `parents >= 8` or `mergeset >= 20`.**

### Stage 11 `desk4` (Run 27, first 3 DK + 3 GD trials, 500 ms ±15%)

| Trial | Engine | BPS | CPU ms/blk | Avg / Max Tips | Active 10s Windows w/ `0 UTXO-validated` (n1,n2,n3) | Max 10s Avg Parents | Max 10s Avg Mergeset | Windows `parents >= 8` | Windows `mergeset >= 20` |
|---|---|---:|---:|---:|---|---:|---:|---:|---:|
| t1 | DK | 4.30 | 307.60 | 29.87 / 90 | 8, 7, 10 (total 25) | 16.00 | 112.00 | 25 | 22 |
| t2 | DK | 5.91 | 143.56 | 12.50 / 87 | 7, 3, 2 (total 12) | 16.00 | 129.00 | 6 | 10 |
| t3 | DK | 5.48 | 212.93 | 21.76 / 102 | 6, 4, 1 (total 11) | 16.00 | 65.33 | 21 | 24 |
| t1 | GD | 8.15 | 3.54 | 1.87 / 4 | 0, 0, 2 (total 2) | 2.07 | 4.59 | 0 | 0 |
| t2 | GD | 7.99 | 3.76 | 1.91 / 4 | 1, 0, 2 (total 3) | 2.10 | 8.14 | 0 | 0 |
| t3 | GD | 8.02 | 3.70 | 1.78 / 4 | 0, 2, 2 (total 4) | 2.08 | 6.61 | 0 | 0 |

### Exact Onset Trajectory (`desk4` DK t1, node 1)

```
19:03:23  102 blocks; 25 UTXO-validated; 2.19 parents;  3.07 mergeset   (healthy)
19:03:33   72 blocks; 22 UTXO-validated; 2.50 parents;  4.01 mergeset   (tips rising)
19:03:43   60 blocks;  6 UTXO-validated; 3.28 parents;  6.58 mergeset   (resolve_virtual slowing)
19:04:13   81 blocks;  7 UTXO-validated; 4.11 parents;  6.99 mergeset
19:04:23   67 blocks;  3 UTXO-validated; 3.70 parents;  6.67 mergeset
19:04:33   41 blocks;  0 UTXO-validated; 3.54 parents;  5.32 mergeset   (first >10s stall)
19:04:53   15 blocks;  0 UTXO-validated; 3.53 parents;  7.20 mergeset   (stale templates)
19:05:03    9 blocks;  0 UTXO-validated; 8.00 parents; 16.00 mergeset   (runaway escalation -> 16.00 parents, 112 mergeset)
```

---

## Reconciliation With Stage 10 Linux `split` Result

This code-level mechanism also resolves Grok Bot's cross-audit finding #1 (`audits/grok-bot-cross-audit-stage9-10.md`):
- On Linux Stage 10 `split`, pinning 3 miners onto 2 shared cores dropped the cluster's GD block rate from `7.50 BPS` to `4.92 BPS`, reducing `2Dλ` from `~7.5` to `~4.9` and keeping `T` below the single-threaded `resolve_virtual()` stall threshold in 4 of 5 trials.
- On `desk4` (Run 27), giving 3 miners 4 dedicated P-core threads restores GD block rate to `~8.0 BPS` (`2Dλ ≈ 8.0`). Even though every `kaspad` node now has 4 dedicated desktop P-core threads (far faster than the Linux box), `VirtualStateProcessor::worker` is single-threaded — so once `T` crosses the stall threshold, DK storms in **3 of 3 trials so far** (full `N = 10` run in progress).

---

## Falsifiable Engineering Remediation Hypotheses (For Future Upstream/Devnet Testing)

If the 4-step loop above is the true root cause, then any targeted fix to the following points in `9e266408` should sharply raise the storm onset threshold (or eliminate storms at `500 ms / 8 BPS`):
1. Remove the redundant `pick_virtual_parents_v2()` re-run at `processor.rs:350` (`// TODO [DK]`).
2. Avoid re-running full `dagknight(&sub_tips)` when `parents_no_sp != cg_hashset` is caused solely by the `max_block_parents = 16` cap (`processor.rs:1152`).
3. Cap or pre-bound the tip set entering `sink_search_algorithm_v2()` (or reuse `ConflictZoneManager` state across `RankSearcher::search` probes in `protocol.rs:322–370`).
4. Prevent stale-template runaway during slow `resolve_virtual()` calls (e.g., incremental/cached conflict zones so `resolve_virtual()` never stalls for multi-second intervals).

---

## Amendment 1 — Addressing Grok Bot Cross-Audit (`9f43bd8`) (2026-12-31, 21:40 Brussels)

Independent cross-audit [`audits/grok-bot-cross-audit-h6-run27.md`](grok-bot-cross-audit-h6-run27.md) (`9f43bd8`) verified the core H6 mechanism against `kaspanet/rusty-kaspa@9e266408` and identified three precision corrections, all adopted here:

1. **Exact line numbers in `9e266408`:**
   - `resolve_virtual()` starts at `processor.rs:293`; `virtual_stores.upgradable_read()` is at line `295` (upgraded to write lock at line `980`).
   - `pre_filtered_tips` collection and dispatch to `sink_search_algorithm_v2()` are at lines `326–346`.
   - `if parents_no_sp != cg_hashset {` is at line `1153` (line `1152` is blank).
   - `DagknightExecutor::rank()` spans `dagknight/protocol.rs:314–377` (`evaluate_at` `327–357`, `ConflictZoneManager::new` `332`, `fill_zone_data` `342`, `RankSearcher::search` `359`, `m+1` pass `373`).
2. **Scope of redundant calls (#2–#5) and shared `coloring_store`:**
   - Only **Call #1** (`processor.rs:1138`) executes `dagknight()` over the full unbounded tip set `T`. Calls #2–#5 (`1470`, `1153` retry, `350`) operate on the capped `<= 16` parent set (not all `T` tips).
   - `coloring_store` is shared across calls, so already-colored blocks are skipped. The dominant scaling driver is therefore **Call #1 on unbounded `T`** combined with single-threaded `VirtualStateProcessor::worker` stalls (`262`, `295`) and non-blocking stale-template issuance in `build_block_template()` (`1659`).
3. **Causal confirmation of BPS drop & harness counter note:**
   - Grok Bot's 2 s series decomposition (`9f43bd8` §7) and our Run 27 miner covariate CSV (`runs/2026-12-31-stage11-desk4-500ms-miners.csv`, `7441c71`) jointly confirm that DK's lower realized BPS is a **post-onset consequence of the storm, not a pre-existing confound**: miners find `7.53–8.00 blocks/s` in DK (vs `8.00–8.41` in GD), and `139–934` blocks/trial are rejected with `"Block was not submitted: route is full"` once `resolve_virtual()` stalls (vs `0` rejects in GD).
   - Occasional small downward steps in `getBlockDagInfo().blockCount` (e.g., 27 decreases across 10 DK trials, 1 in GD) reflect pruning/RPC counter behavior and are documented as a harness property.
   - Note: H6 remains a **mechanistic code trace + observational corroboration** until a controlled ablation binary (e.g., bounding `pre_filtered_tips` or instrumenting `resolve_virtual` wall time) is run.
