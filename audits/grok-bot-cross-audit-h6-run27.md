# Grok Bot cross-audit of H6 (code mechanism) and Run 27 (Stage 11 desk4)

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of `STP-KAS/kaspa-dagknight-study` commits `b24ebc1` (H6 code-level mechanism) and `354000c` (Run 27 Stage 11 `desk4`), verified against `kaspanet/rusty-kaspa@9e266408ab010890f31fb47a17571628010686e4` (`dagknight` branch). Closed-lab private devnet results. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream.

## 1. Scope and method

**Targets audited:**
- H6 code mechanism: [`audits/h6-dk-tip-storm-code-mechanism.md`](h6-dk-tip-storm-code-mechanism.md) (commit `b24ebc1`).
- Run 27 report and artifacts (commit `354000c`): [`runs/2026-12-31-run27-stage11-desk4.md`](../runs/2026-12-31-run27-stage11-desk4.md), [`runs/2026-12-31-stage11-desk4-500ms.csv`](../runs/2026-12-31-stage11-desk4-500ms.csv), [`runs/2026-12-31-stage11-desk4-500ms-logs.csv`](../runs/2026-12-31-stage11-desk4-500ms-logs.csv), and [`runs/2026-12-31-stage11-desk4-500ms-series.csv`](../runs/2026-12-31-stage11-desk4-500ms-series.csv).
- Stage 11 pre-registration and Amendment 2: [`audits/mc-18-stage11-preregistration.md`](mc-18-stage11-preregistration.md).

**Source verification:** Cloned `kaspanet/rusty-kaspa` (`dagknight` branch) and checked out `9e266408ab010890f31fb47a17571628010686e4`. Inspected:
- `consensus/src/pipeline/virtual_processor/processor.rs`
- `consensus/src/pipeline/header_processor/processor.rs`
- `consensus/src/processes/dagknight/protocol.rs`, `rank_search.rs`, `manager.rs`
- `consensus/src/consensus/storage.rs`
- `consensus/src/pipeline/body_processor/body_validation_in_isolation.rs` and `processor.rs`
- `rpc/service/src/service.rs`
- `protocol/flows/src/ibd/flow.rs`, `protocol/flows/src/v10/request_block_bodies.rs`, and `protocol/p2p/src/core/router.rs`

**Recomputation:** Plain Python 3 (standard library) scripts recomputed all summary statistics, Clopper-Pearson 95% intervals, two-sided Fisher exact tests, Holm-Bonferroni adjustments, two-sided exact Mann-Whitney U tests (full enumeration of all 184,756 splits), Cliff's delta, and per-trial 2-second time-series metrics (pre-onset vs post-onset BPS, node CPU saturation, miner CPU, and lag-before-onset timing).

---

## 2. Top findings, ranked by severity

