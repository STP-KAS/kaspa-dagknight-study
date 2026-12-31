# Run 61, new empty peer of the 322-row listener, IBD line, fresh store 322 rows

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

One host. Loopback only. The existing listener restarted. A new empty peer dialed it. No miner was started. A new directory was created for that peer. The mined copy was not started. The original listener was not one of these two peers. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The mark's first line records the aim as restarting the existing listener and dialing a new empty peer only if the walk tip is still 320. The mark has no pulse line, no quiet-wait line, and no further-wait line.

The listener start script passes no outbound connect argument, and its maximum inbound peer count is 1. The start script that created this store passed an outbound connect argument, and its maximum inbound peer count was 0. The new peer's start script passes an outbound connect argument, and its maximum inbound peer count is 0.

The listener store was read before its process was launched. At 07:21:42.393 +01:00 it had 322 topology rows and 322 coloring rows. Those two counts share that millisecond. The difference count at 07:21:42.398 was 2. Its max coloring blue-set at 07:21:42.401 was 25, and its max topology blue-set at 07:21:42.405 was 23. The max topology red-set at 07:21:42.407 was 0. The lower-work count at 07:21:42.411 was 2. The higher-work count at 07:21:42.414 was 0. The equal-work count at 07:21:42.417 was 0. The joined line at 07:21:42.422 records the lower-work pair, work_rel -1, coloring work limb 5470586, coloring parent topology blue score 11, topology parent 13, coloring blues 25, topology blues 23, and reds 0.

The line at 07:21:42.569 recorded 35.91 GB free. The line at 07:21:42.683 recorded 2 private processes. A process count for the mined copy was 0 at 07:21:42.252. A process count for the store that was not part of this dial was 0 at 07:21:42.355. The listener was launched at 07:21:42.810. The listener RPC was up at 07:21:45.282. The line at 07:21:45.381 recorded 3 private processes.

The pre-dial command on the listener was a sides read. Its first line is 07:21:45.428. The coloring count at 07:21:45.429 was 322, one millisecond later. The topology count at 07:21:45.432 was 322, three milliseconds after that coloring line. At 07:21:45.437 that read recorded exactly 2 rows at coloring blue score 36. At 07:21:45.440 it recorded exactly 2 rows with a coloring blue-set of 25. At 07:21:45.443 it recorded 6 rows not used as a coloring selected parent. The walk tip at 07:21:45.447 was coloring blue score 320. The ties at 07:21:45.450 were 1. The walk at 07:21:45.453 had 295 rows. At 07:21:45.456 the distinct side id count was 0. That walk is the defined walk and not the consensus virtual selected chain. That sides read did not print a selected-parent difference count.

The line at 07:21:45.933 records the new peer's log length as 0 bytes. The new peer was launched at 07:21:45.946. The line at 07:22:00.204 records that log length as 218337 bytes. The log grew.

The new peer's log lines show:

| Log line | Time +01:00 |
| --- | --- |
| Connected to the outgoing peer | 07:21:47.536 |
| IBD started | 07:21:47.540 |
| Syncing ahead from the current pruning point | 07:21:47.543 |
| Processed 320 block headers (100%) | 07:21:47.646 |
| Processed 99 blocks (30%) | 07:21:47.670 |
| Processed 320 blocks (100%) | 07:21:47.684 |
| IBD completed successfully | 07:21:47.684 |

The connected line is 07:21:47.536. The IBD-started line at 07:21:47.540 is four milliseconds later. The syncing-ahead line at 07:21:47.543 is three milliseconds after that started line. The 320-header line is 07:21:47.646. The 99-block line is 07:21:47.670. The 320-block line and the successful-completion line share 07:21:47.684. That completion line is 144 ms after the IBD-started line.

At 07:22:00.218 the count of IBD-started lines was 1. At 07:22:00.232 the successful-completion count was 1. At 07:22:00.267 the completion-with-error count was 0. At 07:22:00.280 the Accepted count was 0. At 07:22:00.294 the Orphaned count was 0. At 07:22:00.309 the Unorphaned count was 0. At 07:22:00.326 the ERROR count was 0. At 07:22:00.340 the WARN count was 0. At 07:22:00.351 the panic count was 0. At 07:22:00.361 the utxoset count was 0. Those counts are counts of lines in the new peer's log.

