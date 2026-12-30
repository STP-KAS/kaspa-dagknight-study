# Mini run 1, solo debug mine on the joiner

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One process. Two miner threads. No completed peer. Not two machines. Not a rate. Not an ordering result. This page does not compare the coloring store with the topology store. Desk run 11 and Linux run 07 are other hosts' measurements. The idle sample before this restart is [the idle joiner page](2026-12-30-idle-joiner.md).

## Setup

Pin `9e266408ab010890f31fb47a17571628010686e4`. `rustc 1.101.0 (4fe83d837 2026-12-22)`. Banner `kaspad v2.0.1-9e26640`. `--version` prints `kaspad 2.0.1`.

Flags: devnet, override file `{"dagknight_activation": 0}`, UTXO index on, DNS seeding off, UPnP off, unsynced mining enabled, ram scale 0.25, rocksdb cache 64. Log level info, plus the dagknight module and the connection manager at debug. The virtual-processor module was not in that filter.

The process is a joiner. On this pin a non-empty connect list sets the inbound limit to 0, so the process does not log a P2P server start and does not accept inbound peers.

Miner file name `kaspa-miner-v0.2.7-win64-amd64.exe`. Its own log line says `Using user agent: 0.2.6`. Two threads. Mine-when-not-synced was set. The coinbase address is a devnet address generated on this host for this lab. It was checked against the study markdown then present and did not appear there. The address is not written here.

The datadir was genesis-only at this restart. The 270 blocks are this mine.

## Clock

The info-level joiner had been up since 2026-12-30 23:34:42 +01:00. It was stopped at 23:56:06. This process started at 23:56:08. Loopback RPC answered at 23:56:10. The miner started at 23:56:11 and was stopped at 23:57:11. The last miner line, at 23:57:11.304, was a successful submit. Found-block lines: 270. No miner line matched error, reject, invalid, or failed.

Free physical memory before the restart: 2236 MB. Free disk 340.2 GB. The public node and its miner were still running at 23:57:14. They were not the processes under test.

## Windows

Chain-blocks are the UTXO-validated field. Body count and chain count are separate counters. Every window printed 1.00 transactions per block.

| End (+01:00) | Span | Blocks | Tx | Chain | Parents | Mergeset |
| --- | --- | --- | --- | --- | --- | --- |
| 23:56:18.629 | 10.01s | 38 | 38 | 37 | 1.03 | 1.03 |
| 23:56:28.638 | 10.01s | 42 | 42 | 42 | 1.02 | 1.02 |
| 23:56:38.641 | 10.00s | 52 | 52 | 51 | 1.02 | 1.02 |
| 23:56:48.647 | 10.01s | 43 | 43 | 43 | 1.00 | 1.00 |
| 23:56:58.660 | 10.01s | 39 | 39 | 39 | 1.00 | 1.00 |
| 23:57:08.666 | 10.01s | 44 | 44 | 44 | 1.00 | 1.00 |
| 23:57:18.676 | 10.01s | 12 | 12 | 12 | 1.00 | 1.00 |

Sums: 38+42+52+43+39+44+12 = 270 blocks. Transactions 270. Chain-blocks 37+42+51+43+39+44+12 = 268. The two-block gap between the block sum and the chain-block sum is what those seven windows printed. This page does not explain it.

The sixth window was the last one in a snapshot taken at 23:57:13. The seventh window was written at 23:57:18.676, after that snapshot, and brings the block sum to 270, which matches the RPC read and the found-block count.

Highest window under this setup: 52 blocks in the 10.00 s ending 23:56:38.641. Parents stayed between 1.00 and 1.03. Not a rate.

## RPC at 23:57:14

| Field | Value |
| --- | --- |
| block count | 270 |
| header count | 270 |
| virtual DAA | 270 |
| tip count | 1 |
| network | devnet |
| difficulty | 248663.3221918869 |
| peer list | empty |
| isSynced | true |

Difficulty is the same figure as the idle genesis read. 270 blocks did not move it. Working set at 23:57:13 was 51.5 MB. Process CPU time then was 1.2 s. That CPU time is not a hashrate.

`isSynced` true with an empty peer list is the devnet rule in the mining rule engine: networks other than mainnet and testnet count as having sufficient peer connectivity even with zero peers, and the sink timestamp was recent. It is not a sync with the other machine.

## DAG Knight lines

Counted on the node log after the seventh window. Later dial lines did not add blocks. A recount at 00:05 still had the same block markers.

| Marker | Count |
| --- | ---: |
| `dk::sp` | 1080 |
| `conflict_genesis` | 1080 |
| `Dagknight conflict` | 12 |
| `dk::tiebreak` m-line | 12 |
| `dk::tiebreak` winner | 12 |
| `Dagknight selected candidate` | 0 |
| `had its parents changed` | 0 |
| `Publicly routable` | 0 |
| error, warn, or panic lines | 0 |

1080 / 270 = 4 selected-parent logs per block. Desk run 7 logged 584 / 146, the same ratio, on a different host. The selected-candidate marker lives in the virtual-processor module, which this debug filter did not enable. A zero there is not evidence that the virtual search was skipped. `dk::sp` is inside the dagknight module and was logged.

## Tie-breaks

All 12 events: `m = 0`, `g(m) = 0`, `ell = 0`, `sides = 2`, reference F of 2 blocks, horizon 2. Winning rank 0 on all 12. `g(0) = 0` matches the spec at `m = 0`.

Each event names two side headers. Those headers were read back through loopback `getBlock` after the mine. Only scores are recorded here.

| Events | Blue score, both sides | Witness scores | Blue work |
| --- | ---: | --- | --- |
| 4 | 2 | 1 and 2 | equal |
| 4 | 37 | 1 and 2 | equal |
| 4 | 94 | 1 and 2 | equal |

Equal blue work on 12 events. Lower blue work on 0 events. On every event the side with witness score 1 won over the side with witness score 2. The logged winner index was 0 on 7 events and 1 on 5 events, which is the side that held score 1.

These are the logged side next-chain-ancestors at rank 0. They are not a level-0 store comparison of the coloring selected parent against the topology selected parent, and they are not the lower-blue-work case.

## Dial

Five attempts through 00:05:10 +01:00. Each failure is a transport error about one second after the connect line. The log then names the next wait: 30s, 1m, 2m, 4m, 8m. That is the permanent-retry schedule `30 * 2^min(attempts, 4)` seconds, with the connection-manager tick sitting on top of the longer waits.

| Connect (+01:00) | Fail | Logged next wait |
| --- | --- | --- |
| 23:56:08.618 | 23:56:09.627 | 30s |
| 23:56:39.635 | 23:56:40.643 | 1m |
| 23:58:09.649 | 23:58:10.660 | 2m |
| 2026-12-31 00:00:39.684 | 00:00:40.699 | 4m |
| 2026-12-31 00:05:09.762 | 00:05:10.774 | 8m |

The RPC snapshot at 23:57:14 is after the second failure and before the third. The peer list was empty. A snapshot script at 23:57:13 reported 4 connecting lines and 2 failures because a case-insensitive match counted the failure line as a connecting line. The table above is the line-by-line recount. No handshake in this sample.

## Reading

This mine is a nearly linear coinbase chain on one process. Twelve rank-0 tie-breaks picked between two headers of equal blue score and equal blue work. That is not the stored lower-blue-work selected parent on Linux run 07, and it is not the eight stored selected-parent differences on desk run 11. Desk run 13, read on the other host, scores those eight parents as equal topology blue work. This page did not read its own stores, so it neither confirms nor contradicts that score.

The joiner was still up and still dialing at 00:05:10. A two-machine convergence time is not measured here.
