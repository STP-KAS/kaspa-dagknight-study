# Run 24, empty peer first, unorphan 36

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Same original datadir as run 23. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The original listener was stopped at 2026-12-31 02:44:22.709 +01:00. The datadir was copied by 02:44:22.977. That listener was back at 02:44:25.474. The copy's port was closed. The empty peer was started at 02:44:25.745. Its first log line is 02:44:26.754. The copy was started at 02:44:29.848. The copy log records the server start at 02:44:31.137 and the incoming connection at 02:44:57.906. The empty peer log records that same connection at 02:44:57.906. 02:44:57.906 is 26.769 seconds after 02:44:31.137. No error line was counted in the new part of the empty peer log. The copy's new log has no Accepted line.

| Time | Log |
| --- | --- |
| 02:44:58.919 | Accepted 3 blocks via relay. |
| 02:44:58.919 | Orphaned 36 blocks and queued 41 missing roots. |
| 02:44:58.919 | Unorphaned 36 blocks. |
| 02:45:06.887 | Processed 39 blocks and 39 headers in 10.00s. 39 transactions. 14 UTXO-validated blocks. Logged averages 1.13 parents and 2.26 mergeset. |

3 + 36 = 39. 44 / 39 = 1.128, which rounds to 1.13. 88 / 39 = 2.256, which rounds to 2.26. Those integers fit the logged averages. They are not a second log line. The figure 41 is the log's sum of each orphan's missing-root list length, not a count of distinct blocks. The 14 UTXO-validated blocks are this attempt's count. Run 22's 39-block window logged 21. Run 20's first window logged 14. No IBD line. No panic line.

A store compare at 02:45:10.257 read 41 level-0 rows on the copy and 41 on the fresh peer. Rows present on only one side: 0. The coloring selected-parent walk from blue score 39 visited 16 rows, and none of those rows were missing. The original listener, read at the same time, was 41 level-0 rows and 2 selected-parent differences. The fresh side's own selected-parent count was not read on this pass.

The copy and the fresh datadir were deleted at 02:45:11. The original listener was left running.

Under this setup, the empty peer process was up before the copy process, and the connection line is 26.769 seconds after the copy's server line. The empty peer unorphaned 36 of 36, and both sides stored 41 rows. Run 23 started the empty peer only after the copy was already listening and unorphaned 32. This page does not say which difference caused that.