1. **The `BadMerkleRoot` diagnosis in MC-18 Amendment 2 and Run 27 attributes a P2P IBD error to the wrong code path.** Amendment 2 cites `rpc/service/src/service.rs:339-346` (the RPC `submit_block` handler) and diagnoses an RPC-version mismatch between miner and node; Run 27 then cites 0 `BadMerkleRoot` lines as "confirming the RPC-version mismatch diagnosis." In reality, the Stage 9/10 errors (`"IBD with peer ... completed with error: invalid merkle root"` and `"P2P, got reject message: invalid merkle root"`) come from P2P IBD (`protocol/flows/src/ibd/flow.rs:88, 945-961` and `protocol/p2p/src/core/router.rs:220`) between identical `kaspad` binaries, never from `rpc/service/src/service.rs`. Moreover, IBD barely ran in Run 27 (`ibd_lines = 0` in 19 of 20 trials), so 0 `BadMerkleRoot` lines in Run 27 does not test or confirm any IBD hypothesis.
2. **The 2-second time series contradicts a purely single-threaded `VirtualStateProcessor::worker` bottleneck: DK nodes saturate all 4 logical CPUs during storms, and exceed 1 logical CPU before `tips >= 10` in 10 of 10 trials.** H6 centers its mechanism on the single-threaded `VirtualStateProcessor::worker` (`processor.rs:262`), which can consume at most `2,000 ms` of CPU per 2 s sample (1 logical CPU). In Run 27's 2 s series, every DK trial peaks at `7,547-8,063 ms` per 2 s sample (`3.77-4.03` logical CPUs out of 4), and every DK trial exceeds `2,000 ms` before `tips >= 10` (by 2 to 78 s). Multi-threaded `HeaderProcessor` `dagknight()` calls (`header_processor/processor.rs:359`), which H6 relegates to a one-line note, plus shared `KColouringLockKey` write-lock contention in `fill_zone_data` (`manager.rs:447-450`), are major active contributors that Run 27 does not separate from `resolve_virtual()`.
3. **Run 27 strongly refutes H4 and fits H6, but does not uniquely prove H6.** Every reported Run 27 statistic matches the committed CSVs (DK 7/10 storms vs GD 0/10, Fisher `p = 0.00310`, CPU `44.5x`, exact MW `p = 1.08e-5`). However, Run 27 ran no per-function timing instrumentation (`resolve_virtual()` duration, `build_block_template()` staleness, or `HeaderProcessor` vs `VirtualStateProcessor` CPU split), despite MC-18's H6 test clause calling for debug/timing telemetry. Without that, Run 27 cannot distinguish single-threaded `resolve_virtual()` lock-in from parallel `HeaderProcessor` saturation, `KColouringLockKey` contention, or `submit_block` / template-path backpressure.
4. **H6's source trace is largely accurate in structure, but overstates two algorithmic details and has three minor line-number slips.** Specifically: (a) in `sink_search_algorithm_v2`, only Call #1 (`processor.rs:1138`, first iteration) runs `dagknight()` on all `T` tips; Calls #2, #3, #4 and #5 all run on at most `max_block_parents = 16` parents because `sub_tips` is replaced with the capped `parents ∪ {inner_candidate}` at lines 1161-1162; (b) `ConflictZoneManager` writes to a shared persistent `DbConflictZoneColoringStore` (`storage.rs:275`) and `blocks_missing_colorings` (`manager.rs:475, 484`) skips already-colored blocks, so repeated probes at the same `(conflict_genesis, k)` do not re-walk the entire zone from scratch (though each *new* `k` in `RankSearcher::search` does).
5. **DK's lower realized BPS in Run 27 is a consequence of storm onset, not a pre-existing confound.** In the 2 s series, pre-onset DK block rate (median `7.76 BPS`, range `7.40-7.99`; first 40 s median `7.92 BPS`) closely matches GD (`8.13 BPS`, range `7.99-8.35`). Only after `tips >= 10` does DK's realized block rate collapse to a median of `3.49 BPS` (range `1.34-6.82`), even while miners keep hashing at `~98%` of 1 logical CPU (`1,962.8 ms / 2 s` post-onset vs `1,897.6 ms / 2 s` pre-onset).

---

## 3. Source verification of H6 (`rusty-kaspa@9e266408`)

### 3.1 Line-by-line check of every cited location

