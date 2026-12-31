# Run 50, hold at 254, two pulses, quiet log, no IBD line, fresh store 37 rows

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Loopback only. A new copy of the 41-row listener. The copy was mined. The original listener was not the peer. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped, copied, and restarted. The listener was back at 05:26:10.197 +01:00. The topology count at 05:26:10.233 was 41. The coloring count at 05:26:10.234 was 41. The difference count at 05:26:10.237 was 2. The copy was 4676461 bytes at 05:26:07.551. The line at 05:26:07.057 recorded 36.44 GB free. The line at 05:26:12.828 recorded 3 private processes.

The mark's first line records the aim as a walk tip of 255. The progress line at 05:27:29.962 recorded 215 submitted blocks and tip 254. The miner was stopped at 05:27:30.055 on that same 215 and tip 254. The reread at 05:27:30.081 again recorded 215 submitted blocks and tip 254. Pulse 1 started at 05:27:30.096 and stopped at 05:27:30.293. Its read at 05:27:30.329 recorded pulse-submitted 0 and tip 254. Pulse 2 started at 05:27:30.335 and stopped at 05:27:30.517. Its read at 05:27:30.554 recorded pulse-submitted 1 and tip 255.

That pulse-2 read is the deciding read. The store lines below were logged from the same probe, starting at 05:27:30.556. At 05:27:30.563 the copy had 257 coloring rows. The topology count at 05:27:30.567 was 257. At 05:27:30.572 that read recorded exactly 2 rows at coloring blue score 36. At 05:27:30.577 it recorded exactly 2 rows with a coloring blue-set of 25. At 05:27:30.582 it recorded 4 rows not used as a coloring selected parent. The walk tip at 05:27:30.587 was coloring blue score 255. The ties at 05:27:30.592 were 1. The walk at 05:27:30.596 had 232 rows. At 05:27:30.601 the distinct side id count was 0. That walk is the defined walk and not the consensus virtual selected chain. That read did not print a selected-parent difference count.

The line at 05:27:30.712 records that the continuous miner had already exited, with 215 submitted blocks and tip 255. The next line at 05:27:30.714 records the same 215 and 255. The continuous-miner submit count is 215. The pulse-1 submit count is 0. The pulse-2 submit count is 1. The copy's coloring row count at 05:27:30.563 is 257. The walk tip at 05:27:30.587 is 255. The 10-second summary below logs 35 blocks. The fresh store below has 37 coloring rows. This page records those numbers separately. It does not add the pulse counts to the continuous-miner count. It does not say any of those submit counts produced the row count.

The launch path then waited on the copy log. The line at 05:27:30.841 records the copy log length as 479845 bytes and records the start of that wait. The line at 05:27:33.892 records 480281 bytes, stableTicks=4, and quiet=True. That end line is 3.051 seconds after the start line. The script treats four unchanged half-second samples as its quiet condition. The log length changed during the wait. The end line is the quiet result.

The reread at 05:27:33.924 recorded tip 255. At 05:27:33.925 the copy had 257 coloring rows. The topology count at 05:27:33.931 was 257. At 05:27:33.936 that reread recorded exactly 2 rows at coloring blue score 36. At 05:27:33.940 it recorded exactly 2 rows with a coloring blue-set of 25. At 05:27:33.945 it recorded 4 rows not used as a coloring selected parent. The walk tip at 05:27:33.948 was coloring blue score 255. The ties at 05:27:33.951 were 1. The walk at 05:27:33.956 had 232 rows. At 05:27:33.960 the distinct side id count was 0. The empty peer was launched at 05:27:34.208. Its log then shows:

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 05:27:35.601 |
| Orphaned 100 blocks and queued 100 missing roots | 05:27:35.648 |
| Orphaned 100 blocks and queued 100 missing roots | 05:27:35.693 |
| Accepted 3 blocks via relay | 05:27:36.705 |
| Orphaned 52 blocks and queued 57 missing roots | 05:27:36.705 |
| Unorphaned 32 blocks | 05:27:36.705 |

