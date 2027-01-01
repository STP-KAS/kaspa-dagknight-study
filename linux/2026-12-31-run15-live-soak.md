> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 15 — 65-Minute Live 3-Node Loopback Soak with Four Transaction Senders

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab run on the Linux host against `rusty-kaspa@9e266408`, `--devnet` with `dagknight_activation = 0`. Not mainnet, not TN14. Evidence A.

## Setup

- Three loopback devnet nodes, UTXO index on, log level info.
- Four ephemeral devnet sender keys, each funded by coinbase mining and matured past DAA 2750 before load.
- Two continuous CPU miners, one thread each, on two of the three nodes.
- Four `rothschild` senders, each requested at 150 tx/s with 2 threads. Measured sender rates settled near 96–99 tx/s each.
- Load window: 2026-12-31 01:57:57–03:04:00 CET, then a 25 s drain. Telemetry every ~5 minutes.
- Two earlier attempts of this soak stopped when the session was interrupted, and a third stopped before the first sample because a zero-match `grep` exited the script. Those attempts are not part of the numbers below. This run was started detached and survived later interruptions.

The metrics file's own tx/s columns are `0.0` because the sampler looked for an `Accepted ... transactions` pattern that this build does not print. Throughput below is from the node's `Tx throughput stats` lines. Each line covers about 10 seconds, and `u-tps` is the per-second rate in that window.

## Throughput versus the earlier 225.3 tx/s

Run 09's highest observed 10-second window under that earlier setup was `2,253` transactions, `225.3 tx/s`.

| Measure | Run 15 |
| --- | ---: |
| Load-window throughput lines | 396 |
| Mean `u-tps` | 389.85 |
| Median `u-tps` | 394.66 |
| 95th percentile `u-tps` | 416.34 |
| Highest observed `u-tps` | 440.35 |
| Lowest load-window `u-tps` | 265.45 |
| Load windows below 225 tx/s | 0 |
| Transactions counted out via accepted blocks, load windows | 1,544,050 |
| Effective throughput share | 100.00% on every line |

The one later line at `80.59 u-tps` is the drain after the senders were stopped, and it is excluded from the load-window statistics.

Sender-reported rates, from each sender's own `Tx rate` lines:

| Sender | Samples | Mean tx/s | Min | Max |
| --- | ---: | ---: | ---: | ---: |
| R1 | 395 | 98.8 | 76.0 | 101.1 |
| R2 | 395 | 98.9 | 79.8 | 101.1 |
| R3 | 391 | 96.5 | 64.6 | 101.1 |
| R4 | 391 | 96.1 | 59.1 | 101.2 |

The four sender means sum to about 390 tx/s, close to the node's mean included rate. Each sender also logged `Has not enough funds` repeatedly (75, 84, 636 and 836 lines). Those lines did not stop the included rate from staying above 225 tx/s in every load window.

Five-minute means of node `u-tps` stayed between 346 and 402, with a gradual decline after 02:50 (means 376.0, 374.9, then 360.0 in the 03:00 bucket, which includes the drain line).

## Telemetry

`sync_lag` is the spread between the highest and lowest `blockCount` of the three nodes at that sample. `soak_mb` is the temporary datadir plus logs.

