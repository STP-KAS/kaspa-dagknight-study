# Run 55, listener store already at 257 rows, no miner, walk tip 255, no IBD line, fresh store 257 rows

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Loopback only. The existing store was restarted as a listener. A new empty peer dialed that listener. No new copy of the mined store was made. The mined copy was not started. No miner was started. The original listener was not the peer. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The mark's first line records the aim as a restart of the existing store as a listener, and a dial of a new empty peer only if the walk tip is still 255. The mark has no miner line, no pulse line, no quiet-wait line, and no further-wait line.

The listener start script used for this run passes no outbound connect argument, and its maximum inbound peer count is 1. The start script that last launched this same store passed an outbound connect argument, and its maximum inbound peer count was 0.

The store was read before the listener process was launched. At 06:19:28.125 +01:00 it had 257 topology rows. The coloring count at 06:19:28.126 was 257, one millisecond later. The difference count at 06:19:28.131 was 2. Its max coloring blue-set at 06:19:28.136 was 25, and its max topology blue-set at 06:19:28.142 was 23. The max topology red-set at 06:19:28.144 was 0. The lower-work count at 06:19:28.149 was 2. The higher-work count at 06:19:28.153 was 0. The equal-work count at 06:19:28.158 was 0. That read did not print a joined lower-work line.

The line at 06:19:28.307 recorded 36.15 GB free. The line at 06:19:28.426 recorded 2 private processes. A process count for the mined copy at 06:19:28.079 was 0. The listener was launched at 06:19:28.558. The listener RPC was up at 06:19:30.987. The line at 06:19:31.087 recorded 3 private processes.

The pre-dial command was a sides read. Its first line is 06:19:31.135. The coloring count of 257 shares that millisecond. The topology count at 06:19:31.138 was 257, three milliseconds later. At 06:19:31.144 that read recorded exactly 2 rows at coloring blue score 36. At 06:19:31.147 it recorded exactly 2 rows with a coloring blue-set of 25. At 06:19:31.150 it recorded 4 rows not used as a coloring selected parent. The walk tip at 06:19:31.154 was coloring blue score 255. The ties at 06:19:31.159 were 1. The walk at 06:19:31.164 had 232 rows. At 06:19:31.167 the distinct side id count was 0. That walk is the defined walk and not the consensus virtual selected chain. That sides read did not print a selected-parent difference count.

The line at 06:19:31.356 records the new peer log length as 0 bytes. The peer process was launched at 06:19:31.371. The line at 06:19:53.657 records the peer log length as 385849 bytes. The log grew. Its new log lines then show:

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 06:19:32.821 |
| Orphaned 100 blocks and queued 100 missing roots | 06:19:32.868 |
| Orphaned 100 blocks and queued 100 missing roots | 06:19:32.911 |
| Accepted 3 blocks via relay | 06:19:33.914 |
| Orphaned 52 blocks and queued 57 missing roots | 06:19:33.915 |
| Unorphaned 252 blocks | 06:19:33.915 |

The orphaned-52 line and the unorphaned line share the node timestamp 06:19:33.915. The accepted line is one millisecond earlier.

At 06:19:53.705 the count of IBD-started lines was 0. At 06:19:53.729 the successful-completion count was 0. At 06:19:53.754 the completion-with-error count was 0. At 06:19:53.776 the Accepted count was 1. That Accepted count is a count of Accepted lines. The log line says Accepted 3 blocks. At 06:19:53.792 the Orphaned count was 3. At 06:19:53.809 the Unorphaned count was 1. At 06:19:53.825 the ERROR count was 0. At 06:19:53.852 the WARN count was 0. At 06:19:53.882 the panic count was 0. At 06:19:53.909 the utxoset count was 0.

The node's own 10-second summary at 06:19:42.818 says 255 blocks and 255 headers in that 10.00s window, 255 transactions, 234 of the blocks UTXO-validated, averages 1.02 parents and 1.19 mergeset, and 1.00 transactions per block. That summary contains this relay. It is not a mining rate. The listener store's coloring count before launch, at 06:19:28.126, was 257. The walk tip at 06:19:31.154 is 255. The fresh store below has 257 coloring rows. This page records those numbers separately. There was no miner submit count.