At 05:27:55.706 the count of IBD-started lines was 0. At 05:27:55.717 the successful-completion count was 0. At 05:27:55.722 the completion-with-error count was 0. At 05:27:55.729 the Accepted count was 1. At 05:27:55.736 the Orphaned count was 3. At 05:27:55.742 the Unorphaned count was 1. At 05:27:55.748 the ERROR count was 0. At 05:27:55.755 the WARN count was 0. At 05:27:55.761 the panic count was 0. At 05:27:55.768 the utxoset count was 0.

The node's own 10-second summary at 05:27:45.598 says 35 blocks and 35 headers in that 10.00s window, 35 transactions, 16 of the blocks UTXO-validated, averages 1.00 parents and 1.00 mergeset, and 1.00 transactions per block. That summary contains this relay. It is not a mining rate.

At 05:27:56.112 the compare's first line reads mode=missing. At 05:27:56.113 it reported 257 coloring rows on the copy. At 05:27:56.117 it reported 37 coloring rows on the fresh store. At 05:27:56.121 it reported 257 relations rows on the copy. At 05:27:56.126 four copy rows were not used as a coloring selected parent. At 05:27:56.131 the highest unused selected-parent blue score was 255. At 05:27:56.134 that unused tip had 1 tie. At 05:27:56.139 the coloring selected-parent walk had 232 rows. At 05:27:56.144 it reported 220 rows only on the copy. At 05:27:56.149 it reported 0 rows only on the fresh store.

The 220 missing-row lines have this shape. Two are at coloring blue score 36. The line at 05:27:56.153 is not on the coloring selected-parent walk. The line at 05:27:56.158 is on that walk. Each has coloring blue-set 25, coloring red-set 0, a selected-parent difference, three direct parents, and all three of those parents in the fresh store. The parent coloring blue scores on both lines are 11, 11, and 13. No missing-row line is at score 37. The score-38 line at 05:27:56.163 has coloring blue-set 2, coloring red-set 0, no selected-parent difference, two parents at score 36, and neither parent in the fresh store. It is on the walk. Each remaining missing-row line has coloring blue-set 1, coloring red-set 0, no selected-parent difference, one parent, that parent one score below, and is on the coloring selected-parent walk.

At 05:27:57.083 the fresh store had 37 topology rows. The coloring count at 05:27:57.084 was 37. The difference count at 05:27:57.088 was 0. Its max coloring blue-set at 05:27:57.091 was 1, and its max topology blue-set at 05:27:57.095 was 1. The max topology red-set at 05:27:57.100 was 0. The lower-work count at 05:27:57.103 was 0. The higher-work count at 05:27:57.107 was 0. The equal-work count at 05:27:57.109 was 0. A following check of the original listener at 05:27:57.133 read 41 topology rows. The coloring count at 05:27:57.134 was 41. The difference count at 05:27:57.139 was 2.

A later read of the copy at 05:28:12.192 had 257 topology rows. The coloring count at 05:28:12.193 was 257. The difference count at 05:28:12.199 was 2. The joined line at 05:28:12.234 records the lower-work pair, work_rel -1, and coloring work limb 5470586. The higher-work count at 05:28:12.226 was 0.

A later read of the fresh store at 05:28:12.255 had 37 topology rows. The coloring count at 05:28:12.256 was 37. The difference count at 05:28:12.261 was 0.

At 05:28:13.662, after the copy and the empty peer were stopped, the private process count was 2. Neither datadir was deleted.

Run 49 stopped on tip 254, one pulse read tip 255, the copy log reached quiet=True, the peer logged no IBD line, and the fresh store had 37 coloring rows. Run 48 reached quiet=True with no tip 254 line, logged an IBD completion, and the fresh store had 257 coloring rows. This peer logged no IBD line. This fresh store had 37 coloring rows. This page does not say the quiet log, the hold, the pulses, or the walk tip caused any of those results. This page does not say these 37 rows are the same rows as an earlier fresh store.
