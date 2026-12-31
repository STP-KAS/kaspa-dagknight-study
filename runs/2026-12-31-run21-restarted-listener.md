# Run 21, the restarted original listener, unorphan 32 again

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Same original datadir as runs 15 through 20. The listener is the one run 20 started again at 02:33:33 +01:00. Not the copy from run 20. That copy was already deleted. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

One empty datadir dialed that listener. The launch was 2026-12-31 02:35:38.324 +01:00. The listener had one established peer at 02:35:39.985.

| Time | Log |
| --- | --- |
| 02:35:40.701 | Accepted 3 blocks via relay. |
| 02:35:40.701 | Orphaned 36 blocks and queued 41 missing roots. |
| 02:35:40.701 | Unorphaned 32 blocks. |
| 02:35:49.682 | Processed 35 blocks and 35 headers in 10.00s. 35 transactions. 11 UTXO-validated blocks. |

3 + 32 = 35. 36 − 32 = 4. No IBD line in the new part of the log. No error line was counted on this read.

A store compare at 02:35:51.995:

| Field | Source | Fresh peer |
| --- | ---: | ---: |
| level-0 rows | 41 | 37 |
| selected parents different | the two absent blue-score-36 rows differ | 0 |
| max coloring blue-set | not re-read on this pass | 1 |

The fresh store is a subset. The four absent rows are the same groups as run 19. One blue-score-36 row is on the 16-row coloring selected-parent walk and one is not. Both have coloring blue-set 25, red-set 0, differing selected parents, and all 3 direct parents in the fresh store, with parent coloring blue scores 11, 11, and 13. The blue-score-38 row has 2 parents, neither in the fresh store. The blue-score-39 row has 1 parent and no child in the source. The walk visits 16 rows and includes 3 of the 4.

The fresh datadir was deleted after this read. The original listener was left running.

Under this setup, dialing the restarted original listener reproduced the unorphan-32 stop at the first burst. Run 20's unorphan-36 result was the copy started in the same second as its empty peer. This page does not say which difference caused that, and it does not say the four blocks cannot be downloaded.
