# Run 32, past-span copy, IBD line

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Loopback only. A new copy of the 41-row listener. The copy was mined. The original listener was not the peer. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped, copied, and restarted. At 03:31:02.291 +01:00 that restarted listener had 41 topology rows, 41 coloring rows, and 2 selected-parent differences.

One miner ran on the copy. It logged 285 submitted blocks and was stopped at 03:32:40.015. The stop was chosen so the coloring selected-parent walk tip would be past the 255 blue-score step sum described in run 29. The procedure used that span. This page does not say the span caused the log result below.

At 03:33:17.693, before the empty peer was launched, the copy had 327 topology rows and 327 coloring rows. Exactly 2 rows were at coloring blue score 36, and exactly 2 rows had a coloring blue-set of 25. The coloring selected-parent walk, which is the defined walk and not the consensus virtual selected chain, had 300 rows from one unused tip at coloring blue score 325. Six rows were not used as a coloring selected parent. The copy log's last write in this mine was 03:32:43.785. A check at 03:33:19.846 found that file length unchanged.

The logged submit count is 285. The copy's row count at 03:33:17.693 is 327. This page records both numbers. It does not say the submit count produced the row count.

A later read of that same copy at 03:33:51.312 had 327 topology rows, 327 coloring rows, 2 selected-parent differences, max coloring blue-set 25, and max topology blue-set 23.

The empty peer was launched at 03:33:19.873. Its log then shows:

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 03:33:21.317 |
| IBD started | 03:33:21.318 |
| Syncing ahead from the current pruning point | 03:33:21.320 |
| Processed 325 block headers (100%) | 03:33:21.408 |
| Processed 99 blocks (30%), last block timestamp 03:31:26.000 | 03:33:21.487 |
| Processed 325 blocks (100%) | 03:33:21.503 |
| IBD completed successfully | 03:33:21.503 |

From IBD started to IBD completed is 185 ms. The new log slice has one IBD-started line, one successful completion, and no completion-with-error line. It has no `Accepted`, `Orphaned`, or `Unorphaned` line. It has no error line, no warn line, no panic line, and no UTXO-set download line.

The node's own 10-second summary at 03:33:31.326 says 325 blocks and 325 headers in that 10.01s window, 325 transactions, 306 of the blocks UTXO-validated, averages 1.02 parents and 1.16 mergeset, and 1.00 transactions per block. That summary contains this IBD. It is not a mining rate. The stores below had 327 coloring rows. This page records both numbers. It does not explain the difference.

At 03:33:35.175 a read-only compare reported 327 coloring rows on each side, 0 rows only on the copy, and 0 rows only on the fresh store. The copy's coloring selected-parent walk again had 300 rows from one unused tip at blue score 325. Six copy rows were not used as a coloring selected parent.

At 03:33:35.251 the fresh store had 327 topology rows, 327 coloring rows, and 2 selected-parent differences. Its max coloring blue-set was 25. Both differences have coloring work lower, coloring blue-set 25, coloring red-set 0, topology blue-set 23, a coloring parent at topology blue score 11, and a topology parent at topology blue score 13. The coloring work limb on that pair is 5470586. The probe printed no higher-limb line. There were 0 differences with coloring work higher and 0 with coloring work equal. A following check of the original listener at 03:33:35.310 read 41 rows and 2 differences.

Run 31 dialed a copy whose walk tip was coloring blue score 201. That peer logged no IBD line, and the fresh store matched. Runs 29 and 30 dialed a walk tip of coloring blue score 476, logged IBD, and the fresh stores matched. This peer logged IBD, and the fresh store matched this copy, including the 2 lower-work rows. This page does not say the span caused any of those results. This page does not say IBD is the only way the two lower-work rows can be stored.
