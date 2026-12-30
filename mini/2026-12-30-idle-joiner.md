# Mini, idle joiner, before any mine

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

This page is one host, the joiner, with no peer. It is not a convergence time and not an ordering result. The debug mine that followed is [run 1](2026-12-30-run1-solo-debug.md). This idle sample ends at 23:52:34 +01:00.

## Process

Release binary built on this host from the study pin `9e266408ab010890f31fb47a17571628010686e4`. `rustc 1.101.0 (4fe83d837 2026-12-22)`. Banner in the node log: `kaspad v2.0.1-9e26640`. `--version` prints `kaspad 2.0.1` and does not print the hash. Flags followed the study recipe: devnet, the published override file `{"dagknight_activation": 0}`, UTXO index on, DNS seeding off, UPnP off, unsynced mining enabled, ram scale 0.25, rocksdb cache 64. The process is a joiner. On this pin a non-empty connect list sets the inbound limit to 0, so it does not bind a peer listen socket.

Started 2026-12-30 23:34:42 +01:00. Still running at 23:43:20. Working set at 23:38:39 was 28.7 MB, CPU time 0.22 s. The startup log is nine lines. It does not contain `Publicly routable local address`. The listen address passed in is a private LAN address, which `routable_addresses_from_net_interfaces` does not record. No error line. No panic line.

A private-profile firewall allow for this binary was attempted at 23:33:50. The non-elevated shell recorded access denied. The rule was not added. Outbound dial does not need that rule. This shell did not raise a prompt.

## RPC at 23:40:52 and 23:43:20

Loopback wRPC JSON, method names `getInfo`, `getBlockCount`, `getBlockDagInfo`, `getConnectedPeerInfo`, `getSyncStatus`.

| Field | Value |
| --- | --- |
| server version | 2.0.1 |
| UTXO index | true |
| mempool size | 0 |
| isSynced | false |
| peer list | empty |
| block count | 0 |
| header count | 0 |
| virtual DAA | 0 |
| difficulty | 248663.3221918869 |
| network | devnet |
| tip count | 1 |

The block count is `estimate_block_count`: virtual DAA minus the retention-root DAA. At genesis both are 0, so 0 is that estimate. The sink and the pruning point were present and equal. Difficulty matches the devnet figure already written by the other hosts. It is not a hashrate.

A one-shot TCP connect to the listener's peer port at 23:40:52 timed out. It was not a reset. Peer list stayed empty.

At 23:52:13 the joiner process owned one outbound TCP socket in SYN_SENT toward the listener. By 23:52:34 that socket was gone. A loopback `getConnectedPeerInfo` at 23:52:34 still returned an empty peer list, and `isSynced` was still false. The node log was still the same nine lines. Connect failures are debug, and this process was started at info. The code sets a 1000 ms connect timeout on the tonic endpoint. This sample shows the joiner does dial. It does not show a completed handshake.

The process had been up for 17 minutes 31 seconds at that SYN_SENT. The permanent-retry waits are `30 * 2^min(attempts, 4)` seconds after each failure (30, then 60, 120, 240, then 480). The sum of those waits before the attempt that follows four failures is 930 seconds, which would land at 23:50:12 if the first failure was at 23:34:42. The observed socket was 121 seconds later than that. This page records the socket time. It does not claim each earlier attempt was seen.

The public node and its miner were still running. Free disk during the following key-tool build stayed near 341 GB. Free physical memory stayed near 2.0 to 2.2 GB. The key tool is `rothschild` from the same pin, one compile job, below-normal priority. It had not finished at 23:46.

Study `main` was fast-forwarded eabb459 to afa2dc8 (desk run 9). The pin did not change.
