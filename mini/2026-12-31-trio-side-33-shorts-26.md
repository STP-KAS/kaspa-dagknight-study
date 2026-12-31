# Mini trio, largest side 33 with shorts 26, equal sink, lower-work parent

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Closed lab. One host. A fresh datadir. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 06:58:56 +01:00.

The plan line at 06:58:00 recorded a wanted long side of 33, short target 26, 1 thread, and no throttle. Free physical memory on that line was 2215 MB. Free disk on that line was 330.79 GB. The public-address line count was 0. Attempt 1 found the data directory absent and used long target 33. There is no miss line.

| Process | Mine stop | Block count | Target |
| --- | --- | ---: | ---: |
| 1 | 06:58:18 | 33 | 33 |
| 2 | 06:58:35 | 26 | 26 |
| 3 | 06:58:48 | 26 | 26 |

The isolated read at 06:58:48 recorded those block counts, matching header counts and DAA scores, 1 tip, 1 virtual parent, and 0 peers on each process. The accept line recorded long side 33 and shorts 26 and 26.

The processes restarted at 06:58:50. The healed read at 06:58:53 recorded block count 85, header count 85, and virtual DAA 85 on all three processes. Tip counts were 3. Virtual-parent counts were 3. Peer counts were 2, 1, and 1. Each reported synced. The script's sink flag was true. 85 equals 33 + 26 + 26. This page does not say that sum is the block list.

Process 1's three virtual parents had blue scores 26, 26, and 33, in that log order, and DAA scores 25, 25, and 32. Each blue-work length was 48.

The next mine stopped at 06:58:54 with blockCount 86. The read at 06:58:56 recorded block count 86 and DAA 86 on all three processes. Each added-chain count was 1. On each process that block had 3 parents, blue score 86, DAA 85, 60 blues, 0 reds, selected-parent blue score 26, and max parent blue score 33. The parent blue scores were 26, 26, and 33. The script's work comparison was LOWER_WORK. The script recorded two parents at the selected blue score, and recorded that the selected hash was not the smaller of those two.

The run recorded at 06:52:28 isolated 32, 26, and 26. Its later block was also LOWER_WORK, selected-parent blue score 26, max parent blue score 32, and the script recorded that the selected hash was the smaller of the two parents at that score. These are two blocks. On one, the selected hash was the smaller of the tied blue scores. On this one, it was not. This page does not say the hash comparison selected the parent. Run 6 isolated 31, 26, and 26 and stored a lower-work parent at blue score 26. On these three equal-sink heals, with short sides 26 and 26, largest sides 31, 32, and 33 all stored a lower-work parent. Runs 8 and 9 stored the max-work parent at largest side 33. Their other block counts were 30 and 31, and 29 and 29. This page does not say those other counts caused the max-work parent.

The summary marker line recorded these node-log counts. Process 1: `m =` 0 once and 30 four times, 11 winning-rank lines. Process 2: `m =` 0 four times and 30 four times, 17 winning-rank lines. Process 3: `m =` 0 once, 26 three times, and 30 four times, 17 winning-rank lines. This page does not attach an `m =` line to the stored block. An independent read agreed at 2026-12-31 07:04:21 +01:00. It agreed with the isolated counts, the healed block count 85, the sink flag, the virtual-parent blue scores, the later block's fields, those node-log histograms, and that none of the six files contains an `m = 33` line or an `m = 32` line.

The done line at 06:58:56 recorded the protected processes alive and free physical memory 2119 MB. The joiner was left running.

## What this does not say

It does not say every chain whose longest side is 33 stores the lower-work parent. It does not say the short sides caused the verdict. It does not say the equal sink caused the block counts to match. It does not say the three LOWER_WORK lines are one shared block identity beyond the logged fields above. It does not say the false hash-minimum on this block and the true hash-minimum on the 06:52:28 block are a rule.
