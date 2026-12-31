# Mini trio, largest side 33 with equal shorts 27, equal sink, lower-work parent

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Closed lab. One host. A fresh datadir. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 07:18:01 +01:00.

The plan line at 07:16:59 recorded a wanted long side of 33, short target 27, 1 thread, and no throttle. Free physical memory on that line was 1740 MB. Free disk on that line was 331.61 GB. Attempt 1 found the data directory absent and logged a public-address line count of 0. There is no miss line. The accept line required the long count and both short counts to equal their targets.

| Process | Mine stop | Block count | Target |
| --- | --- | ---: | ---: |
| 1 | 07:17:24 | 33 | 33 |
| 2 | 07:17:39 | 27 | 27 |
| 3 | 07:17:52 | 27 | 27 |

The isolated read at 07:17:52 recorded those block counts. The accept line recorded long side 33 and shorts 27 and 27.

The healed read at 07:17:58 recorded block count 87, header count 87, and virtual DAA 87 on all three processes. Tip counts were 3. Virtual-parent counts were 3. Peer counts were 2, 1, and 1. Each reported synced. The script's sink flag was true. 87 equals 33 + 27 + 27. This page does not say that sum is the block list.

The three virtual parents had blue scores 33, 27, and 27, in that log order, and DAA scores 32, 26, and 26. Each blue-work length was 48.

The next mine stopped at 07:17:59 with blockCount 88. The read at 07:18:01 recorded block count 88 and DAA 88 on all three processes. Tip counts were 1. Virtual-parent counts were 1. Each added-chain count was 1. On each process that block had 3 parents, blue score 88, DAA 87, 61 blues, 0 reds, selected-parent blue score 27, and max parent blue score 33. The parent blue scores were 27, 33, and 27. The script's work comparison was LOWER_WORK. Two parents shared blue score 27. The script recorded that the selected hash was not the smaller of those two.

The run recorded at 06:58:56 isolated 33, 26, and 26 and stored a lower-work parent at blue score 26. Two parents shared that score, and the selected hash was not the smaller of those two. The run recorded at 07:15:14 isolated 33, 28, and 28 and stored the max-work parent at blue score 33. One parent had that score. The run recorded at 07:02:42 isolated 33, 29, and 29 and also stored the max-work parent at blue score 33. This run isolated 33, 27, and 27 and stored a lower-work parent at blue score 27. On these four equal-short runs the stored class differs between equal shorts 27 and equal shorts 28. This page does not say the short-side length caused the class. It does not say a later run at these lengths stores the same class.

The summary marker line recorded these node-log counts. Process 1: `m =` 30 three times and 31 four times, 16 winning-rank lines. Process 2: `m =` 28 three times and 31 four times, 16 winning-rank lines. Process 3: `m =` 22 three times and 31 four times, 10 winning-rank lines. Each marker line recorded public 0. This page does not attach an `m =` line to the stored block. None of those summary groups is `m = 33` or `m = 27`.

Three alive lines at 07:18:01 recorded the protected processes. The done line at 07:18:01 recorded free physical memory 1612 MB. An independent read, recorded on this page at 2026-12-31 07:19:26 +01:00, agreed with the isolated counts, the healed block count 87, the sink flag, the virtual-parent blue scores, the later block's fields, the marker groups, and that the done line records the free-memory figure while the alive lines are the lines before it. The joiner was left running.

## What this does not say

It does not say every chain whose longest side is 33 stores a lower-work parent. The 07:15:14 block, with equal shorts 28 and 28, stored the max-work parent on this host. It does not say the equal sink caused the block counts to match. It does not say the three LOWER_WORK lines are one shared block identity beyond the logged fields above. It does not say the selected hash among equal blue scores is the smaller hash. The flag on this block recorded the other way.
