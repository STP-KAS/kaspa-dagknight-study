> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 06 — Controlled A/B `simpa` Comparison (DAGKnight vs GHOSTDAG) & `2Dλ` Scaling Law

> Experimental. [Disclaimer](../DISCLAIMER.md). Evidence A. Identical binary (`9e266408ab010890f31fb47a17571628010686e4`) compiled with `dagknight_activation = always()` (`simpa-dk`) vs `ForkActivation::never()` (`simpa-gd`, local temporary build; git tree restored to 0 dirty files immediately).

## 1. Controlled A/B Latency Comparison (`BPS = 10`, `n = 500`, `tpb = 10`, `GHOSTDAG K = 124`, 23:32 CET)

| Delay `D` | `2Dλ` | GHOSTDAG Validation Rate (Time) | DAGKnight Validation Rate (Time) | **DK Slowdown vs GD** | GD Total Wall | DK Total Wall |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.2 s | 4 | **2,826.15 b/s** (`176.9 ms`) | **1,733.03 b/s** (`288.5 ms`) | **1.63x** | `0.907 s` | `1.338 s` |
| 0.5 s | 10 | **2,538.77 b/s** (`196.9 ms`) | **223.93 b/s** (`2.233 s`) | **11.34x** | `1.238 s` | `5.743 s` |
| 0.8 s | 16 | **1,773.44 b/s** (`281.9 ms`) | **22.92 b/s** (`21.812 s`) | **77.38x** | `1.312 s` | `44.786 s` |
| 1.0 s | 20 | **1,597.93 b/s** (`312.9 ms`) | **< 19.4 b/s** (`> 25.8 s`, gen `64.2 s`) | **> 82x** | `1.487 s` | `> 90.0 s` |
| 2.0 s | 40 | **250.87 b/s** (`1.993 s`) | **< 1.5 b/s** (`> 330 s` in gen) | **> 165x** | `4.863 s` | `> 330 s` |

**Result (Evidence A):** At `D = 2.0 s` (`2Dλ = 40`), GHOSTDAG's validation time is `1.993 s` (`250.87 b/s`). That rate is 25x the 10 block/s line (`250.87 / 10 = 25.1`). The wall time on the same row is `4.863 s`, which is a different figure. On the exact same binary and host, `dagknight@9e266408` slows down by **`> 165x`** against the validation rate.

## 2. `simpa --test-pruning` 10-BPS Control (`BPS = 10, D = 0.5 s, n = 1500`)
- Running `simpa-gd` (GHOSTDAG control, `dagknight_activation = never`) hit the **exact same panic** at `consensus/src/processes/pruning_proof/mod.rs:280:109`: `InsufficientDaaWindowSize(20)`.
- **Conclusion (Evidence A):** That panic is a `simpa --test-pruning` 10-BPS parameter-clamping artifact in `simpa/src/main.rs:391-403` (NOT a DAGKnight-specific bug). Confirmed further by Linux Run 05, where live 10-BPS `kaspad` with consistent short-depth pruning params pruned cleanly twice with zero panics.

## 3. `2Dλ = 10` Scaling-Law Invariance Sweep (`n = 500`, `tpb = 10`, 23:38:54 – 23:39:30 CET)

| `(BPS, D)` | `2Dλ` | Avg Parents | UMC Calls | Flips (Max) | Avg Voting Blocks / Call | Checkpoint Hit % | DK Validation Rate | GD Total Wall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `(1, 5.0 s)` | 10 | 5.77 | 36,150 | 73,988 (34) | 13.2 | 70.5% | `128.37 b/s` (`3.895 s`) | `1.139 s` |
| `(5, 1.0 s)` | 10 | 5.70 | 35,060 | 65,021 (33) | 13.1 | 73.0% | `174.97 b/s` (`2.858 s`) | `1.396 s` |
| `(10, 0.5 s)` | 10 | 5.91 | 34,601 | 59,376 (19) | 12.4 | 69.2% | `159.72 b/s` (`3.131 s`) | `1.348 s` |
| `(20, 0.25 s)` | 10 | 6.08 | 38,820 | 58,372 (20) | 12.3 | 63.8% | `173.76 b/s` (`2.877 s`) | `1.340 s` |

**Result (Evidence A):** Across a 20x span of block rates (`1` to `20 BPS`), holding the dimensionless concurrency product `2Dλ = 10` constant holds avg parents (`5.70–6.08`), UMC calls (`34.6k–38.8k`), avg voting blocks/call (`12.3–13.2`), and validation rate (`128–175 b/s`) nearly invariant.