# Mini trio, selected parent blue score 20, repeated targets

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Closed lab. One host. A fourth three-process run. The targets were the same as the third run. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 06:27:07 +01:00.

The plan line at 06:20:05 recorded targets 30, 30, and 20, 1 thread, and no throttle. Free physical memory on that line was 2350 MB. The public-address line count was 0.

| Process | Mine stop | Block count | Target |
| --- | --- | ---: | ---: |
| 1 | 06:20:18 | 30 | 30 |
| 2 | 06:20:31 | 30 | 30 |
| 3 | 06:20:43 | 20 | 20 |

The isolated read at 06:20:43 recorded those block counts, matching header counts and DAA scores, 1 tip, 1 virtual parent, and 0 peers on each process.

The restarted processes logged their start at 06:20:46. The healed read at 06:20:49 recorded block count 80, header count 80, and DAA 80 on all three processes. Tip counts were 3. Peer counts were 2, 1, and 1. Each reported synced. The sink comparison was true. 80 equals 30 + 30 + 20. This page does not say that sum is the block list.

The first process's three virtual parents had blue scores 30, 20, and 30, in that log order, and DAA scores 29, 19, and 29. Each blue-work length was 48.

One more block was mined. The stop line at 06:20:51 recorded blockCount 81. The read at 06:20:53 recorded block count 81 on all three processes. Each added-chain count was 1. On each process that block had 3 parents, blue score 81, DAA 80, 61 blues, 0 reds, selected-parent blue score 20, and max parent blue score 30. The script's work comparison on each process was LOWER_WORK.

The done line at 06:20:53 recorded the protected processes alive and free physical memory 2248 MB.

The appended log on each process was counted at 06:27:07. A line is in the later slice when its timestamp is at or after 06:20:46. Process 1 has four winning-rank lines before that second, each integer 0, and four `m =` lines at 0. At or after that second it has winning rank 0 three times and 28 seven times, and `m =` at 28 three times. Processes 2 and 3 have no winning-rank line and no `m =` line before that second. Process 2 then has winning rank 0 seven times, 27 three times, and 28 four times, and one `m =` line at 0. Process 3 then has winning rank 0 ten times, 23 three times, and 28 four times, and `m =` at 0 once and at 23 three times. The whole-file totals are 14, 14, and 17 winning-rank lines, and the `m =` groups are 0 four times and 28 three times, then 0 once, then 0 once and 23 three times. Those totals match the marker line. No line logs `winning rank` without an integer. No other line logs `m =`. On process 3 the count at 23 is 3 in both histograms. Process 1's later slice has seven winning ranks of 28 and three `m =` lines at 28. Process 2 has no `m =` line at 27 or at 28. These equal counts are not a pairing of a line to a block. A count of the restarted-process logs matched the later slice. An independent read of the same three appended logs agreed with those earlier and later histograms, with no unstamped matching line and no other `m =` line.

## What this does not say

It does not say the lowest blue score is the selected parent. On this block the selected-parent blue score was 20 and the max parent blue score was 30. The previous block on this host had virtual-parent blue scores 20, 31, and 30, selected-parent blue score 20, and max parent blue score 31. An earlier block had selected-parent blue score 31, which was also the max parent blue score, and the script recorded MAX_WORK. Another had selected-parent blue score 27 against a max parent blue score of 33, and the script recorded LOWER_WORK. These are four blocks. This page does not say which score the next block will select. It does not say the repeated targets caused the repeated selected-parent blue score. The earlier run of these targets isolated block counts 31, 30, and 20. This run isolated 30, 30, and 20. A line timestamped 06:20:46 is in the later slice. This page does not say that second is a clean process boundary. It does not attach a winning-rank line to the later block.
