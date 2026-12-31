# Mini re-read, the winning rank is the side's own rank

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same 357 well-formed probe stretches as the rank-search page, Mini runs 2 through 9. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 04:03:19 +01:00.

On this pin the winning-rank line is the winning side's own rank. That rank is the returned rank, or one above it when the winner was added by the extra pass. A one-side result still logs that line, and the value is that side's rank.

The line counted here is the first winning-rank line after the stretch and before the next `Finding upper bound k = 0`. 343 stretches have that line. 14 do not. No attached line is anything other than the returned rank or one above it.

Of the 166 stretches that are followed by an `m =` line, 134 have a winning rank equal to the returned rank, and 27 have a winning rank one above it. The other 5 return 0 and have no winning-rank line before the next search. Run 6 has 2 of those, run 7 has 1, and run 8 has 2.

The 27 lines sit at these returned ranks:

| Run | Returned rank | One above | Equal to the returned rank |
| ---: | ---: | ---: | ---: |
| 2 | 10 | 3 | 0 |
| 4 | 30 | 3 | 0 |
| 4 | 39 | 12 | 0 |
| 6 | 25 | 3 | 0 |
| 6 | 26 | 3 | 3 |
| 9 | 28 | 3 | 0 |

Run 4's twelve stretches that return 39 are followed by winning rank 40. The run 4 page already logged that stored parent at rank 40.

Of the 191 stretches with no `m =` line, 182 have a winning rank equal to the returned rank. The other 9 return 0 and have no winning-rank line before the next search. Run 3 has 1, run 6 has 4, run 7 has 1, and run 8 has 3.

## What this does not say

It does not name the winning chain. It does not change a stored parent. It does not give a winning rank to the 14 stretches that have no such line before the next search. A side of length 32 is still unmeasured. Free physical memory at 04:01 was 1522 MB, so that mine stays waiting.

An independent read finished at 2026-12-31 04:08:24 +01:00. It agreed with the 343 and 14 split, the 134, 27, and 5 multi-side counts, the one-above rows, and the 182 and 9 one-side counts.
