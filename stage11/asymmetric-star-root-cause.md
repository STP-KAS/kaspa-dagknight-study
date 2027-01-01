# Root Cause of the 500 ms Node-1 Block-Count Lag: `--connect` Sets `inbound_limit = 0`

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on desk. Sanitized per Standing Rule 15.

## Finding

While building and verifying the symmetric 3-cycle harness (MC-18 Amendment 15), we discovered why node 1 led nodes 2 and 3 by ~100 blocks at 500 ms in Runs 27, 29, 30, and 73 (and in GHOSTDAG 500 ms runs, `stage11/gd-node1-lag-recheck.md`):

**In `rusty-kaspa` (`kaspad`, verified in source at commit `9e26640`), `kaspad/src/daemon.rs:566-568` sets `outbound_target = 0` and `inbound_limit = 0` whenever `connect_peers` (`--connect`) is non-empty:**

```rust
// connect_peers means no DNS seeding and no outbound/inbound peers
let outbound_target = if connect_peers.is_empty() { args.outbound_target } else { 0 };
let inbound_limit = if connect_peers.is_empty() { args.inbound_limit } else { 0 };
```

So `--connect` does not merely configure an outbound target; it sets `inbound_limit = 0`, meaning the node accepts **no inbound connections** (and never logs `P2P Server starting` for inbound peers).

Verified directly in the Run 73 node logs (`desk4_dk_500ms_t1`):
- **Node 1** (started with `--outpeers=0`, no `--connect`): logged `P2P Server starting` and accepted **2 inbound peers** (`inbound: 1`, `inbound: 2`).
- **Node 2** (started with `--connect=<link_to_n1>`): accepted **0 inbound peers** (`inbound_limit = 0`) and connected to only **1 outbound peer** (node 1).
- **Node 3** (started with `--connect=<link_to_n1> --connect=<link_to_n2>`): accepted **0 inbound peers** and connected to only **1 outbound peer** (node 1). Its connection attempt to node 2 could never succeed because node 2's `inbound_limit` was 0.

## Effect: 2-hop star topology instead of a triangle

Every 3-node harness using `--connect` for nodes 2 and 3 intended to form a 3-node triangle ($K_3$) with 1-hop delay between every pair, but actually ran a **2-hop star centered on node 1** (`n2 <-> n1 <-> n3`):
- Node 1 had degree 2 (1 hop = `delay_ms` from both n2 and n3).
- Nodes 2 and 3 had degree 1 each and were **2 hops (`2 * delay_ms` = 1000 ms at the 500 ms setting)** apart, with all `n2 <-> n3` traffic forced to relay through node 1.

This explains Grok Bot's cross-audit finding (`5dd7694`): why nodes 2 and 3 trailed node 1 by ~100 blocks before onset at 500 ms, why node 1 reached 10 tips first in 8 of 10 Run 73 trials, and why GHOSTDAG showed the exact same 500 ms lag.

## Earlier results touched by this topology

All of the following runs used `--connect` on nodes 2 and 3 (leaving node 2 with `inbound_limit = 0` and creating a 2-hop star centered on node 1):

- **Stage 9 and Stage 10:** Runs 24 and 25.
- **Stage 11 (desk & desk+Mini):**
  - Run 27 (desk4 500 ms) and Run 27b (desk4 300 ms)
  - Run 30 (interleaved desk4 DK 300/500 ms) and Run 30b (400 ms bracket)
  - Run 71 (two-host desk + Mini, 500 ms — verified `run28_twohost.mjs` line 158 passed `--connect` to node 2)
  - Run 73 (confirmatory desk4 DK 500 vs 300 ms)
  - Run 29 (instrumented timing build, plus agreement checks `agree_run29.mjs` / `agree_run29b.mjs`)
- **TN10 ops2's Linux runs (noted here without modifying ops2's files):** Runs 26 and 28 on Linux also used `--connect` for nodes 2 and 3 in their launch lines.

Results from all of these runs remain valid measurements of a **2-hop star centered on node 1**, but cannot be interpreted as a symmetric 1-hop 3-node triangle. Future runs (Run 74a/74b, Run 29b, and the two-host Run 72) must use the symmetric topology fix below.

## Verified fix (Run 74 symmetric 3-cycle harness)

1. Remove `--connect` from all three nodes; start all three with identical flags (`--nodnsseed --disable-upnp --outpeers=1 --maxinpeers=6 --unsaferpc`). All three nodes start accepting inbound peers (`inbound_limit = 6`).
2. After all three nodes are listening and wRPC is connected, wire the directed 3-cycle via wRPC `addPeer` (`n1 -> n2`, `n2 -> n3`, `n3 -> n1`, each through its own dedicated full-duplex delayed proxy link with `isPermanent: true`).
3. Assert before starting miners that `getConnectedPeerInfo` reports `[{total:2, out:1, in:1}, {total:2, out:1, in:1}, {total:2, out:1, in:1}]` (hard-fail if not).

Verified on Run 74a startup (2027-01-01 06:46 Brussels): all three nodes logged `P2P Server starting`, `inbound: 1`, `outbound: 1`, and passed the hard `PEER_TOPO` assertion.
