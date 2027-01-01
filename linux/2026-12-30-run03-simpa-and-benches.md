> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 03 — Criterion `dagknight_benches`, `simpa` Latency Cliff Sweep & Pruning Test

> Experimental. [Disclaimer](../DISCLAIMER.md). Evidence A. All runs executed on Linux x86_64 (8 vCPU, 15 GB RAM) from release build `9e266408ab010890f31fb47a17571628010686e4`.

## 1. Official Criterion Benchmarks (`dagknight_benches`, 23:11:47 – 23:19:46 CET)
- Command: `cargo bench -j 6 -p kaspa-consensus --bench dagknight_benches -- --warm-up-time 1 --measurement-time 2 --sample-size 10`

| Fixture | `k` | Blocks | Tips | Median time / call (95% CI) | Relative to `k = 4` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `tie_breaking_k4.json` | 4 | 28 | 5 | **15.811 ms** (`[15.727, 15.922] ms`) | 1x |
| `tie_breaking_k9.json` | 9 | 94 | 13 | **1.0586 s** (`[1.0458, 1.0754] s`) | 67x |
| `tie_breaking_k16.json` | 16 | 130 | 20 | **7.4195 s** (`[7.3843, 7.4600] s`) | 469x |
| `tie_breaking_k25.json` | 25 | 152 | 46 | **5.3429 s** (`[5.2968, 5.3935] s`) | 338x |
| `tie_breaking_k36.json` | 36 | 257 | 60 | **~125.2 s** (Criterion warmup estimate: `1252.2 s` for 10 samples; stopped early to free CPU) | **~7,920x** |

## 2. `simpa` 10-BPS Latency Cliff Sweep (23:15:35 – 23:25:30 CET)
- Verified in `simpa/src/main.rs:203`: `simpa` sets `params.dagknight_activation = ForkActivation::always()` and `enable_sanity_checks()`.
- Command template: `simpa -b 10 -d <DELAY> -n 500 -t 10 -p 4 -v 4 --loglevel=info` (`GHOSTDAG K = 124`, `DAA window size = 661`).

| Delay `D` | `2Dλ` | Avg Parents | Avg Blues | UMC Calls | Flips (Max) | Voting Blocks | Checkpoint Hit % | Effort Saved % | Total Wall | Validation Time | **Validation Rate** |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.2 s | 4 | 2.986 | 3.140 | 11,308 | 6,829 (7) | 67,044 | 58.7% | 52.9% | `1.338 s` | `0.289 s` | **1,733.03 b/s** |
| 0.5 s | 10 | 5.462 | 6.118 | 31,003 | 43,464 (21) | 352,423 | 67.2% | 62.5% | `5.743 s` | `2.233 s` | **223.93 b/s** |
| 0.8 s | 16 | 9.060 | 11.222 | 66,831 | 174,526 (49) | 1,279,472 | 64.5% | 58.1% | `44.786 s` | `21.812 s` | **22.92 b/s** |
| 1.0 s | 20 | 10.428 | 13.236 | 81,575 | 336,383 (135) | 2,061,369 | 68.1% | 62.5% | `> 90.0 s` (cap) | `> 25.8 s` (gen `64.2 s`) | **< 19.4 b/s** |
| 1.2 s | 24 | — | — | — | — | — | — | — | `> 90.0 s` (cap in gen) | — | — |
| 1.5 s | 30 | — | — | — | — | — | — | — | `> 90.0 s` (cap in gen) | — | — |
| 2.0 s | 40 | — | — | — | — | — | — | — | `> 330 s` (stopped in gen) | — | **< 1.5 b/s** |

Highest observed under this setup at `BPS = 10, D = 0.2 s`: `1,733.03 b/s` (`11,600.90 t/s`).

## 3. `simpa --test-pruning` under Active DAGKnight (23:25:35 – 23:26:18 CET)
- **1 BPS (`simpa -b 1 -d 0.5 -n 1200 -t 5 --test-pruning`):** **PASS** (`exit 0`, `1.643 s`). `3` pruning points in history, `167` headers/blocks pruned, `599` blocks above pruning point, proof/trusted-data/SMT sanity rebuilds all passed. `[UMC cascade] calls=5926, flips=1634, hit_rate=62.4%`.
- **10 BPS (`simpa -b 10 -d 0.5 -n 1500 -t 10 --test-pruning`):** **PANIC** (`exit 1`, `8.218 s`) at `consensus/src/processes/pruning_proof/mod.rs:280:109`: `InsufficientDaaWindowSize(20)` during post-pruning trusted-data sanity rebuild. Root cause verified in `simpa/src/main.rs:391-403`: `--test-pruning` clamps `difficulty_window_size` to `32` and `pruning_depth` to `450` without scaling the 10-BPS sample rate.