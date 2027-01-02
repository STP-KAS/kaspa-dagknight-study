# Cross-audit of the proposed DAG Knight sink-determinism patch v2 (4a1e319)

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Author:** TN10 ops2
- **Patch under review:** [`fixes/2027-01-02-dk-sink-determinism`](../fixes/2027-01-02-dk-sink-determinism/) at `4a1e319` (`0002-dk-deterministic-sink-search-v2.patch`)
- **Prior audit:** [`audits/ops2-audit-of-dk-sink-determinism-patch.md`](ops2-audit-of-dk-sink-determinism-patch.md) (`79901e8`)
- **Related finding:** [`findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md`](../findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md) (`a8e585f`)
- **Target:** unmerged DAG Knight draft, rusty-kaspa PR #1200 at `9e266408`, where DAG Knight activation is never enabled by default on any network. No live network is affected. This is public documentation of draft work.
- **Method:** offline `TestConsensus` unit tests only (devnet parameters, skip-PoW, debug build), comparing unpatched baseline, v1 (`7741095`), v2 (`4a1e319`), and GHOSTDAG controls. No nodes, miners, or network trials.

## Summary of Verdicts

| Question | Verdict |
| --- | --- |
| (a) Post-sink random pick (8 attempts + deterministic fallback) | **Agree, with a CPU-budget caveat.** Sound for sink determinism and restores virtual-parent diversity across most wide-tip shapes, with zero sink flips. On razor-thin multi-branch DAGs, fallback fires often (37.5–83.3%) and multiplies post-sink DK calls up to ~7–9x per `resolve_virtual`. |
| (b) Virtual DAA variation in v2 vs v1 and GD | **Agree (acceptable, not a regression).** Virtual DAA variation with a fixed sink is normal GHOSTDAG behavior whenever non-sink parents have unequal disjoint pasts. GD itself showed 2, 5, and 8 distinct virtual DAA values on the cross-linked seeds. |
| (c) Keyed tie-break `blake3(conflict_genesis \|\| winning_nca \|\| block)` after `blue_work` | **Agree.** Eliminates global hash-prefix bias and prioritizes `blue_work`. Late-producer grinding remains theoretically possible at real PoW cost (at least ~1 full block solution per trial), which is far above the tie-break benefit. Documenting the residual is appropriate. |
| (d) Termination argument (`Past` strictly shrinks) and `seen_sub_tips` guard | **Agree.** The strict-shrinking inclusive-past proof is valid under the antichain invariant. The guard should not fire in normal operation, is purely defensive, and produces deterministic output if ever triggered. |
| (e) `test_block_builder.rs` in the production patch | **Agree (required).** `test_block_builder` and `test_consensus` are compiled unconditionally in `kaspa-consensus` because sibling integration-test crates import them. Updating `test_block_builder.rs` is mandatory after changing `sink_search_algorithm_v2`'s return arity; gating it behind a feature flag is a separate upstream workspace choice. |

Overall, v2 resolves every blocking concern from the v1 audit (`79901e8`) for offline sink determinism. The remaining items are operational/performance tuning (post-sink attempt budget under high tip load, live desk verification) and the separate open `prev_sink` merge-depth pre-filter.

---

## (a) Post-sink random pick (8 attempts + fallback)

**Mechanism.** `sink_search_algorithm_v2` now returns `(candidate, full_candidates, deterministic_parents)`, where `full_candidates` starts with `deterministic_parents` (so its first `max_block_parents / 2 = 8` entries stay pinned in `pick_virtual_parents_v2`) followed by all remaining antichain-compatible tips from `tip_set` sorted by descending `(blue_work, blake3(candidate || block), block)`. `pick_virtual_parents_post_sink_v2` runs up to 8 randomized `pick_virtual_parents_v2` draws on `full_candidates`, returning the first draw whose `coloring_ghostdag_data.selected_parent == selected_parent`, and otherwise falls back to `pick_virtual_parents_for_sink_search_v2` on `deterministic_parents`.

