# Run 18, a cold copy of the run 15 store

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Same chain as run 15. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The live listener was stopped at 2026-12-31 01:57:11 +01:00. Its datadir was copied by 01:57:13.342. That listener was started again and was back at 01:57:14.897. The copy was opened as a new process at 01:57:14.916 and was listening at 01:57:16.528. One empty datadir dialed only that copy.

## Copy

Read at 01:57:28.883, while the fresh peer was connected:

| Field | Value |
| --- | ---: |
| level-0 rows | 41 |
| selected parents equal | 39 |
| selected parents different | 2 |
| coloring-parent work lower | 2 |
| coloring parent blue score | 11 |
| coloring parent work | 5470586 |
| topology parent blue score | 13 |
| coloring blue-set / red-set | 25 / 0 |
| topology blue-set / red-set | 23 / 0 |

## Fresh peer

Connected 01:57:17.674. The copy had 1 established peer at 01:57:28.882.

| Time | Read |
| --- | --- |
| 01:57:18.681 | Accepted 3 blocks via relay. Orphaned 36. Missing-root sum 41. Unorphaned 32. |
| 01:57:27.672 | Processed 35 blocks and 35 headers in 10.00s. 35 transactions. 17 UTXO-validated blocks. 1.00 parents. 1.00 mergeset. |
| 01:57:29.051 | 37 level-0 rows, 0 selected-parent differences, max blue-set length 1. |
| 01:57:43.482 | Same 37 rows. The peer was still established. |

The log at 01:57:43 still had one Accepted line. No stream-ended line. No IBD line. No error line. No panic line. No publicly-routable line. The figure 41 is the log's sum of each orphan's missing-root list length, not a count of distinct blocks. 3 + 32 = 35. 36 − 32 = 4. 41 − 37 = 4.

The restarted original store, read at 01:57:43, was still 41 level-0 rows and the same 2 lower-work differences.

Run 17 saw this stop against the long-lived listener, including once with its other peers stopped and the connection left up. This run sees the same stop against a process that had just opened a copy of the store. A freshly opened copy does not remove the stop. This page does not say those 4 blocks cannot be downloaded.

The copy and the fresh datadir were deleted after these reads. The original listener was left running.

Under this setup, four fresh peers of this chain stored 37 linear rows.
