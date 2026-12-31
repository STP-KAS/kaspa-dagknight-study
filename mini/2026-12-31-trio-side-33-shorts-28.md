# Mini trio, largest side 33 with equal shorts 28, equal sink, max-work parent

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Closed lab. One host. A fresh datadir. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 07:15:14 +01:00.

The plan line at 07:14:22 recorded a wanted long side of 33, short target 28, 1 thread, and no throttle. Free physical memory on that line was 1748 MB. Free disk on that line was 331.64 GB. Attempt 1 found the data directory absent and logged a public-address line count of 0. There is no miss line. The accept line required the long count and both short counts to equal their targets.

| Process | Mine stop | Block count | Target |
| --- | --- | ---: | ---: |
| 1 | 07:14:37 | 33 | 33 |
| 2 | 07:14:53 | 28 | 28 |
| 3 | 07:15:05 | 28 | 28 |

The isolated read at 07:15:05 recorded those block counts. The accept line recorded long side 33 and shorts 28 and 28.

The healed read at 07:15:10 recorded block count 89, header count 89, and virtual DAA 89 on all three processes. Tip counts were 3. Virtual-parent counts were 3. Peer counts were 2, 1, and 1. Each reported synced. The script's sink flag was true. 89 equals 33 + 28 + 28. This page does not say that sum is the block list.

The three virtual parents had blue scores 33, 28, and 28, in that log order, and DAA scores 32, 27, and 27. Each blue-work length was 48.

The next mine stopped at 07:15:12 with blockCount 90. On each process the block line at 07:15:14 had 3 parents, blue score 90, DAA 89, 57 blues, 0 reds, selected-parent blue score 33, and max parent blue score 33. The parent blue scores were 33, 28, and 28. The script's work comparison was MAX_WORK. The script recorded one parent at the selected blue score. The hash flag on that single parent does not compare two hashes.

The run recorded at 06:58:56 isolated 33, 26, and 26 and stored a lower-work parent at blue score 26. The run recorded at 07:02:42 isolated 33, 29, and 29 and stored the max-work parent at blue score 33, with 59 blues and 0 reds. This run isolated 33, 28, and 28 and stored the max-work parent at blue score 33, with 57 blues and 0 reds. Same largest side. Different equal short sides. Different stored parent class between the shorts-26 run and this run. Equal shorts of 27 and 27 remain unmeasured. The run recorded at 07:07:23 isolated 33, 28, and 29, which is not this equal pair, and also stored a max-work parent. This page does not say the short-side length caused the class.

The summary marker line recorded these node-log counts. Process 1: `m =` 0 five times, 27 three times, and 32 four times, 18 winning-rank lines. Process 2: `m =` 0 twice and 32 four times, 15 winning-rank lines. Process 3: `m =` 0 five times, 29 three times, and 32 four times, 21 winning-rank lines. Each marker line recorded public 0. This page does not attach an `m =` line to the stored block. None of those summary groups is `m = 33` or `m = 28`.

Three alive lines at 07:15:14 recorded the protected processes. The done line at 07:15:14 recorded free physical memory 1733 MB. An independent read, recorded on this page at 2026-12-31 07:16:39 +01:00, agreed with the isolated counts, the healed block count 89, the sink flag, the virtual-parent blue scores, the later block's fields, the marker groups, and that the done line records the free-memory figure while the alive lines are the lines before it. The joiner was left running.

## What this does not say

It does not say every chain whose longest side is 33 stores the max-work parent. The 06:58:56 block, with equal shorts 26 and 26, is a counterexample on this host. It does not measure equal shorts of 27 and 27. It does not say the equal sink caused the block counts to match. It does not say the three MAX_WORK lines are one shared block identity beyond the logged fields above.
