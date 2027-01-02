# DK Sink Mismatch Investigation (Run 29b)

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Mode:** Read-only investigation (no new trials launched)
- **Scope:** Run 29b anomaly in which Dagknight (DK) trials `t2`, `t4`, `t5`, `t6`, and `t9` ended 600 s of settle with unequal `sink` values across the three nodes while `tips_equal` was `true` (GHOSTDAG agreed 10/10).
- **Binary / Source:** `rusty-kaspa` commit `9e26640` (`dagknight` branch)
- **Disclaimer:** [DISCLAIMER.md](../DISCLAIMER.md)

---

## Executive Summary

Treating our own measurement as the first suspect paid off: the five unequal-sink DK trials in Run 29b split cleanly into **two distinct mechanisms**, both confirmed by the committed Run 29b evidence, the remaining node logs on desk, and the `rusty-kaspa` `9e26640` source code:

1. **`DK t2, t5, t6, t9` (4 of 5) — Pipeline-stage lag (incomplete virtual resolution at 600 s):**
   - `getBlockDagInfo.tipHashes` reads `body_tips_store` (updated immediately by `block_body_processor`), whereas `getBlockDagInfo.sink` reads `lkg_virtual_state` (updated only when `virtual_processor::resolve_virtual()` finishes).
   - In all four trials, `block_body_processor` had finished and `body_tips_store` was identical across all three nodes (`tips_equal = true`), while host CPU telemetry (`host.jsonl`) remained pinned at **48.7%–49.1%** through 600 s (~10–13 percentage points, or ~2.5–3 logical processors, above the 35.8%–41.2% idle settle baseline). Node logs confirm each node's last committed `dagknight()` ran on stale pre-convergence tips and a subsequent `resolve_virtual()` was still executing at the 600 s cutoff.
   - Whether `t2, t5, t6, t9` would have converged to equal sinks given more settle time is **unknown** from Run 29b.

2. **`DK t4` (1 of 5) — Confirmed post-quiescence sink divergence from randomized parent-subset retries:**
   - In `DK t4`, all three nodes were **completely idle** from 73.3 s through 600.0 s (late-settle host CPU median **36.4%**, identical to idle baseline) with identical processed block/header counts (1082/1082/1082) and 86 identical tips (`tips_equal = true` from 1.1 s).
   - Node logs prove that on Iteration 1 of their final `resolve_virtual()`, **all three nodes ran `dagknight()` on all 86 tips and selected the exact same candidate (`H1`)**.
   - `sink_search_algorithm_v2` then called `pick_virtual_parents_v2`, which truncates candidates above `max_block_parents / 2` (8) using `rand::thread_rng()` to 16 parents (`ne: true`) and **re-runs `dagknight(&sub_tips)` on each node's different random 16-block subset**. On Iteration 2, `n1` and `n2` kept `H1`, while `n3` flipped to a different candidate (`H23`) and committed it permanently.
   - The same random 16-parent subset mechanism also explains `DK t10` (idle at 35.8% CPU, 69 identical tips, equal sinks, but unequal `virtual_daa_score = [1165, 1165, 1097]`).

---

## 1. Measurement Audit

### 1.1 Harness Sampling (`desk/harness/run75_marker_a28.sanitized.mjs`)

