# Run 74a — Symmetric 3-Cycle Harness Validation (desk4, GHOSTDAG, 500 ms)

> Experimental. [Disclaimer](../DISCLAIMER.md). Pre-registered in MC-18 Amendment 15 (`9853a7f`). Closed-lab private devnet on desk only, uninstrumented build. Sanitized per Standing Rule 15.

## Setup

- **Topology:** Symmetric directed 3-cycle (`n1 → n2 → n3 → n1`) wired after startup via wRPC `addPeer` (`--outpeers=1 --maxinpeers=6 --unsaferpc`, no `--connect`), fixing the `inbound_limit = 0` 2-hop star confound documented in [`stage11/asymmetric-star-root-cause.md`](../stage11/asymmetric-star-root-cause.md).
- **Proxy:** `delay_proxy_stats_win.mjs` with 3 dedicated full-duplex links, `500 ms ± 15%` uniform jitter applied independently in both directions (`c2s` and `s2c`).
- **Layout:** `desk4` (4 dedicated P-core logical CPUs per node, 1 miner thread per node), 300 s active window, 90 s settle, `n = 3` trials.

## Per-trial results

| Trial | Started (UTC) | Peer topo | BPS (found) | CPU ms/blk | Route-full | Avg/Max tips | Avg/Max lag | Med `|n1-n2|`, `|n1-n3|`, `|n2-n3|` | Med signed `n1-n2`, `n1-n3`, `n2-n3` | Active relay `n1/n2/n3` (max/min) | Active orphans `n1/n2/n3` | Converged (settle) |
|---:|---|---|---:|---:|---:|---:|---:|---|---|---|---:|---|
| 1 | 2027-01-01T05:46:10Z | 3/3 `(2, 1 out, 1 in)` | 8.16 (8.16) | 4.04 | 0 | 1.98 / 4 | 19.3 / 55 | 4, 14, 12 | -1, +5, +5 | 1502 / 1446 / 1448 (1.039) | 69 / 94 / 87 | yes (22.6 s) |
| 2 | 2027-01-01T05:51:43Z | 3/3 `(2, 1 out, 1 in)` | 8.18 (8.18) | 3.59 | 0 | 1.97 / 4 | 51.6 / 129 | 45, 39, 9 | -45, -39, +6 | 1340 / 1523 / 1438 (1.137) | 147 / 67 / 82 | yes (30.7 s) |
| 3 | 2027-01-01T05:57:24.593Z | 3/3 `(2, 1 out, 1 in)` | 8.36 (8.36) | 3.53 | 0 | 1.95 / 4 | 36.6 / 82 | 22, 22, 18 | -17, -8, +17 | 1421 / 1516 / 1542 (1.085) | 95 / 81 / 87 | yes (19.8 s) |

Proxy per-direction stats at active window end (300.4 s) were symmetric across all 6 link directions in every trial: 806–964 KB per direction, `maxInFlight` 15–20 chunks, `maxWait` 574.9–575.0 ms.

## Evaluation against Amendment 15 pass criteria

1. **Symmetric peer topology (3/3 trials `total=2, out=1, in=1`):** **PASS** (3/3 trials passed hard `PEER_TOPO` assertion before miners started).
2. **Pairwise block-count gap (`< 25` blocks median across all 3 pairs, and no single node leads both others by `> 30` across all 3 trials):** **PASS.** Across the 3 trials, the 3-trial median of each pair's active-window median `|blockCount(ni) - blockCount(nj)|` is **22** (`|n1-n2|`), **22** (`|n1-n3|`), and **12** (`|n2-n3|`) — all below 25 blocks (vs ~105 blocks in the asymmetric star). No node systematically led the other two.
3. **Active-window relay balance (`max/min <= 1.15`):** **PASS.** Ratios were **1.039**, **1.137**, and **1.085** across the 3 trials.

## Self-critique: Trial 2 and Trial 3 drift on node 1

Although all three numerical pass criteria are met and the systematic ~+105-block node-1 lead from the 2-hop star is eliminated, Trial 2 showed **monotonic drift** on node 1 (`n1 - n2` grew from `-25` at 30 s to `-129` at 300 s; `n1 - n3` from `-25` to `-58`), and Trial 3 showed late drift on node 1 (`+4` at 151 s to `-78` at 300 s).

Diagnostic checks rule out the proxy and peer topology as the cause:
- In Trial 2, the proxy delivered **more** bytes *toward* node 1 (944 KB from n2, 955 KB from n3) than in the reverse direction, with identical `maxInFlight` (16–17) and `maxWait` (575 ms).
- Node 1's active-window CPU sum (9.56 s) was comparable to node 3 (9.43 s) and slightly above node 2 (7.50 s), so node 1 was not CPU-starved.
- Node 1 logged **147 active-window orphan events** in Trial 2 (vs 67 on n2 and 82 on n3) and 95 in Trial 3 (vs 81/87). At 500 ms + ~8.2 BPS (~4.1 blocks in flight per hop), orphan-resolution queues inside `kaspad` can cause a node to lag transiently or drift by ~40–130 blocks over 300 s even on a symmetric 3-cycle, though all 3 trials still converged cleanly in 20–31 s with zero route-full rejects and max tips 4.
- **Note for Run 74b:** We proceed to Run 74b under Amendment 15, while keeping per-node block counts, `median_blk_diffs`, and per-node onset logged in every trial so any per-node drift in DK 500 vs 300 ms remains fully visible.

## Files

- [runs/2027-01-01-run74a-stage11-sym-gd-validation.csv](2027-01-01-run74a-stage11-sym-gd-validation.csv)

## Correction (2027-01-01, 09:20 Brussels)

Trial 3 in the table above previously said started `2027-01-01T05:57:17Z` and average tips `1.98`. The CSV, which matches the trial JSONL, is the source of truth: started `2027-01-01T05:57:24.593Z` and average tips `1.95`. The table now uses those CSV values. The pass-criteria evaluation is unchanged.
