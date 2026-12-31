# Mini re-read, the integer search returned 378 ranks

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same stdout logs as the scan-classes page, Mini runs 2 through 9, three processes each. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 05:25:37 +01:00. The unprobed counts were re-measured at 2026-12-31 05:30:43 +01:00 on the same 378 searches.

Each search logs `Finding upper bound k = 0` once. The lines after that follow `RankSearcher::search`: a found line only when the probe returns a value, a miss that is not logged, then midpoint lines for the binary search. Overlapping searches are separated by giving each line to the oldest open search that can take it. A binary miss is inferred only when no open search can take the line. All 24 files parse. No line is left over. The most searches that still needed a later line is 3. A count that includes a search on the line that closes it reaches 4. The one time it reaches 4 is run 7, process 1, and three of those four are already done on that line.

There are 378 searches. That equals the 378 found-upper lines. The returned rank is the last successful probe.

| Returned rank | Searches | Unprobed integers below the rank | Other probed integers below the rank |
| ---: | ---: | ---: | --- |
| 0 | 210 | 0 | none |
| 1 | 18 | 0 | none |
| 4 | 3 | 0 | 3 |
| 9 | 6 | 4 | none |
| 10 | 3 | 4 | 9 |
| 11 | 12 | 5 | 10 |
| 16 | 6 | 8 | 12, 14, 15 |
| 19 | 15 | 12 | 18 |
| 25 | 6 | 18 | 24 |
| 26 | 6 | 18 | 24, 25 |
| 28 | 3 | 19 | 24, 26, 27 |
| 29 | 12 | 21 | 24, 28 |
| 30 | 3 | 21 | 24, 28, 29 |
| 31 | 3 | 22 | 24, 28, 30 |
| 33 | 12 | 26 | none |
| 34 | 12 | 26 | 33 |
| 36 | 18 | 27 | 34, 35 |
| 39 | 12 | 30 | 36, 38 |
| 80 | 3 | 68 | 72, 76, 78, 79 |
| 90 | 3 | 79 | 80, 88, 89 |
| 94 | 12 | 82 | 80, 88, 92, 93 |
| Total | 378 | 3873 |  |

231 searches probed every integer below the returned rank. 210 of those returned 0, so that set is empty. 18 returned 1. 3 returned 4, and those 3 also probed 3. The other 147 returned 9 or higher. They account for 3873 unprobed pairs. Within one returned rank, every search left the same integers unprobed.

Every power of two strictly below the returned rank was probed, and so was 0 whenever the returned rank is greater than 0. The searches also probed the integers in the last column. Every other integer below the rank was not probed. The last column is empty at returned ranks 0, 1, 9, and 33.

The sentence written at 05:25:37 said each of those 147 left 5 unprobed. That sentence is wrong. The counter behind it incremented when the integer 5 was unprobed, and 5 is unprobed in all 147. Only the 12 searches that returned 11 left exactly five integers unprobed, and those five are 3, 5, 6, 7, and 9. All 147 left 3, 5, 6, and 7 unprobed. These logs do not return 8. The applied note of 19 Nov 2026 says the integer search can return 8 without testing 5. These logs leave 5 unprobed on every search that returned 9 or higher.

An independent read, written up at 2026-12-31 05:36:39 +01:00, reported 378 searches, 0 files that failed to parse, the same returned-rank counts, 231 searches that probed every integer below the rank, and 147 that did not. It reported 3 searches open at once. That is the still-needed count above. It also said those 147 left 5 unprobed. This page does not use that phrase as the unprobed count. The counts re-measured at 05:30:43 are the ones in the table.

A second independent read, written up at 2026-12-31 05:45:12 +01:00, agreed with that table. It reported 378 searches, 0 failed files, 3 searches that still needed a later line, the same returned-rank counts, one unprobed set on every search of a given rank, the unprobed counts and the other probed integers in the table, no power of two left unprobed below a returned rank, 12 searches that left exactly five integers, 147 searches that left the integer 5 unprobed, and 3873 unprobed pairs.

## What this does not say

It does not say an unprobed integer would have failed the test. The search did not evaluate it. On this search a later success is at a smaller k, so a probed integer strictly below the returned rank is not a successful probe. The log does not print that probe. It does not say the oldest-open rule is the only way to pair overlapping lines. It does not say the returned rank is a stored blue score. These 378 are not the 357 well-formed stretches on the rank-search page. A side of length 32 is still unmeasured. Free physical memory at 05:22:42 was 1179 MB, so that mine stays waiting.