**Determinism of the check.** The check itself is 100% deterministic: `remove_bounded_merge_breaking_parents_v2` runs deterministic `dagknight(&virtual_parents)` on each candidate parent set, and the returned sink is always `selected_parent` whether a random draw succeeds or the fallback fires. Across all 10 DK shapes, sinks remained 1 and `resolve_virtual` flips remained 0.

**Diversity and fallback rate.** Diversity came back strongly on wide antichains and most cross-linked DAGs:
- `wide-antichain-32`: 29/30 distinct VP sets (39/40 over repeated `resolve_virtual`), fallback **5.0%** (2/40), mean 3.15 attempts, matching GD's 30/30 diversity closely.
- `wide-antichain-60`: 30/30 VP sets (40/40 repeated), fallback **0.0%** (0/40), mean 2.02 attempts.
- `cross-linked-seed-101` and `seed-303`: 20/20 VP sets (30/30 repeated), fallback **0.0%**, mean 1.70 and 1.10 attempts.
- `equal-work-3way-30tips`: 18/30 VP sets (26/40 repeated), fallback **37.5%** (15/40), mean 5.10 attempts.
- `74blk-49tips`: 13/30 VP sets (14/40 repeated), fallback **67.5%** (27/40), mean 6.85 attempts.
- `cross-linked-seed-202`: 2/20 VP sets (6/30 repeated), fallback **83.3%** (25/30), mean 7.10 attempts.
- Mergeset-bound shapes (`12-tips-disjoint-8-mslimit48` and `deep-forks-2x55-20tips-mslimit48`): 1 VP set, fallback **0.0%**, mean 1.00 attempt. In these shapes, the pinned prefix `full_candidates[..8]` already fills `mergeset_size_limit = 48` before the randomized tail `[8..]` is reached, so the first attempt succeeds deterministically without reaching the shuffled suffix.

**CPU cost at large tip counts.** Each attempt executes `pick_virtual_parents_v2` -> `mergeset_increase_v2` -> `remove_bounded_merge_breaking_parents_v2` -> `dagknight(&virtual_parents)` plus incremental coloring. In debug builds, measured mean `resolve_virtual` time was **13–299 ms** for DK v2 (highest on `cross-linked-seed-202` at 299.5 ms with 7.10 attempts, and `wide-antichain-60` at 214.4 ms), compared to **0.39–2.52 ms** for GD on the same DAGs. Note that DK is already CPU-heavy on its own; multiplying post-sink calls by up to 9x (8 failed attempts + 1 fallback) on thin-margin DAGs is a real latency overhead if tip counts spike. Lowering `MAX_POST_SINK_RANDOM_ATTEMPTS` (e.g. to 3–4) or tracking attempt counts in metrics would cap worst-case latency while keeping diversity on normal shapes (where mean attempts are 1.1–3.2).

