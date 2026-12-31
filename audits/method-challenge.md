# Method Challenge — Auditing How We Test DAGKnight

> Experimental. [Disclaimer](../DISCLAIMER.md). This document challenges the **methods** used across Desk, Mini, and Linux in `STP-KAS/kaspa-dagknight-study` (pinned `kaspanet/rusty-kaspa@9e266408`, `kaspanet/dk-applied@2e53dd7d`). Doing something one way does not make that method the truth.

---

## 1. `simpa` Standing In for Real Network Latency

- **What we did:** Measured DAGKnight vs. GHOSTDAG scaling (`Runs 03, 06, 08, 10–13`) using `simpa` with constant uniform delay `D` (`0.2 s, 0.5 s, 0.8 s, 1.0 s, 2.0 s`), Poisson block arrivals, and `-t 0` (zero transactions) or default `-t 200`.
- **Strongest argument it could mislead us:** Real P2P propagation is heavy-tailed (geographic clusters, compact-block relay, fast local peers + slow tail peers), not a single constant `D` applied symmetrically to every miner. Constant symmetric `D` maximizes simultaneous equal-depth anticones, which may **overstate** DAGKnight's `virtual_anchor` cost relative to a clustered real-world WAN — or conversely, **understate** rare tail-latency spikes when a large mining pool is briefly partitioned.
- **Test that settles it:** Run a multi-node live devnet with **injected asymmetric P2P latency** (e.g., `tc netem` or a delaying TCP proxy between nodes with realistic clustered RTTs such as `50 ms` intra-cluster and `300–600 ms` inter-cluster) and compare DAGKnight vs. GHOSTDAG CPU, block rate, and `dk::tiebreak` frequency against `simpa` at the same mean `2Dλ`.

## 2. Loopback Devnets (Near-Zero RTT Suppressing Conflicts)

- **What we did:** Ran all live multi-node tests (Linux Runs 02, 04, 05, 07, 09, 15, 16, 17; Desk Runs 1–38; Mini Runs 1–9) on single-host loopback (`RTT < 0.2 ms`).
- **Strongest argument it could mislead us:** At `RTT < 0.2 ms`, natural `2Dλ ≈ 0.002` — almost every block sees the previous block before mining the next one, so live loopback devnets stay overwhelmingly in **rank 0** unless we manually partition nodes. Consequently, a loopback soak (Run 15 vs. Run 17) can show DAGKnight matching GHOSTDAG at `~390–400 tx/s` even while DAGKnight slows down `17.5x–57.7x` at realistic `D = 0.5–0.8 s`. Reading loopback soak parity as 'DAGKnight is fast enough for WAN' would be a serious error.
- **Test that settles it:** Add controlled artificial P2P delay (`100 ms, 300 ms, 500 ms`) inside a TCP proxy between live loopback `kaspad` nodes under TX load, and measure where live sync lag, mempool backlog, and CPU diverge between DK and GD.

## 3. Single-Machine CPU Contention

- **What we did:** Ran 3 `kaspad` nodes + 2 `kaspa-miner` processes + 4 `rothschild` senders simultaneously on one 8-vCPU Linux box (Runs 09, 15, 17), and 3 `kaspad` processes on Mini's 6-core/12-thread CPU.
- **Strongest argument it could mislead us:** In Run 15, observed block production was `8.99 blocks/s` vs. the `10 BPS` target, and 5-minute `u-tps` drifted down from `401` to `375` after minute 50. On a single shared host, we cannot tell from Run 15 alone whether that `~10%` drop came from DAGKnight consensus, RocksDB compaction I/O, `--utxoindex` memory pressure, or `rothschild` + `kaspa-miner` starving `kaspad` for vCPUs.
- **Test that settles it:** (a) Run the exact same 65-minute soak on GHOSTDAG (`dagknight_activation = never`, **Run 17, running now**), holding contention identical so any DK-vs-GD delta isolates consensus; (b) pin processes to disjoint CPU cores (`taskset`) or run senders on a separate host to separate consensus cost from host contention.

## 4. Evidence A Definitions & Statistical Traps

