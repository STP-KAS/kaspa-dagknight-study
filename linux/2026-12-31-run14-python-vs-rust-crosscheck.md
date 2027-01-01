> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 14 — Executable Cross-Check: Python Reference (`dk-applied/code`) vs. Rust Branch (`9e266408`)

> **Disclaimer:** See [`DISCLAIMER.md`](../DISCLAIMER.md). All results below are **Evidence A** (direct execution of `kaspanet/dk-applied@2e53dd7d` Python modules `diamond_search.py` and `umc_storage.py` side-by-side against `kaspanet/rusty-kaspa@9e266408` `ConflictZoneManager::find_selected_anchor` and `CascadeMaintainer` on identical DAGs). Scope is strictly limited to the free-recurrence diamond search and UMC modules shared between the two repositories.

## 1. Diamond Search Cross-Check (`diamond_search.py` vs. Rust `ConflictZoneManager`)

We ran both `dk-applied/code/diamond_search.py::color_work` and Rust `ConflictZoneManager::find_selected_anchor(..., ColoringKind::Free, None, Some(b))` on **103 identical DAGs (2,755 blocks total)**:
- **50 synthetic unit-work DAGs** (`n = 25`, `k ∈ {2, 4}`, identical `bits`) — `1,250` blocks.
- **50 synthetic variable-work DAGs** (`n = 25`, `k ∈ {2, 4}`, `1×–16×` difficulty spread) — `1,250` blocks.
- **3 real Kaspa tie-breaking benchmark DAGs** (`tie_breaking_k4.json`, `k9.json`, `k16.json`; rooted via a synthetic root for parentless boundary blocks) — `255` blocks.

### A. With Exact Rust Topology Key `(header_blue_work, hash)`

| Suite | DAGs | Blocks | Exact `blue_work` Match | Exact Packet Match (order-adjusted) | Exact Anchor Match | Anchor Diffs That Are Pure Equal-Work Ties |
|---|---:|---:|---:|---:|---:|---:|
| Synthetic unit-work | 50 | 1,250 | **1,250 / 1,250 (100.00%)** | **1,249 / 1,250 (99.92%)** | 1,223 / 1,250 (97.84%) | **27 / 27 (100%)** |
| Synthetic variable-work | 50 | 1,250 | **1,250 / 1,250 (100.00%)** | **1,250 / 1,250 (100.00%)** | 1,247 / 1,250 (99.76%) | **3 / 3 (100%)** |
| Real `tie_breaking_k{4,9,16}` | 3 | 255 | **255 / 255 (100.00%)** | **255 / 255 (100.00%)** | 213 / 255 (83.53%) | **42 / 42 (100%)** |
| **Total** | **103** | **2,755** | **2,755 / 2,755 (100.00%)** | **2,754 / 2,755 (99.96%)** | **2,683 / 2,755 (97.39%)** | **72 / 72 (100%)** |

*Note:* Both implementations use `q = k + 1`, `Δ = q · max_past_work`, the same global cutoff `peak_work + Δ <= best_value`, the same expansion gate `W_k(a) - w(a) + Δ <= best_value`, and both deliberately refrain from stopping on cardinality saturation (`len == q`) under weighted work.

### B. Exact Disagreements Observed on Diamond Search

1. **Disagreement #1 — Tie-breaking on equal `topology_key` (changes `blue_work` under variable difficulty):**
   When passing raw `header.blue_work` (without the hash tie-breaker) into `diamond_search.py`, **`4 / 1,250`** variable-work synthetic blocks and **`6 / 255`** blocks across the three tie-breaking fixtures produced **different `blue_work`**. Those 255 blocks are the three fixtures (`28 + 94 + 130 = 252`) plus 3 synthetic roots. The `6 / 255` is not the `k = 16` file alone.
   - *Concrete example (`weighted_26`, block `21`, `k = 4, q = 5`, anchor `8`):* In the open diamond `(8, 21)`, blocks `9` (`work = 8`) and `16` (`work = 4`) share the exact same `header_blue_work = 50` at the 5th packet slot. Python breaks ties by **smaller topological ID** (`9 < 16`), producing packet `[18, 13, 17, 11, 9]` and `blue_work = 90`. Rust's `TopologyIterator` (`SortableBlock`) breaks ties by **larger `Hash`** (`hash(16) > hash(9)`), producing packet `[16, 11, 13, 17, 18]` and `blue_work = 86`.
   - *Additional note on `tie_breaking_k9.json`:* Raw `header.blue_work` in `tie_breaking_k9.json` failed `diamond_search.py`'s strict-increase check (`ValueError: topology_key must strictly increase on every edge`), requiring the composite `(blue_work, hash)` key.
2. **Disagreement #2 — Tie-breaking on equal candidate `value` (anchor selection):**
   On **`72 / 2,755`** blocks (`2.61%`), both implementations computed the exact same optimal `blue_work` but selected different winning anchors. Python pre-seeds with `_seed()` (max-score maximal parent, smallest ID) and breaks heap ties by smaller ID; Rust pops `BinaryHeap<SortableBlock>` ordered by `(blue_work DESC, Hash DESC)`.