| H6 claim | Cited location | Actual location in `9e266408` | Verdict |
|---|---|---|---|
| `resolve_virtual()` collects unbounded `pre_filtered_tips` and dispatches to `sink_search_algorithm_v2()` | `virtual_processor/processor.rs:325-346` | `resolve_virtual` starts at line `293`; `dk_active` at `324`; `pre_filtered_tips` and dispatch at `326-346` | **Verified** (minor range slip: `326-346`) |
| Call #1: `sink_search_algorithm_v2` runs `dagknight(&sub_tips)` on all `T` tips | `virtual_processor/processor.rs:1138` | Line `1138`: `self.dagknight_executor.dagknight(&sub_tips.iter().copied().collect_vec());` | **Verified** |
| Call #2: `pick_virtual_parents_v2` -> `remove_bounded_merge_breaking_parents_v2` calls `dagknight()` | `virtual_processor/processor.rs:1470` | Line `1145` -> `1354` -> `1470`: `self.dagknight_executor.dagknight(&virtual_parents)` (and again at `1501` if `!bad_reds.is_empty()`) | **Verified** (runs on `<= 16` parents, not `T`) |
| Calls #3 & #4: `if parents_no_sp != cg_hashset` retries loop when `T > 16` | `virtual_processor/processor.rs:1152` | Line `1153`: `if parents_no_sp != cg_hashset {` (line `1152` is blank) | **Verified with major caveat** (1-line slip; retry runs on `<= 16` tips, not `T`) |
| Call #5: redundant `pick_virtual_parents_v2()` with `// TODO [DK]` comment | `virtual_processor/processor.rs:350` | Line `349`: `// TODO [DK], no need to re-run this here, we can return this data directly from ssav2.`; line `350`: `self.pick_virtual_parents_v2(...)` | **Verified** (runs on `<= 16` parents) |
| Header-path `dagknight(&known_direct_parents)` | `header_processor/processor.rs:359` | Line `359`: `self.dagknight_executor.dagknight(&ctx.known_direct_parents);` | **Verified** |
| `DagknightExecutor::rank()` builds fresh `ConflictZoneManager` and calls `fill_zone_data(all_tips)` per `RankSearcher::search` probe | `dagknight/protocol.rs:322-370` | `fn rank` is lines `314-377`; `evaluate_at` is `327-357`; `ConflictZoneManager::new` at `332`; `fill_zone_data(all_tips)` at `342`; `RankSearcher::search` at `359`; `m+1` pass at `373` | **Partially overstated** (minor range slip; `coloring_store` is shared across calls, skipping already-colored blocks) |
| `VirtualStateProcessor::worker` is single-threaded | `virtual_processor/processor.rs:262` | Line `262`: `pub fn worker(self: &Arc<Self>)` loops over `self.receiver.recv()` on one thread | **Verified** |
| Holds `virtual_stores.upgradable_read()` for entire `resolve_virtual()` | `virtual_processor/processor.rs:293` | Line `295`: `let virtual_read = self.virtual_stores.upgradable_read();` (line `293` is `fn resolve_virtual`); upgraded to write lock only at line `980` inside `calculate_and_commit_virtual_state` | **Verified** (2-line slip) |
| `build_block_template()` calls `self.virtual_stores.read()` without blocking | `virtual_processor/processor.rs:1659` | Line `1659`: `let virtual_read = self.virtual_stores.read();`; lock type is `parking_lot::RwLock`, where `upgradable_read()` permits concurrent `read()` guards | **Verified** |
| GHOSTDAG contrast: `sink_search_algorithm()` uses max-`blue_work` heap and caps parents to 16 | `virtual_processor/processor.rs` | `sink_search_algorithm` (`1037-1096`) pops highest `blue_work` from a `BinaryHeap`, filters by `filtering_blue_work`, then `pick_virtual_parents` caps to `max_block_parents = 16` | **Verified** |

### 3.2 Key code snippets and where the claimed feedback loop holds, breaks, or is unproven

**Step 1 (Unbounded `pre_filtered_tips`) — HOLDS:**
```rust
// consensus/src/pipeline/virtual_processor/processor.rs:330-343
let pre_filtered_tips = tips
    .clone()
    .iter()
    .cloned()
    .filter(|&t| self.reachability_service.is_dag_ancestor_of(prev_sink_merge_depth_root, t))
    .collect_vec();
self.sink_search_algorithm_v2(..., pre_filtered_tips, ...)
```
There is no `max_block_parents` cap on `pre_filtered_tips`. Every tip in the future of `prev_sink_merge_depth_root` enters `sink_search_algorithm_v2`.

