# Mini re-read, the integer search returned 378 ranks

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same stdout logs as the scan-classes page, Mini runs 2 through 9, three processes each. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 05:25:37 +01:00.

Each search logs `Finding upper bound k = 0` once. The lines after that follow `RankSearcher::search`: a found line only when the probe returns a value, a miss that is not logged, then midpoint lines for the binary search. Overlapping searches are separated by giving each line to the oldest open search that can take it. A binary miss is inferred only when no open search can take the line. All 24 files parse. No line is left over. The most searches open at once is 4.

There are 378 searches. That equals the 378 found-upper lines. The returned rank is the last successful probe.

| Returned rank | Searches | An integer below it was not probed |
| ---: | ---: | --- |
| 0 | 210 | no |
| 1 | 18 | no |
| 4 | 3 | no |
| 9 | 6 | yes |
| 10 | 3 | yes |
| 11 | 12 | yes |
| 16 | 6 | yes |
| 19 | 15 | yes |
| 25 | 6 | yes |
| 26 | 6 | yes |
| 28 | 3 | yes |
| 29 | 12 | yes |
| 30 | 3 | yes |
| 31 | 3 | yes |
| 33 | 12 | yes |
| 34 | 12 | yes |
| 36 | 18 | yes |
| 39 | 12 | yes |
| 80 | 3 | yes |
| 90 | 3 | yes |
| 94 | 12 | yes |
| Total | 378 | 147 yes |

231 searches probed every integer below the returned rank. 210 of those returned 0, so that set is empty. 18 returned 1. 3 returned 4. The other 147 returned 9 or higher, and each of those 147 left 5 unprobed. These logs do not return 8. The applied note of 19 Nov 2026 says the integer search can return 8 without testing 5. These logs show the same kind of skip at the 147 higher ranks, not at 8.

## What this does not say

It does not say an unprobed integer would have failed the test. The search did not evaluate it. It does not say the oldest-open rule is the only way to pair overlapping lines. It does not say the returned rank is a stored blue score. These 378 are not the 357 well-formed stretches on the rank-search page. A side of length 32 is still unmeasured. Free physical memory at 05:22:42 was 1179 MB, so that mine stays waiting.
