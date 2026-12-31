# Mini re-read, most logged selected-parent calls have an empty side list

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same stdout logs as the scan-classes page, Mini runs 2 through 9, three processes each. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 05:09:47 +01:00.

`dk::sp` is the line this pin logs when a DAG Knight call returns a selected parent and its conflict-ordered parent list. An empty list means that call added no non-winning side. These lines are not the 142 sink-search comparisons and not the 149 gap-free tie-breaks.

| Run | Empty list | Non-empty list |
| --- | ---: | ---: |
| 2 | 79 | 39 |
| 3 | 505 | 55 |
| 4 | 229 | 36 |
| 5 | 135 | 39 |
| 6 | 193 | 51 |
| 7 | 207 | 71 |
| 8 | 191 | 45 |
| 9 | 191 | 39 |
| Total | 1730 | 375 |

1730 + 375 = 2105. That is every `dk::sp` line in these logs.

An independent read agreed. This sentence was written at 2026-12-31 05:16:35 +01:00. It agreed: 1730 empty lists, 375 non-empty lists, the same by-run totals, and every `dk::sp` line is one of those two forms.

## What this does not say

It does not say the 375 non-empty lists are stored merges. It does not name a parent. A side of length 32 is still unmeasured. Free physical memory at 05:09:47 was 1171 MB, so that mine stays waiting. The joiner is still the same process. The other host's devnet port was closed at the 04:57:38 check, and this page does not add a later dial.
