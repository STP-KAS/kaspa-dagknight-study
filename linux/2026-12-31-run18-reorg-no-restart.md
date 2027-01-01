> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 18 — No-Restart TCP-Proxy Partition & Rejoin Reorg Latency Sweep (DK vs. GD)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab run on the Linux host against `rusty-kaspa@9e266408`, `--devnet` (`dagknight_activation = 0` vs. `never`). Replaces Run 16's node-restart method with a live TCP proxy + `addPeer` RPC (zero node restarts). Not mainnet, not TN14. Evidence A.

## Method (Fixing Run 16's Restart Artifact)

- In Run 16 (MC-10), cutting and rejoining a partition by restarting node `N2` produced a flat `10.64–10.70 s` heal clock dominated by node startup rather than consensus reorg.
- Here, two loopback `kaspad` nodes (`N1`, `N2`) stay running throughout all 5 partition shapes. `N2` connects to `N1` through a local bidirectional TCP proxy (`reorg_proxy.mjs`) via `addPeer` (`isPermanent: false`, `--unsaferpc` in closed lab, zero reconnect backoff).
- **Cut:** HTTP `/cut` immediately destroys the live TCP socket (0 node restarts). Both nodes mine independently in parallel (`N1` majority, `N2` minority) from a converged 20-block mid-chain warmup.
- **Heal:** HTTP `/heal` + immediate `addPeer` RPC. A `25 ms` polling loop records:
  - `peer_connect_ms`: time from `addPeer` until `getConnectedPeerInfo` shows 1 connected peer.
  - `converged_ms`: total time from `addPeer` until `N1.sink == N2.sink` and `N1.blockCount == N2.blockCount` (including all blocks from both sides).
  - `sync_reorg_ms = converged_ms - peer_connect_ms`: post-handshake sync + reorg time.
- **Raw CSV:** [`2026-12-31-run18-reorg-no-restart.csv`](2026-12-31-run18-reorg-no-restart.csv).

## Results (Evidence A — 5 Partition Shapes × DK vs. GD)

| Case (Target Maj/Min) | DK Actual Maj/Min | DK `converged_ms` (`sync_reorg_ms`) | GD Actual Maj/Min | GD `converged_ms` (`sync_reorg_ms`) | DK / GD (`sync_reorg_ms`) | Majority Won |
| --- | ---: | ---: | ---: | ---: | ---: | :---: |
| `20v5` (20% min) | `20 / 5` | **182 ms** (130 ms) | `20 / 5` | **153 ms** (102 ms) | 1.27x | DK: Yes, GD: Yes |
| `50v15` (23% min) | `50 / 15` | **154 ms** (102 ms) | `50 / 15` | **205 ms** (153 ms) | 0.67x | DK: Yes, GD: Yes |
| `100v30` (23% min) | `101 / 30` | **230 ms** (178 ms) | `100 / 30` | **255 ms** (204 ms) | 0.87x | DK: Yes, GD: Yes |
| `100v80` (44% min) | `100 / 80` | **254 ms** (228 ms) | `100 / 80` | **289 ms** (237 ms) | 0.96x | DK: Yes, GD: Yes |
| `250v200` (~46–47% min) | `236 / 200` | **1,782 ms** (1,731 ms) | `222 / 200` | **969 ms** (917 ms) | **1.89x** | DK: Yes, GD: Yes |

- **Logs:** `0 panics`, `0 errors` on both `N1` and `N2` across both DK and GD runs.
- **Note on `250v200` actual counts:** The `90 s` per-case mining window reached `236` majority blocks on DK and `222` on GD (both `200` minority blocks), still representing a deep near-symmetric ~46–47% minority fork (`436` / `422` total divergent blocks).

## Key Findings

1. **Run 16's `~10.65 s` floor was 98% restart overhead:** True no-restart reorg convergence up through `100v80` (180 divergent blocks) is **`154–254 ms`** on DAGKnight and **`153–289 ms`** on GHOSTDAG (~50x faster than Run 16's restart clock).
2. **DK ≈ GD through `100v80`:** Across `20v5`, `50v15`, `100v30`, and `100v80`, DAGKnight and GHOSTDAG converge within `~30–50 ms` of each other (`25 ms` polling resolution), with P2P relay and header validation dominating.
3. **Divergence appears at deep near-symmetric splits (`250v200`):** At `436` / `422` divergent blocks (~46–47% minority), both consensus modes cross into deep-reorg / IBD sync territory, and **DAGKnight takes `1.89x` longer post-handshake (`1,731 ms` vs. `917 ms`)** — directionally consistent with `simpa` high-delay scaling and Desk's ~255-block IBD transition.

## Scope

Closed-lab 2-node loopback devnet with coinbase-only blocks (0 user transactions), 1 trial per shape, `25 ms` RPC polling granularity. Does not measure mempool UTXO re-validation cost during deep reorgs under active TX load.
