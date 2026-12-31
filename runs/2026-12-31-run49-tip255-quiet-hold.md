# Run 49, hold at 254, one pulse, quiet log, no IBD line, fresh store 37 rows

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Loopback only. A new copy of the 41-row listener. The copy was mined. The original listener was not the peer. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped, copied, and restarted. The listener was back at 05:21:23.971 +01:00. The topology count at 05:21:24.008 was 41. The coloring count at 05:21:24.009 was 41. The difference count at 05:21:24.013 was 2. The copy was 4538510 bytes at 05:21:21.296. The line at 05:21:20.725 recorded 36.49 GB free. The line at 05:21:26.671 recorded 3 private processes.

The mark's first line records the aim as a walk tip of 255. The progress line at 05:22:33.595 recorded 200 submitted blocks and tip 239. The next progress line, at 05:22:36.602, recorded 215 submitted blocks and tip 254. The miner was stopped at 05:22:36.732 on that same 215 and tip 254. The reread at 05:22:36.766 again recorded 215 submitted blocks and tip 254. Pulse 1 started at 05:22:36.781 and stopped at 05:22:36.971. Its read at 05:22:37.006 recorded pulse-submitted 1 and tip 255.

That pulse read is the deciding read. The store lines below were logged from the same probe, starting at 05:22:37.008. At 05:22:37.011 the copy had 257 coloring rows. The topology count at 05:22:37.015 was 257. At 05:22:37.020 that read recorded exactly 2 rows at coloring blue score 36. At 05:22:37.023 it recorded exactly 2 rows with a coloring blue-set of 25. At 05:22:37.027 it recorded 4 rows not used as a coloring selected parent. The walk tip at 05:22:37.031 was coloring blue score 255. The ties at 05:22:37.035 were 1. The walk at 05:22:37.040 had 232 rows. At 05:22:37.044 the distinct side id count was 0. That walk is the defined walk and not the consensus virtual selected chain. That read did not print a selected-parent difference count.

The line at 05:22:37.155 records that the continuous miner had already exited, with 215 submitted blocks and tip 255. The next line at 05:22:37.156 records the same 215 and 255. The continuous-miner submit count is 215. The pulse-1 submit count is 1. The copy's coloring row count at 05:22:37.011 is 257. The walk tip at 05:22:37.031 is 255. The 10-second summary below logs 35 blocks. The fresh store below has 37 coloring rows. This page records those numbers separately. It does not add the pulse count to the continuous-miner count. It does not say either submit count produced the row count.

The launch path then waited on the copy log. The line at 05:22:37.251 records the copy log length as 478229 bytes and records the start of that wait. The line at 05:22:39.809 records 478513 bytes, stableTicks=4, and quiet=True. That end line is 2.558 seconds after the start line. The script treats four unchanged half-second samples as its quiet condition. The log length changed during the wait. The end line is the quiet result.

The reread at 05:22:39.841 recorded tip 255. At 05:22:39.842 the copy had 257 coloring rows. The topology count at 05:22:39.849 was 257. At 05:22:39.853 that reread recorded exactly 2 rows at coloring blue score 36. At 05:22:39.857 it recorded exactly 2 rows with a coloring blue-set of 25. At 05:22:39.860 it recorded 4 rows not used as a coloring selected parent. The walk tip at 05:22:39.864 was coloring blue score 255. The ties at 05:22:39.869 were 1. The walk at 05:22:39.874 had 232 rows. At 05:22:39.879 the distinct side id count was 0. The empty peer was launched at 05:22:40.090. Its log then shows:

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 05:22:41.466 |
| Orphaned 100 blocks and queued 100 missing roots | 05:22:41.500 |
| Orphaned 100 blocks and queued 100 missing roots | 05:22:41.542 |
| Accepted 3 blocks via relay | 05:22:42.554 |
| Orphaned 52 blocks and queued 57 missing roots | 05:22:42.554 |
| Unorphaned 32 blocks | 05:22:42.554 |

