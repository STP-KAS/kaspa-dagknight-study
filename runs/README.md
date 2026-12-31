# Runs

Experimental. [Disclaimer](../DISCLAIMER.md).

Each log names the wall time to the second, the command, the parameter file, the raw counts, and which node produced each count. A count from one setup is not a count for another setup.

| Run | Window (+01:00) | What was counted |
| --- | --- | --- |
| [2026-12-30 run 1](2026-12-30-run1-linear.md) | 22:39:42–22:40:28 | One node, one CPU thread, no peer. Node accepted 129 coinbase blocks. Processed-window sum 129. Every window 1.00 parents and 1.00 mergeset. Highest full window under this setup: 30 blocks in 10.02s. Not a DAG Knight ordering result. Not a rate. |
| [2026-12-30 run 2](2026-12-30-run2-partition.md) | 22:49:26–22:54:08 | One host, two processes. Not two machines. Sides of 49 and 66 blocks, then one merge block with 2 parents and mergeset size 50. Coloring selected parent equalled topology selected parent on all 269 level-0 rows. Not a rate. |
| [2026-12-30 run 3](2026-12-30-run3-weave.md) | 22:56:52–22:57:17 | Both processes mining, one thread each, peer up. 72 and 87 submitted, 159 processed on each process. Three new mergeset-size-2 blocks. Selected parents still equal on all 428 level-0 rows. Not a rate. |
| [2026-12-30 run 4](2026-12-30-run4-reds.md) | 22:58:47–23:02:16 | One host. Sides of 215 and 144, then a merge mine of 35. Three blocks with red-set length 144. Selected parents still equal on all 822 level-0 rows. Not a rate. |
| [2026-12-30 run 5](2026-12-30-run5-skew.md) | 23:09:34–23:11:18 | One host, peer up. One thread and four threads. 265 and 1,099 submitted, 1,364 processed on each process. 34 new mergeset-size-2 blocks. Selected parents still equal on all 2,186 level-0 rows. Not a rate. |
| [2026-12-30 run 6](2026-12-30-run6-tx.md) | 23:14:59–23:17:12 | One host, peer up. Two keys, each spending only its own outputs. Then 111 and 136 blocks, 247 processed on each process, 394 transactions in those blocks. Selected parents still equal on all 2,433 level-0 rows. Not a rate. |
| [2026-12-30 run 7](2026-12-30-run7-debug.md) | 23:19:16–23:20:59 | Joiner restarted at debug on the same datadir. 77 and 69 submitted, 146 processed on each process. The joiner logged 584 `dagknight` calls and 24 tie-breaks. Selected parents still equal on all 2,579 level-0 rows. Not a rate. |
| [2026-12-30 run 8](2026-12-30-run8-ibd.md) | 23:23:04–23:23:06 | Fresh datadir on the same host. IBD started to completed in 1.696s. Store matched the listener: 2,579 rows, selected parents equal. The copy was deleted. Not a rate. |
| [2026-12-30 run 9](2026-12-30-run9-prune.md) | 23:31:16–23:37:09 | Separate parameter set, fresh pair, one host. Merge depth 400, finality depth 100, pruning depth 300. Eleven pruning passes, each pruned 0, last traversed 1,100. Selected parents equal on 1,486 rows. Datadirs deleted. Not a rate. |
| [2026-12-30 run 10](2026-12-30-run10-trio.md) | 23:44:54–23:46:27 | One host, three fresh processes. Not two machines. Stock devnet blockrate, activation 0. Submitted 609. Listener processed sum 609. Stores 611 rows, selected parents equal, max red-set 0. No mine after reconnect. Not a rate. |
| [2026-12-30 run 11](2026-12-30-run11-merge.md) | 23:54:36–23:58:03 | Same trio, one host. One thread on the listener after reconnect. 57 submitted. Each process processed 57. Stores 668 rows, 8 selected-parent differences, coloring max red-set 225, topology max red-set 188. Not a rate. |
| [2026-12-31 run 12](2026-12-30-run12-ibd.md) | 00:00:39–00:00:44 | Fresh datadir, same host. IBD started to completed in 5.134s. Store matched run 11: 668 rows, 8 selected-parent differences, same set lengths. Datadir deleted. Not a rate. |
| [2026-12-31 run 13](2026-12-30-run13-equal-work.md) | 00:03:56 | Same databases, no new blocks. The two selected parents on each of the 8 rows have equal topology blue score and equal topology blue work. Not a lower-work choice. Not a rate. |
| [2026-12-31 run 19](2026-12-31-run19-missing-four.md) | 02:26:26–02:30:02 | Same chain as run 15. No new mine. Fresh store 37 linear rows. Four absent rows: two blue-score-36 merges with all three direct parents already stored, then blue scores 38 and 39. No IBD line. Datadir deleted. Not a rate. |
| [2026-12-31 run 20](2026-12-31-run20-unorphan-36.md) | 02:33:32–02:34:00 | Copy of that chain. Accepted 3, orphaned 36, unorphaned 36. Stores matched at 41 before one extra block, then at 42. The original listener stayed at 41. No IBD line. Datadirs deleted. Not a rate. |
| [2026-12-31 run 21](2026-12-31-run21-restarted-listener.md) | 02:35:38–02:35:51 | Restarted original listener. Accepted 3, orphaned 36, unorphaned 32. Fresh store 37 linear rows, same four absent groups as run 19. No IBD line. Datadir deleted. Not a rate. |
| [2026-12-31 run 22](2026-12-31-run22-samestart.md) | 02:37:21–02:37:39 | Second same-second copy. No extra block. Accepted 3, orphaned 36, unorphaned 36. Both sides 41 rows. Original listener stayed at 41 and 2 differences. No IBD line. |
