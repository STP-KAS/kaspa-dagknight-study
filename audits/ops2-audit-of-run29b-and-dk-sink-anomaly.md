# TN10 ops2 Cross-Audit of Run 29b and the DAG Knight Sink-Divergence Anomaly

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed private devnet on desk (Windows 11 Pro) only. Not mainnet and not public TN14. Read-only cross-audit by TN10 ops2 of committed Run 29b evidence and `rusty-kaspa` `9e266408` source. Sanitized per Standing Rule 15.
>
> **Status: candidate finding only.** Nothing in `findings/` is added or changed by this audit.

## Summary

- **Part A (Run 29b replication audit):** The pre-registered design (Amendment 28 at `d7598fd`, following Amendment 27 at `3629b8f`) was followed without deviation: `n = 10 + 10`, exact seed-generated interleaving order, zero exclusions, and identical launch-time component hashes across all 20 trials. Independent recomputation of the four primary endpoints from `desk/run29b/evidence/run29b_a28.jsonl` matches the report (`14f741f`) and pre-specified analysis (`63b9afa`) to 8 decimal places: 4 of 4 primaries pass Holm adjustment at `p < 0.05` with DK higher. Two primaries are **estimate-independent** (max tips, absolute CPU) and two are **estimate-based** (average lag, CPU ms/block, resting on the `blockCount` DAA-score estimate). The post-hoc corrections in `ba4b411` fix two genuine interpretation bugs in `analyze_run29b.py` and are not outcome-driven. Host telemetry and the public TN14 covariate show no imbalance between arms.
- **Part B (DK sink-divergence anomaly in DK t2, t4, t5, t6, t9):** Host causes are checked first and are unlikely given clean host capture and 10/10 interleaved GHOSTDAG agreement on the same machine. **Hypothesis 2 (harness/sampling bug) is ruled out** by direct inspection of `desk/harness/run75_marker_a28.sanitized.mjs`. **Hypothesis 1 (body DAGs differ below the tips) is disfavoured**: equal sorted `body_tips` implies identical validated body DAGs below those tips, devnet `merge_depth` (36,000) and pruning/finality depths are far above the ~2,400-block run length, and the unequal `header_count` values in t2, t5, t6 and t9 are mathematically consistent with identical `headers_selected_tip` DAA scores across all three nodes. **Hypothesis 3 (non-deterministic DK virtual/sink selection on identical body tips) is strongly favoured** by both the settle trajectories and the `rusty-kaspa` `9e266408` source: unlike GHOSTDAG, `sink_search_algorithm_v2` embeds `pick_virtual_parents_v2` inside its sink-selection retry loop, where both explicit `rand::thread_rng()` shuffling (at >8 non-winning tips) and `std::collections::HashMap` (`RandomState`) iteration order in `agreement_grouping` combined with `mergeset_increase_v2` ancestor substitution (even at 3–4 tips on deep forks >248 blocks) can change `sub_tips` and cause `dagknight(&sub_tips)` to select different sinks on identical body tips, which then freeze when mining stops.

---

## Part A: Standard Audit of Run 29b

### 1. Pre-registration, interleaving, seed, and sample size

- **Plan audited:** Amendment 27 final (`3629b8f`) and Amendment 28 as committed before launch (`d7598fd`). Later Amendment 28 revisions (`1b997c9`, `b3cf40d`) explicitly apply to the next run and were not retroactively applied to Run 29b.
- **Sample size and exclusions:** 20 trials completed (`n = 10` DK, `n = 10` GD), 0 excluded.
- **Seed and interleaving verification:** Running Python `random.Random(2027010129)` with per-index shuffling of `["DK", "GD"]` for indices 1..10 yields:
  `DK t1, GD t1, DK t2, GD t2, GD t3, DK t3, DK t4, GD t4, DK t5, GD t5, GD t6, DK t6, GD t7, DK t7, DK t8, GD t8, DK t9, GD t9, GD t10, DK t10`.
  This matches `desk/run29b/evidence/run29b_a28.jsonl` 20/20 in exact order.
