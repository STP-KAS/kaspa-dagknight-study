# Run 22, a second same-second copy, unorphan 36 again

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Same original datadir as run 21. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped at 2026-12-31 02:37:21.107 +01:00. The datadir was copied by 02:37:21.328. That listener was back at 02:37:23.739. The copy and one empty datadir were started at 02:37:23.748 and 02:37:23.758. The copy had one established peer at 02:37:26.137.

| Time | Log |
| --- | --- |
| 02:37:26.568 | Accepted 3 blocks via relay. |
| 02:37:26.568 | Orphaned 36 blocks and queued 41 missing roots. |
| 02:37:26.568 | Unorphaned 36 blocks. |
| 02:37:35.041 | Processed 39 blocks and 39 headers in 10.00s. 39 transactions. 21 UTXO-validated blocks. Logged averages 1.13 parents and 2.26 mergeset. |

3 + 36 = 39. 44 / 39 = 1.128, which rounds to 1.13. 88 / 39 = 2.256, which rounds to 2.26. Those integers fit the logged averages. They are not a second log line. The 21 UTXO-validated blocks are this attempt's count. Run 20's first window logged 14. No IBD line. No error line was counted. No panic line.

A store compare at 02:37:38.139 read 41 level-0 rows on the copy and 41 on the fresh peer. Rows present on only one side: 0. The coloring selected-parent walk from blue score 39 visited 16 rows, and none of those rows were missing. The original listener, read at the same time, was 41 level-0 rows and 2 selected-parent differences.

The copy and the fresh datadir were deleted at 02:37:39. The original listener was left running.

Under this setup, a second same-second start of a copy and an empty peer unorphaned 36 of 36 and stored 41 rows on both sides. No block was added. Runs 19 and 21, which dialed the original listener after it was already up, unorphaned 32. This page does not say which difference caused that.