| Time (CET) | Elapsed s | L1 / L2 / L3 blocks | Sync lag | Mempool L1/L2/L3 | RSS MB L1/L2/L3 | Free / GB | Free /workspace GB | Soak MB | Panics | Errors |
| --- | ---: | --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 01:58:39 | 25 | 3070 / 3088 / 3111 | 41 | 36 / 43 / 94 | 352 / 339 / 326 | 114 | 47 | 114 | 0 | 0 |
| 02:03:54 | 340 | 4650 / 4680 / 4703 | 53 | 103 / 20 / 96 | 789 / 743 / 693 | 114 | 47 | 389 | 0 | 0 |
| 02:09:10 | 655 | 6345 / 6384 / 6433 | 88 | 26 / 2 / 28 | 969 / 923 / 889 | 114 | 47 | 597 | 0 | 0 |
| 02:13:25 | 911 | 8457 / 8506 / 8551 | 94 | 235 / 7 / 62 | 1106 / 1054 / 986 | 114 | 47 | 703 | 0 | 0 |
| 02:18:41 | 1226 | 11308 / 11343 / 11398 | 90 | 90 / 69 / 60 | 1231 / 1136 / 1101 | 113 | 47 | 935 | 0 | 0 |
| 02:23:56 | 1542 | 14347 / 14394 / 14443 | 96 | 5 / 7 / 33 | 1266 / 1153 / 1165 | 113 | 47 | 1044 | 0 | 0 |
| 02:29:11 | 1857 | 17471 / 17528 / 17581 | 110 | 66 / 5 / 49 | 1499 / 1319 / 1380 | 113 | 47 | 1267 | 0 | 0 |
| 02:33:27 | 2112 | 20062 / 20116 / 20166 | 104 | 107 / 78 / 14 | 1675 / 1421 / 1572 | 113 | 47 | 1353 | 0 | 0 |
| 02:38:43 | 2428 | 23304 / 23350 / 23411 | 107 | 168 / 34 / 49 | 1937 / 1563 / 1804 | 113 | 47 | 1572 | 0 | 0 |
| 02:43:58 | 2744 | 26584 / 26643 / 26688 | 104 | 24 / 125 / 52 | 2100 / 1656 / 1907 | 113 | 47 | 1801 | 0 | 0 |
| 02:49:13 | 3059 | 29823 / 29877 / 29921 | 98 | 68 / 33 / 53 | 2080 / 1765 / 1987 | 112 | 47 | 2015 | 0 | 0 |
| 02:53:29 | 3314 | 32310 / 32355 / 32383 | 73 | 57 / 11 / 18 | 2197 / 1839 / 2145 | 112 | 47 | 2143 | 0 | 0 |
| 02:58:44 | 3630 | 35395 / 35445 / 35491 | 96 | 115 / 123 / 27 | 2428 / 1963 / 2247 | 112 | 47 | 2372 | 0 | 0 |
| 03:04:00 | 3945 | 38315 / 38363 / 38422 | 107 | 37 / 19 / 53 | 2495 / 2054 / 2356 | 112 | 47 | 2518 | 0 | 0 |
| 03:04:50 | 3996 | 38732 / 38732 / 38732 | 0 | 0 / 0 / 0 | 2499 / 2061 / 2361 | 112 | 47 | 2528 | 0 | 0 |

## Drift, memory, disk, sync, panics

- **Block production:** from elapsed 25 s to 3945 s, L1 virtual DAA rose from 3070 to 38315, which is 35,245 over 3,920 s, about **8.99 blocks/s** against the 10 BPS devnet setting used by this override. This page records that as the observed rate under this load. It does not separate miner CPU contention from consensus cost.
- **Memory:** node RSS rose through the run, from about 326–352 MB at 25 s to 2499 / 2061 / 2361 MB after the drain. The rise slowed later but did not flatten completely. This run does not show whether the growth is retained state proportional to chain size or a leak.
- **Disk:** free space on `/` went from 114 GB to 112 GB during the run, and `/workspace` stayed at 47 GB. Both stayed far above the 15 GB floor. The temporary datadirs were deleted afterwards, and `/` was back at 114 GB free.
- **Sync lag:** the block-count spread stayed between 41 and 110 while load was on. After the senders stopped and the mempool drained, all three nodes reported `blockCount = 38732`, `virtualDaaScore = 38732`, `mempoolSize = 0`, and the same sink.
- **Panics and errors:** 0 panic, 0 error and 0 warn lines on all three node logs. The run was not aborted by the disk guard.

## Scope

These rates are for this 3-node loopback devnet, these four senders, and these two one-thread miners, on this host. They are not a network-wide rate and not a mainnet or TN14 measurement.