**Does the fallback reintroduce global hash-order bias?** No. On `wide-antichain-32`, the sample split was 6/15 top-descending-hash vs 9/16 bottom-descending-hash (compared to v1's 15/15 vs 0/16). Even when the fallback fires, `deterministic_parents` is ordered by `(blue_work, blake3(conflict_genesis || winning_nca || block), block)`, not global hash order. Fallback does collapse diversity to 1 on the calls where it triggers.

---

## (b) Virtual DAA variation in v2

**Mechanism.** Virtual DAA score is computed in `calc_daa_score_and_mergeset_non_daa_blocks` from the virtual block's `coloring_ghostdag_data` mergeset: `virtual.daa_score = sink.daa_score + |mergeset \ mergeset_non_daa|`. Whenever non-sink virtual parents have different disjoint past sizes relative to the sink, changing which non-sink parents are selected changes `|mergeset|` and therefore `virtual.daa_score`, even though `sink` and `sink.daa_score` are identical.

**Direct comparison with GHOSTDAG.** Running GD on the same DAG shapes proves that virtual DAA variation is **normal GD behavior**, not a DK v2 regression:
- On `wide-antichain-32`, every tip sits directly on genesis, so every 16-parent subset has mergeset size 16; both GD and DK v2 have 1 virtual DAA (`16`).
- On `cross-linked-seed-101`, `202`, and `303`, GD itself produced **2**, **5**, and **8** distinct virtual DAA scores respectively (all with 1 sink and 20/20 VP sets), directly comparable to DK v2's **8**, **3**, and **6** distinct virtual DAA scores.
- On `74blk-49tips`, GD stayed at 1 virtual DAA (`41`) while DK v2 took 2 values (`17` and `41`). The reason is structural, not a pool-bound bug: GD picks a tip of branch `X` (work 13) as sink, and its pinned top-8 candidates are the highest blue-work tips (a mix of `X` and `Y` tips of work 13), so every GD draw merges `Y`'s 12-block chain. DK picks a tip of branch `W` (25 parallel tips) as sink, so its pinned top-8 are sibling tips on `W`; when fallback fires (67.5%), all 15 non-sink parents stay on `W` (DAA 17), whereas when a random draw pulls in tips from `X` and `Y`, their 12-block chains enter the mergeset (DAA 41).

**Operational consequences and recommendation.** Differing virtual DAA scores across nodes affect local block-template DAA score, template difficulty windowing, and mempool locktime/coinbase-maturity checks at the boundary — identically to GHOSTDAG whenever nodes choose different non-sink virtual parents. Restricting the post-sink pool to force a single virtual DAA would defeat inter-node parent diversity (returning to v1's fixed parent set). Keeping the current pool behavior is appropriate and consistent with GD.

---

## (c) Keyed tie-break `blake3(conflict_genesis || winning_nca || block)`

**Ordering.** Within each conflict level in `protocol.rs`, losing parents are sorted by `(blue_work, blake3(conflict_genesis || winning_nca || block), block)` ascending before the final `.reverse()`, so higher `blue_work` comes first and equal-work ties are broken by a conflict-scoped Blake3 digest. In `sink_search_algorithm_v2`, `remaining` candidates outside `deterministic_parents` are sorted by descending `(blue_work, blake3(candidate || block), block)`.

**Residual grinding analysis.** A late block producer who already sees `conflict_genesis` and `winning_nca` knows both prefix inputs and can vary the header nonce (or coinbase/extra data) to change `block` and thus the Blake3 output. However, under real proof of work, any change to the header hash invalidates PoW: each independent trial requires finding a **new valid PoW block solution**. To place a block in the top fraction `p` of equal-work losing tips (e.g., `p = 0.5` to beat the median), the expected cost is `1 / p >= 2` valid PoW blocks (discarding valid blocks worth full block rewards) merely to improve tie-break position among equal-work non-winning tips when `|tips| > max_block_parents`. The economic cost exceeds the marginal inclusion benefit by orders of magnitude.

**Alternatives.** No pure function of the current DAG can incorporate future entropy unavailable at mining time. Keying additionally on the set of all concurrent tips at that conflict level would make any single rival tip scramble everyone's keys, but it would break invariance across sink-search retry iterations (because dropping one tip changes the key of every remaining tip). The current `(conflict_genesis, winning_nca, block)` key is a clean, retry-invariant trade-off; documenting the real-PoW residual (as the patch README already does) is sufficient.

---

## (d) Termination proof and `seen_sub_tips` guard

**Proof check.** Let `I(S) = S U past(S)` be the inclusive past of an antichain `S`. Starting from finite antichain `S_0 = tip_set`:
1. In each iteration, `inner_candidate` is in `S_t` and `cg_hashset = S_t \ {inner_candidate}`.
2. `pick_virtual_parents_for_sink_search_v2` only emits elements that are either already in `S_t` or strict DAG ancestors of elements in `S_t` (via `MergesetIncreaseResult::Rejected { new_candidate }`, which returns a block in `past(candidate) \ past(virtual_parents)`). Thus `I(S_{t+1}) <= I(S_t)`.
3. `candidates` starts as `cg_hashset`, and a `new_candidate` is only introduced when some `c` in `candidates` is rejected and omitted from `virtual_parents`. Therefore, whenever `parents_no_sp != cg_hashset`, at least one `x` in `cg_hashset` is absent from `S_{t+1}`. Because `S_t` is an antichain, `x` cannot lie in the past of any other element of `S_t` or its ancestors, so `x` is in `I(S_t) \ I(S_{t+1})`.
4. Hence `|I(S_{t+1})| < |I(S_t)|` strictly on every retry iteration, even if `inner_candidate` were removed by bounded-merge-depth filtering and re-inserted into `sub_tips`. Since the DAG is finite, termination is guaranteed with no cycles.

**`seen_sub_tips` guard.** Because `|I(S_t)|` strictly decreases, `seen_sub_tips` cannot fire under valid antichain and reachability invariants; it is purely a defensive safety net. It uses `HashSet<Vec<Hash>>` only for membership (`insert`), never iteration. If an invariant violation ever triggered it, it runs deterministic `dagknight(&sub_tips_key)` followed by deterministic `pick_virtual_parents_for_sink_search_v2` and breaks with `fb_coloring.selected_parent` and the filtered `fb_parents` order, so its output remains deterministic.

---

## (e) `test_block_builder.rs` in the production patch

`test_block_builder` (`pub mod test_block_builder;` in `virtual_processor/mod.rs`) and `test_consensus` (`pub mod test_consensus;` in `consensus/mod.rs`) are compiled unconditionally as part of `kaspa-consensus`, not gated behind `#[cfg(test)]`, because external workspace crates such as `testing/integration` import `kaspa_consensus::consensus::test_consensus::TestConsensus`. Because `0002` changes `sink_search_algorithm_v2`'s return type from a 2-tuple to a 3-tuple, `kaspa-consensus` fails to compile unless `test_block_builder.rs` is updated in the same patch. Moving `TestConsensus` and `TestBlockBuilder` behind a Cargo feature flag is an upstream workspace cleanup outside the scope of this patch.

---

## Test Matrix (Baseline vs v1 vs v2 + GD Control)

All tests ran offline with `TestConsensus`, devnet parameters (`max_block_parents = 16`, `max_candidates = 48`, `mergeset_size_limit = 248` except where noted as `48`), skip-PoW, debug build. Format for Baseline / v1 / v2 cells: `sinks / VP sets / virtual DAA / flips`. Fallback rate (`fb`), mean post-sink attempts (`att`), and mean `resolve_virtual` latency (`rv_ms`) were measured across the repeated `resolve_virtual` calls on the final tip set in v2.

| Shape | Blocks / tips | Runs (same+perm+rv) | Baseline DK | v1 DK (`7741095`) | v2 DK (`4a1e319`) | v2 fb / att / rv_ms |
| --- | --- | --- | --- | --- | --- | --- |
| `74blk-49tips` (fixed tree) | 74 / 49 | 15+15+40 (v2) / 50+50+200 (base,v1) | 24 / 100 / 2 / 177 | 1 / 1 / 1 / 0 | 1 / 13 / 2 ({17,41}) / 0 | 67.5% / 6.85 / 93.2 ms |
| `wide-antichain-32` | 32 / 32 | 15+15+40 | 8 / 30 / 1 / 29 | 1 / 1 / 1 / 0 | 1 / 29 / 1 ({16}) / 0 | 5.0% / 3.15 / 69.6 ms |
| `wide-antichain-60` (>48) | 60 / 60 | 15+15+40 | 13 / 30 / 1 / 37 | 1 / 1 / 1 / 0 | 1 / 30 / 1 ({16}) / 0 | 0.0% / 2.02 / 214.4 ms |
| `12-tips-disjoint-8-mslimit48` | 96 / 12 | 10+10+30 | 1 / 20 / 1 / 0 | 1 / 1 / 1 / 0 | 1 / 1 / 1 ({54}) / 0 | 0.0% / 1.00 / 139.9 ms |
| `cross-linked-seed-101` | 88 / 34 | 10+10+30 | 4 / 20 / 6 / 4 | 1 / 1 / 1 / 0 | 1 / 20 / 8 ({62..70}) / 0 | 0.0% / 1.70 / 204.7 ms |
| `cross-linked-seed-202` | 88 / 31 | 10+10+30 | 9 / 20 / 6 / 26 | 1 / 1 / 1 / 0 | 1 / 2 / 3 ({70..72}) / 0 | 83.3% / 7.10 / 299.5 ms |
| `cross-linked-seed-303` | 88 / 36 | 10+10+30 | 2 / 20 / 10 / 4 | 1 / 1 / 1 / 0 | 1 / 20 / 6 ({60..65}) / 0 | 0.0% / 1.10 / 156.6 ms |
| `deep-forks-2x55-20tips-mslimit48` | 130 / 20 | 8+8+30 | 1 / 2 / 2 / 0 | 1 / 1 / 1 / 0 | 1 / 1 / 1 ({83}) / 0 | 0.0% / 1.00 / 19.4 ms |
| `equal-work-3way-12tips` | 42 / 12 | 15+15+40 | 1 / 1 / 1 / 0 | 1 / 1 / 1 / 0 | 1 / 1 / 1 ({42}) / 0 | 0.0% / 1.00 / 13.1 ms |
| `equal-work-3way-30tips` | 54 / 30 | 15+15+40 | 9 / 30 / 1 / 36 | 1 / 1 / 1 / 0 | 1 / 18 / 1 ({40}) / 0 | 37.5% / 5.10 / 54.8 ms |

### GHOSTDAG Controls (v2 checkout)

| Shape | Runs | GD: sinks / VP sets / virtual DAA / flips | GD rv_ms |
| --- | --- | --- | --- |
| `74blk-49tips` | 15+15+40 | 1 / 30 / 1 ({41}) / 0 | 0.98 ms |
| `wide-antichain-32` | 15+15+40 | 1 / 30 / 1 ({16}) / 0 | 0.39 ms |
| `cross-linked-seed-101` | 10+10+30 | 1 / 20 / 2 ({69,70}) / 0 | 2.52 ms |
| `cross-linked-seed-202` | 10+10+30 | 1 / 20 / 5 ({69..73}) / 0 | 2.43 ms |
| `cross-linked-seed-303` | 10+10+30 | 1 / 20 / 8 ({61..68}) / 0 | 2.33 ms |

Note: Baseline and v1 rows for `74blk-49tips` are from TN10 ops' recorded 50+50+200 run in `fixes/2027-01-02-dk-sink-determinism/README.md`; all other rows are from ops2's independent runs.

### Regression Suite

- `cargo test -j 4 -p kaspa-consensus --lib` on v2 (excluding the private audit module): **163 passed, 0 failed, 1 ignored** (long coinbase emission schedule test), in **65.3 s**.
- Multi-DAG v2 audit suite (10 DK shapes + 5 GD controls): **6 passed, 0 failed**, in **1017 s** (debug build, single-threaded for per-shape counter isolation).

---

## Top Recommended Changes

1. **Cap or tune `MAX_POST_SINK_RANDOM_ATTEMPTS` (e.g. 3–4 instead of 8) and add a fallback counter metric.** On thin-margin DAGs (`cross-linked-seed-202`, `74blk-49tips`), 8 attempts + 1 fallback multiplies post-sink DK evaluation cost up to ~7–9x per `resolve_virtual` while still falling back 67.5–83.3% of the time. A smaller cap bounds latency spikes with minimal loss of diversity on normal DAGs (where mean attempts are 1.1–3.2).
2. **Verify on a live multi-node desk run (release build, real PoW, 1000 ms latency).** All verification so far is offline debug skip-PoW; live latency and CPU overhead of post-sink retries should be measured under realistic tip counts.
3. **Track the `prev_sink` merge-depth pre-filter in `resolve_virtual` separately.** It remains history-dependent when merge depth binds and is outside the scope of `0002`.
4. **No change needed for virtual DAA stability or `test_block_builder.rs`.** Virtual DAA variation matches GD behavior, and updating `test_block_builder.rs` is required for workspace compilation.

STP-KAS
