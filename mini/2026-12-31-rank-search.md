# Mini re-read, the rank search returns its last success

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same stdout logs as the scan-window re-read, Mini runs 2 through 9. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 03:47:04 +01:00.

On this pin `RankSearcher` probes 0, then 1, then 2, 4, 8, and so on, until one of those widths succeeds. It then probes the integer midpoint of the current low and high. A success narrows the high end to that midpoint. A miss is not logged, and the low end moves to one past the midpoint. The returned rank is the last success.

A stretch here is the probe lines from `Finding upper bound k = 0` up to the next such line, or up to the next `m =` line, whichever comes first. Other log lines may sit between those markers. 357 stretches match that ladder, including the logged midpoint's low and high. This count is not the 180 `m =` lines and not the 149 gap-free stanzas.

166 of those stretches have an `m =` line as the next marker, and that value equals the returned rank. None differ.

| Run | Returned rank | Stretches whose next marker is that same `m` |
| ---: | ---: | ---: |
| 2 | 10 | 3 |
| 2 | 11 | 12 |
| 3 | 0 | 2 |
| 3 | 80 | 3 |
| 3 | 90 | 3 |
| 3 | 94 | 12 |
| 4 | 1 | 3 |
| 4 | 30 | 3 |
| 4 | 39 | 12 |
| 5 | 16 | 6 |
| 5 | 19 | 15 |
| 6 | 0 | 8 |
| 6 | 25 | 3 |
| 6 | 26 | 6 |
| 6 | 29 | 12 |
| 7 | 0 | 10 |
| 7 | 1 | 9 |
| 7 | 36 | 9 |
| 8 | 0 | 5 |
| 8 | 31 | 3 |
| 8 | 34 | 12 |
| 9 | 28 | 3 |
| 9 | 33 | 12 |

The other 191 matching stretches have no `m =` line before the next search. The tie-break log runs only when more than one side remains, so a one-side result has no `m =` line. This page does not name that side.

| Run | Returned rank | Stretches with no `m =` line |
| ---: | ---: | ---: |
| 2 | 0 | 21 |
| 2 | 9 | 3 |
| 3 | 0 | 30 |
| 4 | 0 | 18 |
| 5 | 0 | 18 |
| 6 | 0 | 22 |
| 7 | 0 | 24 |
| 7 | 1 | 3 |
| 7 | 9 | 2 |
| 7 | 25 | 3 |
| 8 | 0 | 17 |
| 8 | 1 | 3 |
| 8 | 4 | 3 |
| 9 | 0 | 24 |

14 of the 180 `m =` lines are not one of the 166. Two are run 3 `m = 0`, one is run 6 `m = 0`, one is run 7 `m = 0`, nine are run 7 `m = 36`, and one is run 8 `m = 0`. Those probe lines overlap another search or stop early. This page does not assign them a returned rank.

The winning-rank line later in the same conflict is the winning side's own rank. It can be one above the returned rank. This page does not tabulate those lines.

## What this does not say

It does not change a stored parent. It does not say a one-side result is the max-work chain. A side of length 32 is still unmeasured. Free physical memory at 03:42:05 was 1331 MB, so that mine stays waiting.

An independent read finished at 2026-12-31 03:59:26 +01:00. It agreed with the 357 stretches, the 166 and 191 split, both tables, and that 14 `m =` lines are outside that pairing.