The new peer's own 10-second summary at 07:21:57.533 says 320 blocks and 320 headers in that 10.00s window, 320 transactions, 293 of the blocks UTXO-validated, averages 1.02 parents and 1.16 mergeset, and 1.00 transactions per block. That summary is not a mining rate. The IBD line at 07:21:47.684 says 320 blocks. The coloring count before the peer, at 07:21:45.429, was 322. The walk tip at 07:21:45.447 was 320. This page records those numbers separately.

The compare's first store is the listener. The probe names its second store fresh. That second store is the new peer. At 07:22:01.192 the compare's first line reads mode=missing. At 07:22:01.194, two milliseconds later, the listener coloring count was 322. At 07:22:01.198, four milliseconds after that coloring line, it reported 322 coloring rows on the new peer. At 07:22:01.203 it reported 322 relations rows on the listener. At 07:22:01.208 six listener rows were not used as a coloring selected parent. At 07:22:01.214 the highest unused selected-parent blue score was 320. At 07:22:01.219 that unused tip had 1 tie. At 07:22:01.224 the coloring selected-parent walk had 295 rows. At 07:22:01.229 it reported 0 rows only on the listener. At 07:22:01.235 it reported 0 rows only on the new peer. The compare printed no missing-row line. This compare did not print a walk-tip line.

At 07:22:01.333 the new peer had 322 topology rows. The coloring count at 07:22:01.334 was 322, one millisecond later. The difference count at 07:22:01.339 was 2. Its max coloring blue-set at 07:22:01.343 was 25, and its max topology blue-set at 07:22:01.348 was 23. The max topology red-set at 07:22:01.354 was 0. The lower-work count at 07:22:01.361 was 2. The higher-work count at 07:22:01.364 was 0. The equal-work count at 07:22:01.370 was 0. The joined line at 07:22:01.376 records the lower-work pair, work_rel -1, and coloring work limb 5470586. A following check of the original listener at 07:22:01.402 read 41 topology rows. The coloring count at 07:22:01.403 was 41, one millisecond later. The difference count at 07:22:01.410 was 2, seven milliseconds after that coloring line. The dial section ended at 07:22:01.413.

A later full-store read of the listener started at 07:22:16.428. At 07:22:16.451 it had 322 topology rows. The coloring count at 07:22:16.452 was 322, one millisecond later. The difference count at 07:22:16.457 was 2. The max coloring blue-set at 07:22:16.461 was 25. The max topology blue-set at 07:22:16.464 was 23. The max topology red-set at 07:22:16.467 was 0. The lower-work count at 07:22:16.472 was 2. The higher-work count at 07:22:16.476 was 0. The equal-work count at 07:22:16.480 was 0. The joined line at 07:22:16.484 records the lower-work pair, work_rel -1, and coloring work limb 5470586.

A later read of the new peer started at 07:22:16.487. At 07:22:16.522 it had 322 topology rows. The coloring count at 07:22:16.523 was 322, one millisecond later. The difference count at 07:22:16.529 was 2. Its max coloring blue-set at 07:22:16.534 was 25, and its max topology blue-set at 07:22:16.539 was 23. The max topology red-set at 07:22:16.542 was 0. The lower-work count at 07:22:16.546 was 2. The higher-work count at 07:22:16.550 was 0. The equal-work count at 07:22:16.553 was 0. The joined line at 07:22:16.556 records the lower-work pair, work_rel -1, and coloring work limb 5470586.

At 07:22:17.976, after the listener and the new peer were stopped, the private process count was 2. The stop line at 07:22:17.977 is one millisecond later. The mined-copy process count was 0 at 07:22:18.049. The process count for the store that was not part of this dial was 0 at 07:22:18.118. The follow exit at 07:22:18.119 is one millisecond later. Neither datadir was deleted.

Run 55 dialed a new empty peer against a listener that already had 257 coloring rows. That peer logged no IBD line. Its 10-second summary logged 255 blocks. Run 60 connected two stores that already had 301 coloring rows, then mined. Neither log had an IBD line. Both stores then had 322 coloring rows. This run logged an IBD start and a successful completion. This Accepted count was 0. This Orphaned count was 0. This Unorphaned count was 0. This summary logged 320 blocks and 293 UTXO-validated blocks. Before the peer the listener had 322 coloring rows. This compare reported 322 coloring rows on the listener and 322 coloring rows on the new peer, with 0 rows only on either store. This page does not say the new peer, the walk tip, or the source row count caused the IBD line. This page does not say the 320 processed blocks are the coloring rows. This page does not say these 322 rows are the same rows as an earlier store.