- **What we did:** Labeled every direct command/log measurement as **Evidence A** and inferences as **Evidence B**.
- **Strongest argument it could mislead us:** 'Evidence A' guarantees a number was really printed, **not** that the summary statistic or baseline comparison is sound. An independent cross-audit (`e61207b`) already caught three real traps in our own Evidence A reports:
  1. Confusing the **median of paired ratios** (`1.33x`, `1.17x` in Run 13) with the **ratio of median times** (`1.17`, `1.04`).
  2. Treating **independent child medians** in Run 12 (`64.2% + 17.5% + 16.0% = 97.7%`) as a partition of the parent median (`96.5%`).
  3. Comparing a fresh Criterion baseline against an earlier Run 03 table when the host state had shifted.
- **Test that settles it:** Always publish raw per-trial CSVs alongside summaries, report **both** median-of-paired-ratios and ratio-of-medians whenever summarizing A/B trials, and pair every prototype benchmark with a same-session stock baseline.

## 5. Small Seed / Trial Counts in Monte Carlo `simpa` Runs

- **What we did:** Used 3–5 random seeds per delay point in Runs 08, 10, 12, and 13 (`n = 500` blocks per trial).
- **Strongest argument it could mislead us:** At `D = 0.8 s`, Run 10's 3-trial DK/GD slowdown spread was **`52.6x–98.7x`** (nearly a 2x factor between seeds!), and Run 13's 3-seed `ZoneSnapshot` speedup was `1.01x, 1.17x, 1.46x`. With only 3 seeds, a single lucky or unlucky random DAG topology (whether a wide 3-way conflict happens to form) can swing the median by `20–30%`.
- **Test that settles it:** Run a cheap **10-seed identical-DAG replay** at `D = 0.5 s` and compute the interquartile range (IQR) to quantify how much of our reported speedup is seed variance vs. true algorithmic gain.

## 6. Soak Load Shape (`rothschild` Uniform P2PK Self-Spends + `--utxoindex`)

- **What we did:** Generated soak load with 4 `rothschild` instances sending uniform 1-in-2-out native P2PK self-spends to their own addresses, with `--utxoindex` enabled on all 3 nodes.
- **Strongest argument it could mislead us:**
  - Real traffic has diverse UTXO scripts, varying transaction mass, bursts, and fee competition — not uniform 1-in-2-out self-spends.
  - Enabling `--utxoindex` (required by `rothschild`) adds extra RocksDB write amplification and RAM growth on every node, which may explain most of the `350 MB -> 2.5 GB` RSS climb seen in Run 15 rather than DAGKnight itself.
  - Each `rothschild` sender repeatedly logged `Has not enough funds` (`75–836` times), meaning observed `~390 tx/s` is partly a **sender UTXO-fanout limit**, not a node consensus limit.
- **Test that settles it:** Run 17 (identical GHOSTDAG control soak) settles whether the `~2.5 GB` RSS climb is `--utxoindex`/RocksDB vs. DAGKnight. A short follow-up with `--utxoindex` disabled on observer node `L3` directly measures the RAM share of `--utxoindex`.

## 7. Profiler Instrumentation Overhead in Run 12

- **What we did:** Because `perf` / `cargo-flamegraph` are unavailable in this container (`kernel.perf_event_paranoid = 2`), Run 12 wrapped `DagKnightManager` phases in `std::time::Instant::now()` + `AtomicU64::fetch_add`.
- **Strongest argument it could mislead us:** At `D = 0.8 s`, `virtual_anchor` was called `63,402` times and inner helpers even more frequently. If `Instant::now()` falls back to a full syscall inside this container rather than vDSO, instrumentation overhead could **inflate** the measured percentage of high-call-count phases relative to low-call-count phases.
- **Test that settles it:** (a) Measure `CLOCK_MONOTONIC` call cost directly on this container (cheap 1-second micro-check below), and (b) compare total wall-clock time of instrumented `simpa-prof` vs. uninstrumented `simpa-dk` on the exact same saved DAG (`-i`).

## 8. Partition/Rejoin Method & Artificial From-Genesis Splits

- **What we did:**
  - Linux Run 16 restarted node `N2` to cut and rejoin a 2-node partition, yielding a flat `10.64–10.70 s` heal clock dominated by node startup (logged as MC-10).
  - Desk (Runs 10–38) and Mini (Runs 2–9) used clean from-genesis 3-way splits mined one thread at a time with 0 transactions.
- **Strongest argument it could mislead us:**
  - Restarting a node hides true reorg latency behind RocksDB reopen and P2P handshake time.
  - Clean from-genesis coinbase-only splits isolate tie-breaking arithmetic cleanly, but they do not exercise mid-chain pruning boundaries, active mempool UTXO invalidation during reorgs, or non-zero-rank conflicts under live TX load.