At 06:19:54.866 the compare's first line reads mode=missing, and the listener-store coloring count of 257 shares that millisecond. At 06:19:54.872, six milliseconds later, it reported 257 coloring rows on the fresh store. At 06:19:54.877 it reported 257 relations rows on the listener store. At 06:19:54.882 four listener-store rows were not used as a coloring selected parent. At 06:19:54.885 the highest unused selected-parent blue score was 255. At 06:19:54.890 that unused tip had 1 tie. At 06:19:54.893 the coloring selected-parent walk had 232 rows. At 06:19:54.897 it reported 0 rows only on the listener store. At 06:19:54.904 it reported 0 rows only on the fresh store. The compare printed no missing-row line.

At 06:19:54.937 the fresh store had 257 topology rows and 257 coloring rows. Those two counts share that millisecond. The difference count at 06:19:54.943 was 2. Its max coloring blue-set at 06:19:54.946 was 25, and its max topology blue-set at 06:19:54.952 was 23. The max topology red-set at 06:19:54.956 was 0. The lower-work count at 06:19:54.960 was 2. The higher-work count at 06:19:54.963 was 0. The equal-work count at 06:19:54.967 was 0. The joined line at 06:19:54.972 records the lower-work pair, work_rel -1, coloring work limb 5470586, coloring parent topology blue score 11, topology parent 13, coloring blues 25, topology blues 23, and reds 0. A following check of the original listener at 06:19:54.995 read 41 topology rows and 41 coloring rows. Those two counts share that millisecond. The difference count at 06:19:55.001 was 2. The dial section ended at 06:19:55.004.

A later full-store read of the listener store started at 06:20:10.010. At 06:20:10.036 it had 257 topology rows. The coloring count at 06:20:10.037 was 257, one millisecond later. The difference count at 06:20:10.041 was 2. The max coloring blue-set at 06:20:10.045 was 25. The max topology blue-set at 06:20:10.048 was 23. The max topology red-set at 06:20:10.052 was 0. The lower-work count at 06:20:10.055 was 2. The higher-work count at 06:20:10.059 was 0. The equal-work count at 06:20:10.062 was 0. The joined line at 06:20:10.066 records the lower-work pair, work_rel -1, and coloring work limb 5470586.

A later read of the fresh store started at 06:20:10.070. At 06:20:10.099 it had 257 topology rows. The coloring count at 06:20:10.101 was 257, two milliseconds later. The difference count at 06:20:10.106 was 2. Its max coloring blue-set at 06:20:10.109 was 25, and its max topology blue-set at 06:20:10.113 was 23. The max topology red-set at 06:20:10.115 was 0. The lower-work count at 06:20:10.121 was 2. The higher-work count at 06:20:10.124 was 0. The equal-work count at 06:20:10.128 was 0. That later fresh read did not print a joined line.

At 06:20:11.508, after the listener and the new peer were stopped, the private process count was 2. The stop line at 06:20:11.509 is one millisecond later. The mined-copy process count at 06:20:11.615 was 0. Neither datadir was deleted.

Run 54 restarted a peer store that had 37 coloring rows and 0 selected-parent differences before its process launched. That peer logged no IBD line, and the fresh store had 257 coloring rows. The 10-second summary on that page logged 220 blocks and 219 UTXO-validated blocks. Run 53 launched a new empty peer, logged no IBD line, and the fresh store had 37 coloring rows. The 10-second summary on that page logged 35 blocks and 16 UTXO-validated blocks. Run 48 logged an IBD completion, and the fresh store had 257 coloring rows. The 10-second summary on that page logged 255 blocks and 228 UTXO-validated blocks. This store had 257 coloring rows and 2 selected-parent differences before its process was launched. This peer logged no IBD line. This fresh store had 257 coloring rows. The compare reported 0 rows only on the listener store and 0 rows only on the fresh store. This 10-second summary logged 255 blocks and 234 UTXO-validated blocks. This page does not say the listener start, the lack of a miner, the walk tip, or the source row count caused any of those results. This page does not say these 257 rows are the same rows as an earlier fresh store.