- **RPC and timing:** The harness polls all three nodes concurrently via `Promise.all(rpcs.map((r) => r.call("getBlockDagInfo")))` (`run75_marker_a28.sanitized.mjs:385, 388`). This is not an atomic cross-node snapshot; inside `kaspad`, `get_block_dag_info_call` (`rpc/service/src/service.rs:1030-1048`) also joins separate async reads (`async_get_stats`, `async_get_tips`, `async_pruning_point`, `async_get_sink`, plus `get_virtual_parents`). However, because all five anomalous trials held completely constant final states for **103–527 s** before the 600 s cutoff, sampling-instant skew cannot explain the persistent mismatch.
- **`tips_equal` comparison:** `sameTips(infos)` (`run75_marker_a28.sanitized.mjs:377-380`) compares **full sorted hash sets** (`[...(x.tipHashes || [])].sort().join(",")`), checking `keys[0] === keys[1] && keys[1] === keys[2]`. It is **not** a count comparison.
- **`sink` field:** Taken directly from `getBlockDagInfo.sink` (`run75_marker_a28.sanitized.mjs:390, 396, 424-425`) and mapped to per-trial ordinals via `sinkLabel(h)` (`:381-384`).
- **What `sink` and `tipHashes` mean in `kaspad` (`9e26640`):**
  - `get_sink()` (`consensus/src/consensus/mod.rs:752-754`) returns `self.lkg_virtual_state.load().coloring_ghostdag_data.selected_parent`. Thus `getBlockDagInfo.sink` **is** the virtual selected parent of the last-known-good (`lkg`) virtual state.
  - `get_tips()` (`consensus/src/consensus/mod.rs:1094-1096`) returns `self.body_tips_store.read().get().unwrap().read().iter().copied().collect_vec()`. `body_tips_store` is updated by `block_body_processor` (`consensus/src/pipeline/body_processor/processor.rs:240, 255`), **ahead of** `virtual_processor`.
  - `get_virtual_parents()` (`consensus/src/consensus/mod.rs:1075-1077`) returns `self.lkg_virtual_state.load().parents` (already included in `GetBlockDagInfoResponse.virtual_parent_hashes` at `rpc/core/src/model/message.rs:1050`, though not logged by the Run 29b harness).

### 1.2 Sink Stability Through Settle

From `desk/run29b/evidence/trials/dk_t*_settle_series.json`, **sinks did not oscillate** in any of the five anomalous trials. Every node transitioned 0–2 times (with only one early revisit: `DK t4 n1` went `1 -> 6 -> 1` by 41.6 s) and then held its final `(sink, virtual_daa_score, header_count, tip_count)` unchanged through 600 s:

| Trial | Final sink ordinals | Sink transitions per node | `tips_equal` true since (s) | Final state constant since (s) | Final `tip_count` | Final `virtual_daa_score` | Final `header_count` | Late-settle host CPU med (%) |
|---|---:|---|---:|---:|---|---:|---:|---:|
| DK t2 | `[5, 2, 4]` | `[[1,5], [2], [3,4]]` | 294.0 | 447.2 | `[3, 3, 3]` | `[1642, 1738, 1216]` | `[1666, 1738, 1666]` | 48.9 |
| DK t4 | `[1, 1, 7]` | `[[1,6,1], [2,5,1], [3,4,7]]` | 1.1 | 73.3 | `[86, 86, 86]` | `[1002, 1008, 992]` | `[1002, 1008, 992]` | 36.4 |
| DK t5 | `[1, 5, 6]` | `[[1], [2,4,5], [3,6]]` | 252.6 | 438.7 | `[22, 22, 22]` | `[1766, 1309, 1575]` | `[1766, 1705, 1705]` | 48.7 |
| DK t6 | `[1, 4, 3]` | `[[1], [2,4], [3]]` | 315.0 | 481.4 | `[4, 4, 4]` | `[1873, 1189, 1883]` | `[1873, 1658, 1883]` | 49.0 |
| DK t9 | `[4, 2, 3]` | `[[1,4], [2], [3]]` | 310.5 | 496.6 | `[3, 3, 3]` | `[1293, 1827, 1973]` | `[1754, 1827, 1973]` | 49.1 |
| *(ref) DK t10* | `[6, 6, 6]` | converged at 369.7 s | — | 369.7 | `[69, 69, 69]` | `[1165, 1165, 1097]` | `[1165, 1165, 1097]` | 35.8 |
| *(ref) GD t1–t10* | all equal | 10/10 agreed | — | — | equal | equal | equal | 38.9–41.2 |

---

## 2. DAG Identity (Evidence + Remaining Desk Node Logs)

All Run 29b node logs (`n1.log`, `n2.log`, `n3.log`) remain intact on desk. Summing `Processed N blocks and M headers` lines across each trial shows **identical processed block and header counts across all three nodes** in every anomalous trial:

