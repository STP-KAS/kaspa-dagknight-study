# Mini runs

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

This folder is the joiner host. A count here is not a desk count and not a Linux count.

| Run | Window (+01:00) | What was counted |
| --- | --- | --- |
| [Idle joiner](2026-12-30-idle-joiner.md) | 23:34:42–23:52:34 | One process, no mine, no peer. Genesis RPC. One outbound SYN_SENT, then gone. Not a handshake. |
| [2026-12-30 run 1](2026-12-30-run1-solo-debug.md) | 23:56:08–00:05:10 | Same role, debug restart, two miner threads, 60 s. 270 blocks, 268 chain-blocks, 1080 `dk::sp`, 12 rank-0 equal-work tie-breaks. Five transport-error dials. Not a rate. Not an ordering result. |
| [2026-12-31 run 2](2026-12-31-run2-loopback-split.md) | 00:13:14–00:13:42 | Three loopback processes. Sides 13, 11, and 11. One merge block, blue score 36, coloring selected parent blue work 5470586 against a direct parent at 6465238. Agreed on all three. Not a rate. Not two machines. |
| [2026-12-31 run 3](2026-12-31-run3-longer-split.md) | 00:17:37–00:19:41 | Three loopback processes. Sides 90, 80, and 80. One merge block, blue score 158, red list 93, coloring selected parent is the max-work parent at blue score 90. The score-1 side won. Not a rate. |
| [2026-12-31 run 4](2026-12-31-run4-boundary.md) | 00:21:58–00:23:00 | Three loopback processes. Sides 40, 35, and 35. One merge block, blue score 111, red list 0, coloring selected parent is the max-work parent at blue score 40, blue work 19893040. Witness score 1, winning rank 40, UMC minimum 39. Not a rate. |
| [2026-12-31 run 5](2026-12-31-run5-lower-again.md) | 00:34:38–00:35:15 | Three loopback processes. Listener target 20 stopped at 21. Sides 21, 18, and 18. Merge block blue score 58, red list 0, coloring selected parent blue score 18, blue work 8951868, under a parent at 10443846. Not a rate. |
| [2026-12-31 run 6](2026-12-31-run6-side-31.md) | 00:38:44–00:39:31 | Three loopback processes. Listener target 30 stopped at 31. Sides 31, 26, and 26. Merge block blue score 84, red list 0, coloring selected parent blue score 26, blue work 12930476, under a parent at 15417106. Not a rate. |
| [2026-12-31 run 7](2026-12-31-run7-side-36.md) | 00:45:51–00:46:45 | Three loopback processes. Sides 36, 32, and 32 exactly. Three sibling tips, blue score 101, red list 0, coloring selected parent blue score 36, blue work 17903736, above two parents at 15914432. Selected chain grew by 1. Not a rate. |
| [2026-12-31 side identity](2026-12-31-side-identity.md) | 01:29 re-read | No new mine. At largest side 13, 21, and 31 the longest chain is not a tie-break side. At 36, 40, and 90 the score-1 side is the longest chain. Not a rate. |
| [2026-12-31 run 8](2026-12-31-run8-side-33.md) | 01:37:05–01:37:54 | Three loopback processes. Targets 33, 30, 30. Dialer C stopped at 31. One merge block, blue score 95, red list 0, coloring selected parent blue score 33, blue work 16411758. Three earlier equal-work two-parent blocks. Not a rate. |
| [2026-12-31 run 9](2026-12-31-run9-side-33-gap4.md) | 01:49:23–01:50:19 | Three loopback processes. Targets 32, 29, 29. Listener stopped at 33. One merge block, blue score 92, red list 0, coloring selected parent blue score 33, blue work 16411758. Not a rate. |
| [2026-12-31 scan window](2026-12-31-scan-window.md) | 03:25 re-read | No new mine. On the lower-work merges the witness scan stops at `ell + 2`. On the max-work merges every complete stanza scans the whole reference and one score is 1. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 rank domain](2026-12-31-rank-domain.md) | 03:28 re-read | No new mine. Every complete max-m stanza logs only ranks `m` and `m + 1`. Two sides on the lower-work runs. Three sides on the max-work runs. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 score 1](2026-12-31-score-one.md) | 03:31 re-read | No new mine. Score 1 is the second-to-last scanned position. The max-work stanzas scan the whole reference and have one such score. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 scan classes](2026-12-31-scan-classes.md) | 03:35 re-read | No new mine. 149 gap-free tie-breaks. 66 stop at `ell + 2` with every score at the horizon. 83 scan the whole horizon and have a lower score. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 logged g(m)](2026-12-31-g-of-m.md) | 03:40 re-read | No new mine. 180 `m =` lines. Logged `g` is the integer square root on every line. 111 are smaller by 1 than the smallest integer whose square is at least `m`. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 rank search](2026-12-31-rank-search.md) | 03:47 re-read | No new mine. 357 probe stretches match the rank-search ladder. 166 are followed by the same `m`. 191 have no `m =` line. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 winning rank](2026-12-31-winning-rank.md) | 04:02 re-read | No new mine. The winning-rank line is the side's own rank. 27 multi-side lines are one above the returned rank. 14 stretches that return 0 have no such line. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 voting deficit](2026-12-31-voting-deficit.md) | 04:08 re-read | No new mine. 6102 deficit lines. Each is 497326 times the integer square root of `k`. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 rank span](2026-12-31-rank-span.md) | 04:16 re-read | No new mine. 149 gap-free stanzas. Every side rank is `m` or `m + 1`. That split is not the scan-class split. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 one score of 1](2026-12-31-one-score.md) | 04:25 re-read | No new mine. Each of the 83 full-horizon stanzas has one score of 1, and the winner is that side. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 winner hash](2026-12-31-winner-hash.md) | 04:57 re-read | No new mine. On all 149 gap-free stanzas the winner is the lower score, then the smaller hash. The hash decides the 66 ties. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 parent set](2026-12-31-parent-set.md) | 05:00 re-read | No new mine. 142 sink-search lines log `ne: false`. Zero log a parent-set change. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 desk relay reading](2026-12-31-desk-relay-reading.md) | 06:26:40 reading | No new mine. Desk runs 39–55. Walk tip 255 was dialed twelve times: four matched fresh stores and eight stores of 37 coloring rows. This host did not repeat them. |
| [2026-12-31 midpoint](2026-12-31-midpoint.md) | 05:08 re-read | No new mine. 393 mid lines. Each logged k is the integer midpoint of the logged low and hi. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 dk::sp lists](2026-12-31-dksp-lists.md) | 05:09 re-read | No new mine. 2105 `dk::sp` lines. 1730 have an empty side list. 375 do not. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 probe k values](2026-12-31-probe-ks.md) | 05:18 re-read | No new mine. 393 mid lines, 378 upper-bound lines, 1350 finding lines. Upper-bound lines use only seven k values. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 returned ranks](2026-12-31-returned-ranks.md) | 05:30 re-read | No new mine. 378 searches. 147 returned 9 or higher and left 3873 unprobed pairs. The 05:25 sentence that said each left 5 was wrong. None returned 8. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 winning-rank lines](2026-12-31-winning-rank-lines.md) | 05:37 re-read | No new mine. 378 winning-rank lines, matching the found-upper count on every file. 180 `m =` lines. Not a pairing. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 winning-rank steps](2026-12-31-winning-rank-steps.md) | 05:44 re-read | No new mine. On every file the histograms match with a step of at most one. 27 one-above steps. Not a pairing. Side 32 still unmeasured. Not a rate. |
| [2026-12-31 step versus m](2026-12-31-step-versus-m.md) | 06:04 reading | No new mine. On the seven one-above files the source rank has equal returned and `m =` counts. The larger counts at 1, 4, 9, and 25 are on six other files. Not a pairing. |
| [2026-12-31 trio r13](2026-12-31-trio-r13.md) | 06:09 mine | One host. Isolated block counts 31, 28, and 27. Healed sink equal at block counts 86, 59, and 86. Highest virtual-parent blue score 31. |
| [2026-12-31 trio lower work](2026-12-31-trio-lower-work.md) | 06:14 mine | One host. Isolated block counts 33, 27, and 27. Sink comparison false after the wait. Next block selected blue score 27 against a parent at 33. |
| [2026-12-31 trio score 20](2026-12-31-trio-score-20.md) | 06:18 mine | One host. Isolated block counts 31, 30, and 20. Equal sink at block count 81. Next block selected blue score 20 against a parent at 31. |
| [2026-12-31 trio score 20 repeat](2026-12-31-trio-score-20-repeat.md) | 06:27:07 mine | One host. Isolated block counts 30, 30, and 20. Equal sink at block count 80. Next block selected blue score 20 against a parent at 30. |
