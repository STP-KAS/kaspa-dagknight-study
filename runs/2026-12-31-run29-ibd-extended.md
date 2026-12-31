# Run 29, IBD of the extended copy

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Loopback only. No new peer of the original listener. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped, copied, and restarted. At 03:15:29.964 +01:00 that restarted listener still had 41 topology rows, 41 coloring rows, and 2 selected-parent differences. Its max coloring blue-set was 25 and its max topology blue-set was 23.

The copy was mined by two one-thread miners, one after the other. The first logged 9 submitted blocks and then exited. The second logged 427 submitted blocks and was stopped at 03:13:38.406. The copy log's last write in this mine was 03:13:46.393, and the file length was unchanged on a later check. At 03:15:30.028 the copy had 478 topology rows and 478 coloring rows, 476 equal selected parents and 2 differences, max coloring blue-set 25, and max topology blue-set 23. The logged submit counts and the row increase are both recorded here. This page does not treat them as the same count.

On this pin the devnet parameter is 10 blocks per second. The orphan-resolution locator limit is 5 plus the base-2 log of 10, rounded up to an integer. That limit is 9. The locator starts at the queried block and then steps back by 1, 2, 4, 8, 16, 32, 64, and 128 blue score. Those steps sum to 255. The mine was stopped after the second miner passed 420 submitted blocks so the copy would be longer than that span. The procedure used that span. This page does not say the span is what made the peer log IBD.

The empty peer was launched at 03:15:30.068, after the copy had been quiet. Its log then shows:

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 03:15:31.159 |
| IBD started | 03:15:31.162 |
| Syncing ahead from the current pruning point | 03:15:31.164 |
| Processed 476 block headers (100%) | 03:15:31.283 |
| Processed 99 blocks (20%), last block timestamp 03:11:28.000 | 03:15:31.308 |
| Processed 476 blocks (100%) | 03:15:31.343 |
| IBD completed successfully | 03:15:31.343 |

From IBD started to IBD completed is 181 ms. The new log slice has one IBD-started line, one successful completion, and no completion-with-error line. It has no `Accepted`, `Orphaned`, or `Unorphaned` line. It has no error line, no warn line, and no panic line. It has no UTXO-set download line.

The node's own 10-second summary at 03:15:41.156 says 476 blocks and 476 headers in that window, 476 transactions, 450 of the blocks UTXO-validated, averages 1.01 parents and 1.11 mergeset, and 1.00 transactions per block. That summary contains this IBD. It is not a mining rate.

At 03:16:19.703 a read-only compare of the copy and the fresh store reported 478 coloring rows on each side, 0 rows only on the copy, and 0 rows only on the fresh store. The copy's coloring selected-parent walk, which is the defined walk and not the consensus virtual selected chain, had 452 rows from one unused tip at blue score 476. Five copy rows were not used as a coloring selected parent.

At 03:17:32.603 the fresh store still had 478 and 478 rows and 2 selected-parent differences. Both differences have coloring blue-set 25, coloring red-set 0, topology blue-set 23, a coloring parent at topology blue score 11, and a topology parent at topology blue score 13. The coloring parent's blue work is lower. No higher work limb was set. The same command's check of the original listener still read 41 rows and 2 differences.

Runs 17, 18, 19, 21, 23, 25, and 26 dialed a fresh peer at the 41-row chain, logged no IBD line, and stored 37 rows. This attempt logged IBD, and the fresh store matched the copy, including the 2 lower-work differences. This page does not say the IBD is the only way those rows can be stored. Runs 20, 22, and 24 matched at 41 rows with no IBD line.
