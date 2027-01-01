> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 20 — Real Injected Latency on Live 3-Node Devnets (DK vs. GD at 50, 150, 300, 500 ms One-Way Delay)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab run on the Linux host against `rusty-kaspa@9e266408`, `--devnet` (`dagknight_activation = 0` vs. `never`). Directly tests Method Challenges #1 & #2 (`simpa` constant delay vs. live P2P latency; loopback rank-0 suppression). Not mainnet, not TN14. Evidence A.

## Setup

- **Cluster:** 3 live `kaspad` nodes (`N1`, `N2`, `N3`) in a full P2P mesh (`N2 <-> N1`, `N3 <-> N1`, `N3 <-> N2`) at `10 BPS` devnet parameters (`0` user transactions).
- **Latency injection:** Every P2P TCP link routed through a bidirectional FIFO delaying TCP proxy (`delay_proxy.mjs`) injecting **`D ± 15%`** uniform one-way propagation delay (`2D` RTT) across `D ∈ {50, 150, 300, 500} ms`. Local RPC stayed un-delayed for miners and telemetry.
- **Miners:** 1-thread `kaspa-miner` running simultaneously on **all 3 nodes** (`N1`, `N2`, `N3`) for `90 s` active mining, followed by a `20 s` quiet settle window.
- **CPU metric:** Exact per-process user+system CPU milliseconds from `/proc/<pid>/stat` delta across all 3 `kaspad` processes, divided by `3 * total_blocks` (`cpu_ms_per_blk`).
- **Raw CSV:** [`2026-12-31-run20-live-latency.csv`](2026-12-31-run20-live-latency.csv).

## Results (Evidence A — Live 3-Node Delayed Mesh, DK vs. GD)

| One-Way Delay (±15%) | Engine | Realized BPS (`2Dλ`) | CPU % / Node | CPU ms / Block | DK / GD (`ms/blk`) | Peak RSS | Avg Tips | Avg Blues / Reds | Max Lag (blks) | Converged (20 s)? |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `50 ms` | **DK** | 7.34 (0.73) | **2.8%** | **3.79 ms** | **1.05x** | 160 MB | 1.81 | 1.69 / 0 | 2 | Yes (102 ms) |
| `50 ms` | **GD** | 7.75 (0.78) | 2.8% | 3.6 ms | — | 159 MB | 1.48 | 1.65 / 0 | 3 | Yes (1 ms) |
| `150 ms` | **DK** | 3.96 (1.19) | **111.6%** | **281.94 ms** | **18.20x** | 310 MB | 29.81 | 1.33 / 0.3 | 91 | No (>20 s) |
| `150 ms` | **GD** | 5.57 (1.67) | 8.6% | 15.49 ms | — | 171 MB | 1.3 | 1.54 / 0 | 131 | No (>20 s) |
| `300 ms` | **DK** | 6.49 (3.89) | **65.1%** | **100.39 ms** | **14.12x** | 376 MB | 7.04 | 1.01 / 0 | 158 | No (>20 s) |
| `300 ms` | **GD** | 7.59 (4.55) | 5.4% | 7.11 ms | — | 180 MB | 1.85 | 1.84 / 0 | 162 | Yes (8181 ms) |
| `500 ms` | **DK** | 3.62 (3.62) | **28.4%** | **78.48 ms** | **4.17x** | 307 MB | 3.26 | 1.01 / 1.7 | 86 | No (>20 s) |
| `500 ms` | **GD** | 4.76 (4.76) | 9% | 18.84 ms | — | 173 MB | 1.22 | 1.01 / 0.08 | 224 | No (>20 s) |

- **Logs:** `0 panics` and `0 errors` across all 24 node logs (`8` runs × `3` nodes).
- **Live sink agreement (10 s samples during active mining):** `50 ms`: DK `22%`, GD `33%`; at `150, 300, 500 ms`: `0%` on both DK and GD while all 3 miners are actively mining across `300–1,000 ms` RTT links.

## Honest Answer: Does Live Behaviour Track `simpa`'s `2Dλ` Curve?

**Partially yes on the headline DK-vs-GD CPU gap — and importantly no on monotonicity, for a real P2P reason:**

1. **Confirmed on real live nodes: DAGKnight's large CPU jump under real latency is NOT a `simpa` artifact.**
   - At **`50 ms`** (`2Dλ ≈ 0.75`), live DK and GD are nearly identical (`3.79` vs. `3.60 ms/blk`, **`1.05x`**; `2.8%` CPU each; `160` vs. `159 MB` RSS; both converge in `<= 102 ms`).
   - At **`150 ms` and `300 ms`**, live DK jumps **`14.1x–18.2x`** in CPU per block over GD (`281.94` vs. `15.49 ms/blk` at `150 ms`; `100.39` vs. `7.11 ms/blk` at `300 ms`), peaking at **`111.6%` CPU/node** and **`29.81` concurrent tips** on DK at `150 ms`, with nearly **2x higher peak RSS** (`310–376 MB` vs. `171–180 MB`).
   - At **`500 ms`**, DK still uses **`4.17x`** more CPU per block (`78.48` vs. `18.84 ms/blk`) and produces **21x more mergeset reds** (`1.70` vs. `0.08` reds/block).
2. **Why the live curve is NOT monotonic like `simpa` (and why even GD missed the 20 s settle window at `150` & `500 ms`):**
   - `simpa` forces a fixed `10 BPS` Poisson DAG where every miner always integrates blocks after exact delay `D`, producing a clean monotonic `2Dλ` blowup (`17.5x` at `D = 0.5 s`, `57.7x` at `D = 0.8 s`).
   - On live `kaspad` nodes over `300–1,000 ms` RTT TCP links, P2P header/block relay itself lags behind (`max_lag = 86–224` blocks; realized BPS drops from `~7.5` to `3.6–5.6`; `avg_parents` drops toward `1.01–1.21` as nodes temporarily mine on local chains). At **`150 ms`**, DK stayed connected enough to ingest peers' blocks into a **`29.8`-tip live conflict storm** (`281.9 ms/blk`, `111.6%` CPU/node). At **`300–500 ms`**, higher RTT caused partial P2P isolation, reducing live cross-merging during the 90 s window and leaving >85-block catchup queues that exceeded the 20 s quiet settle window on both DK (`150, 300, 500 ms`) and GD (`150, 500 ms`).

## Scope

Closed-lab 3-node single-host devnet with userspace FIFO TCP delay (`±15%` uniform jitter), 3 concurrent 1-thread CPU miners, 0 user transactions, 1 trial per `(mode, D)`, 90 s active + 20 s settle. Does not separate P2P relay-protocol overhead from consensus CPU when `max_lag` grows large.
