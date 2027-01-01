# Root Cause of the 500 ms Node-1 Block-Count Lag: `--connect` Disables the P2P Listener

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on desk. Sanitized per Standing Rule 15.

## Finding

While building and verifying the symmetric 3-cycle harness (MC-18 Amendment 15), we discovered why node 1 led nodes 2 and 3 by ~100 blocks at 500 ms in Runs 27, 29, 30, and 73 (and in GHOSTDAG 500 ms runs, `stage11/gd-node1-lag-recheck.md`):

**In `rusty-kaspa` (`kaspad`), passing `--connect=<addr>` disables the node's P2P server listener.**

Verified directly in the Run 73 node logs (`desk4_dk_500ms_t1`):
- **Node 1** (started with `--outpeers=0`, no `--connect`): logged `P2P Server starting` and accepted **2 inbound peers** (`inbound: 1`, `inbound: 2`).
- **Node 2** (started with `--connect=<link_to_n1>`): **never logged `P2P Server starting`** and connected to only **1 outbound peer** (node 1).
- **Node 3** (started with `--connect=<link_to_n1> --connect=<link_to_n2>`): **never logged `P2P Server starting`** and connected to only **1 outbound peer** (node 1). Its connection attempt to node 2 could never succeed because node 2 was not listening on P2P.

## Impact on prior runs

All previous 3-node `desk4` harnesses (Runs 24, 25, 26, 27, 27b, 29, 30, 71, 73) intended to form a 3-node triangle ($K_3$) with 1-hop delay between every pair, but actually ran a **2-hop star centered on node 1** (`n2 <-> n1 <-> n3`):
- Node 1 had degree 2 (1 hop = `delay_ms` from both n2 and n3).
- Nodes 2 and 3 had degree 1 each and were **2 hops (`2 * delay_ms` = 1000 ms at the 500 ms setting)** apart, with all `n2 <-> n3` traffic forced to relay through node 1.

This explains Grok Bot's cross-audit finding (`5dd7694`): why nodes 2 and 3 trailed node 1 by ~100 blocks before onset at 500 ms, why node 1 reached 10 tips first in 8 of 10 Run 73 trials, and why GHOSTDAG showed the exact same 500 ms lag.

## Verified fix (Run 74 symmetric 3-cycle harness)

1. Remove `--connect` from all three nodes; start all three with identical flags (`--nodnsseed --disable-upnp --outpeers=1 --maxinpeers=6 --unsaferpc`). All three nodes log `P2P Server starting`.
2. After all three nodes are listening and wRPC is connected, wire the directed 3-cycle via wRPC `addPeer` (`n1 -> n2`, `n2 -> n3`, `n3 -> n1`, each through its own dedicated full-duplex delayed proxy link with `isPermanent: true`).
3. Assert before starting miners that `getConnectedPeerInfo` reports `[{total:2, out:1, in:1}, {total:2, out:1, in:1}, {total:2, out:1, in:1}]` (hard-fail if not).

Verified on Run 74a startup (2027-01-01 06:46 Brussels): all three nodes logged `P2P Server starting`, `inbound: 1`, `outbound: 1`, and passed the hard `PEER_TOPO` assertion.
