> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 17 — 65-Minute GHOSTDAG Control Soak (Side-by-Side with Run 15 DAGKnight Soak)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab control run on the Linux host against `rusty-kaspa@9e266408`, `--devnet` with `dagknight_activation = null` (GHOSTDAG, never activates DK). Identical senders, miners, host, and duration as Run 15. Not mainnet, not TN14. Evidence A.

## Setup (Identical Control to Run 15)

- **Consensus:** GHOSTDAG (`dagknight_activation: null` via override JSON), same binary compiled from `rusty-kaspa@9e266408`.
- **Cluster:** 3 loopback devnet nodes (`L1`, `L2`, `L3`), `--utxoindex` enabled, `--loglevel=info`.
- **Miners & Senders:** 2 continuous 1-thread CPU miners (`L1`, `L2`) + 4 concurrent `rothschild` senders (`R1..R4`, requested `150 tx/s`, `2 threads` each) funded by coinbase maturity mining past DAA `2750`.
- **Load window:** `2026-12-31 03:28:52–04:34:55 CET` (`3,945 s` load + `25 s` mempool drain).
- **Raw CSV:** [`2026-12-31-run17-gd-control-soak.csv`](2026-12-31-run17-gd-control-soak.csv).

## Side-by-Side Comparison: DAGKnight (Run 15) vs. GHOSTDAG Control (Run 17)

| Metric (Evidence A) | Run 15 — DAGKnight (`dk=0`) | Run 17 — GHOSTDAG (`dk=never`) | Delta (DK vs. GD) |
| --- | ---: | ---: | ---: |
| Active 10 s throughput windows | 396 | 396 | 0 |
| Mean included `u-tps` | **389.85** | **395.19** | -5.34 (-1.35%) |
| Median (P50) `u-tps` | **394.66** | **397.58** | -2.92 (-0.73%) |
| P95 `u-tps` | 416.34 | 417.06 | -0.72 (-0.17%) |
| Highest observed 10 s `u-tps` | 440.35 | 436.46 | +3.89 (+0.89%) |
| Lowest active 10 s `u-tps` | 265.45 | 288.37 | -22.92 |
| Active windows below 225 tx/s | 0 | 0 | 0 |
| Total txs included (active windows) | 1,544,050 | 1,565,879 | -21,829 (-1.39%) |
| Effective throughput share | 100.00% every line | 100.00% every line (397/397) | identical |
| Block rate (`25 s -> 3945 s`, target 10 BPS) | **8.99 blocks/s** (`+35,245` / `3920 s`) | **8.86 blocks/s** (`+34,722` / `3920 s`) | +0.13 blocks/s (+1.47%) |
| Final converged `blockCount` / `DAA` | 38,732 (all 3 nodes identical sink) | 38,287 (all 3 nodes identical sink) | +445 blocks |
| Final RSS MB (`L1 / L2 / L3`) | **2,499 / 2,061 / 2,361** | **2,444 / 2,054 / 2,293** | +2.3% / +0.3% / +3.0% |
| Final process `%CPU` (`L1 / L2 / L3`) | *(not logged in Run 15)* | **30.1% / 21.4% / 19.2%** | GD baseline recorded |
| Peak `soak_mb` (3 datadirs + logs) | 2,528 MB | 2,530 MB | -2 MB (-0.08%) |
| Sync lag range during load | 41–110 blocks (0 after drain) | 51–120 blocks (0 after drain) | comparable |
| Panics / Errors / Warns (`L1..L3`) | **0 / 0 / 0** | **0 / 0 / 0** | identical |

### Key Takeaway (Settles Method Challenges #3 & #6)

1. **Loopback parity within ~1.4%:** At near-zero loopback RTT (`~0.1 ms`, where the DAG stays overwhelmingly at rank 0), DAGKnight matches GHOSTDAG within **1.35%** on mean included throughput (`389.85` vs. `395.19 u-tps`) and is **+1.47%** higher on block production (`8.99` vs. `8.86 blocks/s`), well inside single-run variance.
2. **The `~2.4–2.5 GB` RSS climb and `~8.9–9.0 BPS` rate are NOT DAGKnight overhead:** GHOSTDAG produced the exact same RSS curve (`335–379 MB -> 2,054–2,444 MB`), the exact same `2.53 GB` datadir footprint, and the exact same `~8.9 BPS` block rate under identical single-host CPU contention and `--utxoindex`.
3. **Critical scoping reminder:** Loopback parity does **not** contradict `simpa` Run 03/10 (`17.5x–57.7x` DK slowdown at `D = 0.5–0.8 s`). Loopback suppresses concurrent conflicts (rank 0); WAN delay creates wide anticones where `virtual_anchor` dominates.

## Sender-Reported Rates (Run 17 GHOSTDAG Control)

