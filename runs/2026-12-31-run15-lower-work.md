# Run 15, sides 13, 11, and 11, lower-work parent on two rows

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Three fresh loopback processes. Not the long-running listener. Not the run 11 trio. Not two machines. Not a rate. Stock devnet blockrate. Override `dagknight_activation` 0. DNS seeding off, UPnP off, UTXO index on, unsynced mining on. The dagknight module was at debug. No publicly-routable line. No error line. No panic line.

Pin `9e266408ab010890f31fb47a17571628010686e4`. Same binary as runs 1–14.

## Clock

2026-12-31 01:37:28–01:37:55 +01:00.

Side mine, one thread at a time, not peered. The stop froze the miner thread before the process exit. Listener peers after the side mine: 0.

| Process | Found | Success | Fail-like lines | Target |
| --- | ---: | ---: | ---: | ---: |
| listener | 13 | 13 | 0 | 13 |
| dialer B | 11 | 11 | 0 | 11 |
| dialer C | 11 | 11 | 0 | 11 |

13 + 11 + 11 = 35. The largest side is 13. The other two sum to 22. 13 is not more than half of 35.

Each side miner had one established loopback RPC connection and no other established connection. Coinbase only.

Dialers stopped 01:37:44 and were dialing again by 01:37:45. Listener peers reached 2 at 01:37:47. The merge mine targeted 3 and accepted 4, 01:37:51–01:37:54. Store read 01:37:54, processes still up.

## Processed windows

Chain is the UTXO-validated field.

Listener. This process was not restarted.

| End (+01:00) | Span | Blocks | Tx | Chain | Parents | Mergeset |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 01:37:37.095 | 10.00s | 13 | 13 | 13 | 1.00 | 1.00 |
| 01:37:47.110 | 10.02s | 22 | 22 | 11 | 1.00 | 1.00 |
| 01:37:57.115 | 10.01s | 4 | 4 | 4 | 2.25 | 13.25 |

13 + 22 + 4 = 39. The middle window is the other two sides, 11 + 11.

The last window's averages fit parent-reference counts 3 + 3 + 2 + 1 = 9, because 9 / 4 = 2.25, and mergeset lengths 25 + 25 + 2 + 1 = 53, because 53 / 4 = 13.25.

Dialer B. The first line is from the side-mine process. The process was then restarted, so a later line from that first process may not have been flushed.

| End (+01:00) | Span | Blocks | Tx | Chain |
| --- | --- | ---: | ---: | ---: |
| 01:37:37.045 | 10.01s | 10 | 10 | 10 |
| 01:37:56.601 | 10.00s | 28 | 28 | 17 |

10 + 28 = 38. The miner recorded 11 successes on that side. One success is not in a surviving processed line.

Dialer C was restarted before its side-mine window was flushed. The surviving line is the new process.

| End (+01:00) | Span | Blocks | Tx | Chain |
| --- | --- | ---: | ---: | ---: |
| 01:37:56.628 | 10.00s | 28 | 28 | 27 |

28 = 13 + 11 + 4. That is the listener's side, the other dialer's side, and the four new blocks. Its own 11 were already stored and are not in this line.

## Stores

The same read on each process. No high-limb line was printed, so the coloring parent's topology work is the first limb.

| Field | Value |
| --- | ---: |
| level-0 rows, topology and coloring | 41 |
| selected parents equal | 39 |
| selected parents different | 2 |
| unparsed | 0 |
| mergeset size different | 2 |
| coloring-parent work lower | 2 |
| coloring-parent work higher | 0 |
| coloring-parent work equal | 0 |
| missing parent | 0 |

Both differing rows, on every process, are the same shape:

| Coloring parent blue score | Topology parent blue score | Work relation | Coloring parent work | Coloring blue-set | Coloring red-set | Topology blue-set | Topology red-set | Rows |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 11 | 13 | coloring lower | 5470586 | 25 | 0 | 23 | 0 | 2 |

5470586 = 497326 × 11. The topology parent's work integer was not printed. The comparison says it is higher, and that parent's topology blue score is 13.

One further row has blue-set 2 and red-set 0 in both stores. It is not one of the two differences. The greater-than-1 coloring blue-sets are 25, 25, and 2, which is the three non-linear blocks in the average above. The fourth new block has blue-set 1.

The listener's processed windows account for 39 blocks. The level-0 walk returned 41 rows. This page does not identify the other 2 rows. The same 2-row gap was left open on run 14.

## Debug lines

Whole-process counts. The restarted dialers keep the side-mine log only for lines that were flushed before the restart.

| Process | `dk::sp:` | `dk::tiebreak:` | `m = 11` | `m = 0` | `winning rank` lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| listener | 102 | 54 | 5 | 4 | 18 |
| dialer B | 102 | 72 | 8 | 4 | 24 |
| dialer C | 93 | 54 | 2 | 4 | 18 |

Dialer C also has 3 lines at `m = 10`. The listener's winning-rank matcher counted 13 zeros and 5 elevens. A tie-break line is not the store comparison. The table above is the store comparison.

## Reading

On this host, sides 13, 12, and 12 (run 14) stored 0 selected-parent differences. Sides 13, 11, and 11 store 2 differences, both a coloring parent of topology blue score 11 and work 5470586 against a topology parent of topology blue score 13. The coloring parent's work is lower. Red-set length is 0 on those rows.

The other host's run 2 reports one merge block with the same coloring-parent work, 5470586, and a direct parent at blue score 13. This run accepted 4 blocks after reconnect, and 2 of the stored rows have that pair. It is the same score pair on a new chain, not that host's block, and not desk run 13's eight equal-work rows.

Highest observed under this setup: 2 level-0 rows, on all three processes, where the coloring selected parent has lower topology blue work than the topology selected parent.
