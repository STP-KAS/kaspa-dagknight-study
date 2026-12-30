# Mini run 4, shorter loopback split, max-work parent and an empty red list

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Three loopback processes. Not two machines. Not a rate. Same three-way shape as Mini runs 2 and 3, at a length between them. The joiner from run 1 stayed up and was not one of these three. The public node and its miner stayed up.

Pin `9e266408ab010890f31fb47a17571628010686e4`. Same override, `dagknight_activation` 0. Devnet, UTXO index on, DNS seeding off, UPnP off, unsynced mining enabled, ram scale 0.25, rocksdb cache 64. Log level info, plus the dagknight module and the virtual-processor module at debug. No publicly-routable line. No error, warn, or panic line.

## Clock

2026-12-31 00:21:58–00:23:00 +01:00. Free physical memory 1915 MB at the start and 1794 MB after the processes stopped. Free disk 339.92 GB.

Partitioned from genesis, one thread at a time. Targets 40, 35, and 35. Each process stopped on its target.

| Process | Block count | Header count | Virtual DAA | Tips | Peers |
| --- | ---: | ---: | ---: | ---: | ---: |
| listener | 40 | 40 | 40 | 1 | 0 |
| dialer B | 35 | 35 | 35 | 1 | 0 |
| dialer C | 35 | 35 | 35 | 1 | 0 |

40 + 35 + 35 = 110. The largest side is 40. The other two sum to 70. 40 is not more than half of 110.

Restarted peered at 00:22:53. At 00:22:56 all three reported block count 110, header count 110, virtual DAA 110, tip count 3, virtual-parent count 3, and the same sink. Listener peers 2. Each dialer 1. `isSynced` true. Three seconds on the script clock, loopback only.

Virtual parents on the listener before the merge mine: blue scores 35, 35, and 40. DAA scores 34, 34, and 39.

## The one new block

The script started one listener thread at 00:22:56 and recorded block count 111 at 00:22:58. The listener log UTXO-validated the new block at 00:22:57.549. The info line that accepts that block via submit is 00:22:58.562. The two dialers accepted it via relay at 00:22:58.594 and 00:22:58.593. The script's next poll, at 00:23:00, showed block count 111 and virtual DAA 111 on all three. The added selected-chain list had length 1.

That block, on each process: 3 direct parents, blue score 111, DAA score 110, merge-set blue list 71, merge-set red list 0. The coloring selected parent had blue score 40. The highest blue score among the direct parents was also 40. Verdict on all three processes: the selected parent's blue work equals the max.

40 + 71 = 111, the block's blue score. On this pin the blue list starts with the selected parent. 71 blues are that parent plus 70 other blues. 70 + 0 = 70, which is 35 + 35. The red list is empty. Devnet `ghostdag_k` is 124, and the off-chain mass is 70, which is under 124. Run 3, at sides 90, 80, and 80, stored 93 reds and still selected the max-work parent. An empty red list and a max-work parent both occur on this shape. The lower-work coloring parent on this host is still only the run 2 chain, sides 13, 11, and 11.

A later read of the listener database, after the three processes had stopped:

| Parent | Role | Blue score | DAA score | Blue work |
| --- | --- | ---: | ---: | ---: |
| 1 | coloring selected parent | 40 | 39 | 19893040 |
| 2 | direct parent | 35 | 34 | 17406410 |
| 3 | direct parent | 35 | 34 | 17406410 |

19893040 is 497326 × 40. 17406410 is 497326 × 35. The selected parent is the unique maximum. This page does not walk every level-0 row.

## Search log

At 00:22:57, on all three processes: `m = 39`, `g(m) = 6`, `ell = 19`, `sides = 3`, reference F of 41 blocks, horizon 41, scanned 41 of 41. Winning rank 40.

`floor(sqrt(39))` is 6. `floor(39/2)` is 19. Logged `ell` is `max(6, 19)`. The smallest dyadic width whose square is at least 39 is 8, because 4 squared is 16 and 8 squared is 64. Logged `g(39)` is 6, not 8. `(19+2)` squared is 441, so the logged horizon is the reference length.

