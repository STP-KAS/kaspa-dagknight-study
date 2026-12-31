# Run 19, which four rows the fresh peer does not store

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Same listener and same datadir as runs 15, 16, and 17. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The source was read before the dial, at 2026-12-31 02:26:16 +01:00. It still had 41 level-0 rows, 39 equal selected parents, and 2 differences. Both differences are a coloring parent of topology blue score 11 and work 5470586 against a topology parent of topology blue score 13. The coloring work is lower.

One empty datadir dialed that listener. The process was up at 02:26:26. The log lines below were read back as UTF-16 from the log file.

| Time | Log |
| --- | --- |
| 02:26:28.416 | Accepted 3 blocks via relay. |
| 02:26:28.416 | Orphaned 36 blocks and queued 41 missing roots. |
| 02:26:28.416 | Unorphaned 32 blocks. |
| 02:26:37.400 | Processed 35 blocks and 35 headers in 10.00s. 35 transactions. 17 UTXO-validated blocks. 1.00 parents. |

The figure 41 is the log's sum of each orphan's missing-root list length, not a count of distinct blocks. 3 + 32 = 35. 36 − 32 = 4. There is no IBD line, no error line, no warn line, no panic line, no stream-ended line, and no publicly-routable line in that log.

## Stores at 02:28:09 and again at 02:30:02

Both reads matched. The peer was still established at 02:30:02. The source was still 41 level-0 rows.

| Field | Source | Fresh peer |
| --- | ---: | ---: |
| level-0 rows | 41 | 37 |
| selected parents different | 2 | 0 |
| max coloring blue-set | 25 | 1 |
| rows in the fresh store that are absent from the source | 0 | 0 |

The fresh store is a subset of the source. Its 37 rows have equal selected parents and a blue-set length of 1 in both stores.

## The four absent rows

A read-only compare matched coloring rows and did not record identities. Direct parents come from the relations store. The coloring-chain walk starts at the one row that no other row names as its coloring selected parent and that has the highest coloring blue score. That row's coloring blue score is 39. The walk visits 16 rows. Four source rows are never used as a coloring selected parent. Only one of those four has blue score 39.

| Rows | On the 16-row walk | Coloring blue score | Coloring blue-set | Coloring red-set | Selected parents differ | Direct parents | Those parents in the fresh store | Parent coloring blue scores | Children in the source |
| ---: | --- | ---: | ---: | ---: | --- | ---: | ---: | --- | ---: |
| 1 | yes | 36 | 25 | 0 | yes | 3 | 3 | 11, 11, 13 | 1 |
| 1 | no | 36 | 25 | 0 | yes | 3 | 3 | 11, 11, 13 | 1 |
| 1 | yes | 38 | 2 | 0 | no | 2 | 0 | 36, 36 | 1 |
| 1 | yes | 39 | 1 | 0 | no | 1 | 0 | 38 | 0 |

Both score-36 rows are the source's two lower-work selected-parent rows. Each has all three direct parents in the fresh store. One of them is on the 16-row walk. The other is not. The score-38 row names two score-36 parents, and neither of those parents is in the fresh store. The score-39 row names the score-38 row and has no child in the source. 16 − 3 = 13, so the other 13 rows of that walk are in the fresh store.

Run 15's last processed window fits parent counts 3 + 3 + 2 + 1 and blue-set lengths 25, 25, 2, and 1. These four absent rows are that same shape. This page does not say which of the two score-36 rows is the coloring selected parent of the score-38 row beyond the walk above: the walk includes one of them.

The fresh datadir was deleted after the 02:30:02 read. The source listener was left running.

Under this setup, a fresh peer stored the 37-row linear subset and did not store these four rows. Both merges have their direct parents in that subset. No IBD line was written. This page does not say those four blocks cannot be downloaded.
