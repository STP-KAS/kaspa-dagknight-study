# Mini re-read, the logged parent sets matched

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same stdout logs as the scan-classes page, Mini runs 2 through 9, three processes each. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 05:00:56 +01:00.

These lines are the sink-search comparison in `sink_search_algorithm_v2`. They are not the 149 gap-free tie-breaks. On this pin the flag `ne` is whether the virtual-parent set, with the selected candidate removed, differs from the conflict-ordered parent set. A difference retries DAG Knight with the new tips. This count reads the logged flag. It does not compare the hashes again.

| Run | `ne: false` | Empty list | Opened list | Selected candidate | Split point |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2 | 15 | 3 | 12 | 15 | 15 |
| 3 | 19 | 3 | 16 | 19 | 19 |
| 4 | 14 | 3 | 11 | 14 | 14 |
| 5 | 18 | 6 | 12 | 18 | 18 |
| 6 | 23 | 9 | 14 | 23 | 23 |
| 7 | 23 | 3 | 20 | 23 | 23 |
| 8 | 15 | 3 | 12 | 15 | 15 |
| 9 | 15 | 3 | 12 | 15 | 15 |
| Total | 142 | 33 | 109 | 142 | 142 |

142 lines log `ne: false`. Zero lines log `ne: true`. Zero lines log the parent-change retry. Zero lines log an invalid UTXO candidate. Zero lines log a finality violation. On each run the `ne: false` count equals the selected-candidate count and the split-point count. 33 of the ordered-parent lines are the empty list. The other 109 open a list.

An independent read, recorded here at 2026-12-31 05:05:40 +01:00, returned nine counts: 33, 0, 0, 0, 0, 142, 142, 33, and 109. Those are the one-line `parents_no_sp` plus `ne: false` lines, the `ne: true` lines, the parent-change lines, the invalid-UTXO lines, the finality lines, the selected-candidate lines, the split-point lines, the empty ordered-parent lines, and the opened lists. The one-line flag count is 33 because an empty set is printed on one line. The other 109 flags sit on the closing line of a multiline record. 33 + 109 = 142. A direct split of the `ne: false` lines agrees: 33 contain `parents_no_sp` and 109 do not.

## What this does not say

It does not say the retry branch is absent from the pin. The branch is in the code, and these logs did not take it. It does not say a later run will log the same flag. It does not name a parent. A side of length 32 is still unmeasured. Free physical memory at 05:00:18 was 1231 MB, so that mine stays waiting. Desk run 44, a second dial at walk tip 255 with no IBD line and a fresh store of 37 coloring rows, was not repeated here.