At 05:23:01.497 the count of IBD-started lines was 0. At 05:23:01.504 the successful-completion count was 0. At 05:23:01.508 the completion-with-error count was 0. At 05:23:01.516 the Accepted count was 1. At 05:23:01.527 the Orphaned count was 3. At 05:23:01.533 the Unorphaned count was 1. At 05:23:01.539 the ERROR count was 0. At 05:23:01.545 the WARN count was 0. At 05:23:01.551 the panic count was 0. At 05:23:01.556 the utxoset count was 0.

The node's own 10-second summary at 05:22:51.464 says 35 blocks and 35 headers in that 10.00s window, 35 transactions, 11 of the blocks UTXO-validated, averages 1.00 parents and 1.00 mergeset, and 1.00 transactions per block. That summary contains this relay. It is not a mining rate.

At 05:23:01.903 the compare's first line reads mode=missing, and the copy coloring count at that same timestamp was 257. At 05:23:01.908 it reported 37 coloring rows on the fresh store. At 05:23:01.911 it reported 257 relations rows on the copy. At 05:23:01.915 four copy rows were not used as a coloring selected parent. At 05:23:01.920 the highest unused selected-parent blue score was 255. At 05:23:01.924 that unused tip had 1 tie. At 05:23:01.927 the coloring selected-parent walk had 232 rows. At 05:23:01.932 it reported 220 rows only on the copy. At 05:23:01.937 it reported 0 rows only on the fresh store.

The 220 missing-row lines have this shape. Two are at coloring blue score 36. The line at 05:23:01.942 is not on the coloring selected-parent walk. The line at 05:23:01.946 is on that walk. Each has coloring blue-set 25, coloring red-set 0, a selected-parent difference, three direct parents, and all three of those parents in the fresh store. The parent coloring blue scores on both lines are 11, 11, and 13. No missing-row line is at score 37. The score-38 line at 05:23:01.951 has coloring blue-set 2, coloring red-set 0, no selected-parent difference, two parents at score 36, and neither parent in the fresh store. It is on the walk. Each remaining missing-row line has coloring blue-set 1, coloring red-set 0, no selected-parent difference, one parent, that parent one score below, and is on the coloring selected-parent walk.

At 05:23:02.878 the fresh store had 37 topology rows. The coloring count at 05:23:02.879 was 37. The difference count at 05:23:02.883 was 0. Its max coloring blue-set at 05:23:02.888 was 1, and its max topology blue-set at 05:23:02.893 was 1. The max topology red-set at 05:23:02.897 was 0. The lower-work count at 05:23:02.900 was 0. The higher-work count at 05:23:02.903 was 0. The equal-work count at 05:23:02.907 was 0. A following check of the original listener at 05:23:02.928 read 41 topology rows. The coloring count at 05:23:02.930 was 41. The difference count at 05:23:02.935 was 2.

A later read of the copy at 05:23:17.973 had 257 topology rows. The coloring count at 05:23:17.974 was 257. The difference count at 05:23:17.980 was 2. The joined line at 05:23:18.009 records the lower-work pair, work_rel -1, and coloring work limb 5470586. The higher-work count at 05:23:18.001 was 0.

A later read of the fresh store at 05:23:18.038 had 37 topology rows. The coloring count at 05:23:18.039 was 37. The difference count at 05:23:18.045 was 0.

At 05:23:19.457, after the copy and the empty peer were stopped, the private process count was 2. Neither datadir was deleted.

Run 48 also waited for quiet=True at a walk tip of 255. That peer logged an IBD completion, and that fresh store had 257 coloring rows. Runs 44, 46, and 47 dialed a walk tip of 255 with no quiet wait, logged no IBD line, and each fresh store had 37 coloring rows. This peer logged no IBD line. This fresh store had 37 coloring rows. This page does not say the quiet log, the hold, the pulse, or the walk tip caused any of those results. This page does not say these 37 rows are the same rows as an earlier fresh store.