| Trial | `blocks_found` | Processed blocks (`n1 / n2 / n3`) | Processed headers (`n1 / n2 / n3`) | `Accepted` blocks (`n1 / n2 / n3`) |
|---|---:|---|---|---|
| DK t2 | 2497 | `2497 / 2497 / 2497` | `2497 / 2497 / 2497` | `2161 / 2078 / 1895` |
| DK t4 | 2291 | `1082 / 1082 / 1082` | `1082 / 1082 / 1082` | `1033 / 1042 / 1069` |
| DK t5 | 2524 | `2223 / 2223 / 2223` | `2223 / 2223 / 2223` | `2118 / 1890 / 2049` |
| DK t6 | 2555 | `2555 / 2555 / 2555` | `2555 / 2555 / 2555` | `2232 / 1957 / 2258` |
| DK t9 | 2519 | `2519 / 2519 / 2519` | `2519 / 2519 / 2519` | `2078 / 2274 / 2380` |

- **Can we prove full block-hash set identity from the logs?** **No (unknown).** Identical processed block/header counts combined with identical sorted `body_tips_store` hash sets (`tips_equal = true`) is strong indirect evidence that all three nodes held the same block DAG, but the logs do not print every stored or accepted block hash: `Accepted N blocks ...<hash>` prints only one hash per virtual-mergeset batch, and `Accepted` counts differ across nodes because `Accepted` is emitted by `virtual_processor` when committing virtual mergesets (not by `block_body_processor`).
- **What the logs do prove for the two sub-cases:**
  - **DK t2 (representative of t2, t5, t6, t9):** `block_body_processor` finished on all three nodes by ~297 s into settle (`tips_equal = true` at 294.0 s). Yet the last logged `Dagknight selected candidate` on `n1` (445.9 s), `n2` (345.0 s), and `n3` (384.4 s) operated on **disjoint** 3-tip snapshots (`intersection = 0, union = 8`) captured before all relay blocks had arrived. After committing those stale states, each node's `virtual_processor` drained queued body messages and entered a new multi-minute `resolve_virtual()` on the converged tips that was still running at 600 s (confirmed by late-settle host CPU pinned at 48.7%–49.1%).
  - **DK t4:** All three nodes finished their last `resolve_virtual()` by 73.3 s (host CPU idle at 36.4% thereafter). On Iteration 1 of that final `resolve_virtual()`, `n1`, `n2`, and `n3` each ran `dagknight()` over all 86 tips (`len(conflict_ordered_parents) = 85`) and **all three selected the same candidate `H1`**. `pick_virtual_parents_v2` then shrank the 85 parents to 15 (`ne: true`, logging `"Dagknight candidate <H> had its parents changed by virtual parent selection, retrying Dagknight with new tips"`). On Iteration 2, the three nodes' 16-block `sub_tips` subsets had `intersection = 3, union = 35`; `n1` and `n2` still selected `H1`, while `n3` selected `H23` and committed it.

---

## 3. Code Audit (`rusty-kaspa` `9e26640`)

Read path: `consensus/src/pipeline/virtual_processor/processor.rs`, `consensus/src/processes/dagknight/protocol.rs`, `rank_search.rs`, `tie_breaking.rs`, `manager.rs`, and `umc_cascade_persistence.rs`.

### 3.1 Confirmed Local-State / Non-Deterministic Factors in Virtual Selection

1. **Per-node RNG in `pick_virtual_parents_v2` fed back into `dagknight()` via retry loop (direct cause of DK t4):**
   - `consensus/src/pipeline/virtual_processor/processor.rs:1136-1165` (`sink_search_algorithm_v2`): runs `self.dagknight_executor.dagknight(&sub_tips.iter().copied().collect_vec())`, passes `(inner_candidate, conflict_ordered_parents)` to `pick_virtual_parents_v2`, and if `parents_no_sp != cg_hashset` (`:1151-1161`), overwrites `sub_tips = parents ∪ {inner_candidate}` and retries `dagknight(&sub_tips)`.
   - `consensus/src/pipeline/virtual_processor/processor.rs:1288-1365` (`pick_virtual_parents_v2`), specifically `:1306-1326`: when `candidates.len() > max_block_parents / 2` (> 8 on 10 bps devnet, where `max_block_parents = 16`), it keeps `slice[..max_block_parents / 2]` and **randomly shuffles the remaining candidates using `rand::thread_rng()`** (`:1316, 1324`) before capping at `max_block_parents`.
   - Because each node constructs a different random 16-block `sub_tips` whenever tip count exceeds 16 (e.g., 86 tips in DK t4, 69 tips in DK t10), re-running `dagknight(&sub_tips)` on the truncated subset makes the committed virtual selected parent (`sink`) and virtual mergeset (`virtualDaaScore`) depend on local RNG.

