# Run 2, one host, two processes, then one merge

Experimental. [Disclaimer](../DISCLAIMER.md).

Same pins as [run 1](2026-12-30-run1-linear.md): Rust `9e266408ab010890f31fb47a17571628010686e4`, spec `2e53dd7df721ffc436ff29a03ce7f09a54504d45`, `--devnet`, override `dagknight_activation` = `0`, DNS off, UPnP off, `--enable-unsynced-mining`.

This is one host running two processes. It is not two machines. The private-profile firewall allow for the binary is still refused, so the other machine was not in this run. The cut is a process stop, not a packet filter. Not a rate. Not a DAG Knight ordering result.

The log field printed as "UTXO-validated blocks" is `chain_block_counts` in `consensus/src/pipeline/monitor.rs`. This page calls that field chain-blocks. Parents are `header.direct_parents().len()`. Mergeset is `coloring_ghostdag_data.mergeset_size()`.

## Sync of the linear chain

Joining process started 2026-12-30 22:49:26 +01:00 and dialed the listener. Both logs record the peer at 22:49:26.237. The joining log has no publicly-routable line.

Joining process, window ending 22:49:36.234: 129 blocks, 10.00s, 1.00 parents, 1.00 mergeset, 129 chain-blocks. Detail lines in that sync: orphaned 100, orphaned 28, unorphaned 128, and one block accepted via relay. 128 + 1 = 129.

## Cut, then each side alone

Listener logged connection reset at 22:50:22.631. The joining process was stopped at 22:50:23.

Listener side, peer down, external miner 1 CPU thread, 22:50:43 through 22:51:03 +01:00. Miner: 49 found, 49 submitted, 0 failures. One RPC connection, to the listener. Node accept sum 49. Processed windows, each at 1.00 parents and 1.00 mergeset:

| Window end | Span | Blocks |
| --- | --- | --- |
| 22:50:47.913 | 10.01s | 14 |
| 22:50:57.916 | 10.00s | 27 |
| 22:51:07.929 | 10.01s | 8 |

14 + 27 + 8 = 49.

Joining process restarted at 22:51:24 with no dial. No peer line. No publicly-routable line. A second lab key, not the listener's key, was created against that process and was not written here. Miner 1 CPU thread, 22:51:41 through 22:52:01. Miner: 66 found, 66 submitted, 0 failures. One RPC connection, to that process. Accept sum 66. Processed windows, each at 1.00 parents and 1.00 mergeset:

| Window end | Span | Blocks |
| --- | --- | --- |
| 22:51:44.628 | 10.00s | 12 |
| 22:51:54.645 | 10.02s | 35 |
| 22:52:04.657 | 10.01s | 19 |

12 + 35 + 19 = 66.

## Heal

The isolated process was stopped at 22:52:25 and started again with the dial at 22:52:27. Both logs record the peer at 22:52:27.613.

Listener, 22:52:28.630: 1 block accepted via relay, 65 orphaned, 65 unorphaned. Processed line at 22:52:27.993: 66 blocks, 66 chain-blocks, 1.00 parents, 1.00 mergeset. 65 + 1 = 66.

Joiner, 22:52:28.630: 1 block accepted via relay, 48 orphaned, 48 unorphaned. Processed window ending 22:52:37.611: 49 blocks, 0 chain-blocks, 1.00 parents, 1.00 mergeset. 48 + 1 = 49. The joiner's selected chain stayed on its own side. The listener's 49 blocks were not chain-blocks in that window.

The relay detail lines are 1.017s after the dial timestamp. That includes one host and a process that had just opened its datadir. It is not a two-machine relay time.

A read-only pass of both processes, after this heal and before the next miner: level-0 topology store and level-0 coloring store, 246 rows on each process, selected parent equal on all 246, no row with a blue-set length above 1.

## One merge

Listener miner, peer still connected, 1 CPU thread, 22:53:49 through 22:53:58. Miner: 23 found, 23 submitted, 0 failures.

Listener window ending 22:53:58.058: 20 blocks in 10.01s, 1.05 parents, 3.45 mergeset, 20 chain-blocks. Next window ending 22:54:08.066: 3 blocks, 1.00 parents, 1.00 mergeset. 20 + 3 = 23.

1.05 over 20 headers is 21 direct parents, so one of those blocks has 2 parents and the other 19 have 1. 3.45 over 20 headers is a mergeset-size sum of 69. Nineteen blocks at size 1 leave 50 for the remaining block.

Joiner window ending 22:53:57.670: 19 blocks in 10.01s, 1.05 parents, 3.58 mergeset, 19 chain-blocks. Next window ending 22:54:07.675: 4 blocks, 1.00 parents, 1.00 mergeset. 19 + 4 = 23. 20/19 prints as 1.05 and 68/19 prints as 3.58, the same one block of mergeset size 50.

Read-only pass after that mine, both processes:

| | Listener | Joiner |
| --- | --- | --- |
| Level-0 rows in each store | 269 | 269 |
| Selected parents equal | 269 | 269 |
| Selected parents different | 0 | 0 |
| Rows with blue-set length above 1 | 1 | 1 |
| Max blue-set length, coloring store | 50 | 50 |
| Max blue-set length, topology store | 50 | 50 |
| Max red-set length, either store | 0 | 0 |
| Rows whose blue-set or red-set length differs between the two stores | 0 | 0 |

269 - 246 = 23, the blocks accepted in the merge window. The store's one non-trivial row is blue-set length 50 and red-set length 0 in both stores, which matches the mergeset size 50 from the log arithmetic. Mergeset size is blues plus reds.

## What this is not

Coloring selected parent equals topology selected parent on every level-0 row this pass read, including the merge block. The ordering check was not observed.

Highest observed under this setup: one block with 2 parents and mergeset size 50, same selected parent in the coloring store and the topology store, both processes at 269 level-0 rows. One host, two processes. Not a network rate. Not two machines.

Free disk 39.71 GB at 22:54:51 +01:00.