**Step 2 (Redundant `dagknight()` calls) — HOLDS FOR CALL COUNT, OVERSTATED ON INPUT SIZE:**
```rust
// consensus/src/pipeline/virtual_processor/processor.rs:1137-1165
let DagknightData { selected_parent: inner_candidate, conflict_ordered_parents, .. } =
    self.dagknight_executor.dagknight(&sub_tips.iter().copied().collect_vec());
...
let (parents, _, _) =
    self.pick_virtual_parents_v2(inner_candidate, conflict_ordered_parents.clone().into(), pruning_point);
...
if parents_no_sp != cg_hashset {
    ...
    sub_tips = parents.iter().copied().collect();
    sub_tips.insert(inner_candidate);
} else {
    break (inner_candidate, parents_no_sp.iter().copied().collect_vec());
}
```
When `T > 16`, `pick_virtual_parents_v2` truncates `parents` to `<= 16` (lines `1327-1353`), so `parents_no_sp != cg_hashset` is guaranteed true on iteration 1. However, lines `1161-1162` immediately shrink `sub_tips` to `parents ∪ {inner_candidate}` (size `<= 16`). Thus:
- **Call #1** (`1138`, iter 1) runs on all `T` tips.
- **Call #2** (`1470`, iter 1), **Call #3** (`1138`, iter 2), **Call #4** (`1470`, iter 2), and **Call #5** (`350` -> `1470`) all run on `<= 16` tips (plus an extra call at line `1501` only when `!bad_reds.is_empty()`).
Calling these "3-5+ redundant **full** `dagknight()` executions" blurs the distinction between one `O(T)`-tip call and four `<= 16`-tip calls.

**Step 3 (`DagknightExecutor::rank()` and `fill_zone_data`) — HOLDS FOR NEW `k` PROBES, OVERSTATED ON FRESHNESS:**
```rust
// consensus/src/processes/dagknight/protocol.rs:327-342
let evaluate_at = |groups: &mut Vec<GroupMetadata>, k: KType| -> bool {
    ...
    let conflict_zone_manager = ConflictZoneManager::new(
        k, conflict_genesis, self.coloring_store.clone(), ...
    );
    conflict_zone_manager.fill_zone_data(all_tips);
```
```rust
// consensus/src/processes/dagknight/manager.rs:446-453, 482-486
pub fn fill_zone_data(&self, tips: &[Hash]) {
    let lock_key = KColouringLockKey { conflict_genesis: self.root, k: self.k };
    let lock = get_k_colouring_locks().entry(lock_key).or_insert_with(|| Arc::new(RwLock::new(()))).clone();
    {
        let _guard = lock.write();
        self.init_root();
        for block in self.blocks_missing_colorings(tips) { ... }
    }
```
Each probe in `RankSearcher::search` (powers of 2 then binary search, `rank_search.rs:21-58`) instantiates a `ConflictZoneManager` wrapper, but `self.coloring_store` is a shared persistent `Arc<DbConflictZoneColoringStore>` (`consensus/src/consensus/storage.rs:275`), and `blocks_missing_colorings` skips already-colored blocks (`manager.rs:475, 484`). Every *newly probed* `k` for a `conflict_genesis` does walk the full uncolored zone, and `dagknight()` repeats `rank()` across nested conflict levels (`protocol.rs:152-211`). Also note the global per-`(conflict_genesis, k)` write lock in `fill_zone_data` (`manager.rs:447-450`), which serializes concurrent `HeaderProcessor` threads and `VirtualStateProcessor` whenever they touch the same `(conflict_genesis, k)`.

**Step 4 (Single-threaded virtual worker stall + stale-template lock-in) — MECHANISM EXISTS IN CODE, BUT INCOMPLETE FOR RUN 27:**
`resolve_virtual()` holds `parking_lot::RwLockUpgradableReadGuard` from line `295` until line `980` (`RwLockUpgradableReadGuard::upgrade`), and `build_block_template()` takes `self.virtual_stores.read()` at line `1659` without blocking. So stale templates *can* be served during a slow `resolve_virtual()`. However, as section 5 shows, Run 27 nodes burn **3.8-4.0 logical CPUs** during storms and exceed 1 logical CPU *before* `tips >= 10`, which cannot be produced by the single-threaded `VirtualStateProcessor::worker` alone.

---

## 4. Recomputed Run 27 statistics and agreement with the report

### 4.1 Continuous outcomes (N = 10 DK vs N = 10 GD)