2. **Per-process `HashMap` / `HashSet` iteration order affecting `conflict_ordered_parents`:**
   - `consensus/src/processes/dagknight/protocol.rs:201-206`: iterates `agreement_grouping.iter()` (`BlockHashMap`, `:150`) to append non-winning subgroups to `conflict_ordered_parents`, with an explicit comment: `// TODO[DK]: Asserting here that order of the non-winning parents within a conflict hierarchy doesn't matter`.
   - `consensus/src/pipeline/virtual_processor/processor.rs:1138`: passes `sub_tips.iter().copied().collect_vec()` (`BlockHashSet`) into `dagknight()`, which sets element order within each subgroup.
   - Although `selected_parent` of a single `dagknight()` call is invariant to this order, `conflict_ordered_parents` order determines which 8 non-selected parents occupy `slice[..max_block_parents / 2]` and are deterministically preserved by `pick_virtual_parents_v2` (`processor.rs:1311-1324`).

3. **History-dependent `prev_sink_merge_depth_root` tip pre-filtering:**
   - `consensus/src/pipeline/virtual_processor/processor.rs:326-343` (with `// TODO[DK]: Revisit this filtering logic`): before calling `sink_search_algorithm_v2`, tips from `body_tips_store` are filtered against `prev_state.coloring_ghostdag_data`'s merge-depth root.
   - On 10 bps devnet (`merge_depth_bound = 36000` blocks), Run 29b trials (~1082–2555 blocks) never advanced the merge-depth root past genesis, so this did not trigger in Run 29b; on deeper DAGs, different local `prev_sink` histories could filter different tips.

4. **Arrival-order / pipeline-lag split between `body_tips_store` and `lkg_virtual_state`:**
   - `consensus/src/pipeline/virtual_processor/processor.rs:265-285` (`worker`): drains queued block messages and calls `resolve_virtual()`. While a multi-minute `resolve_virtual()` is executing, `block_body_processor` continues advancing `body_tips_store` (`body_processor/processor.rs:240, 255`), so RPC callers see converged `tipHashes` alongside a stale `sink` from the previous `resolve_virtual()` commit (direct cause of DK t2, t5, t6, t9 at the 600 s mark).

### 3.2 Checked and Deterministic / Unknown Items

- **`RankSearcher::search`** (`consensus/src/processes/dagknight/rank_search.rs:19-59`): deterministic exponential + binary search over `u16`; no RNG, time, or map iteration.
- **`tie_breaking`** (`consensus/src/processes/dagknight/tie_breaking.rs:225-235`): deterministic comparison by `score.cmp(other_score).then_with(|| group.nca.cmp(&other.nca))`.
- **`common_chain_ancestor`** (`consensus/src/processes/dagknight/protocol.rs:219-243`): walks backward from `parents[0]` checking `is_chain_ancestor_of_all`; order-independent for a DAG chain.
- **Wall-clock time:** no wall-clock reads found in `sink_search_algorithm_v2`, `dagknight()`, `rank_search.rs`, or `tie_breaking.rs`.
- **Caches, persistence, reachability, and pruning (`umc_cascade_persistence.rs`, `manager.rs`, reachability store):** whether any cache-invalidation, reachability-reindex, or pruning-point interaction can introduce local-state dependence on deeper/pruning DAGs is **unknown** from this static read and Run 29b (no pruning occurred in Run 29b, and DK t4 agreed on Iteration 1 across all three nodes before `pick_virtual_parents_v2` shuffled the parents).

---

## 4. Draft A28 Parent-Set Run Spec (Not Launched)

### 4.1 Purpose

