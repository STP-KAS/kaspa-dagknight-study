# Run 26, a third empty-peer-first attempt, unorphan 32

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Same order as runs 24 and 25. Same original datadir. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped at 2026-12-31 02:49:07.151 +01:00. The datadir was copied by 02:49:07.380. That listener was back at 02:49:09.804. The copy's port was closed. The empty peer was started at 02:49:10.065. The copy was started at 02:49:14.217. The copy log records the server start at 02:49:15.592 and the incoming connection at 02:49:42.216. The empty peer log records that same connection at 02:49:42.216. 02:49:42.216 is 26.624 seconds after 02:49:15.592. No error line was counted in the new part of the empty peer log. The copy's new log has no Accepted line. No IBD line. No panic line.

| Time | Log |
| --- | --- |
| 02:49:43.233 | Accepted 3 blocks via relay. |
| 02:49:43.234 | Orphaned 36 blocks and queued 41 missing roots. |
| 02:49:43.234 | Unorphaned 32 blocks. |
| 02:49:51.225 | Processed 35 blocks and 35 headers in 10.01s. 35 transactions. 17 UTXO-validated blocks. Logged averages 1.00 parents and 1.00 mergeset. |

3 + 32 = 35. 36 − 32 = 4. The figure 41 is the log's sum of each orphan's missing-root list length, not a count of distinct blocks. 35 / 35 = 1.00, which matches the logged averages. Those quotients are not a second log line. The 17 UTXO-validated blocks are this attempt's count. Run 24's window logged 14. Run 25's window logged 11.

A store compare at 02:49:55.055:

| Field | Source | Fresh peer |
| --- | ---: | ---: |
| level-0 coloring rows | 41 | 37 |
| rows present only on that side | 4 | 0 |
| selected parents different | the two absent blue-score-36 rows differ | not read on this pass |

The fresh store is a subset. 41 − 37 = 4. The four absent rows are the same groups as run 19. One blue-score-36 row is on the 16-row coloring selected-parent walk and one is not. Both have coloring blue-set 25, red-set 0, differing selected parents, and all 3 direct parents in the fresh store, with parent coloring blue scores 11, 11, and 13. The blue-score-38 row has 2 parents, neither in the fresh store. The blue-score-39 row has 1 parent and no child in the source. The walk from blue score 39 visits 16 rows and includes 3 of the 4. 16 − 3 = 13 other rows of that walk are in the fresh store. The original listener, read at the same time, was 41 level-0 rows and 2 selected-parent differences.

The copy and the fresh datadir were deleted at 02:49:56. The original listener was left running.

Three empty-peer-first attempts are now logged. Run 24 unorphaned 36. Runs 25 and 26 unorphaned 32. The connection gaps after the server line are 26.769 seconds, 26.618 seconds, and 26.624 seconds. This page does not say which difference caused the two counts, and it does not say the four blocks cannot be downloaded.
