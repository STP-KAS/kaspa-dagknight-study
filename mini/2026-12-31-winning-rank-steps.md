# Mini re-read, the histograms allow 27 steps of one above

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same stdout logs as the winning-rank-lines page, Mini runs 2 through 9, three processes each. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 05:44:34 +01:00.

On this pin the logged winning rank is the winning side's own rank. That rank is the rank the search returned, or one above it when the winner was added by the extra pass. This page does not attach a log line to a search. It compares two histograms on each file: the returned ranks from the oldest-open pairing, and the integers on the winning-rank lines.

On each of the 24 files those two histograms have the same total. There is one way to match them so that every winning rank is the returned rank or one above it. No file needs a step of two or more. No file needs a step downward. Seventeen files need no one-above step. The other seven files need 27 steps in total.

| Run | Process | One-above steps |
| ---: | ---: | --- |
| 2 | 2 | 10 to 11, three |
| 4 | 1 | 30 to 31, three; 39 to 40, four |
| 4 | 2 | 39 to 40, four |
| 4 | 3 | 39 to 40, four |
| 6 | 1 | 25 to 26, three |
| 6 | 2 | 26 to 27, three |
| 9 | 3 | 28 to 29, three |

By run, that is the same returned ranks and the same totals as the winning-rank page's 27 one-above lines: run 2 at 10 (3), run 4 at 30 (3) and at 39 (12), run 6 at 25 (3) and at 26 (3), run 9 at 28 (3). The per-process split is from this histogram match.

An independent read, written up at 2026-12-31 05:50:25 +01:00, agreed. It reported no failed file, the same seven files and the same steps, 27 steps in total, 17 files that need none, and no step of two or more or downward.

## What this does not say

It does not say a particular search produced a particular line. It does not say these 27 steps are the same 27 lines as on the winning-rank page. That page counted attached lines on the 357-stretch cut. These 27 are what the two histograms require. A side of length 32 is still unmeasured. Free physical memory at 05:41 was 1031 MB, so that mine stays waiting.
