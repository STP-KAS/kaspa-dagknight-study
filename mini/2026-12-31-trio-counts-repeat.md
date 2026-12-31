# Mini trio, the 69 and 47 block counts again

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Closed lab. One host. A fresh datadir. The targets were the same as the run recorded at 06:36:45. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 06:41:24 +01:00.

The line at 06:39:23 recorded the data directory absent. The plan line at 06:39:23 recorded targets 22, 25, and 22, 1 thread, and no throttle. Free physical memory on that line was 2519 MB. The public-address line count was 0.

The isolated read at 06:39:52 recorded block counts 22, 25, and 22. Header counts and DAA scores matched. Each process had 1 tip, 1 virtual parent, and 0 peers.

The restarted processes logged their start at 06:39:54. The healed read at 06:39:58 recorded block counts 69, 47, and 69. Header counts and virtual DAA scores were the same three numbers. Tip counts were 3, 2, and 3. Virtual-parent counts were 3, 2, and 3. Peer counts were 2, 1, and 1. Each reported synced. The script's sink flag was true. That flag compares sink strings. 69 equals 22 + 25 + 22. 47 equals 25 + 22. This page does not say those sums are the blocks on the node.

Process 1's three virtual parents had blue scores 22, 22, and 25, in that log order, and DAA scores 21, 21, and 24. Each blue-work length was 48. The earlier run's log order was 22, 25, and 22.

The next mine stopped at 06:39:59 with blockCount 70. The read at 06:40:01 recorded block count 70 and DAA 70 on all three processes. Each added-chain count was 1. Process 2's block count changed from 47 to 70. On each process the added block had 3 parents, blue score 70, DAA 69, 45 blues, 0 reds, selected-parent blue score 25, and max parent blue score 25. The script's work comparison was MAX_WORK.

The done line at 06:40:01 recorded the protected processes alive and free physical memory 2470 MB.

## What this does not say

It does not say the second run makes the 47 a property of these targets. It records the same block counts as the run at 06:36:45. The virtual-parent blue-score order was not the same. An earlier healed read on this host had block counts 86, 59, and 86, and 59 equals 31 + 28. Another had 87, 60, and 87, and 60 equals 33 + 27, and that sink flag was false. This page does not say those sums are a block list. It does not recount winning-rank lines. It does not say the separate getBlockDagInfo calls caused the 47.
