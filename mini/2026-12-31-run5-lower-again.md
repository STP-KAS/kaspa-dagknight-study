# Mini run 5, loopback split at side length 21, lower-work parent again

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Three loopback processes. Not two machines. Not a rate. Same from-genesis three-way shape as Mini runs 2, 3, and 4. The listener target was 20 and the process stopped at 21. The joiner from run 1 stayed up and was not one of these three. The public node and its miner stayed up.

Pin `9e266408ab010890f31fb47a17571628010686e4`. Same override, `dagknight_activation` 0. Devnet, UTXO index on, DNS seeding off, UPnP off, unsynced mining enabled, ram scale 0.25, rocksdb cache 64. Log level info, plus the dagknight module and the virtual-processor module at debug. No publicly-routable line. No error, warn, or panic line.

## Clock

2026-12-31 00:34:38–00:35:15 +01:00. Free physical memory 1780 MB at the start and 1704 MB after the processes stopped. Free disk 339.81 GB.

Partitioned from genesis, one thread at a time. Targets 20, 18, and 18. The listener passed 20 and stopped at 21. The other two stopped on 18.

| Process | Block count | Header count | Virtual DAA | Tips | Peers |
| --- | ---: | ---: | ---: | ---: | ---: |
| listener | 21 | 21 | 21 | 1 | 0 |
| dialer B | 18 | 18 | 18 | 1 | 0 |
| dialer C | 18 | 18 | 18 | 1 | 0 |

21 + 18 + 18 = 57. The largest side is 21. The other two sum to 36. 21 is not more than half of 57.

Restarted peered at 00:35:09. At 00:35:12 all three reported block count 57, header count 57, virtual DAA 57, tip count 3, virtual-parent count 3, and the same sink. Listener peers 2. Each dialer 1. `isSynced` true. Three seconds on the script clock, loopback only.

Virtual parents on the listener before the merge mine: blue scores 18, 18, and 21. DAA scores 17, 17, and 20.

## Two new blocks

The script started one listener thread at 00:35:12 with target block count 58. It recorded block count 59 at 00:35:13. The added selected-chain list had length 2. The listener UTXO-validated at 00:35:12.669 and 00:35:12.714. The info line that accepts two blocks via submit is 00:35:13.684. Both dialers accepted two blocks via relay at 00:35:13.716.

The first added block, on each process: 3 direct parents, blue score 58, DAA score 57, merge-set blue list 40, merge-set red list 0. The coloring selected parent had blue score 18. The highest blue score among the direct parents was 21. Verdict on all three processes: the selected parent's blue work is lower than the max.

18 + 40 = 58. On this pin the blue list starts with the selected parent. 40 blues are that parent plus 39 other blues. 39 + 0 = 39, which is 21 + 18. The red list is empty. Devnet `ghostdag_k` is 124.

A later read of the listener database, after the three processes had stopped. The sink is the second block. Its one parent is the merge block.

| Parent | Role | Blue score | DAA score | Blue work |
| --- | --- | ---: | ---: | ---: |
| 1 | coloring selected parent | 18 | 17 | 8951868 |
| 2 | direct parent | 21 | 20 | 10443846 |
| 3 | direct parent | 18 | 17 | 8951868 |

8951868 is 497326 × 18. 10443846 is 497326 × 21. The gap is 1491978, which is 497326 × 3. The selected parent ties the other blue-score-18 parent and is under the blue-score-21 parent. This is the same shape as run 2, where the selected parent tied one direct parent and was under the heavier one. This page does not walk every level-0 row.

The second added block, on each process: 1 direct parent, blue score 59, DAA score 58, merge-set blue list 1, merge-set red list 0. Selected parent blue score 58, and that is also the only parent's blue score. Verdict: max work. 58 + 1 = 59. That block is the chain extending by one after the merge. It is not a second conflict.

## Search log at 00:35:12

On all three processes, immediately before the first UTXO line of the new blocks: `m = 19`, `g(m) = 4`, `ell = 9`, `sides = 2`, reference F of 22 blocks, horizon 22. Side ranks 19 and 20. Both witness scores are 22. Winner index 0. Winning rank 19.

