# Mini trio, target 32 landed at 33, selected parent blue score 27

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Closed lab. One host. A second three-process run, same shape as the run whose highest tip blue score was 31. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 06:15:25 +01:00.

The plan line at 06:10:11 recorded targets 32, 27, and 27, 1 thread, and no throttle. Free physical memory at that line was 2055 MB. The public-address line count was 0.

| Process | Mine start | Mine stop | Block count | Target |
| --- | --- | --- | ---: | ---: |
| 1 | 06:10:12 | 06:10:26 | 33 | 32 |
| 2 | 06:10:26 | 06:10:43 | 27 | 27 |
| 3 | 06:10:43 | 06:10:55 | 27 | 27 |

The isolated read at 06:10:55 recorded block counts 33, 27, and 27. Header counts and DAA scores matched those block counts. Each process had 1 tip, 1 virtual parent, and 0 peers.

The restarted processes logged their start at 06:10:57. The healed read at 06:13:58 is 181 seconds later, which is this script's wait limit. It recorded block counts 87, 60, and 87, tip counts 3, 2, and 3, virtual-parent counts 3, 2, and 3, and peer counts 2, 1, and 1. Each reported synced. The sink comparison was false. 87 equals 33 + 27 + 27, and 60 equals 33 + 27. This page does not say those sums are the blocks stored on each process.

The first process's three virtual parents on that read had blue scores 33, 27, and 27, and DAA scores 32, 26, and 26. Each blue-work length was 48. Two of the three blue scores are 27. The highest is 33.

One more block was mined on the first process. The stop line at 06:13:59 recorded blockCount 88. The read at 06:14:01 recorded block count 88 and DAA 88 on all three processes, each with 1 tip and 1 virtual parent. Each added-chain count was 1. On each process that block had 3 parents, blue score 88, DAA 87, 61 blues, 0 reds, selected-parent blue score 27, and max parent blue score 33. The script's work comparison on each process was LOWER_WORK, which means the selected parent's blue work compared lower than the highest parent blue work.

The marker pass counted winning-rank lines 23 on each process. The `m =` lines were 0 four times, 27 three times, and 31 four times on the first process. The second process had 0 four times, 27 three times, and 31 once. The third had 0 four times, 30 three times, and 31 four times. The public-address count was 0. The error, warning, and panic pattern count was 0. The protected processes were still alive at 06:14:02. Free physical memory at that line was 2548 MB.

## What this does not say

It does not say a side of length 32 was measured. The mined block count on the first process was 33, and the highest virtual-parent blue score was 33. It does not say the 181 second wait caused the sink comparison to be false. The earlier run on this host logged an equal sink 4 seconds after its restart, with virtual-parent blue scores 31, 27, and 28, and the next block there was MAX_WORK with selected-parent blue score 31. This page does not say either wait caused either verdict. It does not say the three LOWER_WORK lines are one shared block identity beyond the logged fields above.