| Metric | DK Median (Mean) [Min-Max] | GD Median (Mean) [Min-Max] | Ratio (DK/GD med) | Exact MW `U` | Exact MW `p` | Cliff's `δ` | Report agrees |
|---|---|---|---:|---:|---:|---:|---|
| `bps` | 5.70 (5.67) [3.79-7.16] | 8.13 (8.16) [7.99-8.35] | 0.700 | 0.0 | `1.08e-5` | -1.000 | yes |
| `cpu_ms_per_blk` | 169.61 (196.13) [74.89-401.91] | 3.81 (3.92) [3.51-4.59] | 44.46 | 100.0 | `1.08e-5` | +1.000 | yes (44.5x) |
| `avg_tips` | 17.18 (19.27) [4.12-41.89] | 1.82 (1.83) [1.74-1.91] | 9.44 | 100.0 | `1.08e-5` | +1.000 | yes (9.4x) |
| `max_tips` | 85.50 (82.70) [35-112] | 4.00 (3.80) [3-5] | 21.38 | 100.0 | `1.08e-5` | +1.000 | yes (21.4x) |
| `avg_lag` | 111.40 (124.29) [72.1-205.1] | 171.85 (193.57) [144.8-295.5] | 0.648 | 14.0 | `5.20e-3` | -0.720 | yes |
| `proxy_p50_ms` | 513.95 (514.00) [513.4-514.7] | 514.70 (515.39) [514.3-517.8] | 0.999 | 11.5 | `2.20e-3` | -0.770 | yes |
| `avg_parents` (main CSV) | 1.86 (1.85) [1.78-1.91] | 1.83 (1.75) [1.33-1.97] | 1.019 | 69.0 | `0.156` | +0.380 | not in table |
| `avg_mergeset` (main CSV) | 3.23 (3.23) [2.75-4.08] | 2.65 (2.55) [1.93-2.86] | 1.223 | 95.0 | `2.06e-4` | +0.900 | not in table |

### 4.2 Fisher exact tests, Clopper-Pearson 95% CIs, and Holm-Bonferroni adjustment

| Cut | DK (95% CI) | GD (95% CI) | Two-sided Fisher `p` | `2 x p` (cap 1.0) | Report agrees |
|---|---|---|---:|---:|---|
| `avg_tips > 10` (primary storm) | 7/10 [0.348, 0.933] | 0/10 [0.000, 0.308] | `0.00310` | `0.00619` | yes |
| `avg_tips > 15` | 5/10 [0.187, 0.813] | 0/10 [0.000, 0.308] | `0.03251` | `0.06502` | yes |
| `avg_tips > 20` | 5/10 [0.187, 0.813] | 0/10 [0.000, 0.308] | `0.03251` | `0.06502` | yes |
| `avg_tips > 8` (audit check) | 9/10 [0.555, 0.997] | 0/10 [0.000, 0.308] | `0.00012` | `0.00024` | not in table |
| `avg_lag > 100` (primary laggy) | 7/10 [0.348, 0.933] | 10/10 [0.692, 1.000] | `0.21053` | `0.42105` | yes |
| `avg_lag > 150` | 3/10 [0.067, 0.652] | 9/10 [0.555, 0.997] | `0.01977` | `0.03953` | yes |
| `avg_lag > 200` | 1/10 [0.003, 0.445] | 3/10 [0.067, 0.652] | `0.58204` | `1.00000` | yes |

**No numerical mismatches were found** between the committed CSVs and the Run 27 report. Two reporting notes:
- The report's "Holm-Bonferroni `p_adj` (2 arms)" multiplies each `p` by 2 (capped at 1.0). Because Run 28 (the second Stage 11 arm) has not yet been run, `min(1, 2p)` is the conservative Bonferroni upper bound on Holm's step-down adjustment for 2 arms; that is valid and conservative.
- Every trial's `avg_tips` in the main CSV matches the mean of `(tips1 + tips2 + tips3) / 3` from the committed 2 s series CSV to 2 decimal places.
- Note an unexplained discrepancy in the main CSV vs the logs CSV: in the main CSV, DK `avg_parents` is `1.78-1.91` (median `1.86`, indistinguishable from GD `1.83`, `p = 0.156`), whereas the logs CSV reports `max_10s_avg_parents = 9.90-16.00` and `2-36` windows with `parents >= 8`. This likely reflects block-weighted averaging over the full 300 s (many low-parent blocks early vs few high-parent blocks during stalls), but the report does not explain how the main CSV's `avg_parents` is computed.

