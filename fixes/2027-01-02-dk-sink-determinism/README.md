# Proposed Fix: Deterministic DAG Knight Sink Search (`9e266408`)

> Experimental. [Disclaimer](../../DISCLAIMER.md). Offline local `TestConsensus` verification against unmerged `rusty-kaspa` PR #1200 (`9e266408ab010890f31fb47a17571628010686e4`). Not mainnet, not public TN10/TN14, not an upstream PR, and not a security advisory. Sanitized per Standing Rule 15.

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Target commit:** `9e266408ab010890f31fb47a17571628010686e4` ("DAGKnight reroute logic (#1200)")
- **Scope:** Unmerged DAG Knight draft code where `dagknight_activation` defaults to `ForkActivation::never()` on all networks. No live network is exposed. GHOSTDAG behaviour is unchanged.
- **Related finding:** [`findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md`](../../findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md)
- **Patch file:** [`0001-dk-deterministic-sink-search.patch`](0001-dk-deterministic-sink-search.patch)

---

## 1. Problem

In `9e266408`, DAG Knight virtual sink selection (`sink_search_algorithm_v2`) is not a pure function of the DAG when the tip antichain exceeds `max_block_parents` (16 under `DEVNET_PARAMS` / 10 bps). Two independent sources of nondeterminism feed into the sink-search retry loop:

1. **Randomized parent truncation inside sink search (`consensus/src/pipeline/virtual_processor/processor.rs`):** `sink_search_algorithm_v2` calls `pick_virtual_parents_v2`, which uses `rand::thread_rng()` to shuffle candidates beyond `max_block_parents / 2` and truncate at `max_candidates`. When the returned parent set differs from `conflict_ordered_parents`, the loop passes `{inner_candidate} ∪ parents` back into `dagknight(&sub_tips)`, allowing RNG state to change the selected sink.
2. **Unordered `HashMap` iteration in conflict grouping (`consensus/src/processes/dagknight/protocol.rs`):** `DagknightExecutor::dagknight` groups agreeing parents in a `std::collections::HashMap<Hash, Arc<Vec<Hash>>>` (per-process randomized `RandomState`) and iterates it to build `conflict_ordered_parents`. That iteration order determines which candidates land in the deterministic prefix and survive greedy mergeset selection.

---

## 2. Proposed Fix Approach

The patch (`0001-dk-deterministic-sink-search.patch`) fixes both sources without changing GHOSTDAG:

1. **`consensus/src/pipeline/virtual_processor/processor.rs`**
   - Split `pick_virtual_parents_v2` into a shared private helper `pick_virtual_parents_v2_impl(..., randomize: bool)` with two entry points:
     - `pick_virtual_parents_for_sink_search_v2` (`randomize = false`): truncates `candidates` deterministically at `max_candidates` in canonical conflict-ordered sequence without calling `rand::thread_rng()`.
     - `pick_virtual_parents_v2` (`randomize = true`): preserves the existing signature and post-sink randomized shuffling for callers after the sink is already fixed.
   - Update `sink_search_algorithm_v2` to call `pick_virtual_parents_for_sink_search_v2` inside its retry loop, and return the fixed-point non-sink parents in deterministic `parents` order rather than iterating `BlockHashSet`.
   - GHOSTDAG (`sink_search_algorithm` and `pick_virtual_parents`) is untouched.

