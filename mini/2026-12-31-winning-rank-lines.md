# Mini re-read, 378 winning-rank lines

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same stdout logs as the returned-ranks page, Mini runs 2 through 9, three processes each. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 05:37:31 +01:00.

On this pin, `rank` logs one `Dagknight conflict … winning rank` line after `RankSearcher::search` returns. The integer is the winning side's own rank. `tie_break` logs one `dk::tiebreak: m =` line only when more than one group remains. The `m` in that line is the rank the search returned.

378 lines contain both `Dagknight conflict ` and `winning rank`. None contain `winning rank` without `Dagknight conflict `. On each of the 24 files that count equals the found-upper lines and the lines `Finding upper bound k = 0`. By run those counts are 39, 55, 36, 39, 54, 71, 45, and 39.

| Run | Process | Winning-rank lines | `m =` lines |
| ---: | ---: | ---: | ---: |
| 2 | 1 | 13 | 4 |
| 2 | 2 | 16 | 7 |
| 2 | 3 | 10 | 4 |
| 3 | 1 | 14 | 8 |
| 3 | 2 | 17 | 5 |
| 3 | 3 | 24 | 9 |
| 4 | 1 | 10 | 7 |
| 4 | 2 | 13 | 4 |
| 4 | 3 | 13 | 7 |
| 5 | 1 | 13 | 7 |
| 5 | 2 | 16 | 7 |
| 5 | 3 | 10 | 7 |
| 6 | 1 | 15 | 9 |
| 6 | 2 | 17 | 8 |
| 6 | 3 | 22 | 13 |
| 7 | 1 | 25 | 13 |
| 7 | 2 | 27 | 12 |
| 7 | 3 | 19 | 13 |
| 8 | 1 | 12 | 6 |
| 8 | 2 | 19 | 10 |
| 8 | 3 | 14 | 5 |
| 9 | 1 | 10 | 4 |
| 9 | 2 | 13 | 4 |
| 9 | 3 | 16 | 7 |
| Total |  | 378 | 180 |

180 lines match `dk::tiebreak: m =`. No other line matches `m =`. By run the `m =` counts are 15, 22, 18, 21, 30, 38, 21, and 15. 142 other lines contain `Dagknight conflict ordered parents` and do not contain a winning rank. The parent-set page recorded 0 parent-change retries. This page does not pair those 142 lines to that page's 142 selected-candidate lines.

The integers on the 378 winning-rank lines are 0 (210), 1 (18), 4 (3), 9 (6), 11 (15), 16 (6), 19 (15), 25 (3), 26 (6), 27 (3), 29 (15), 31 (6), 33 (12), 34 (12), 36 (18), 40 (12), 80 (3), 90 (3), and 94 (12).

The integers on the 180 `m =` lines are 0 (30), 1 (12), 10 (3), 11 (12), 16 (6), 19 (15), 25 (3), 26 (6), 28 (3), 29 (12), 30 (3), 31 (3), 33 (12), 34 (12), 36 (18), 39 (12), 80 (3), 90 (3), and 94 (12).

The returned-rank page's 378 searches, which are a pairing of probe lines and not these log lines, use 0 (210), 1 (18), 4 (3), 9 (6), 10 (3), 11 (12), 16 (6), 19 (15), 25 (6), 26 (6), 28 (3), 29 (12), 30 (3), 31 (3), 33 (12), 34 (12), 36 (18), 39 (12), 80 (3), 90 (3), and 94 (12). For 10, 11, 16, 19, 26, 28, 29, 30, 31, 33, 34, 36, 39, 80, 90, and 94 the `m =` count equals that returned-rank count. The other returned-rank counts are 0 (210 against 30 `m =` lines), 1 (18 against 12), 4 (3 against 0), 9 (6 against 0), and 25 (6 against 3). Winning rank 27 and winning rank 40 do not appear as an `m =` integer or as a returned rank. Returned ranks 10, 28, 30, and 39 do not appear as a winning-rank integer.

An independent read, written up at 2026-12-31 05:42:16 +01:00, agreed with 378 winning-rank lines, that histogram, 0 lines that contain `winning rank` without `Dagknight conflict `, the per-file match, the by-run totals 39, 55, 36, 39, 54, 71, 45, and 39, 180 `m =` lines, that histogram, 0 other `m =` lines, the by-run totals 15, 22, 18, 21, 30, 38, 21, and 15, and the 24 per-file pairs.

## Per-file `m =` counts

Counted at 2026-12-31 05:52:02 +01:00. On each of the 24 files, at every integer, the `m =` count is at most the returned-rank count from the oldest-open pairing. The differences sum to 198, which is 378 minus 180. They sit only at five integers: 180 at 0, 6 at 1, 3 at 4, 6 at 9, and 3 at 25.

| Run | Process | Returned-rank count minus the `m =` count |
| ---: | ---: | --- |
| 2 | 1 | 0, nine |
| 2 | 2 | 0, nine |
| 2 | 3 | 0, three; 9, three |
| 3 | 1 | 0, six |
| 3 | 2 | 0, twelve |
| 3 | 3 | 0, fifteen |
| 4 | 1 | 0, three |
| 4 | 2 | 0, nine |
| 4 | 3 | 0, six |
| 5 | 1 | 0, six |
| 5 | 2 | 0, nine |
| 5 | 3 | 0, three |
| 6 | 1 | 0, six |
| 6 | 2 | 0, nine |
| 6 | 3 | 0, nine |
| 7 | 1 | 0, nine; 1, three |
| 7 | 2 | 0, twelve; 25, three |
| 7 | 3 | 0, three; 9, three |
| 8 | 1 | 0, three; 1, three |
| 8 | 2 | 0, nine |
| 8 | 3 | 0, six; 4, three |
| 9 | 1 | 0, six |
| 9 | 2 | 0, nine |
| 9 | 3 | 0, nine |

An independent read, written up at 2026-12-31 06:01:36 +01:00, agreed. No file failed to parse. No file had an `m =` count above the returned-rank count at any integer. The differences sum to 198 and sit only at 0 (180), 1 (6), 4 (3), 9 (6), and 25 (3).

## What this does not say

It does not match a winning-rank line to a search, or an `m =` line to a search. Equal counts are not that match. The 198 is a difference of counts, not 198 identified searches. It does not say the 12 winning ranks of 40 are the 12 searches that returned 39. The winning-rank page's 343 is a count of stretches that had an attached line, not this line count. It does not say a logged winning rank of 27 is two above a returned rank. A side of length 32 is still unmeasured. Free physical memory at 05:34 was 1075 MB, so that mine stays waiting.
