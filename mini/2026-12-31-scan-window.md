# Mini re-read, witness scan stops at the opening window on the lower-work merges

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. One host. The three loopback logs of Mini runs 2 through 9. Not two machines. Not a rate. The stored parents on those runs are unchanged. A side of length 32 is still unmeasured.

Pin `9e266408ab010890f31fb47a17571628010686e4`. The count finished at 2026-12-31 03:25:10 +01:00. A second pass, started immediately after, keeps a stanza only when the `m =` line is followed by consecutive `dk::tiebreak` lines that include a scanned line, a winner line, and one witness score per logged side. That pass returned the same complete totals.

The joiner from run 1 stayed up and was not one of these logs. At 03:26:21 its block count was 270, its virtual DAA was 270, `isSynced` was false, and the connected-peer list had no address field. The public node and its miner stayed up. Free physical memory at that second was 1171 MB. Free disk at 03:21 was 338 GB.

## What a complete stanza is

On this pin `witness_window` is `ell + 2`. The scan deadline starts at that window. A side's score starts at the horizon and changes only when a visited position witnesses for it. A witness sets the stored start to `horizon - 1 - position`, with position counted from the newest reference block. Score 1 is position `horizon - 2`. Score `-1` is the separate live-at-horizon mark, and it is used only when the horizon cut the reference and the start is still inside the window.

## Max-m stanzas

| Run | Stored parent, already logged | m | Complete stanzas | Sides | F | Horizon | Scanned | `ell + 2` | Scores |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 2 | lower work | 11 | 12 | 2 | 14 | 14 | 7 | 7 | 14 and 14 |
| 5 | lower work | 19 | 15 | 2 | 22 | 22 | 11 | 11 | 22 and 22 |
| 6 | lower work | 29 | 12 | 2 | 32 | 32 | 16 | 16 | 32 and 32 |
| 9 | max work | 33 | 12 | 3 | 34 | 34 | 34 | 18 | one 1, two 34 |
| 8 | max work | 34 | 12 | 3 | 34 | 34 | 34 | 19 | one 1, two 34 |
| 7 | max work | 36 | 9 | 3 | 37 | 37 | 37 | 20 | one 1, two 37 |
| 4 | max work | 39 | 12 | 3 | 41 | 41 | 41 | 21 | one 1, two 41 |
| 3 | max work | 94 | 12 | 3 | 91 | 91 | 91 | 49 | one 1, two 91 |

Runs 2, 5, and 6 each have zero incomplete stanzas at that `m`. On each of those lines the scan length is `ell + 2`, both scores equal the horizon, and the horizon equals F. The scan did not visit the rest of F. Both sides kept the initial score. Run 5's 15 stanzas are the 4, 7, and 4 already split across the three processes. Run 6's 12 include the three at 00:39:27, the stored-block second, and nine at 00:39:24. All twelve have the same scan length.

Runs 3, 4, 8, and 9 each have 12 complete stanzas at that `m` and zero incomplete. Run 7 has 9 complete and 9 that are not complete. Every complete stanza in those five runs scanned the whole reference. The horizon equals F, so `(ell + 2)^2` did not cut it. Exactly one score is 1. The other scores equal the horizon.

The 9 incomplete run 7 lines are `m = 36` lines whose following `dk::tiebreak` lines do not contain both a scanned line and a winner line. That is the overlapping second already logged for the three new tips. This page does not give those nine a scan length.

## One earlier line that does scan the whole reference

Run 5 has 6 complete `m = 16` stanzas and zero incomplete. Three have F of 22, horizon 22, scanned 22, scores 1 and 22. Three have F of 19, horizon 19, scanned 10, scores 19 and 19. `ell` is 8, so `ell + 2` is 10. The three that found a score of 1 continued to the end of F. The three that did not find a witness stopped at the opening window. The run 5 page already split these by process and by F. The scan lengths are the new count. These six are not the stored merge search. The stored merge search is the `m = 19` row above.

## Score `-1`

The nine stdout logs contain 3 lines with a witness score below 0. All three are the run 4 dialer-C `m = 1` lines at 00:22:53, already logged as live at the horizon. No complete stanza in the table above has a negative score.

## What this does not say

The lower-work parent on runs 2, 5, and 6 was already logged. This page adds that those tie-breaks stopped at `ell + 2` with both scores still at the initial horizon value. It does not say a witness sits in the unvisited tail. It does not map a score of 1 onto a block. It does not move the bracket. Largest side 31 stored a lower-work parent. Largest side 33 stored the max-work parent. A side of length 32 is still unmeasured.

On these eight max-m searches, F is one more than the longest isolated side already logged for that run: 14, 22, 32, 34, 34, 37, 41, and 91 against longest sides 13, 21, 31, 33, 33, 36, 40, and 90. That includes runs 2, 5, and 6, where that longest side is not one of the two tie-break sides.

An independent read of these stdout logs finished at 2026-12-31 03:31:12 +01:00. It agreed with the complete-stanza totals, the scan lengths, the run 6 split of 9 lines at 00:39:24 and 3 at 00:39:27, the three negative scores, and the pin formulas `ell + 2` and `horizon - 1 - position`.