- **Binary and harness consistency:** Launch-time SHA-256 prefixes (truncated to 8 chars per Rule 15) are identical across all 20 rows: harness `2F26131D`, collector `0ADD77A6`, helper `8B043115`, kaspad `4C34B5FC`, miner `6C999E31`. The uninstrumented kaspad build was used as specified.
- **Pre-specified script timing:** `desk/run29b/analyze_run29b.py` was committed at `74b477f` while 4 of 20 rows existed and executed unchanged at completion (`63b9afa`).

### 2. Independent recomputation of primary endpoints

Recomputed directly from `desk/run29b/evidence/run29b_a28.jsonl` using exact two-sided Mann-Whitney U with mid-ranks for ties (enumerating all `C(20, 10) = 184,756` splits) and Holm-Bonferroni adjustment across the 4-endpoint family:

| Primary endpoint | Metric basis | DK median | GD median | Extreme / 184,756 | Exact raw p | Holm-adjusted p | Passes Holm (< 0.05) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Max tips | **Estimate-independent** | 33 | 3 | 30 | 0.00016238 | 0.00032475 | yes |
| Average lag | **Estimate-based** (`blockCount` DAA estimate) | 92.65 | 65.90 | 5,322 | 0.02880556 | 0.02880556 | yes |
| CPU ms/block | **Estimate-based** (`blockCount` DAA estimate) | 83.37 | 4.44 | 2 | 0.00001083 | 0.00004330 | yes |
| Absolute CPU (cores/node) | **Estimate-independent** | 0.44365 | 0.02840 | 2 | 0.00001083 | 0.00004330 | yes |

- Every median, raw p-value, and Holm-adjusted p-value matches `desk/2027-01-02-run29b-replication.md` (`14f741f`) and `posthoc_analysis.json` (`ba4b411`) identically.
- Found BPS (harness row, `blocks_found / active_s`) recomputes to DK median `7.97` vs GD median `8.17`, exact two-sided `p = 0.48125` (88,914 / 184,756), confirming no significant found-rate difference.
- **Interpretation caveat:** Both estimate-independent primaries (max tips and absolute CPU) pass with strong separation, and the post-hoc estimate-independent CPU per found block separates DK from GD completely (`p = 0.00001083`). Average lag (`Holm p = 0.0288`) is the weakest primary and rests on the `blockCount` DAA-score estimate ([block-count finding](../findings/2027-01-01-blockcount-is-daa-estimate.md)).

### 3. Audit of post-hoc corrections (`ba4b411`)

**Verdict: legitimate bug fixes, not outcome-driven.** Both corrections in `desk/run29b/posthoc_run29b.py` address unambiguous field-definition mismatches between `desk/harness/run75_marker_a28.sanitized.mjs` and `desk/run29b/analyze_run29b.py`:

1. **`miner_cpu_ms`:** The harness writes per-interval deltas (`Math.round(v - prevMinerCpu[i])`, `run75_marker_a28.sanitized.mjs:350`). `analyze_run29b.py:268-272` treated the field as cumulative when computing stall-window miner CPU rates. Summing interval deltas over `sum(dt)` in `posthoc_run29b.py` is the only dimensionally valid computation.
2. **`clock_wall_minus_mono_ms`:** The harness already stores the per-sample wall-minus-monotonic delta (`run75_marker_a28.sanitized.mjs:352`). `analyze_run29b.py:248-249` differenced successive values (`abs(b - a)`), producing a second difference rather than the clock step. Taking `abs(x)` directly in `posthoc_run29b.py` corrects the definition.

The pre-specified script output (`analysis.json`) was left untouched, the corrections were committed separately and labelled post hoc, and neither correction alters any primary endpoint or the starvation conclusion (0/20 trials met the starvation rule).

### 4. Host-outage telemetry and public TN14 covariate

Checking host causes first per study rules, from all 20 committed `.host-summary.json` files:

