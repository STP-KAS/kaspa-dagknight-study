> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 21 — Multi-Trial Deep Near-Symmetric Reorg Spread (`250v200` and `350v280`, 5 Trials/Engine)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab run on the Linux host against `rusty-kaspa@9e266408`, `--devnet` (`dagknight_activation = 0` vs. `never`). Extends Run 18's single-trial `1.89x` deep-reorg finding with 5 independent trials per engine at `250v200` (non-IBD) and deeper `350v280` (IBD-triggered). Not mainnet, not TN14. Evidence A.

## Method

- Same zero-restart TCP-proxy + `addPeer` harness as Run 18 (`reorg_proxy.mjs`, `--unsaferpc`, `--outpeers=2` on `N2`, `25 ms` RPC polling, 20-block mid-chain warmup, 0 node restarts).
- **Two deep near-symmetric shapes (44.4% minority):**
  - **`250v200`** (450 divergent blocks, below the ~255-block IBD trigger): checks full DAG merge (`N1.sink == N2.sink && N1.blockCount == N2.blockCount >= expectedTotal`).
  - **`350v280`** (630 divergent blocks, above the ~255-block IBD trigger): checks sink convergence onto the majority chain (`N1.sink == N2.sink == pre-heal N1.sink`) and logs both `finalN1Blocks` and `finalN2Blocks` plus `IBD` log lines.
- **Raw CSV:** [`2026-12-31-run21-deep-reorg-spread.csv`](2026-12-31-run21-deep-reorg-spread.csv).

## Summary Statistics (Evidence A — 5 Trials per Engine, 20 Total Trials)

| Case | Engine | `ibdLines` (each trial) | `syncReorgMs` Median | IQR (P25–P75) | Min – Max | `convergedMs` Median | DK / GD (Ratio of Medians) | All 25 Cross-Pairs Spread |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **`250v200`** (non-IBD) | **DK** | 0 | **1,565 ms** | 1,517–1,567 ms | 1,441–1,611 ms | 1,617 ms | **1.91x** | 1.31x–2.16x (0 overlap) |
| **`250v200`** (non-IBD) | **GD** | 0 | **819 ms** | 795–873 ms | 746–1,104 ms | 871 ms | — | — |
| **`350v280`** (IBD) | **DK** | 10 | **1,539 ms** | 1,505–1,574 ms | 1,403–1,643 ms | 1,623 ms | **2.02x** | 1.58x–2.23x (0 overlap) |
| **`350v280`** (IBD) | **GD** | 10 | **762 ms** | 739–790 ms | 738–890 ms | 815 ms | — | — |

- **Logs:** `0 panics` and `0 errors` across all 40 node logs (`20` trials × `2` nodes); `20/20` trials converged onto `N1`'s majority sink.

## Key Findings

1. **Run 18's `1.89x` deep-reorg gap is tightly reproducible (`1.91x` median at `250v200`, `2.02x` median at `350v280`):** Across all 20 trials there is **zero overlap** between DAGKnight's fastest trial (`1,441 ms` at `250v200`, `1,403 ms` at `350v280`) and GHOSTDAG's slowest trial (`1,104 ms` at `250v200`, `890 ms` at `350v280`).
2. **Crossing the IBD threshold (`350v280`, `10` IBD lines/trial) caps total reorg wall time on both engines:** Rather than growing linearly from 450 to 630 divergent blocks, IBD syncs `N2` onto `N1`'s majority chain at `403` blocks (instead of merging all 650 blocks), holding median post-handshake convergence near `1,539 ms` (DK) vs. `762 ms` (GD) — still **`2.02x`** slower on DK.

## All 20 Individual Trials (Evidence A)

| Engine | Case | Trial | Actual Maj / Min | `peerMs` | `convergedMs` | `syncReorgMs` | Final `N1 / N2` Blks | `ibdLines` | Majority Won |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| DK | `250v200` | 1 | 250 / 200 | 52 ms | 1494 ms | **1441 ms** | 470 / 470 | 0 | Yes |
| DK | `250v200` | 2 | 251 / 200 | 52 ms | 1619 ms | **1567 ms** | 472 / 472 | 0 | Yes |
| DK | `250v200` | 3 | 250 / 200 | 52 ms | 1617 ms | **1565 ms** | 470 / 470 | 0 | Yes |
| DK | `250v200` | 4 | 250 / 200 | 51 ms | 1662 ms | **1611 ms** | 470 / 470 | 0 | Yes |
| DK | `250v200` | 5 | 250 / 200 | 52 ms | 1569 ms | **1517 ms** | 470 / 470 | 0 | Yes |
| GD | `250v200` | 1 | 250 / 202 | 52 ms | 1156 ms | **1104 ms** | 472 / 472 | 0 | Yes |
| GD | `250v200` | 2 | 250 / 200 | 52 ms | 847 ms | **795 ms** | 470 / 470 | 0 | Yes |
| GD | `250v200` | 3 | 250 / 200 | 53 ms | 925 ms | **873 ms** | 470 / 470 | 0 | Yes |
| GD | `250v200` | 4 | 250 / 200 | 26 ms | 772 ms | **746 ms** | 470 / 470 | 0 | Yes |
| GD | `250v200` | 5 | 250 / 200 | 52 ms | 871 ms | **819 ms** | 470 / 470 | 0 | Yes |
| DK | `350v280` | 1 | 350 / 280 | 85 ms | 1623 ms | **1539 ms** | 403 / 403 | 10 | Yes |
| DK | `350v280` | 2 | 350 / 281 | 52 ms | 1694 ms | **1643 ms** | 404 / 404 | 10 | Yes |
| DK | `350v280` | 3 | 350 / 280 | 51 ms | 1557 ms | **1505 ms** | 403 / 403 | 10 | Yes |
| DK | `350v280` | 4 | 350 / 280 | 77 ms | 1480 ms | **1403 ms** | 569 / 403 | 10 | Yes |
| DK | `350v280` | 5 | 350 / 280 | 52 ms | 1627 ms | **1574 ms** | 403 / 403 | 10 | Yes |
| GD | `350v280` | 1 | 350 / 280 | 52 ms | 942 ms | **890 ms** | 403 / 403 | 10 | Yes |
| GD | `350v280` | 2 | 350 / 280 | 52 ms | 815 ms | **762 ms** | 403 / 403 | 10 | Yes |
| GD | `350v280` | 3 | 350 / 280 | 51 ms | 790 ms | **739 ms** | 403 / 403 | 10 | Yes |
| GD | `350v280` | 4 | 350 / 280 | 51 ms | 790 ms | **738 ms** | 403 / 403 | 10 | Yes |
| GD | `350v280` | 5 | 351 / 280 | 26 ms | 816 ms | **790 ms** | 404 / 404 | 10 | Yes |

## Scope

Closed-lab 2-node loopback devnet, coinbase-only blocks (0 user transactions), 5 independent trials per `(engine, shape)`, `25 ms` RPC polling granularity.
