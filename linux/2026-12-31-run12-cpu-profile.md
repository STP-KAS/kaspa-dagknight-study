> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 12 — Nanosecond CPU Attribution Profiling of Symmetric High-Delay DAGKnight (`D = 0.5 s` & `D = 0.8 s`)

> **Disclaimer:** See [`DISCLAIMER.md`](../DISCLAIMER.md). All measurements below are **Evidence A** (direct local instrumentation on `kaspanet/rusty-kaspa` branch `dagknight` at commit `9e266408ab010890f31fb47a17571628010686e4`, Linux host, release build with `simpa -t 0 -n 500 --bps 10`). Scope is strictly limited to symmetric Poisson `simpa` DAGs at `D = 0.5 s` and `D = 0.8 s` under default `K = 124`.

## 1. Motivation & Profiling Method

Run 10 established that symmetric high-delay `simpa` processing slows down by **17.54×** at `D = 0.5 s` and **57.7×** at `D = 0.8 s` relative to GHOSTDAG. Run 10 draws a fresh DAG on each invocation. Identical saved DAGs are Run 11. Run 11 showed that skipping `rank()` on old-fork weak conflicts (`Prototype #1`) yields only `1.025×–1.26×` on symmetric DAGs. To locate where CPU time actually goes in symmetric high-delay execution, we attempted hardware sampling first (`perf` / `cargo-flamegraph`), which is unavailable in this container (`perf` not installed; `kernel.perf_event_paranoid = 2`).

We therefore built a temporary nanosecond hierarchical profiler (`std::time::Instant` + `AtomicU64` accumulators) directly around every major phase of `DagKnightManager` in `consensus/src/processes/dagknight/manager.rs` and `diamond_search.rs`, compiled in release mode, ran **3 independent trials** each at `D = 0.5 s` and `D = 0.8 s` (`simpa -t 0 -n 500 --bps 10 --target-blocks-per-second 10`), and immediately restored `rusty-kaspa` cleanly to `9e266408`.

## 2. Flamegraph Visuals (3-Trial Medians)

### `D = 0.5 s` (`2Dλ = 10`)
![DAGKnight CPU Attribution Flamegraph D=0.5s](assets/dk-profile-d05.svg)

### `D = 0.8 s` (`2Dλ = 16`)
![DAGKnight CPU Attribution Flamegraph D=0.8s](assets/dk-profile-d08.svg)

## 3. Exact Attribution Table (3-Trial Medians & Min–Max Ranges)

All percentages are shares of `dk_total` (total wall time inside `DagKnightManager::dagknight`, `2,000` calls per 500-block run).

| Phase / Component | `D = 0.5 s` Median (% of `dk_total`) | `D = 0.5 s` Range (3 trials) | `D = 0.5 s` Calls (median) | `D = 0.8 s` Median (% of `dk_total`) | `D = 0.8 s` Range (3 trials) | `D = 0.8 s` Calls (median) |
|---|---|---|---|---|---|---|
| **`dk_total`** (total DK time) | **100.0%** (`3,522 ms`) | `2,788–3,912 ms` | `2,000` | **100.0%** (`25,112 ms`) | `18,849–29,088 ms` | `2,000` |
| ├─ **`rank_total`** (`rank()`) | **96.5%** | `96.3%–96.9%` | `3,712` | **98.6%** | `98.5%–98.7%` | `4,267` |
| │  ├─ **`virtual_anchor`** (`find_selected_anchor(all_tips, Committed, Some(nca), None)`) | **64.2%** | `61.7%–65.7%` | **`39,511`** | **74.1%** | `73.4%–76.0%` | **`63,402`** |
| │  ├─ **`umc_total`** (`update_umc`) | **17.5%** | `16.5%–17.5%` | `3,712` | **9.8%** | `8.9%–10.8%` | `4,267` |
| │  │  ├─ `umc_cascade_run` (cascade anchor search) | `14.0%` | `13.4%–14.5%` | `3,712` | `8.6%` | `7.7%–9.5%` | `4,267` |
| │  │  └─ `umc_walk_store` (store reads & UMC walk) | `3.1%` | `2.9%–3.3%` | `3,712` | `1.2%` | `1.1%–1.3%` | `4,267` |
| │  └─ **`fill_zone_total`** (zone coloring & topo) | **16.0%** | `13.2%–16.8%` | `3,712` | **14.2%** | `13.9%–15.5%` | `4,267` |
| │     ├─ `fill_free` | `8.1%` | `6.8%–8.6%` | `3,712` | `6.7%` | `6.5%–7.3%` | `4,267` |
| │     ├─ `fill_committed` | `5.0%` | `4.6%–5.6%` | `3,712` | `6.5%` | `6.2%–7.1%` | `4,267` |
| │     └─ `fill_missing_topo` | `1.7%` | `1.6%–1.9%` | `3,712` | `1.0%` | `0.9%–1.1%` | `4,267` |
| ├─ **`tiebreak_total`** | **2.9%** | `2.6%–3.0%` | `2,000` | **1.3%** | `1.2%–1.4%` | `2,000` |
| └─ **`cca_reachability`** | **0.1%** | `0.1%–0.1%` | `2,000` | **< 0.1%** | `< 0.1%` | `2,000` |

### Sub-Breakdown Across All `find_selected_anchor` Calls (Virtual + Cascade + Fill)
- **`run_anchor_search` (packet building, `TopologyIterator`, `BinaryHeap` / `HashSet` zone scans, candidate loop):** **`53.2%`** of `dk_total` at `D = 0.5 s` (range `52.7%–56.9%`), rising to **`71.9%`** at `D = 0.8 s` (range `71.7%–76.2%`).
- **`diamond_coloring` (k-cluster coloring per packet):** **`21.7%`** of `dk_total` at `D = 0.5 s` (range `20.4%–23.6%`), **`14.6%`** at `D = 0.8 s` (range `12.8%–15.2%`).

## 4. Key Takeaway (Why `D = 0.8 s` Blows Up)

1. **Reachability and store reads are NOT the bottleneck.** `cca_reachability` is `<= 0.1%` and `umc_walk_store` drops from `3.1%` to `1.2%` as delay increases.
2. **Tie-breaking is NOT the bottleneck.** `tiebreak_total` is only `2.9%` at `D = 0.5 s` and `1.3%` at `D = 0.8 s`.
3. **`virtual_anchor` dominates completely — `64.2%` at `D = 0.5 s` and `74.1%` at `D = 0.8 s`.** The table's median call count at `D = 0.8 s` is **`63,402`** (`63,402 / 500 = 126.8` calls per block). The three `D = 0.5 s` child medians `64.2`, `17.5`, and `16.0` sum to `97.7`, above the `96.5` rank median. They are separate medians, not a partition of that row. Each call constructs fresh `TopologyIterator` traversals, `BinaryHeap`s, and `HashSet`s over overlapping subgraphs of `Future(root) ∩ Past(all_tips)`.
4. **Actionable hypothesis for Prototype #2:** Pre-computing `Future(root) ∩ Past(all_tips)` once per `rank()` call (plus caching each NCA's committed frontier) should eliminate the repeated graph-traversal and heap-allocation overhead without changing a single consensus decision. Tested in [Run 13](2026-12-31-run13-zone-snapshot-prototype.md).