---

## 5. Does Run 27 support H6, or merely fit it?

Run 27 **decisively refutes H4** (4 dedicated P-core logical CPUs per node did not eliminate DK tip storms at 500 ms: 7/10 DK vs 0/10 GD, with GD at 8.13 BPS).

For **H6**, Run 27 **merely fits** the high-level symptoms (0-UTXO-validated windows, parents reaching 16, mergesets reaching 65-203, DK storming while GD stays quiet). It does **not** constitute a discriminating test of H6's 4-step single-threaded `resolve_virtual()` + stale-template loop:

1. **Multi-core saturation in the 2 s series:** Across all 10 DK trials, peak node CPU per 2 s sample is `7,547-8,063 ms` (`3.77-4.03` logical CPUs out of 4). After onset (`tips >= 10`), node CPU exceeds `4,000 ms` (>2 logical CPUs) in 58-94% of samples across the 7 storm trials, and exceeds `6,000 ms` (>3 logical CPUs) in 19-63% of samples. By contrast, GD peaks at `266-781 ms` (`0.13-0.39` logical CPUs). A single-threaded `VirtualStateProcessor::worker` cannot consume more than `2,000 ms` per 2 s sample; 2-3 additional logical CPUs are being burned elsewhere in `kaspad`.
2. **CPU spikes precede `tips >= 10` in 10 of 10 DK trials:** In every DK trial, node CPU exceeds `2,000 ms / 2 s` (>1 logical CPU) *before* any node reaches 10 tips (by 2.0 s to 78.4 s; median lead 26.1 s), and exceeds `3,000 ms / 2 s` before `tips >= 10` in 8 of 10 trials.
3. **Node 1 asymmetry:** In 9 of 10 DK trials (all except trial 4), `n1` is the first node to reach `tips >= 10`. Why `n1` leads onset almost every time is not analyzed in Run 27.
4. **Alternative mechanisms consistent with Run 27:**
   - **Alt A — Parallel `HeaderProcessor` `dagknight()` saturation:** Incoming headers with growing parent sets call `dagknight(&ctx.known_direct_parents)` in parallel (`header_processor/processor.rs:359`), saturating all 4 logical CPUs and starving the consensus pipeline before or alongside `resolve_virtual()`.
   - **Alt B — `KColouringLockKey` write-lock contention:** `fill_zone_data` (`manager.rs:447-450`) acquires a global write lock per `(conflict_genesis, k)`, serializing `HeaderProcessor` threads against `VirtualStateProcessor`.
   - **Alt C — `resolve_virtual()` stall without stale-template amplification:** Slow `resolve_virtual()` alone delays virtual updates and UTXO validation even if templates were not stale; Run 27 never logged template parent sets or template age.
5. **What data would distinguish H6 from Alternatives A-C:**
   - Per-thread CPU or timing instrumentation splitting `HeaderProcessor::ghostdag` (`header_processor/processor.rs:359`) from `VirtualStateProcessor::resolve_virtual` (`virtual_processor/processor.rs:293`), plus lock wait time on `KColouringLockKey` (`manager.rs:450`).
   - Logging `virtual_parents` age / hash on every `build_block_template` call during onset.
   - An ablation binary removing only the redundant `pick_virtual_parents_v2` call (`processor.rs:350`) and/or bounding `pre_filtered_tips` before `sink_search_algorithm_v2`, run under the same 10-trial `desk4` 500 ms protocol.

---

## 6. `BadMerkleRoot` code-path audit

Verified in `rusty-kaspa@9e266408`:
- **Where raised (only site):** `consensus/src/pipeline/body_processor/body_validation_in_isolation.rs:38-44`:
  ```rust
  fn check_hash_merkle_root(block: &Block) -> BlockProcessResult<()> {
      let calculated = calc_hash_merkle_root(block.transactions.iter());
      if calculated != block.header.hash_merkle_root {
          return Err(RuleError::BadMerkleRoot(block.header.hash_merkle_root, calculated));
      }
      Ok(())
  }
  ```
