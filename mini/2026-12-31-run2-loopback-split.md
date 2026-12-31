# Mini run 2, loopback three-process split, one lower-work selected parent

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Three processes. Loopback only. Not two machines. Not a rate. Not Mini run 1, which had no peer. Not desk runs 11–13, and not the Linux run 07 block. The joiner from run 1 stayed up and was not one of these three. The public node and its miner stayed up.

Pin `9e266408ab010890f31fb47a17571628010686e4`. Same override file, `dagknight_activation` set to `0`. Devnet, UTXO index on, DNS seeding off, UPnP off, unsynced mining enabled, ram scale 0.25, rocksdb cache 64. Log level info, plus the dagknight module and the virtual-processor module at debug. No publicly-routable line. No error line. No warn line. No panic line.

## Clock

2026-12-31 00:13:14–00:13:42 +01:00. Free physical memory 1994 MB before the processes started and 1903 MB after they were stopped. Free disk 340.06 GB.

The three processes mined while partitioned, from genesis, one thread at a time. Targets were 13, 10, and 11. The second process stopped at 11, one block past its target.

| Process | Block count | Header count | Virtual DAA | Tips | Peers |
| --- | ---: | ---: | ---: | ---: | ---: |
| listener | 13 | 13 | 13 | 1 | 0 |
| dialer B | 11 | 11 | 11 | 1 | 0 |
| dialer C | 11 | 11 | 11 | 1 | 0 |

13 + 11 + 11 = 35. The largest side is 13. The other two sum to 22. 13 is not more than half of 35.

They were stopped and started again at 00:13:35, the two dialers pointed only at the listener. At 00:13:38 all three reported block count 35, header count 35, virtual DAA 35, tip count 3, virtual-parent count 3, and the same sink. The listener had 2 peers. Each dialer had 1. `isSynced` was true on all three. That sample is under 3 seconds after the restart, on loopback. It is not a two-machine time.

The three virtual parents, read on the listener before the merge mine:

| Parent | Blue score | DAA score |
| --- | ---: | ---: |
| 1 | 13 | 12 |
| 2 | 11 | 10 |
| 3 | 11 | 10 |

## The one new block

One thread on the listener, started 00:13:38, stopped 00:13:39, target block count 36. Each process then reported block count 36, virtual DAA 36, tip count 1. The added selected-chain list from the pre-mine sink had length 1 on each process.

That block, read on each process during the run: 3 direct parents, blue score 36, DAA score 35, merge-set blue list length 25, merge-set red list length 0. The coloring selected parent had blue score 11. The highest blue score among the three direct parents was 13. Blue work of the selected parent was strictly below the highest blue work among those parents. The same verdict was returned on all three processes.

A later read of the listener database, after the three processes had been stopped, resolved the three parents to integers. The RPC converter copies `coloring_ghostdag.selected_parent`, so this selected parent is the coloring store's parent.

| Parent | Role | Blue score | DAA score | Blue work |
| --- | --- | ---: | ---: | ---: |
| 1 | coloring selected parent | 11 | 10 | 5470586 |
| 2 | direct parent | 13 | 12 | 6465238 |
| 3 | direct parent | 11 | 10 | 5470586 |

5470586 is 497326 × 11. 6465238 is 497326 × 13. The gap is 994652, which is 497326 × 2. The selected parent is tied with one direct parent and strictly below the other. The chain is shorter than the devnet `ghostdag_k` of 124, and the red list length is 0. This page does not walk every level-0 row.

## Search log at 00:13:39

On each process, in that second: `m = 11`, `g(m) = 3`, `ell = 5`, `sides = 2`, reference F of 14 blocks, horizon 14, winning rank 11, then one selected-candidate line.

All four `m = 11` copies on each process, three at 00:13:36 and one at 00:13:39, have side ranks 11 and 12 and witness scores 14 and 14. Score 14 equals that reference length. On this pin that is the initial value for a side that is never witnessed. Equal scores then pick the smaller side hash. This page does not compare those hashes. Dialer B's three `m = 10` copies, all at 00:13:36, have ranks 10 and 11 and both scores 14.

The same second's k trace steps through 0, 1, 2, 4, 8, 16, then 12, 10, 11, 12. The logged voting deficit at k = 11 is 1491978, which is 497326 × 3. `floor(sqrt(11))` is 3. The logged `g(11) = 3` is that floor. It is not the smallest dyadic width whose square is at least 11, which is 4. `ell = 5` is `max(3, floor(11/2))`.

Earlier in the heal second the three logs are not the same list. Full-log tie-break m-lines, including the 00:13:39 line:

| Process | `m = 11`, `g = 3`, `ell = 5`, sides 2 | Other m-line | Winning-rank lines |
| --- | ---: | --- | --- |
| listener | 4 | none | rank 0 × 9, rank 11 × 4 |
| dialer B | 4 | `m = 10`, `g = 3`, `ell = 5`, sides 2, three times, all at 00:13:36 | rank 0 × 9, rank 11 × 7 |
| dialer C | 4 | none | rank 0 × 3, rank 9 × 3, rank 11 × 4 |

Those heal-second lines are the nodes processing each other's chains. They are not three copies of one histogram. The stored block above is the agreement.

## Reading

On this chain, the coloring selected parent of the one merge block is a blue-score-11 parent of blue work 5470586, and a direct parent has blue score 13 and blue work 6465238. All three processes returned that shape. Linux run 07 logged the same `m = 11` search shape on a different chain (merge blue score 45, selected parent 21 against a parent at 24). This run is not that block. Desk run 13 found eight stored parent pairs of equal topology blue work. This run is not that read: the work values here are not equal.
