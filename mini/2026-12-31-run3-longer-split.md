# Mini run 3, longer loopback split, max-work parent and a non-empty red list

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Three loopback processes. Not two machines. Not a rate. Not Mini run 2. The run 2 chain was sides 13, 11, and 11, red list length 0, and a lower-work coloring parent. This chain is longer. The joiner from run 1 stayed up and was not one of these three. The public node and its miner stayed up.

Pin `9e266408ab010890f31fb47a17571628010686e4`. Same override, `dagknight_activation` 0. Devnet, UTXO index on, DNS seeding off, UPnP off, unsynced mining enabled, ram scale 0.25, rocksdb cache 64. Log level info, plus the dagknight module and the virtual-processor module at debug. No publicly-routable line. No error, warn, or panic line.

## Clock

2026-12-31 00:17:37–00:19:41 +01:00. Free physical memory 1935 MB at the start and 1805 MB after the processes stopped. Free disk 340.02 GB.

Partitioned from genesis, one thread at a time. Targets 90, 80, and 80. Each process stopped on its target.

| Process | Block count | Header count | Virtual DAA | Tips | Peers |
| --- | ---: | ---: | ---: | ---: | ---: |
| listener | 90 | 90 | 90 | 1 | 0 |
| dialer B | 80 | 80 | 80 | 1 | 0 |
| dialer C | 80 | 80 | 80 | 1 | 0 |

90 + 80 + 80 = 250. The largest side is 90. The other two sum to 160. 90 is not more than half of 250.

Restarted peered at 00:19:33. At 00:19:38 all three reported block count 250, header count 250, virtual DAA 250, tip count 3, virtual-parent count 3, and the same sink. Listener peers 2. Each dialer 1. `isSynced` true. Under 5 seconds, loopback only.

Virtual parents on the listener before the merge mine: blue scores 80, 80, and 90. DAA scores 79, 79, and 89.

## The one new block

The script started one listener thread at 00:19:38 and recorded block count 251 in that same second. The listener log UTXO-validated the new block at 00:19:38.452. The info line that accepts that same block via submit is timestamped 00:19:39.461. The script's next poll, at 00:19:40, still showed block count 251 and virtual DAA 251 on the listener. Each process reported block count 251 and virtual DAA 251. The added selected-chain list had length 1.

That block, on each process: 3 direct parents, blue score 158, DAA score 250, merge-set blue list 68, merge-set red list 93. The coloring selected parent had blue score 90. The highest blue score among the direct parents was also 90. Verdict on all three processes: the selected parent's blue work equals the max.

90 + 68 = 158, the block's blue score. On this pin the blue list starts with the selected parent, and the block's blue score is that parent's blue score plus the blue-list length. 68 blues are that parent plus 67 other blues. 67 + 93 = 160, which is 80 + 80. The same reading fits run 2: 25 blues and a red list of length 0, and 24 blocks off the selected chain.

A later read of the listener database:

| Parent | Role | Blue score | DAA score | Blue work |
| --- | --- | ---: | ---: | ---: |
| 1 | coloring selected parent | 90 | 89 | 44759340 |
| 2 | direct parent | 80 | 79 | 39786080 |
| 3 | direct parent | 80 | 79 | 39786080 |

44759340 is 497326 × 90. 39786080 is 497326 × 80. The selected parent is the unique maximum. The red list length is 93, which run 2's merge block did not have. Devnet `ghostdag_k` is 124. This page does not walk every level-0 row.

## Search log at 00:19:38

On each process: `m = 94`, `g(m) = 9`, `ell = 47`, `sides = 3`, reference F of 91 blocks, horizon 91, winning rank 94.

`floor(sqrt(94))` is 9. `floor(94/2)` is 47. Logged `ell` is `max(9, 47)`. The smallest dyadic width whose square is at least 94 is 16, because 8 squared is 64 and 16 squared is 256. Logged `g(94)` is 9, not 16. Horizon 91 is the reference length, and `(47+2)` squared is 2401, so the logged horizon is the reference length.

The same second scores the three sides. Listener: ranks 94, 94, and 94, witness scores 91, 1, and 91, winner index 1. Both dialers: scores 1, 91, and 91, winner index 0. The score-1 side won on all three. Lower score wins. Score 1 is an early witness, not an equal-score hash fallback. On this chain that side is the max-work parent.

Full-log tie-break m-lines, including that second. The heal-second lists are not the same:

| Process | m-lines | Winning-rank lines |
| --- | --- | --- |
| listener | `m = 0` five times; `m = 90`, `g = 9`, `ell = 45`, sides 3, three times; `m = 94`, `g = 9`, `ell = 47`, sides 3, four times | rank 0 × 11, rank 90 × 3, rank 94 × 4 |
| dialer B | `m = 0` five times; `m = 94` four times, same g, ell, and sides | rank 0 × 17, rank 94 × 4 |
| dialer C | `m = 0` two times; `m = 80`, `g = 8`, `ell = 40`, sides 2, three times; `m = 94` four times | rank 0 × 17, rank 80 × 3, rank 94 × 4 |

`floor(sqrt(90))` is 9 and `floor(90/2)` is 45. `floor(sqrt(80))` is 8 and `floor(80/2)` is 40. Those match the extra m-lines. The stored block above is the agreement at `m = 94`.

## Reading

No side held more than half the blocks, and the coloring selected parent was still the max-work parent. The merge block stored 93 reds and 68 blues. Run 2, on a shorter chain with the same three-way shape, stored a lower-work parent and a red list of length 0, at `m = 11` with 2 sides. These two runs do not support a rule that "no block-count majority" by itself selects the lower-work parent.

Linux run 07 is a different chain and a lower-work parent. Desk run 13's eight pairs have equal topology blue work. This run is neither of those.