Witness scores at that second. Listener and dialer B: ranks 39, 40, and 40, scores 41, 1, and 41, winner index 1. Dialer C: scores 41, 41, and 1, winner index 2. The score-1 side won on all three. Winning rank 40 is that side's rank. It is not the UMC minimum `m`. The stored selected parent has blue score 40, the heavy tip.

The upper-bound steps in that second, on the listener, are k = 0, 1, 2, 4, 8, 16, 32, 64, with a found line at 64. The mid steps are 48 (found), 40 (found), 36, 38, 39 (found), then a k = 40 deficit line with no found line. Each k through that found-at-39 line is logged three times. The following k = 40 deficit line is logged twice. Deficits, in units of the logged conflict-genesis work 497326: k = 0 is 0; k = 1 and 2 are 1; k = 4 and 8 are 2; k = 16 is 4; k = 32 is 5; k = 36, 38, 39, 40, and 48 are 6; k = 64 is 8. Those multipliers are `floor(sqrt(k))`.

The heal second is not the stored block. At 00:22:53 and 00:22:54 the virtual search already logged the same three-side shape, and the score-1 side already won at rank 40, on every process. List order differs. Those lines are three copies on each process, not three different merges.

Other heal-second lines, not the stored block:

| Process | What the log shows at 00:22:53 |
| --- | --- |
| listener | `m = 30`, `g = 5`, `ell = 15`, sides 2, three copies. F of 41. Both sides score 41. Winner index 1. Winning rank 31. |
| dialer B | no `m = 30` line and no `m = 1` line |
| dialer C | `m = 1`, `g = 1`, `ell = 1`, sides 2, three copies. F of 36. Scores are -1 and 9, and the -1 side wins. Winning rank 1. |

`floor(sqrt(30))` is 5 and `floor(30/2)` is 15, so logged `ell` is 15. The dyadic width whose square reaches 30 is 8, and `max(8, 15)` is also 15. Logged `g(30)` is 5, not 8. Both witness scores equal 41, so this one is the equal-score case. The code then picks the smaller side hash. This page does not compare those hashes. `m = 1` matches the dyadic width, because 1 squared is 1. Score -1 means live at the horizon.

Full-log counts, heal copies and the stored block together:

| Process | m-lines | Winning-rank lines |
| --- | --- | --- |
| listener | `m = 30` three times; `m = 39` four times | rank 0 × 3, rank 31 × 3, rank 40 × 4 |
| dialer B | `m = 39` four times | rank 0 × 9, rank 40 × 4 |
| dialer C | `m = 1` three times; `m = 39` four times | rank 0 × 6, rank 1 × 3, rank 40 × 4 |

The rank-0 lines have no paired `m =` line in these logs. The rank-31 lines are the `m = 30` copies. The rank-40 lines are the `m = 39` copies. The rank-1 lines are the `m = 1` copies.

## Reading

No side held more than half the blocks. The coloring selected parent was still the unique max-work parent, and the red list length was 0. Run 2, sides 13, 11, and 11, stored a lower-work parent at `m = 11` with 2 sides, and the winner there was also the side with witness score 1. Run 3, sides 90, 80, and 80, stored the max-work parent at `m = 94` with 3 sides, 93 reds, and a score-1 winner. Run 4 sits between those lengths and already matches run 3's choice, with no reds.

Run 3's merge-second scores, re-read with this run, are 91, 1, and 91 on the listener and 1, 91, and 91 on both dialers. The score-1 side won, and that side is the max-work parent. A note elsewhere in this study reads a missing witness as a hash fallback that would select the max-work side about one time in three. The run 3 and run 4 merge-second logs are not that case. They have a witness, and on these two chains the witness is the heavy side.

The boundary on this host, for this from-genesis three-way shape, is between side length 13 and side length 40. This page does not name the length where the choice flips.

## Joiner, same minute

At 00:30:51 the run 1 joiner was still up. Its peer-address count was 0. `isSynced` was false. Block count was still 270. The last retry line was 00:30:41, next wait 8 minutes. That is not a handshake, and it is not this split.