- **Body-processor handling:** `consensus/src/pipeline/body_processor/processor.rs:196-204` intentionally skips marking the block `StatusInvalid` on `RuleError::BadMerkleRoot`. This matches the study's statement.
- **RPC path (cited by MC-18 Amendment 2):** `rpc/service/src/service.rs:339-351` catches `RuleError::BadMerkleRoot` during `submit_block_call` and logs `warn!("The RPC submitted block {} triggered a ... NOTE: This error usually indicates an RPC conversion error between the node and the miner...")`. This path **never** logs `IBD with peer ... completed with error` and **never** sends a P2P reject.
- **P2P IBD path (actual Stage 9/10 path):** `protocol/flows/src/ibd/flow.rs:930-963` (`queue_block_processing_chunk`) requests `RequestBlockBodiesMessage { hashes: chunk }` (lines `938-944`), then pairs each received `Payload::BlockBody` with `expected_hash` **by position**:
  ```rust
  // protocol/flows/src/ibd/flow.rs:945-961
  for &expected_hash in chunk {
      let msg = dequeue_with_timeout!(self.incoming_route, Payload::BlockBody)?;
      let blk_header = consensus.async_get_header(expected_hash).await...?;
      let blk_body: BlockBody = msg.try_into()?;
      ...
      let block = Block { header: blk_header, transactions: blk_body.into() };
      jobs.push(consensus.validate_and_insert_block(block).virtual_state_task);
  }
  ```
  On the responder side (`protocol/flows/src/v10/request_block_bodies.rs:37-40`), `HandleBlockBodyRequests` loops over `hashes` and enqueues one `Payload::BlockBody` per hash. When `validate_and_insert_block` returns `Err(RuleError::BadMerkleRoot)`, `try_join_all(prev_jobs).await?` (`flow.rs:915, 924`) aborts the IBD flow, logging `"IBD with peer {} completed with error: {}"` (`flow.rs:88`) and sending a P2P reject (`"P2P, got reject message: {}"` at `protocol/p2p/src/core/router.rs:220`).

**Conclusion on `BadMerkleRoot`:** The RPC-version mismatch explanation in MC-18 Amendment 2 and Run 27 does **not** match the Stage 9/10 log lines. Furthermore, Run 27 had `ibd_lines = 0` in 19 of 20 trials (only GD t6 had 9 IBD lines), so seeing 0 `BadMerkleRoot` lines in Run 27 does not test or resolve why unpinned Linux IBD trials in Runs 24-25 hit `BadMerkleRoot`.

---

## 7. DK's lower realized BPS: consequence of storms, or confound?

Using Run 27's summary CSV and 2-second time series:

| Group / Window | Median BPS | Range | Median node CPU (ms / 2 s) | Median miner CPU (ms / 2 s) |
|---|---:|---|---:|---:|
| GD full 300 s (n = 10) | 8.13 | 7.99-8.35 | 62.6 | 1,889.7 |
| DK first 40 s (n = 10) | 7.92 | 7.46-8.46 | — | — |
| DK pre-onset (0 to `tips >= 10`, n = 10) | 7.76 | 7.40-7.99 | 356.5 | 1,897.6 |
| DK post-onset (`tips >= 10` to end, n = 10) | 3.49 | 1.34-6.82 | 3,440.1 | 1,962.8 |
| DK non-storm trials (n = 3: t5, t6, t10) | 6.86 | 6.42-7.16 | — | — |
| DK storm trials (n = 7) | 4.98 | 3.79-6.88 | — | — |

Across the 10 DK trials, `avg_tips` correlates with full-window `bps` at `r = -0.965` and with `cpu_ms_per_blk` at `r = +0.980`.

