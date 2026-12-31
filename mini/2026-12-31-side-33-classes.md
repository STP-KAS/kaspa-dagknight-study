# Mini reading, largest side 33 is not one stored parent

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 06:52:20 +01:00.

Run 6 stored a lower-work parent. Its isolated block counts were 31, 26, and 26, and the selected-parent blue score on the merge was 26. Runs 8 and 9 stored the max-work parent at largest side 33. Run 8's other block counts were 30 and 31. Run 9's other block counts were 29 and 29. Both of those heals reported one sink. The pages that put the change between largest side 31 and largest side 33 are about those runs.

The run recorded at 06:15:25 is a different read. Its isolated block counts were 33, 27, and 27. The healed read 181 seconds after the restart had block counts 87, 60, and 87, and the sink comparison was false. Process 1's virtual-parent blue scores on that read were 33, 27, and 27. The next block, read on all three processes, had 3 parents, 0 reds, selected-parent blue score 27, max parent blue score 33, and verdict LOWER_WORK. That page does not treat the three LOWER_WORK lines as one shared block identity beyond those fields. This page does not either.

A max parent blue score of 33 has been logged on an equal-sink heal as the selected parent, and on this unequal-sink read as the parent that was not selected. Those are two reads. This page does not say every chain whose longest side is 33 stores the same parent. It does not move the equal-sink bracket from runs 6, 8, and 9. A side of length 32 on an equal-sink heal is still unmeasured here.

## What this does not say

It does not say the short-side lengths caused either verdict. It does not say the false sink comparison caused the LOWER_WORK line. It does not say the 181 second wait is why the sink strings differed. It does not recount winning-rank lines.
