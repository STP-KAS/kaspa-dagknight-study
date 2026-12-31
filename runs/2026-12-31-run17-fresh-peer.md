# Run 17, a fresh peer of the run 15 chain

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Same listener and same datadirs as run 15 and run 16. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

Before the third attempt the source store was read again. It still had 41 level-0 rows, 39 equal selected parents, and 2 differences. Both differences are a coloring parent of topology blue score 11 and work 5470586 against a topology parent of topology blue score 13. The coloring work is lower. Coloring blue-set 25, red-set 0. Topology blue-set 23, red-set 0.

Three fresh empty datadirs dialed that listener. Each stored 37 level-0 rows, 0 selected-parent differences, and a max blue-set length of 1 in both stores. The two lower-work rows are not in those stores. Each log accepted 3 blocks via relay, orphaned 36, and unorphaned 32. The logged missing-root total is 41. That 41 is the sum of each orphan's missing-root list length, not a count of distinct blocks. 3 + 32 = 35, and the processed window on each attempt says 35 blocks. 36 − 32 = 4 blocks stayed orphaned. 41 − 37 = 4. No log line says IBD started. No error line. No panic line. No publicly-routable line.

This page does not say those 4 blocks cannot be downloaded.

## Attempt 1

Started 2026-12-31 01:41:39 +01:00. The listener already had its other two peers. This dial was a third inbound. Connected 01:41:39.347.

| Time | Log |
| --- | --- |
| 01:41:40.362 | Accepted 3 blocks via relay. Orphaned 36. Queued missing-root sum 41. Unorphaned 32. |
| 01:41:49.346 | Processed 35 blocks and 35 headers in 10.00s. 35 transactions. 11 UTXO-validated blocks. 1.00 parents. 1.00 mergeset. |
| 01:42:01.389 | Incoming stream ended. |
| 01:42:09.360 | Connected again. |
| 01:42:31.402 | Incoming stream ended. |
| 01:42:39.362 | Connected again. |

A store read once a second, 29 reads, each returned 37 level-0 rows. There is no second accept line. The process was then stopped and that datadir was deleted.

## Attempt 2

Started 01:43:00. The other two peers were still connected. Connected 01:43:00.584. The incoming stream ended at 01:43:01.407. The accept line is 01:43:01.595, after that stream-ended line: Accepted 3 via relay, orphaned 36, missing-root sum 41, unorphaned 32.

Processed window 01:43:10.581: 35 blocks and 35 headers in 10.00s, 35 transactions, 17 UTXO-validated blocks, 1.00 parents, 1.00 mergeset. The 17 is this attempt's logged count. Attempts 1 and 3 log 11.

One store read after that window: 37 rows, 0 differences, max blue-set length 1. Later connects at 01:43:30.623 and 01:45:30.623. Stream ended 01:45:01.420 and 01:47:31.447. No second accept line. The process was stopped and that datadir was deleted.

## Attempt 3

The other two peers were stopped first. Their datadirs were kept. The listener's established peer count was 0 at 01:47:49.384. Started 01:47:50. Connected 01:47:50.700. The listener's established count was 1 at 01:48:00.032.

| Time | Read |
| --- | --- |
| 01:47:51.706 | Accepted 3 via relay. Orphaned 36. Missing-root sum 41. Unorphaned 32. |
| 01:48:00.034 | 37 level-0 rows, 0 differences, max blue-set length 1. |
| 01:48:00.698 | Processed 35 blocks and 35 headers in 10.00s. 35 transactions. 11 UTXO-validated blocks. 1.00 parents. 1.00 mergeset. |
| 01:48:15.164 | Same 37 rows, 0 differences, max blue-set length 1. |
| 01:48:57 | Same 37 rows, 0 differences. |

At 01:51:35 the peer was still established. The log still had one Accepted line, no stream-ended line, no IBD line, no error line, and no panic line. The process was stopped then. The datadir was deleted after this page was written.

The first attempt probed the store once a second. The third attempt did not, and the connection stayed up for about three and a half minutes. Both stopped at 37 rows. A full inbound slot is not required for this stop.

Under this setup, a fresh peer of this chain stored 37 linear rows and left 4 blocks orphaned, on three attempts.
