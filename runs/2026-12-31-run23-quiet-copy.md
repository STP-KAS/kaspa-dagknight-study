# Run 23, a quiet copy, unorphan 32

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Same original datadir as run 22. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped at 2026-12-31 02:41:30.277 +01:00. The datadir was copied by 02:41:30.540. That listener was back at 02:41:32.991. The copy was started at 02:41:33.002 and was listening at 02:41:35.671. The empty peer was not started yet. At 02:41:46.207 the copy log length had been unchanged, and the copy had zero established peers, on eight consecutive one-second checks. The empty peer was started at 02:41:46.216. Its log records the outgoing connection at 02:41:47.302. The script saw one established peer at 02:41:47.528.

| Time | Log |
| --- | --- |
| 02:41:48.310 | Accepted 3 blocks via relay. |
| 02:41:48.310 | Orphaned 36 blocks and queued 41 missing roots. |
| 02:41:48.310 | Unorphaned 32 blocks. |
| 02:41:57.299 | Processed 35 blocks and 35 headers in 10.00s. 35 transactions. 15 UTXO-validated blocks. Logged averages 1.00 parents and 1.00 mergeset. |

3 + 32 = 35. 36 − 32 = 4. The figure 41 is the log's sum of each orphan's missing-root list length, not a count of distinct blocks. 41 − 37 = 4. 35 / 35 = 1.00, which matches the logged averages. Those quotients are not a second log line. The 15 UTXO-validated blocks are this attempt's count. Run 18 logged 17 in its 35-block window. Run 21 logged 11. The copy's own new log has no Accepted line. No IBD line. No error line was counted. No panic line.

A store compare at 02:41:59.592:

| Field | Source | Fresh peer |
| --- | ---: | ---: |
| level-0 coloring rows | 41 | 37 |
| rows present only on that side | 4 | 0 |
| selected parents different | the two absent blue-score-36 rows differ | not read on this pass |

The fresh store is a subset. The four absent rows are the same groups as run 19. One blue-score-36 row is on the 16-row coloring selected-parent walk and one is not. Both have coloring blue-set 25, red-set 0, differing selected parents, and all 3 direct parents in the fresh store, with parent coloring blue scores 11, 11, and 13. The blue-score-38 row has 2 parents, neither in the fresh store. The blue-score-39 row has 1 parent and no child in the source. The walk from blue score 39 visits 16 rows and includes 3 of the 4. 16 − 3 = 13 other rows of that walk are in the fresh store. The original listener, read at the same time, was 41 level-0 rows and 2 selected-parent differences.

The copy and the fresh datadir were deleted at 02:42:01. The original listener was left running.

Under this setup, a copy that was already listening, and whose log had been still for eight one-second checks with no peer, unorphaned 32 of 36. Runs 20 and 22 started the copy and the empty peer in the same second and unorphaned 36. This page does not say which difference caused that, and it does not say the four blocks cannot be downloaded.
