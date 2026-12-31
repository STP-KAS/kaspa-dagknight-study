# Run 30, second IBD of the same copy

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

A second empty peer of the same copy measured in run 29. No new mine. The original listener was not the peer. One host. Loopback only. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

At 03:18:43.563 +01:00 the copy still had 478 topology rows, 478 coloring rows, and 2 selected-parent differences. The first fresh datadir had been deleted. The second empty peer was launched at 03:18:43.677.

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 03:18:44.867 |
| IBD started | 03:18:44.869 |
| Syncing ahead from the current pruning point | 03:18:44.871 |
| Processed 476 block headers (100%) | 03:18:44.975 |
| Processed 99 blocks (20%), last block timestamp 03:11:28.000 | 03:18:44.989 |
| Processed 476 blocks (100%) | 03:18:45.026 |
| IBD completed successfully | 03:18:45.026 |

From IBD started to IBD completed is 157 ms. Run 29's same interval was 181 ms. The new log slice has one IBD-started line, one successful completion, and no completion-with-error line. It has no `Accepted`, `Orphaned`, or `Unorphaned` line. It has no error line, no warn line, no panic line, and no UTXO-set download line.

The node's own 10-second summary at 03:18:54.865 says 476 blocks and 476 headers in that window, 476 transactions, 450 of the blocks UTXO-validated, averages 1.01 parents and 1.11 mergeset, and 1.00 transactions per block. Those are the same logged figures as run 29's summary. The summary contains this IBD. It is not a mining rate.

At 03:19:06.620 a read-only compare reported 478 coloring rows on each side, 0 rows only on the copy, and 0 rows only on the fresh store. The copy's coloring selected-parent walk, the defined walk and not the consensus virtual selected chain, again had 452 rows from one unused tip at blue score 476. The fresh store's 2 selected-parent differences are the lower-work pair: coloring blue-set 25, coloring red-set 0, topology blue-set 23, coloring parent topology blue score 11, topology parent topology blue score 13, coloring work lower. The original listener still read 41 rows and 2 differences.

Two empty peers of this copy logged IBD and then stored the same 478 rows, including that pair. This page does not say IBD is the only way those rows can be stored.