Settle both remaining open questions on the uninstrumented `9e26640` build without modifying consensus code:
1. Do high-latency DK trials (`t2/t5/t6/t9`-like) converge to equal sinks once all three `virtual_processor` workers actually finish `resolve_virtual()`?
2. On trials that finish idle with `tip_count > 16` (`t4/t10`-like), confirm directly via RPC that `virtualParentHashes` diverge across nodes while the full stored block-hash sets are identical.

### 4.2 Per-Node Synchronized Sampling

At every settle poll (e.g., every 1 s) and at final post-quiescence capture, poll all three nodes via `Promise.all` calling `getBlockDagInfo` (`rpc/core/src/model/message.rs:1043-1054`) and record per node:
- `sink` (sanitized ordinal label)
- `tipHashes` (count + sorted-set equality across nodes)
- `virtualParentHashes` (count + sorted-set equality + pairwise Jaccard / intersection count across nodes)
- `virtualDaaScore`
- `headerCount`
- `blockCount`
- `pruningPointHash` (sanitized ordinal label + equality across nodes)
- `retention_root`: **not exposed via RPC in `9e26640`** (no field in `GetBlockDagInfoResponse` and no RPC method in `rpc/service/src/service.rs`); record `null` / `"unavailable_via_rpc"` rather than fabricating a proxy.
- **Process quiescence:** sample per-node `kaspad` CPU% (or CPU time delta over the poll interval) alongside host CPU% so every trial records `vp_quiescent: [bool, bool, bool]` explicitly.

### 4.3 Settle Stopping Rule

- Do not treat a fixed 600 s wall-clock timeout as "settled" if any `kaspad` process is still burning CPU inside `resolve_virtual()`.
- Stop settle early when `sinks_equal && tips_equal && virtual_parents_equal` AND all three `kaspad` processes have been idle (< 1% CPU delta) for 15 consecutive seconds; otherwise wait until all three `kaspad` processes have been idle for 30 consecutive seconds, up to a hard safety cap (e.g., 1800 s). If the cap is hit with any node still busy, tag the trial `settle_outcome: "vp_still_busy_at_cap"` instead of conflating it with post-quiescence divergence.

### 4.4 Post-Mining Full Block-Hash Set Comparison (Disk-Feasible)

Once mining has stopped and all three nodes are quiescent (or at the settle cap), compare the full stored block-hash set of each node in memory:
- **RPC method:** `getBlocks` (`rpc/core/src/model/message.rs:936-940`, `rpc/service/src/service.rs:522-565`) with `{ lowHash, includeBlocks: false, includeTransactions: false }`.
- **Pagination detail (important):** `get_blocks_call` caps each response at `max_blocks = mergeset_size_limit + 1` (249 on 10 bps devnet) and only appends `sink`'s anticone when `high_hash == sink_hash` (`service.rs:549-560`). Therefore:
  1. Call `getVirtualChainFromBlock` starting from genesis to obtain each node's selected chain hashes up to `sink`.
  2. Paginate `getBlocks(lowHash = chain[i], includeBlocks: false, includeTransactions: false)` in steps of ~200 chain blocks, accumulating all returned `blockHashes` into a per-node `Set<string>`.
  3. Finish with `getBlocks(lowHash = sink, includeBlocks: false, includeTransactions: false)` so `high_hash == sink_hash` is guaranteed and `filtered_sink_anticone` is included.
- **Disk and Rule 15 footprint:** At ~2,500 blocks per trial, each node's hash set is ~160 KB in RAM. Do **not** write raw 64-hex block hashes to disk; persist only the sanitized comparison summary per trial (`block_set_counts: [n1, n2, n3]`, `intersection_all3`, `union_all3`, pairwise symmetric-difference counts, and `all_block_sets_equal: bool`), which is < 1 KB per trial.

### 4.5 Trial Matrix (Draft Only — Not Launched)

- Same 3-node local devnet topology as Run 29b on `9e26640` (uninstrumented), at `1000 ms` relay delay (the regime that triggered both high tip counts and slow `resolve_virtual()`), e.g. 5–10 DK trials + 2 GD control trials, keeping disk usage well within desk limits by removing each trial's datadir immediately after the post-mining `getBlocks` set comparison and log capture complete.
