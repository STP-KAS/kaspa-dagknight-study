# Run 31, under-span copy, no IBD line

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Loopback only. A new copy of the 41-row listener. The copy was mined. The original listener was not the peer. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped, copied, and restarted. At 03:21:30.224 +01:00 that restarted listener had 41 topology rows, 41 coloring rows, and 2 selected-parent differences.

One miner ran on the copy. It logged 162 submitted blocks and was stopped at 03:22:22.563. The stop was chosen so the coloring selected-parent walk tip would stay under the 255 blue-score step sum described in run 29. The procedure used that span. This page does not say the span caused the log result below.

At 03:22:48.520, before the empty peer was launched, the copy had 203 topology rows and 203 coloring rows, 2 selected-parent differences, max coloring blue-set 25, and max topology blue-set 23. Exactly 2 rows were at coloring blue score 36, and exactly 2 rows had a coloring blue-set of 25. The coloring selected-parent walk, which is the defined walk and not the consensus virtual selected chain, had 178 rows from one unused tip at coloring blue score 201. Four rows were not used as a coloring selected parent. The original listener still had 41 rows and 2 differences. The copy log's last write in this mine was 03:22:31.682. A later check at 03:23:14.525 found that file length unchanged.

The logged submit count is 162. The copy's row count at 03:22:48.520 is 203. This page records both numbers. It does not say the submit count produced the row count.

The empty peer was launched at 03:23:14.546. Its log then shows:

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 03:23:15.658 |
| Orphaned 100 blocks and queued 100 missing roots | 03:23:15.709 |
| Orphaned 98 blocks and queued 103 missing roots | 03:23:15.755 |
| Unorphaned 20 blocks | 03:23:15.755 |
| Accepted 3 blocks via relay | 03:23:16.785 |
| Unorphaned 178 blocks | 03:23:16.785 |

The new log slice has no IBD-started line, no successful-completion line, and no completion-with-error line. It has one `Accepted` line, two `Orphaned` lines, and two `Unorphaned` lines, which are the rows above. It has no error line, no warn line, no panic line, and no UTXO-set download line.

The node's own 10-second summary at 03:23:25.656 says 201 blocks and 201 headers in that window, 201 transactions, 181 of the blocks UTXO-validated, averages 1.02 parents and 1.24 mergeset, and 1.00 transactions per block. That summary contains this relay. It is not a mining rate. The stores below had 203 coloring rows. This page records both numbers. It does not explain the difference.

At 03:23:44.232 a read-only compare reported 203 coloring rows on each side, 0 rows only on the copy, and 0 rows only on the fresh store. The copy's coloring selected-parent walk again had 178 rows from one unused tip at blue score 201. Four copy rows were not used as a coloring selected parent.

At 03:23:44.300 the fresh store had 203 topology rows, 203 coloring rows, and 2 selected-parent differences. Its max coloring blue-set was 25. Both differences have coloring work lower, coloring blue-set 25, coloring red-set 0, topology blue-set 23, a coloring parent at topology blue score 11, and a topology parent at topology blue score 13. The coloring work limb on that pair is 5470586. The probe printed no higher-limb line. There were 0 differences with coloring work higher and 0 with coloring work equal. A following check of the original listener at 03:23:44.363 read 41 rows and 2 differences.

Runs 29 and 30 dialed a copy whose walk tip was coloring blue score 476. Those peers logged IBD, and the fresh stores matched. This peer logged no IBD line, and the fresh store matched this copy, including the 2 lower-work rows. Runs 17, 18, 19, 21, 23, 25, and 26 logged no IBD line and stored 37 rows. Runs 20, 22, and 24 logged no IBD line and matched at 41. This page does not say the span caused any of those results. This page does not say IBD is the only way the two lower-work rows can be stored.