3. **Disagreement #3 — Packet ordering convention:**
   Python stores `Coloring.packet` in **descending** `topology_key` order; Rust reverses the packet (`packet.iter().rev()`) into **ascending** consensus order inside `ColoringData.blues`.
4. **Scope boundary:** `diamond_search.py` explicitly implements only the free recurrence for real blocks — not virtual endpoints, committed coloring, UMC, or anticone completion.

## 2. UMC Cross-Check (`umc_storage.py` vs. Rust `CascadeMaintainer`)

We executed `dk-applied/code/umc_storage.py::MemoryStore` and Rust `umc_cascade::CascadeMaintainer` on **5 identical unit-work DAGs** (`U1–U5`, `deficit = floor(sqrt(k))`):

| Case | Topology (`k`, `deficit`) | Python `umc_storage.py` | Rust `CascadeMaintainer` | Accept/Reject Agree? |
|---|---|---|---|:---:|
| `U1_clean_chain` | 10 blues on a chain, 0 reds (`k = 4, d = 2`) | `min_score = 0`, `qualifies = True` | `virtual_score = 12`, `accepts = True`, `flips = 0` | Yes |
| `U2_mild_reds_both_accept` | 8 blues + 2 reds after B7 (`k = 4, d = 2`) | `min_score = -2`, `qualifies = True` | `virtual_score = 8`, `accepts = True`, `flips = 0` | Yes |
| `U3_single_neg_blue_divergence` | 10 blues + 3 reds after B9 (`k = 4, d = 2`) | `min_score = -3`, `qualifies = False` | `virtual_score = -11`, `accepts = False`, `flips = 10` | Yes |
| `U4_cascade_collapse` | 4 blues + 2 reds after B3 (`k = 1, d = 1`) | `min_score = -2`, `qualifies = False` | `virtual_score = -5`, `accepts = False`, `flips = 4` | Yes |
| `U5_branching_blues` | `B0 → A1 → {R1, R2, R3}` + parallel `B0 → B1..B10` (`k = 4, d = 2`) | `min_score = 0`, `A1 = 0`, `qualifies = True` | `virtual_score = 9`, `accepts = True`, `flips = 1` | Yes (for different reasons — see below) |

### Exact UMC Disagreements Documented

1. **Disagreement #4 — Two distinct UMC formulations (non-cascading unweighted universal check vs. cascading difficulty-weighted aggregate vote):**
   - `umc_storage.py` maintains unweighted per-blue future balances `|Blue(future(b))| - |Red(future(b))|` and checks the universal condition `min_b score(b) >= -deficit` with **no negative-blue vote flipping**.
   - Rust `CascadeMaintainer` (`umc_cascade.rs`) weights every block by `calc_work(bits)`, initializes each blue block at `+deficit_work = conflict_genesis.work * floor(sqrt(k))`, **flips any blue block whose score drops `< 0` from `+w` to `-w` (cascading `-2w` to all ancestor blues)**, and checks the aggregate `virtual_score = blue_work + deficit_work - red_work - 2 * negative_blue_work >= 0`.
   - In `U3`, this produces a stark numeric divergence (`min_score = -3` in Python vs. `10` cascading flips and `virtual_score = -11` in Rust).
2. **Disagreement #5 — Single-chain monotone-tree contract vs. multi-chain decomposition (`U5`):**
   - In `U5`, `A1` has 3 red children while `B1..B10` form a parallel blue branch off `B0`. Rust's `CascadeMaintainer` places `A1` and `B1..B10` on separate chains in `blues_chains_decomposition`, so `R1..R3` decrement `A1` and trigger `1` negative flip.
   - `umc_storage.py` stores all blue blocks in a **single** versioned segment tree and locates the updated prefix via binary search on `is_ancestor(boundary_hash, block)` (explicitly documenting a single-chain / prefix-with-holes caller contract). Because `B1..B10` are appended after `A1` and are not ancestors of `R1..R3`, the binary search stops at `B0` and leaves `A1`'s leaf score at `0`.

## 3. Summary

- **Diamond search:** Once the exact `(header_blue_work, hash)` topology key is matched, Rust `ConflictZoneManager` matches the Python reference `diamond_search.py` on **`2,755 / 2,755` (`100.00%`)** of `blue_work` values across synthetic unit-work, synthetic weighted-work, and real `tie_breaking` DAGs. Order-adjusted packet match is **`2,754 / 2,755`**. The one miss is in the synthetic unit-work suite. The equal-work tie sentence does not explain that packet miss.
- **UMC:** The Rust branch (`9e266408`) has evolved well beyond `umc_storage.py` into a multi-chain, difficulty-weighted, cascading-flip `CascadeMaintainer`; `umc_storage.py` is best viewed as a single-chain persistent-tree storage reference rather than a drop-in oracle for Rust's `umc_cascade.rs`.
