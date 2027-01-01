> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 04 — 3-Node Loopback Concurrent Weaving & `rothschild` TX Load

> Experimental. [Disclaimer](../DISCLAIMER.md). Evidence A. Closed loopback only (3 nodes, zero public peers, DNS seeding off, UPnP off). Ports, keys, and addresses omitted per Rule 15.

## Setup (2026-12-30 23:32:59 – 23:38:22 CET)
- **Nodes:** L1 (listener, `loglevel=info`), L2 (peer, `loglevel=info,kaspa_consensus::processes::dagknight=debug`), L3 (peer, `loglevel=info`), all `--devnet --override-params-file=override-dk.json --utxoindex --enable-unsynced-mining`.
- **Miners:** 3 concurrent CPU `kaspa-miner` instances (2t on L1, 2t on L2, 1t on L3 = 5 threads total), paying to one ephemeral devnet key.
- **TX generator:** in-tree `rothschild` (`9e266408`, 2 threads) targeting L1 loopback gRPC once `virtualDaaScore >= 2,050` (clearing `rothschild`'s 2,000-DAA maturity filter).

## Phase 1 — Multi-Miner Weaving to DAA 2,193 (23:33:04 – 23:36:16 CET)
- Reached `blockCount = 2,259`, `virtualDaaScore = 2,193` across all 3 peered nodes cleanly.

## Phase 2 — `rothschild` TX Load Ramp Under Concurrent Weaving (23:36:16 – 23:37:59 CET)

| Target TPS | Window (CET) | Generator Observed Rate | Peak 10 s On-Chain Window (L1) | Post-Window Mempool |
| ---: | --- | ---: | --- | ---: |
| 50 tx/s | 23:36:16 – 23:36:41 | `42.3 – 51.4 tx/s` | `620 txs` / `120 blks` (`5.17 TPB`) | `0` |
| 200 tx/s | 23:36:49 – 23:37:14 | `99.2 – 100.6 tx/s` | `1,234 txs` / `130 blks` (`9.49 TPB`) | `0` |
| 500 tx/s | 23:37:22 – 23:37:47 | `100.0 – 100.8 tx/s` | `1,261 txs` / `145 blks` (`8.70 TPB`, `1.10` parents, `1.5` lanes/mergeset) | `0` |

Highest observed on-chain 10 s window under this setup: `1,261` transactions in `145` blocks (`126.1 tx/s`, `mempoolSize = 0`). The 2-thread `rothschild` client self-capped around `~100 tx/s` on loopback; the 3 DAGKnight nodes drained every transaction cleanly.

## Final 3-Node Convergence & DAGKnight Counters (23:38:22 CET)
- **Exact 3-node match (L1, L2, L3):** `isSynced = true`, `blockCount = 3,668`, `headerCount = 3,668`, `virtualDaaScore = 3,668`, `blueScore = 3,668`, `mempoolSize = 0`, `tipCount = 1`, identical `sink` and `selectedParent`.
- **N2 DAGKnight debug counters across 3,668 blocks:**
  - `dk::sp:`: `14,669`
  - `Dagknight conflict`: `820`
  - `dk::tiebreak:`: `4,947`
  - Max winning rank observed: `1` (under sub-ms loopback latency with `1.05–1.10` avg parents, DAGKnight stays at `k = 0..1`).
- **Coloring vs topology check (last 500 chain blocks on L1):** `40` multi-parent blocks walked, `0` coloring-vs-max-`blueWork` divergences.
- **Process resources after 3,668 blocks:** L1 RSS `338.5 MB` (`4.1% CPU`), L2 RSS `286.3 MB` (`3.3% CPU`), L3 RSS `290.0 MB` (`3.0% CPU`).