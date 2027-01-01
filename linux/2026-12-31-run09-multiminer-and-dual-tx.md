> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 09 — Multi-Miner `simpa` Invariance (`m = 1..8`) & Dual-Sender `rothschild` TX Load (7,045 Blocks)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab runs on Linux against `rusty-kaspa@9e266408`. Not mainnet, not TN14.

## Part A — Multi-Miner `simpa` A/B (`m = 1, 2, 4, 8`, `BPS = 10, n = 500, D = 0.5 s, -t 0`, Evidence A)

Testing whether increasing independent simulated miners (`-m 1, 2, 4, 8`) alters DAGKnight's validation rate or mergeset structure relative to GHOSTDAG (`simpa-gd` control):

| Miners (`-m`) | `simpa-gd` `blues / parents` | `simpa-gd` Rate | `simpa-dk` `blues / parents` | `simpa-dk` UMC Calls / Voting Blocks | `simpa-dk` Rate | Slowdown (GD / DK) |
| ---: | --- | ---: | --- | --- | ---: | ---: |
| `1` | `5.538 / 5.538` | `4,146.15 b/s` (`120.6 ms`) | **`6.896 / 5.904`** (`+0.992`) | `37,415` / `432,734` | `193.03 b/s` (`2.590 s`) | **21.5x** |
| `2` | `5.740 / 5.740` | `2,854.84 b/s` (`175.1 ms`) | **`6.874 / 6.034`** (`+0.840`) | `38,467` / `475,058` | `173.23 b/s` (`2.886 s`) | **16.5x** |
| `4` | `6.218 / 6.218` | `2,640.28 b/s` (`189.4 ms`) | **`6.846 / 5.828`** (`+1.018`) | `33,448` / `418,968` | `162.65 b/s` (`3.074 s`) | **16.2x** |
| `8` | `5.900 / 5.900` | `3,809.27 b/s` (`131.3 ms`) | **`7.034 / 6.230`** (`+0.804`) | `40,343` / `484,988` | `156.70 b/s` (`3.191 s`) | **24.3x** |

**Key observations (Evidence A + B):**
- **Miner-count invariance (Evidence A):** Across `m = 1 -> 8` miners at `2Dλ = 10`, DAGKnight's UMC calls (`33.4k–40.3k`) and validation rate (`156.7–193.0 b/s`) stay tightly bounded — confirming `2Dλ`, not miner count, governs CPU cost.
- **Structural `blues > parents` signature of DAGKnight (Evidence A):** Under GHOSTDAG (`K = 124`), `blues == parents` identically across all four runs (`reds = 0`). Under DAGKnight, `blues` exceeds `parents` by **`+0.80 to +1.02` blocks/block** across every `-m` setting (`6.85–7.03` vs `5.83–6.23`) because DAGKnight's selected-parent switches cause subsequent merge blocks to absorb deeper mergesets.

## Part B — Dual-Sender Concurrent `rothschild` TX Load on 3-Node Loopback Devnet (Evidence A)

- **Date/Time:** `2026-12-31 00:15:11–00:27:24 CET` (`2026-12-30 23:15–23:27 UTC`).
- **Topology:** 3 isolated loopback `--devnet` nodes (`L1`, `L2`, `L3`) with `override-dk.json`, `--utxoindex`, `--loglevel=info,kaspa_consensus::processes::dagknight=debug`.
- **Load:** Two independent ephemeral devnet keys (`K1` mined by `L1` at 2t, `K2` mined by `L2` at 2t) matured past `2,000` DAA, followed by a 45 s dual-sender `rothschild` burst (`R1 -> L1` with `K1`, `-t 500 --threads 4`; `R2 -> L2` with `K2`, `-t 500 --threads 4`) while both miners continued weaving blocks, plus a 10 s drain.
- **Sustained sender rates:** `R1` sustained `99.4–101.0 tx/s`; `R2` sustained `99.3–101.0 tx/s` (~`200 tx/s` combined).
- **Peak 10-second block-included windows on `L1`:**
  - `00:26:01 CET`: `91 blocks`, **`2,226 transactions`** (`24.46 TPB`, `2.0 lanes/mergeset`)
  - `00:26:11 CET`: `93 blocks`, **`2,253 transactions`** (`24.23 TPB`, `2.0 lanes/mergeset`) — highest observed under this setup (`225.3 tx/s`)
  - `00:26:21 CET`: `77 blocks`, **`2,034 transactions`** (`26.42 TPB`, `2.0 lanes/mergeset`)
  - `00:26:31 CET`: `93 blocks`, **`2,252 transactions`** (`24.22 TPB`, `2.0 lanes/mergeset`)
- **Final 3-node state & DAGKnight counters:**
  - Exact 3-node convergence: `L1`, `L2`, and `L3` all ended at **`blockCount = 7,045`**, **`virtualDaaScore = 7,045`**, **`mempoolSize = 0`**, and the **exact same sink hash**.
  - `L1` debug telemetry: **`28,168 dk::sp:`**, **`1,117` DAGKnight conflicts**, **`6,743 dk::tiebreak:`**.
  - Errors / panics / disqualified blocks: **`0` on `L1`, `0` on `L2`, `0` on `L3`**.

Temp datadirs deleted after verification; disk remained `118 GB` free on `/` and `47 GB` free on `/workspace`.