- **Test that settles it:** **Run 18 (Stage 6 Task 2)** replaces node restarts with a live **no-restart TCP proxy** (`/cut` and `/heal` without restarting `kaspad`), sweeping partition depth and minority size on both DAGKnight and GHOSTDAG.

---

## Cheap Sanity Test Executed (Challenge #7: Container Clock Overhead)

- **Evidence A (31 Dec 2026, Linux container):** 1,000,000 calls to `time.monotonic_ns()` in Python took **81.7 ns/call** (including Python bytecode loop overhead; native Rust `Instant::now()` via vDSO is strictly faster). Even at that conservative upper bound, 126,804 start/stop timer calls across Run 12's 63,402 `virtual_anchor` invocations at `D = 0.8 s` add at most **10.36 ms** out of `25,112 ms` (**0.0413%**).
- **Result:** vDSO clock overhead did **not** materially distort Run 12's `virtual_anchor` attribution (`64.2%–74.1%`). A full instrumented-vs-uninstrumented wall-clock A/B on a saved `-i` DAG remains the gold-standard check if we ever profile finer-grained inner loops.

## 9. Stage 9 self-challenge of Run 24 (tip-storm investigation)

- **What we did:** Repeated the Run 22 mesh at 150 ms with each node and its miner pinned to two dedicated cores, and unpinned as the control (5 trials per engine and arm). Then ran pinned trials at 300 ms and 500 ms (5 trials per engine each). See [`linux/2026-12-31-run24-tipstorm-contention.md`](../linux/2026-12-31-run24-tipstorm-contention.md).
- **Is "laggy" independent of the outcome?** Only partly. The threshold (average block-count spread above 100) was chosen after seeing the data. Block-count lag and tip storms are different outcomes: pinned GD at 500 ms had high lag and low tips, and a pinned DK storm at 300 ms had low lag and high tips.
- **Could pinning affect DK and GD unequally?** Possibly. Each node and its miner share two cores, while each node runs about 21 threads. If DK needs more parallel CPU, the cap could slow DK more. At 150 ms, pinned DK was quieter than unpinned DK, so the cap did not create the 150 ms lag. At 300 and 500 ms there is no unpinned arm, so delay and the core cap are not separated.
- **Is the pinned GD baseline comparable?** At 150 ms, yes on tips: both GD arms stayed near 2 average tips. At 500 ms, pinned GD had high block-count lag, so it is a lag-regime baseline.
- **What the method challenge changed:** It stopped us from treating shared-core contention as the cause of tip storms. Storms occurred with dedicated cores: 2 of 5 pinned DK trials at 300 ms and 5 of 5 at 500 ms. Contention remains associated with the lag regime at 150 ms, where all 5 unpinned DK trials had average lag above 100 and none of the 5 pinned DK trials did.

## 10. Stage 10 self-challenge of Run 25 (MC-17)

- **What we did:** Wrote [MC-17](mc-17-stage10-preregistration.md) before any Stage 10 trial, reusing the Stage 9 storm definition (average tips above 10) and laggy definition (average block-count lag above 100). Then ran the split layout at 500 ms, the unpinned controls at 500 ms and 300 ms, and aligned storm onset with lag, orphans and unorphans. See [Run 25](../linux/2026-12-31-run25-stage10.md).
- **Did pre-registration fix the Stage 9 laggy threshold?** Yes for this stage. The threshold was fixed before the new trials. It still does not make lag and storms the same outcome.
- **Does the split layout test "more cores per node"?** Only partly. Each node still had two cores. The change is that its miner no longer shared those two cores. Four cores per node is not possible for three nodes on 8 cores. A drop from 5 of 5 to 1 of 5 DK storms supports the pre-registered core-cap hypothesis at its boundary, and does not test a node with four dedicated cores.
- **Are unequal trial counts comparable?** At 300 ms, unpinned DK has 3 trials and pinned DK has 5. The plan compared counts. On counts, storms were 2 and 2, while laggy trials were 2 and 0, so neither the support clause nor the refute clause is met. Rates are descriptive only.
- **Was a precursor found?** No consistent and specific precursor. Lag above 100 preceded onset in 11 of 12 DK storms, but not in unpinned DK 500 ms trial 4, and it also preceded a brief tip count of 10 in many non-storm DK trials.
- **What the method challenge changed:** It kept the 300 ms unpinned result from being called a confirmation or a refutation, and it kept the split result from being described as four cores per node.

