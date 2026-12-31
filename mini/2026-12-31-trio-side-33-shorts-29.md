# Mini trio, largest side 33 with shorts 29, equal sink, max-work parent

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Closed lab. One host. A fresh datadir. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 07:02:42 +01:00.

The plan line at 07:01:44 recorded a wanted long side of 33, short target 29, 1 thread, and no throttle. Free physical memory on that line was 2116 MB. Free disk on that line was 330.75 GB. The public-address line count was 0. Attempt 1 found the data directory absent and used long target 33. There is no miss line.

| Process | Mine stop | Block count | Target |
| --- | --- | ---: | ---: |
| 1 | 07:02:01 | 33 | 33 |
| 2 | 07:02:17 | 29 | 29 |
| 3 | 07:02:33 | 29 | 29 |

The isolated read at 07:02:34 recorded those block counts. The accept line recorded long side 33 and shorts 29 and 29.

The processes restarted at 07:02:36. The healed read at 07:02:39 recorded block count 91, header count 91, and virtual DAA 91 on all three processes. Tip counts were 3. Virtual-parent counts were 3. Peer counts were 2, 1, and 1. Each reported synced. The script's sink flag was true. 91 equals 33 + 29 + 29. This page does not say that sum is the block list.

Process 1's three virtual parents had blue scores 29, 29, and 33, in that log order, and DAA scores 28, 28, and 32. Each blue-work length was 48.

The next mine stopped at 07:02:40 with blockCount 92. The read at 07:02:42 recorded block count 92 and DAA 92 on all three processes. Each added-chain count was 1. On each process that block had 3 parents, blue score 92, DAA 91, 59 blues, 0 reds, selected-parent blue score 33, and max parent blue score 33. The parent blue scores were 33, 29, and 29. The script's work comparison was MAX_WORK. The script recorded one parent at the selected blue score. The hash flag on that single parent does not compare two hashes.

The run recorded at 06:58:56 isolated 33, 26, and 26 and stored a lower-work parent at blue score 26. This run isolated 33, 29, and 29 and stored the max-work parent at blue score 33. Same largest side. Different short sides. Different stored parent class. Run 9, earlier on this host, also isolated 33, 29, and 29 and stored the max-work parent. Its merge block was logged with blue score 92, a blue list of 59, a red list of length 0, and selected-parent blue score 33. This block has those four fields. This page does not say the two blocks are the same object. Runs 6, the 06:52:28 run, and the 06:58:56 run, all with shorts 26 and 26, stored a lower-work parent at largest sides 31, 32, and 33. This page does not say the short-side length caused the class.

The summary marker line recorded these node-log counts. Process 1: `m =` 0 four times and 32 four times, 14 winning-rank lines. Process 2: `m =` 0 once and 32 four times, 14 winning-rank lines. Process 3: `m =` 0 once and 32 four times, 17 winning-rank lines. This page does not attach an `m =` line to the stored block. None of those summary groups is `m = 33`.

Three alive lines at 07:02:42 recorded the protected processes. The done line at 07:02:42 recorded free physical memory 1960 MB. An independent read agreed with the isolated counts, the healed block count 91, the sink flag, the virtual-parent blue scores, and the later block's fields. It differed on a claim that the done line itself recorded the protected processes. The alive lines are the lines before the done line. The joiner was left running.

## What this does not say

It does not say every chain whose longest side is 33 stores the max-work parent. The 06:58:56 block is a counterexample on this host, with shorts 26 and 26. It does not say shorts of 29 store the max-work parent on a later run. It does not say the equal sink caused the block counts to match. It does not say the three MAX_WORK lines are one shared block identity beyond the logged fields above.
