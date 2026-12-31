# Run 54, existing peer store, no miner, walk tip 255, no IBD line, fresh store 257 rows

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Loopback only. The existing copy was restarted. The existing peer store was restarted. No new copy was made. No peer directory was created. No miner was started. The original listener was not the peer. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The mark's first line records the aim as a restart of the existing copy and the existing peer store, with a dial only if the walk tip is still 255. The mark has no miner line, no pulse line, no quiet-wait line, and no further-wait line.

The peer store was read before the peer process was launched. That read started at 06:11:11.712 +01:00. At 06:11:11.747 it had 37 topology rows. The coloring count at 06:11:11.748 was 37, one millisecond later. The difference count at 06:11:11.754 was 0. Its max coloring blue-set at 06:11:11.761 was 1, and its max topology blue-set at 06:11:11.766 was 1. The max topology red-set at 06:11:11.772 was 0. The lower-work count at 06:11:11.778 was 0. The higher-work count at 06:11:11.784 was 0. The equal-work count at 06:11:11.790 was 0.

The line at 06:11:11.943 recorded 36.12 GB free. The line at 06:11:12.055 recorded 2 private processes. The copy restart was launched at 06:11:12.286. The copy RPC was up at 06:11:14.659. The line at 06:11:14.767 recorded 3 private processes.

The pre-dial command was a sides read. Its first line is 06:11:14.862. At 06:11:14.863 the copy had 257 coloring rows. The topology count at 06:11:14.869 was 257. At 06:11:14.876 that read recorded exactly 2 rows at coloring blue score 36. At 06:11:14.883 it recorded exactly 2 rows with a coloring blue-set of 25. At 06:11:14.889 it recorded 4 rows not used as a coloring selected parent. The walk tip at 06:11:14.892 was coloring blue score 255. The ties at 06:11:14.897 were 1. The walk at 06:11:14.903 had 232 rows. At 06:11:14.911 the distinct side id count was 0. That walk is the defined walk and not the consensus virtual selected chain. That sides read did not print a selected-parent difference count.

The line at 06:11:15.097 records the peer log length as 89839 bytes. The peer process was launched at 06:11:15.111. Its new log lines then show:

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 06:11:16.654 |
| Orphaned 100 blocks and queued 100 missing roots | 06:11:16.709 |
| Orphaned 100 blocks and queued 100 missing roots | 06:11:16.753 |
| Accepted 2 blocks via relay | 06:11:17.760 |
| Orphaned 18 blocks and queued 19 missing roots | 06:11:17.761 |
| Unorphaned 218 blocks | 06:11:17.761 |

The orphaned-18 line and the unorphaned line share the node timestamp 06:11:17.761. The accepted line is one millisecond earlier.

At 06:11:37.735 the count of IBD-started lines was 0. At 06:11:37.770 the successful-completion count was 0. At 06:11:37.799 the completion-with-error count was 0. At 06:11:37.825 the Accepted count was 1. At 06:11:37.854 the Orphaned count was 3. At 06:11:37.888 the Unorphaned count was 1. At 06:11:37.918 the ERROR count was 0. At 06:11:37.946 the WARN count was 0. At 06:11:37.971 the panic count was 0. At 06:11:37.995 the utxoset count was 0.

The node's own 10-second summary at 06:11:26.651 says 220 blocks and 220 headers in that 10.00s window, 220 transactions, 219 of the blocks UTXO-validated, averages 1.02 parents and 1.22 mergeset, and 1.00 transactions per block. That summary contains this relay. It is not a mining rate. The copy's coloring row count at 06:11:14.863 is 257. The walk tip at 06:11:14.892 is 255. The peer store's coloring count before launch, at 06:11:11.748, was 37. The fresh store below has 257 coloring rows. This page records those numbers separately.

At 06:11:39.441 the compare's first line reads mode=missing. At 06:11:39.443, two milliseconds later, it reported 257 coloring rows on the copy. At 06:11:39.448 it reported 257 coloring rows on the fresh store. At 06:11:39.454 it reported 257 relations rows on the copy. At 06:11:39.461 four copy rows were not used as a coloring selected parent. At 06:11:39.468 the highest unused selected-parent blue score was 255. At 06:11:39.475 that unused tip had 1 tie. At 06:11:39.480 the coloring selected-parent walk had 232 rows. At 06:11:39.485 it reported 0 rows only on the copy. At 06:11:39.491 it reported 0 rows only on the fresh store. The compare printed no missing-row line.

At 06:11:39.522 the fresh store had 257 topology rows. The coloring count at 06:11:39.523 was 257, one millisecond later. The difference count at 06:11:39.528 was 2. Its max coloring blue-set at 06:11:39.536 was 25, and its max topology blue-set at 06:11:39.542 was 23. The max topology red-set at 06:11:39.548 was 0. The lower-work count at 06:11:39.553 was 2. The higher-work count at 06:11:39.560 was 0. The equal-work count at 06:11:39.567 was 0. The joined line at 06:11:39.573 records the lower-work pair, work_rel -1, and coloring work limb 5470586. A following check of the original listener at 06:11:39.601 read 41 topology rows and 41 coloring rows. Those two counts share that millisecond. The difference count at 06:11:39.607 was 2. The dial section ended at 06:11:39.613.

A later full-store read of the copy started at 06:11:54.627. At 06:11:54.650 it had 257 topology rows. The coloring count at 06:11:54.651 was 257, one millisecond later. The difference count at 06:11:54.656 was 2. The max coloring blue-set at 06:11:54.663 was 25. The max topology blue-set at 06:11:54.668 was 23. The max topology red-set at 06:11:54.675 was 0. The lower-work count at 06:11:54.681 was 2. The higher-work count at 06:11:54.687 was 0. The equal-work count at 06:11:54.694 was 0. The joined line at 06:11:54.699 records the lower-work pair, work_rel -1, and coloring work limb 5470586.

A later read of the fresh store started at 06:11:54.705. At 06:11:54.738 it had 257 topology rows. The coloring count at 06:11:54.739 was 257, one millisecond later. The difference count at 06:11:54.746 was 2. Its max coloring blue-set at 06:11:54.752 was 25, and its max topology blue-set at 06:11:54.758 was 23. The max topology red-set at 06:11:54.764 was 0. The lower-work count at 06:11:54.771 was 2. The higher-work count at 06:11:54.777 was 0. The equal-work count at 06:11:54.782 was 0.

At 06:11:56.137, after the copy and the peer were stopped, the private process count was 2. Neither datadir was deleted.

Run 53 restarted this copy, launched a new empty peer, logged no IBD line, and the fresh store had 37 coloring rows. The only missing score from 36 through 255 on that compare was 37. The 10-second summary on that page logged 35 blocks and 16 UTXO-validated blocks. Run 48 launched an empty peer, logged an IBD completion, and the fresh store had 257 coloring rows. This peer store had 37 coloring rows before its process was launched. This peer logged no IBD line. This fresh store had 257 coloring rows. The compare reported 0 rows only on the copy and 0 rows only on the fresh store. This page does not say the existing peer store, the lack of a miner, or the walk tip caused any of those results. This page does not say these 257 rows are the same rows as an earlier fresh store.