`floor(sqrt(19))` is 4. `floor(19/2)` is 9. Logged `ell` is `max(4, 9)`. The smallest dyadic width whose square is at least 19 is 8, because 4 squared is 16 and 8 squared is 64. Logged `g(19)` is 4, not 8. `(9+2)` squared is 121, so the logged horizon is the reference length.

Score 22 equals that reference length. In this pin the witness score starts at the horizon and stays there when a side is never witnessed, unless the live-at-horizon rule rewrites it to -1. Both sides scored the unwitnessed value. Equal scores then pick the smaller side hash. This page does not compare those hashes. Winning rank 19 is the chosen side's rank. It equals `m` on this line. It is not the stored selected parent's blue score. That blue score is 18. The heavier parent's blue score is 21. Side rank and parent blue score are different fields. This page does not map the two logged sides onto the three parents.

The upper-bound steps in that second, on the listener, run through k = 0, 1, 2, 4, 8, 16, 32. The mid steps are 24 (found), 20 (found), 18, 19 (found), then a k = 20 deficit line with no found line. The distinct deficits, in units of the logged conflict-genesis work 497326, are `floor(sqrt(k))`: 0 at k = 0, 1 at k = 1 and 2, 2 at k = 4 and 8, 4 at k = 16, 18, 19, 20, and 24, and 5 at k = 32. Those lines are logged more than once.

## Other lines in the heal second

These are not the stored merge block. The 00:35:09 copies are not the same list on each process.

| Process | 00:35:09 |
| --- | --- |
| listener | `m = 16`, `g = 4`, `ell = 8`, sides 2, three copies. F of 22. Scores 1 and 22. The score-1 side wins. Winning rank 16. Then `m = 19` copies with both scores 22 and winning rank 19. |
| dialer B | no `m = 16` line. At 00:35:09, three copies with both sides at rank 19 and score 22, and three copies with ranks 19 and 20, both scores 22. The seventh `m = 19` line is the 00:35:12 line above. |
| dialer C | `m = 16`, `g = 4`, `ell = 8`, sides 2, three copies. F of 19. Both scores 19. Winning rank 16. Winner index 0 on two copies and 1 on one. |

`floor(sqrt(16))` is 4, and 4 squared is 16, so the dyadic width is also 4. `floor(16/2)` is 8. Logged `g(16)` is 4, which matches that dyadic width. Logged `ell` is 8, which is `floor(16/2)`. `max(4, 8)` is 8, so the dyadic `ell` is 8 as well. Dialer C's `m = 16` scores equal the reference length. The listener's `m = 16` has a witness at score 1. Those are not the same event.

Full-log counts:

| Process | m-lines | Winning-rank lines |
| --- | --- | --- |
| listener | `m = 16` three times; `m = 19` four times | rank 0 × 6, rank 16 × 3, rank 19 × 4 |
| dialer B | `m = 19` seven times | rank 0 × 9, rank 19 × 7 |
| dialer C | `m = 16` three times; `m = 19` four times | rank 0 × 3, rank 16 × 3, rank 19 × 4 |

The rank-0 lines have no paired `m =` line in these logs.

## Reading

No side held more than half the blocks. The merge block's coloring selected parent is one of the two lower-work parents, blue score 18, and the red list length is 0. Run 2, largest side 13, stored that same kind of lower-work parent. Run 4, largest side 40, stored the unique max-work parent, also with a red list of length 0. Run 3, largest side 90, stored the max-work parent and 93 reds. On this host the change from a lower-work parent to a max-work parent, for this from-genesis shape, sits between largest side 21 and largest side 40 on the runs known to this page. Run 6 later stored a lower-work parent at largest side 31, and Run 8 stored a max-work parent at largest side 33.

The 00:35:12 line is not the run 4 pattern. Run 4's winner had witness score 1 and the other two scored the reference length. This line has no witness on either side. The stored parent is still the lower-work one.