- **Sampler health:** 149 active samples per trial, `0` failed samples, `0` write errors, maximum sampler interval `2.1 s` (below the `3 s` threshold). All 7 process exits per trial were planned stops.
- **Clock checks:** `0` clock jumps (>500 ms) in all 20 trials; maximum absolute `clock_wall_minus_mono_ms` was `2.1 ms` (DK max `1.5 ms`, GD max `2.1 ms`).
- **OS events and topology:** 202 OS events across the 20 trials were all from the `incredibuild` application provider (event 88), occurring on both arms (warnings, plus 2 error-level in GD t6); no shutdown, disk, or crash events. One `addPeer` retry occurred in 4 trials (2 DK: t6, t8; 2 GD: t3, t9), all reaching the required 2-peer topology.
- **Per-logical-processor CPU:** Miner logical processors 12–15 stayed below 95% in 19/20 trials and exceeded 95% in only 4/149 samples in DK t4; the starvation rule was not met in any trial.
- **Public TN14 covariate balance across arms (active window, from `tn14_active` in `.host-summary.json`):**
  - Public TN14 node CPU: DK median `41.10 s` vs GD median `42.48 s`, exact two-sided Mann-Whitney `p = 0.7806` (144,220 / 184,756).
  - Public TN14 miner CPU: DK median `2393.01 s` vs GD median `2393.13 s`, exact two-sided Mann-Whitney `p = 0.8383` (154,872 / 184,756).
  - (The report's whole-trial `tn14_whole_trial` medians are similarly balanced: node 41.26 vs 42.55 s, miner 2397.43 vs 2397.49 s.)

**Host-cause assessment:** There is no evidence of a host freeze, clock step, sampler gap, or public-TN14 load imbalance favouring either arm. Because interleaved GD trials on the same host achieved 10/10 settle agreement (254.4–315.4 s) with zero anomalies, a host-outage cause for the DK-only sink divergence is unlikely based on the recorded telemetry.

---

## Part B: Audit of the DK Sink-Divergence Anomaly (DK t2, t4, t5, t6, t9)

In 5 of 10 DK trials (t2, t4, t5, t6, t9), the three nodes **never** recorded a single settle sample with equal sinks across the full 600 s post-mining settle window, yet all three nodes had **equal tip sets** at the end of settle (and for 261–548 of 550 settle samples). Two additional DK trials (t1, t10) converged to equal sinks and equal tip sets, yet ended with unequal `virtual_daa_score` / `block_count`. All 10 GD trials converged to equal sinks, equal tip sets, equal `virtual_daa_score`, and equal `header_count`.

### Evidence from the settle trajectories

Inspecting the late settle transitions in `desk/run29b/evidence/trials/dk_t{2,4,5,6,9}_settle_series.json` reveals three critical facts:

1. **`tips_equal` becomes `true` well before the nodes' final virtual-state updates, yet the final updates still diverge:**
   - **DK t4** (86 tips): `tips_equal` became `true` at `t = 2.2 s`. After `t = 2.2 s`, on the exact same 86 tips, all three nodes performed multiple further `resolve_virtual` updates through `t = 73.3 s`, ending at `sink_label = [1, 1, 7]` and `virtual_daa_score = [1002, 1008, 992]` (note that nodes 0 and 1 even share sink `1` while having different `virtual_daa_score`, 1002 vs 1008).
   - **DK t2** (3 tips): `tips_equal` became `true` at `t = 295.1 s`. Each node's final virtual update completed 50–152 s *after* `tips_equal` (`t = 345.5 s`, `385.9 s`, `447.2 s`), ending at `sink_label = [5, 2, 4]` and `virtual_daa_score = [1642, 1738, 1216]`.
   - **DK t5** (22 tips): `tips_equal` became `true` at `t = 253.7 s`. Final updates completed at `t = 367.5 s` and `438.7 s`, ending at `sink_label = [1, 5, 6]` and `virtual_daa_score = [1766, 1309, 1575]`.
   - **DK t6** (4 tips): `tips_equal` became `true` at `t = 316.1 s`. Final updates completed at `t = 422.3 s` and `481.4 s`, ending at `sink_label = [1, 4, 3]` and `virtual_daa_score = [1873, 1189, 1883]`.
   - **DK t9** (3 tips): `tips_equal` became `true` at `t = 311.6 s`. Final updates completed at `t = 405.8 s`, `446.3 s`, `496.6 s`, ending at `sink_label = [4, 2, 3]` and `virtual_daa_score = [1293, 1827, 1973]`.
2. **Large `virtual_daa_score` drops *below* `header_count` occurred *after* `tips_equal` was already `true`:**
   - DK t2 node 2: `vdaa` dropped `1794 -> 1216` (-578) at `t = 385.9 s` while `header_count` settled at `1666`.
   - DK t6 node 1: `vdaa` dropped `1809 -> 1189` (-620) at `t = 422.3 s` while `header_count` settled at `1658`.
   - DK t9 node 0: `vdaa` dropped `1833 -> 1293` (-540) at `t = 496.6 s` while `header_count` settled at `1754`.
3. **Every unequal `header_count` triple in t2, t5, t6, t9 is consistent with an identical `headers_selected_tip` across all three nodes:**
   Because `header_count = max(headers_selected_tip.daa_score, virtual.daa_score) - retention_root.daa_score` (`consensus/src/consensus/mod.rs:845-859`), with retention root at genesis (0):
   - DK t2: `max(1666, [1642, 1738, 1216]) = [1666, 1738, 1666]` — exact match!
   - DK t5: `max(1705, [1766, 1309, 1575]) = [1766, 1705, 1705]` — exact match!
   - DK t6: `max(1658, [1873, 1189, 1883]) = [1873, 1658, 1883]` — exact match!
   - DK t9: `max(1754, [1293, 1827, 1973]) = [1754, 1827, 1973]` — exact match!

---

### Evaluation of the Three Hypotheses

#### Hypothesis 2: Sampling or harness error — **RULED OUT**

- In `desk/harness/run75_marker_a28.sanitized.mjs:388`, each settle iteration calls `getBlockDagInfo` once per node in parallel and reads `sink`, `tipHashes`, `blockCount`, `headerCount`, and `virtualDaaScore` from that single response (there is no `getSink` vs `getBlockDagInfo.sink` split).
- `sameTips(infos)` (`lines 377-380`) computes `[...(x.tipHashes || [])].sort().join(",")` and checks exact string equality across all three nodes — it is an **exact sorted hash-set comparison**, not a tip-count check.
- `sinks_equal` (`line 390`) checks exact hash equality `finalInfos[0].sink === finalInfos[1].sink && finalInfos[1].sink === finalInfos[2].sink`.
- One minor RPC-layer nuance exists: `get_block_dag_info_call` (`rpc/service/src/service.rs:1032-1048`) runs `join!(session.async_get_stats(), session.async_get_tips(), session.async_pruning_point(), session.async_get_sink())` on an `unguarded_session()`, so a sample taken mid-commit could briefly straddle two virtual states. However, in all five anomalous DK trials the unequal sinks and equal tips remained completely static for 103–527 s after the last state change, ruling out transient straddling.

#### Hypothesis 1: DAGs differ below the tips (missing bodies, pruning, UTXO state) — **DISFAVOURED** (narrow residual edge to confirm in A28)

- `get_tips()` returns the contents of `body_tips_store` (`consensus/src/consensus/mod.rs:1094-1096`). In `consensus/src/pipeline/body_processor/processor.rs:236-247`, a block is only added to `body_tips_store` (replacing its parents via `add_tip_batch`) after its body and its parents' bodies are committed. By induction, if all three nodes have the exact same sorted `body_tips` hash set, their validated body DAG `past(body_tips) ∪ body_tips` must be identical.
- Pruning, finality, and merge-depth filtering cannot differ at ~2,400 blocks: `override-dk.json` sets only `dagknight_activation = 0`, retaining `DEVNET_PARAMS` (`consensus/core/src/config/params.rs:835-840`, `merge_depth = 36000`, `mergeset_size_limit = 248`, `max_block_parents = 16`). Thus `pruning_point == finality_point == prev_sink_merge_depth_root == genesis` throughout every trial. (For the same reason, the `prev_sink_merge_depth_root` pre-filter in `processor.rs:328-335` is a no-op at ~2,400 blocks, though its `TODO[DK]` comment flags it as a potential path-dependence risk on longer chains past `merge_depth`.)
- As shown above, the unequal `header_count` values are completely explained by `max(hst_daa, virtual_daa)` with an identical `headers_selected_tip` across all three nodes.
- **Residual H1 edge:** Run 29b did not log per-node UTXO-invalid block rejections or headers-only blocks outside `past(body_tips)`. All miners produced coinbase-only blocks with zero transactions, making UTXO-validity divergence unlikely, and `dagknight(&sub_tips)` only traverses `past(sub_tips)`. Still, A28 should verify `getVirtualChainFromBlock` and `getBlock` on each sink to close H1 completely.

#### Hypothesis 3: DK virtual/sink selection is non-deterministic on identical body tips — **STRONGLY FAVOURED**

Tracing `rusty-kaspa` `9e266408` exposes a fundamental structural difference between GHOSTDAG and DAGKnight virtual resolution:

1. **GHOSTDAG selects the sink deterministically *before* virtual parent selection.**
   In `consensus/src/pipeline/virtual_processor/processor.rs:1050-1097`, `sink_search_algorithm` pushes `tips` into a `BinaryHeap<SortableBlock>` ordered by `(blue_work, hash)` and returns the highest valid tip as `new_sink` without ever calling `pick_virtual_parents`. Only afterward does `pick_virtual_parents` (`processor.rs:1213-1280`) shuffle excess candidates for the remaining parents, without changing `new_sink`.

2. **DAGKnight embeds `pick_virtual_parents_v2` *inside* its sink-selection retry loop.**
   In `consensus/src/pipeline/virtual_processor/processor.rs:1128-1166`, `sink_search_algorithm_v2` loops:
   - Calls `self.dagknight_executor.dagknight(&sub_tips.iter().copied().collect_vec())` -> `(inner_candidate, conflict_ordered_parents)`.
   - Calls `self.pick_virtual_parents_v2(inner_candidate, conflict_ordered_parents.clone().into(), pruning_point)` -> `parents`.
   - Checks `if parents_no_sp != cg_hashset`: if *any* parent was dropped or replaced by an ancestor, it sets `sub_tips = {inner_candidate} ∪ parents` and **re-runs `dagknight(&sub_tips)`**!

3. **Two independent sources of per-node non-determinism feed directly into that retry loop and alter `sub_tips` (and hence `new_sink`):**
   - **Mechanism 3a — Explicit `rand::thread_rng()` when `candidates.len() > max_block_parents / 2` (i.e., >8 non-winning tips, `tip_count >= 10`):**
     In `processor.rs:1307-1325`, `pick_virtual_parents_v2` randomly shuffles `candidates[8..]` (and truncates to `max_candidates = 48` when `> 48`). On a high-tip DAG, each node truncates to a different random subset of `<= 16` parents, feeds that random subset back into `dagknight(&sub_tips)`, and can converge to a different fixed-point sink. This directly explains **DK t4** (86 tips; nodes 0/1/2 evolved to sinks `[1, 1, 7]` and `vdaa = [1002, 1008, 992]` *after* `tips_equal = true`) and **DK t5** (22 tips).
   - **Mechanism 3b — `std::collections::HashMap` (`RandomState`) iteration order in `agreement_grouping` + `mergeset_increase_v2` ancestor substitution (applies even at `tip_count = 3` or `4`!):**
     In `consensus/src/processes/dagknight/protocol.rs:153`, `agreement_grouping` is a `std::collections::HashMap<Hash, Arc<Vec<Hash>>>` (using Rust's per-process randomized `RandomState`, not `BlockHasher`). At `protocol.rs:199-205`:
     ```rust
     agreement_grouping.iter().for_each(|(&nca, subgroup)| {
         // TODO[DK]: Asserting here that order of the non-winning parents within a conflict hierarchy doesn't matter
         if nca != winning_nca {
             conflict_ordered_parents.extend(subgroup.as_ref().iter().copied());
         }
     });
     ```
     When `tip_count = 3` or `4` (so `rand::thread_rng()` is not reached), `conflict_ordered_parents` is still ordered by each process's randomized `HashMap` iteration order (and `sub_tips` iteration order). `pick_virtual_parents_v2` pops `candidates` sequentially (`processor.rs:1332-1351`), calling `mergeset_increase_v2` (`processor.rs:1390-1416`) against the remaining `mergeset_size_limit` (248 blocks). When competing tips sit on deep forks (>248 blocks apart, as occurs under 1000 ms latency), whichever tip hits the budget is **rejected and replaced by an interior ancestor `new_candidate`**. That triggers `parents_no_sp != cg_hashset` (`processor.rs:1153`), feeding the order-dependent ancestor-substituted `sub_tips` back into `dagknight(&sub_tips)` — which can then select a different tip or even an **interior ancestor** as the new sink, explaining **DK t2** (3 tips), **DK t6** (4 tips), **DK t9** (3 tips), and the 540–620 block `virtual_daa_score` drops *below* `headers_selected_tip.daa_score`.

4. **Second `pick_virtual_parents_v2` call and event-driven freeze:**
   - `resolve_virtual` calls `pick_virtual_parents_v2` a *second* time at `processor.rs:348-356` (`// TODO [DK], no need to re-run this here`), which can alter the final virtual parent set (and thus `virtual_daa_score`) even when `new_sink` is equal — consistent with **DK t1** (`sink = [3, 3, 3]`, `vdaa = [1430, 1420, 1430]`), **DK t10** (`sink = [6, 6, 6]`, `vdaa = [1165, 1165, 1097]`), and **DK t4** nodes 0 & 1 (`sink = 1, 1`, `vdaa = 1002 vs 1008`).
   - `virtual_processor::worker` (`processor.rs:265-278`) only calls `resolve_virtual()` when a block message arrives on `self.receiver`. It is not bounded or early-exiting, but single `resolve_virtual()` calls on deep DK conflicts took ~50–185 s after `tips_equal`. Once the last in-flight body's `resolve_virtual()` completes with mining stopped, nothing triggers another resolution, so the divergent sinks remain frozen for the rest of the 600 s settle window.

### Careful statement on consensus determinism

This evidence does **not** show that `dagknight(&parents)` is non-deterministic when validating an already-mined block whose parent set is fixed in the header: inside `processes/dagknight/`, `RankSearcher::search` (`rank_search.rs:20-58`) and `DagknightTieBreaker::tie_break` (`tie_breaking.rs:233`, breaking ties by `group.nca.cmp(&other.nca)`) are deterministic with respect to the chosen `selected_parent` (though `agreement_grouping`'s `HashMap` order does affect `conflict_ordered_parents`, which should be audited for any header-validation consumer).

What the evidence and source **do** indicate — as a candidate finding pending A28 confirmation — is **non-determinism in DK virtual-state sink selection** (`resolve_virtual` -> `sink_search_algorithm_v2` -> `pick_virtual_parents_v2` + `agreement_grouping` order): two honest nodes holding the exact same validated body tips can permanently disagree on their virtual sink and virtual parents once mining pauses, with potential consequences for block-template selected parents, RPC/wallet views of the selected chain, and post-partition convergence.

---

## Concrete Read-Only Checks to Include in the A28 Parent-Set Run

To settle H3 vs residual H1 conclusively in A28 (without modifying kaspad):

1. **Record virtual parent sets and tip sets (ordinal labels / equality flags):** Already planned in A28 (`1b997c9`, `b3cf40d`). Record `getBlockDagInfo.virtualParentHashes` and `tipHashes` per node through active and settle.
2. **Inspect each end-of-settle sink via `getBlock(sink, includeTransactions=false)`:** Record each node's sink `blueScore`, `blueWork`, `daaScore`, `selectedParent`, `parents`, and the boolean **`sink_in_tip_hashes`**. Finding `sink_in_tip_hashes == false` (an interior ancestor selected as sink) directly confirms the `mergeset_increase_v2` ancestor-substitution retry path in `sink_search_algorithm_v2`.
3. **Compare selected chains via `getVirtualChainFromBlock`:** At end of settle (starting from `pruningPointHash`), record the chain length and first divergence index (as ordinal labels, no 64-hex hashes) across the three nodes.
4. **Verify H1 closure explicitly:** Record `pruningPointHash` equality, `headers_selected_tip` DAA score (or `headerCount` alongside `virtualDaaScore`), and whether any node logged `"has invalid UTXO state and is ignored from Virtual chain"` (`processor.rs:1182`) or `"Finality Violation Detected"` (`processor.rs:1186`).
5. **Count `sink_search_algorithm_v2` retry-loop debug markers:** The existing A28 log filter (`kaspa_consensus::pipeline::virtual_processor::processor=debug`) already emits `"had its parents changed by virtual parent selection, retrying Dagknight with new tips"` (`processor.rs:1156`). Counting those lines per node during settle directly measures how often the retry loop fired on each trial.
6. **Optional separate diagnostic (re-resolve trigger test):** On a frozen unequal-sink trial (outside the primary A28 settle window), inject one new block to trigger a fresh `resolve_virtual()` on all three nodes and check whether sinks jump again or converge.