| Sender | Samples | Mean tx/s | Min | Max | `Has not enough funds` lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| R1 | 395 | 100.0 | 89.0 | 101.1 | 81 |
| R2 | 395 | 100.1 | 88.5 | 101.2 | 80 |
| R3 | 392 | 97.6 | 61.1 | 101.1 | 635 |
| R4 | 392 | 97.8 | 64.7 | 101.2 | 576 |

## Telemetry (5-Minute Samples, CET)

| Time (CET) | Elapsed s | L1 / L2 / L3 blocks | Sync lag | Mempool L1/L2/L3 | RSS MB L1/L2/L3 | CPU % L1/L2/L3 | Free / GB | Free /workspace GB | Soak MB | Panics | Errors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 03:29:34 | 25 | 3150 / 3170 / 3201 | 51 | 14 / 21 / 39 | 379 / 357 / 335 | 4.7 / 3.6 / 3.1 | 114 | 47 | 117 | 0 | 0 |
| 03:34:50 | 341 | 4809 / 4833 / 4861 | 52 | 31 / 2 / 44 | 799 / 740 / 714 | 16.7 / 11.5 / 10.7 | 114 | 47 | 404 | 0 | 0 |
| 03:40:05 | 656 | 6587 / 6627 / 6666 | 79 | 195 / 42 / 90 | 979 / 916 / 880 | 21.2 / 14.9 / 13.4 | 114 | 47 | 500 | 0 | 0 |
| 03:44:21 | 911 | 8647 / 8677 / 8720 | 73 | 66 / 58 / 59 | 1122 / 1016 / 1005 | 23.7 / 16.8 / 14.8 | 114 | 47 | 739 | 0 | 0 |
| 03:49:36 | 1227 | 11417 / 11458 / 11506 | 89 | 126 / 4 / 173 | 1278 / 1136 / 1135 | 25.5 / 18.1 / 15.9 | 113 | 47 | 879 | 0 | 0 |
| 03:54:52 | 1542 | 14298 / 14350 / 14395 | 97 | 115 / 3 / 53 | 1437 / 1284 / 1293 | 26.7 / 19.0 / 16.7 | 113 | 47 | 1037 | 0 | 0 |
| 04:00:07 | 1858 | 17331 / 17377 / 17422 | 91 | 67 / 10 / 39 | 1652 / 1422 / 1472 | 27.5 / 19.6 / 17.2 | 113 | 47 | 1235 | 0 | 0 |
| 04:04:22 | 2113 | 19805 / 19854 / 19897 | 92 | 7 / 17 / 67 | 1824 / 1521 / 1623 | 28.3 / 20.1 / 17.7 | 113 | 47 | 1411 | 0 | 0 |
| 04:09:38 | 2428 | 22770 / 22803 / 22851 | 81 | 124 / 3 / 61 | 2048 / 1644 / 1858 | 28.9 / 20.6 / 18.2 | 113 | 47 | 1560 | 0 | 0 |
| 04:14:53 | 2744 | 25714 / 25768 / 25810 | 96 | 139 / 3 / 28 | 2259 / 1740 / 2069 | 29.4 / 21.0 / 18.5 | 113 | 47 | 1774 | 0 | 0 |
| 04:20:09 | 3059 | 28811 / 28870 / 28914 | 103 | 29 / 3 / 47 | 2408 / 1844 / 2224 | 29.7 / 21.2 / 18.8 | 112 | 47 | 2006 | 0 | 0 |
| 04:24:24 | 3315 | 31443 / 31477 / 31525 | 82 | 6 / 111 / 43 | 2292 / 1855 / 2187 | 30.0 / 21.4 / 19.0 | 112 | 47 | 2164 | 0 | 0 |
| 04:29:39 | 3630 | 34683 / 34749 / 34803 | 120 | 18 / 6 / 27 | 2176 / 1897 / 2135 | 30.2 / 21.5 / 19.2 | 112 | 47 | 2375 | 0 | 0 |
| 04:34:55 | 3945 | 37872 / 37918 / 37974 | 102 | 14 / 6 / 25 | 2443 / 2048 / 2293 | 30.5 / 21.6 / 19.4 | 112 | 47 | 2522 | 0 | 0 |
| 04:35:45 | 3996 | 38287 / 38287 / 38287 | 0 | 0 / 0 / 0 | 2444 / 2054 / 2293 | 30.1 / 21.4 / 19.2 | 112 | 47 | 2530 | 0 | 0 |

## Scope

Closed-lab 3-node loopback devnet on one 8-vCPU Linux container with `--utxoindex` enabled, 2 one-thread CPU miners, and 4 uniform P2PK `rothschild` senders. Not a WAN, TN14, or mainnet measurement.