2. **`consensus/src/processes/dagknight/protocol.rs`**
   - Sort and deduplicate `parents` at the entry of `DagknightExecutor::dagknight` so both `common_chain_ancestor` and subgroup construction are independent of caller slice order.
   - Replace `agreement_grouping: HashMap<Hash, Arc<Vec<Hash>>>` with `BTreeMap<Hash, Arc<Vec<Hash>>>` (and update `rank`'s parameter type and its unit-test helper to `BTreeMap`). Because `curr_subgroup` is sorted and `BTreeMap` iterates by ascending `Hash`, `conflict_ordered_parents` is fully deterministic across instances and runs.

---

## 3. Verification Results

Verified offline in a private local clone of `rusty-kaspa` at `9e266408` using `TestConsensus` on the fixed 74-block, 49-tip UTXO-valid DAG (`DEVNET_PARAMS`, `max_block_parents = 16`, `max_virtual_parent_candidates = 48`, `mergeset_size_limit = 248`, `skip_proof_of_work`).

### Before vs After (DK) and GHOSTDAG Control

| Regime | Baseline DK (`9e266408`) Sinks / VP sets / DAA / Flips | Patched DK Sinks / VP sets / DAA / Flips | Patched GD Control Sinks / VP sets / DAA / Flips |
| --- | --- | --- | --- |
| Multi-instance, same order (`n = 50`) | 19 / 50 / 2 / — | **1 / 1 / 1** / — (`W: 50`, DAA `17`) | 1 / 50 / 1 / — (`X: 50`, DAA `41`) |
| Multi-instance, permuted order (`n = 50`) | 19 / 50 / 2 / — | **1 / 1 / 1** / — (`W: 50`, DAA `17`) | 1 / 50 / 1 / — (`X: 50`, DAA `41`) |
| Multi-instance, combined (`n = 100`) | **24** / 100 / **2** / — | **1 / 1 / 1** / — (`W: 100`, DAA `17`) | 1 / 100 / 1 / — (`X: 100`, DAA `41`) |
| Single-instance repeated `resolve_virtual` (`n = 200`, 0 new blocks) | **31** / 200 / **2** / **177 flips** | **1 / 1 / 1 / 0 flips** (`W: 200`, DAA `17`) | 1 / 200 / 1 / 0 flips (`X: 200`, DAA `41`) |

### Additional Checks
- **Existing DAG Knight unit tests:** `cargo test -p kaspa-consensus --lib processes::dagknight` — **88 passed, 0 failed**.
- **Patch cleanliness:** `git apply --check 0001-dk-deterministic-sink-search.patch` against clean `9e266408` — **applies cleanly**.
- **Private test harness:** kept in the local offline clone (not pushed upstream).

---

## 4. Self-Audit & Remaining Risks

1. **Template virtual-parent diversity trade-off:** Because `sink_search_algorithm_v2` returns only the fixed-point parent set (`<= max_block_parents - 1 = 15` parents) to `resolve_virtual`, the post-sink `pick_virtual_parents_v2` call receives a pool that already fits inside the parent and mergeset limits. As a result, patched DK produces `distinct_vp_sets = 1` (only the order of tail elements can vary, not the set of parents), whereas GHOSTDAG produces `distinct_vp_sets = 100` / `200`. If upstream wants post-sink template diversity across non-sink parents, that requires passing a wider candidate pool to the post-sink pick while keeping `selected_parent` pinned to `new_sink` (currently `remove_bounded_merge_breaking_parents_v2` re-runs `dagknight(&virtual_parents)`, which would trip `assert_eq!(virtual_coloring_ghostdag_data.selected_parent, new_sink)` if a different random parent subset changed DK's selected parent).
2. **Deterministic prefix vs shuffled DAA score on synthetic trees:** On the 74-block synthetic tree, deterministic truncation fills all 15 non-sink slots with sibling tips from the winning branch `W` (the closest conflict level in `conflict_ordered_parents`), yielding virtual DAA score `17` instead of `41` (where a shuffle pulled in `X`/`Y` tips). That reflects the existing conflict-hierarchy ordering in `protocol.rs`, not a bug in the fix, but upstream may want to evaluate whether cross-branch merging priority under high tip counts is desirable.
3. **Tip antichain `<= 16` (`max_block_parents`):** When the tip set is `<= max_block_parents` and fits within `mergeset_size_limit`, truncation does not fire, so `thread_rng` did not drop tips. However, `mergeset_size_limit` rejection can still occur at `<= 16` tips when tips have large disjoint pasts; replacing `HashMap` with `BTreeMap` and sorting `curr_subgroup` in `protocol.rs` makes that case deterministic as well.
4. **Other `HashMap` / `BlockHashSet` sites audited:**
   - `protocol.rs`: all remaining `std::collections::HashMap` uses are inside `#[cfg(test)] mod tests`.
   - `tie_breaking.rs`: `HashMap` uses are test-only (`MemoryConflictZoneColoringStore` setup in tests).
   - `umc_cascade.rs`: `blk_mapping_to_chains: HashMap<Hash, usize>` is used for key lookups rather than order-sensitive output iteration.
   - `umc_baseline.rs`: gated behind `#[cfg(feature = "baseline-debugging")]`.
   - `sub_tips` in `sink_search_algorithm_v2` is a `BlockHashSet`, whose iteration order is now neutralized by sorting and deduplicating `parents` at the entry of `DagknightExecutor::dagknight`.
5. **Untouched path-dependent filter:** `resolve_virtual`'s `prev_sink` merge-depth pre-filter (`processor.rs:326-344`, marked `TODO[DK]` in upstream) depends on `prev_sink` and was inactive here because `merge_depth = 36,000`. It is outside the scope of this patch.
6. **Live multi-node re-test pending:** This verification covers offline `TestConsensus` (`DEVNET_PARAMS`, `skip_proof_of_work`, debug build). It has not yet been re-tested in a live multi-node desk run (e.g. Run 29b 1000 ms latency).