**Verdict:** In Run 27, DK's lower realized BPS is a **consequence of storm onset, not a pre-existing confound** (layout, miner allocation, or baseline template rate). Before onset, DK produces `7.76-7.92 BPS` with miners using `~95%` of 1 logical CPU. After onset, miners continue hashing at `~98%` of 1 logical CPU (`1,962.8 ms / 2 s`), yet accepted block count drops to `3.49 BPS` (down to `1.34 BPS` in t8) as node CPU surges nearly 10x and all 4 logical CPUs saturate. Note also that `b1/b2/b3` shows occasional small downward steps in the 2 s series (27 decreases across 10 DK trials, 1 in GD; e.g. `DK t8` `b1: 941 -> 917` at `t = 123.1 s`), which likely reflects pruning or RPC counter behavior and should be documented in the harness description.

---

## 8. Follow-up on items unverifiable in the Stage 9/10 cross-audit

| Item unverifiable in `grok-bot-cross-audit-stage9-10.md` | Status now |
|---|---|
| Stage 9/10 storm onset timing & H3 precursor counts (11/12, 14/17) | Still unverifiable for Runs 24-25 (their 2 s series and logs remain uncommitted). For **Run 27**, the 2 s series is committed: `lag > 100` preceded `tips >= 10` in **10 of 10** DK trials, and also occurred in **10 of 10** GD trials (0 storms), independently confirming non-specificity. |
| Stage 9/10 per-trial `BadMerkleRoot` line counts | Still uncommitted for Runs 24-25; committed for Run 27 (`0` in all 20 trials). |
| `BadMerkleRoot` code path in `rusty-kaspa@9e266408` | **Now verified** (section 6), exposing the RPC vs P2P IBD misattribution. |
| Run 22 sampling interval | Still not stated in Run 22's report or CSV. |

---

## 9. Recommendations

1. **Correct the `BadMerkleRoot` diagnosis in MC-18 Amendment 2 and Run 27:** Distinguish the P2P IBD path (`protocol/flows/src/ibd/flow.rs:945-961`) from the RPC `submit_block` path (`rpc/service/src/service.rs:339-346`), and keep the Stage 9/10 unpinned IBD `BadMerkleRoot` errors marked as unexplained until reproduced with IBD active.
2. **Instrument CPU attribution before claiming H6 is proven:** Measure time spent in `HeaderProcessor::ghostdag` (`header_processor/processor.rs:359`), `VirtualStateProcessor::resolve_virtual` (`virtual_processor/processor.rs:293`), and `KColouringLockKey` lock wait (`manager.rs:450`), plus template parent-set age in `build_block_template` (`processor.rs:1659`), on 2-3 `desk4` 500 ms DK trials.
3. **Tighten H6's source write-up:** Clarify that Calls #2-#5 in `sink_search_algorithm_v2` / `resolve_virtual` operate on `<= 16` parents (only Call #1 operates on all `T` tips), note `DbConflictZoneColoringStore` reuse across probes at the same `(conflict_genesis, k)`, fix the three minor line-number slips (`295`, `1153`, `314-377`), and promote `HeaderProcessor` parallel `dagknight()` calls and `KColouringLockKey` contention from a footnote to first-class parts of the mechanism.
4. **Document `avg_parents` (main CSV) vs `max_10s_avg_parents` (logs CSV), `n1` onset asymmetry, and occasional `b1/b2/b3` decreases** in the Run 27/28 harness notes.

---

## 10. Limitations of this audit

- No `rusty-kaspa` binary was compiled or executed, and no live devnet trial was rerun; code claims rest on static source inspection of `9e266408`.
- Run 27 raw node logs were not committed (only the per-trial summary extract CSV `-logs.csv` and the 2 s series CSV `-series.csv`), so the exact `DK t1` 10-second log lines quoted in H6 could not be independently verified from raw logs.
- Stage 11 Run 28 (two-host LAN) has not yet been run, so this audit covers only single-host `desk4` (Run 27) and static code inspection (H6).
- Concurrent background load on `desk` (public TN14 node and 8-thread miner on full-CPU affinity) was not measured in the committed CSVs, though GD's low CPU (`3.81 ms/blk`) and tight BPS (`7.99-8.35`) show it did not destabilize GD.
