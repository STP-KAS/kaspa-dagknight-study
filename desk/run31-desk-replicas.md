# Desk Run 31 replicas — symmetric 3-cycle DAG Knight vs GHOSTDAG

**Primary basis for Run 31: these desk replicas.** Linux Run 31 ([`linux/run31-symmetric.md`](../linux/run31-symmetric.md), `000b3dc`) is exploratory and superseded because of Linux host freezes. Any comparison with Linux below is informational only.

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab loopback private devnet on the desk host (`host=desk`), existing release build of `kaspad` 2.0.1 from `kaspanet/rusty-kaspa@9e266408` (`dagknight` branch; the same commit as MC-23). Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Sanitized per Standing Rule 15.

Pre-registered plan: [`audits/MC-23-run31-symmetric-preregistration.md`](../audits/MC-23-run31-symmetric-preregistration.md) (`ac26021`), Amendment 1 (`54d1fb2`), Amendment 2 desk replicas (`2cffb36`, pushed before the first desk trial), and Amendment 3 (`977e1f2`). Data: [`desk/run31-desk-replicas.csv`](run31-desk-replicas.csv).

## Summary

All 60 planned trials completed: 10 DK + 10 GD in each of Arms B, C and A, run in that order. Under the 3-of-4 reading rule, **DK and GD are not declared separated in any arm**. Arm B had 0 of 4 primary endpoints at Holm-adjusted p < 0.05; Arms C and A had 1 of 4 each, in both cases CPU ms per block, with DK higher. Absolute CPU was also higher for DK in all three arms. No trial recorded a storm, a laggy state, or a 5-sample onset, and all 60 converged after mining stopped.

**0/10 is not proof of zero.** For n = 10, observing 0 events has an exact 95% Clopper–Pearson upper bound of **30.8%**. Absence of separation at this sample size is not proof that the engines are equivalent.

## What was run

| Arm | Block source | Delay per link | Realized blocks/s, DK / GD medians | Trials | Seed |
| --- | --- | --- | --- | --- | --- |
| B `split-skip-300` | skip-PoW Poisson, 2.45 per node, wRPC | 300 ms ± 15% | 7.26 / 7.27 | 10 DK + 10 GD | 3201 |
| C `split-skip-500` | skip-PoW Poisson, 2.45 per node, wRPC | 500 ms ± 15% | 7.37 / 7.315 | 10 DK + 10 GD | 3202 |
| A `split-pow-300` | uncapped real PoW, `kaspa-miner -t 1`, gRPC | 300 ms ± 15% | 8.145 / 8.15 | 10 DK + 10 GD | 3203 |

**Arm A and Arms B/C use different block sources.** Arm A uses uncapped real proof-of-work miners submitting over gRPC (about 5 blocks/s on Linux, about 8 blocks/s on the desk). Arms B and C use Poisson skip-PoW submitters over wRPC at a fixed offered rate. Engine comparisons are valid only as **DK vs GD within an arm**. No cross-arm causal comparison is made.

Trials ran on 2027-01-01 from 12:06 to 17:26 CET. Each trial had a 300 s active window (recorded 302.0–302.3 s including stop overhead) and up to 90 s to settle. Orders were Mulberry32 + Fisher–Yates. Each node was pinned to 4 disjoint logical P-cores; miners and the delay proxy shared 4 other logical P-cores. The public TN14 node and its CPU miner ran on the same host throughout; this shared-host load is a confound.

All three nodes launched with identical flags and no `--connect`. The directed cycle n1 → n2 → n3 → n1 was wired with `addPeer` through delayed links. Before mining, **60/60** trials showed `2/1/1;2/1/1;2/1/1` (total/outbound/inbound peers) with n2 → n3 direct; at the end of the active window, **60/60** showed the same. 16 trials needed `addPeer` retries before mining (14 once, 2 twice). No whole trial was retried and there were no duplicates. No arm halted: recorded node panics, node errors, miner RPC errors, miner timeouts and missing miner statistics were all 0. All 40 B/C trials were within 7.20 ± 10% blocks/s.

The targeted log filter showed `Dagknight selected candidate` on every node of all 30 DK trials and on no node of any GD trial. Before data collection, two 45 s smoke trials (one DK, one GD) confirmed the same topology and marker behaviour; they are excluded. An earlier smoke attempt failed its topology assertion twice because the desk harness compared peer addresses as strings, although the peers themselves were 2/1/1. That parsing error was fixed before the successful smoke trials and before data collection.

## Primary endpoints

Two-sided exact Mann–Whitney (permutation distribution on midranks, including ties), except 5-sample onset, which uses two-sided Fisher exact on onset / no onset. Hodges–Lehmann shift is DK minus GD. Following Amendment 3, Holm correction is within each family definition: **m = 8** for the B/C replacement family and **m = 4** for Arm A. Primary analysis uses all completed trials.

B/C `route_full_rejects`: **not measured (wRPC)**. The CSV retains the recorded counter, but a 0 there is not evidence that no route-full condition occurred. Arm A uses gRPC and its route-full count is a measurement.

| Arm | Endpoint | DK median | GD median | HL shift | Rank-biserial | Raw p | Holm p | Holm p < 0.05 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B | `max_tips` | 3 | 3 | 0 | 0 | 1 | 1 | no |
| B | `avg_lag` | 2.6 | 2.5 | 0 | 0.14 | 0.60324 | 1 | no |
| B | onset_5c (trials with onset) | 0/10 | 0/10 | — | — | 1 | 1 | no |
| B | `cpu_ms_per_blk` | 3.355 | 2.73 | 0.705 | 0.68 | 0.00893 | 0.06251 | no |
| C | `max_tips` | 3 | 3 | 0 | 0 | 1 | 1 | no |
| C | `avg_lag` | 11.95 | 11.7 | 0.7 | 0.08 | 0.78185 | 1 | no |
| C | onset_5c (trials with onset) | 0/10 | 0/10 | — | — | 1 | 1 | no |
| C | `cpu_ms_per_blk` | 5.215 | 3.1 | 2.105 | 1 | 0.00001 | 0.00009 | yes |
| A | `route_full_rejects` | 0 | 0 | 0 | 0 | 1 | 1 | no |
| A | `cpu_ms_per_blk` | 4.43 | 3.46 | 1.01 | 0.98 | 0.00002 | 0.00009 | yes |
| A | `bps_gap` | 0 | 0 | 0 | 0 | 1 | 1 | no |
| A | `max_tips` | 4 | 4 | 0 | -0.1 | 1 | 1 | no |

In every arm, no trial reached 5-sample onset, so time-to-onset is censored for all 60 trials. The earlier "any 1 of 4" rule is exploratory only; it would mark C and A on CPU alone and does not change the primary reading.

A single Holm correction across all 12 desk primary tests (m = 12, the size stated in Amendments 1 and 2 for three arms) gives these significant endpoints: C `cpu_ms_per_blk`, A `cpu_ms_per_blk`.

There were no off-target trials, so the Amendment 1 sensitivity analysis excluding `rate_ok = false` is identical to the primary analysis.

## Secondary and descriptive results

| Arm | Engine | n | Absolute CPU s/wall s | Median CPU s n1 / n2 / n3 | Realized blocks/s median [range] | Found − realized | Avg tips | Max lag median | Storms | Laggy | Route-full |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B | DK | 10 | 0.075 | 7.48 / 7.28 / 7.87 | 7.26 [7.1, 7.46] | 0.05 | 2.005 | 8.5 | 0/10 | 0/10 | not measured (wRPC) |
| B | GD | 10 | 0.06 | 5.72 / 5.7 / 6.49 | 7.27 [7.08, 7.4] | 0.04 | 1.99 | 7 | 0/10 | 0/10 | not measured (wRPC) |
| C | DK | 10 | 0.116 | 11.77 / 11.21 / 11.95 | 7.37 [7.22, 7.53] | 0.04 | 2.03 | 33 | 0/10 | 0/10 | not measured (wRPC) |
| C | GD | 10 | 0.07 | 6.59 / 6.52 / 7.59 | 7.315 [7.08, 7.49] | 0.045 | 2.04 | 35.5 | 0/10 | 0/10 | not measured (wRPC) |
| A | DK | 10 | 0.111 | 11 / 10.14 / 11.97 | 8.145 [7.85, 8.35] | 0 | 1.99 | 9 | 0/10 | 0/10 | 0 (gRPC) |
| A | GD | 10 | 0.084 | 8.57 / 8.01 / 9.09 | 8.15 [7.93, 8.57] | 0 | 2.005 | 8.5 | 0/10 | 0/10 | 0 (gRPC) |

| Arm | Absolute CPU DK | Absolute CPU GD | HL shift | Raw p | Holm p (m = 3) |
| --- | --- | --- | --- | --- | --- |
| B | 0.075 | 0.06 | 0.017 | 0.00839 | 0.00839 |
| C | 0.116 | 0.07 | 0.048 | 0.00001 | 0.00003 |
| A | 0.111 | 0.084 | 0.025 | 0.00001 | 0.00003 |

Storm means mean tips > 10; laggy means mean lag > 100 blocks. Both were 0/10 for each engine in each arm, as were the alternative cuts (> 15, > 20 tips; > 150, > 200 lag) and single-sample onset. Two-sided Fisher exact p for DK vs GD is 1 in every arm.

Late-window drift:

| Arm | Engine | Median tips first 240 s | Median tips last 60 s | Paired tip drift [range] | Median lag first 240 s | Median lag last 60 s | Paired lag drift [range] |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B | DK | 2.015 | 2.015 | -0.005 [-0.13, 0.2] | 2.57 | 2.595 | -0.005 [-0.83, 0.44] |
| B | GD | 2 | 2.015 | -0.03 [-0.11, 0.15] | 2.545 | 2.545 | 0.075 [-0.57, 0.6] |
| C | DK | 2.02 | 2.07 | 0.02 [-0.1, 0.17] | 12.65 | 12.385 | -0.48 [-6.3, 11.44] |
| C | GD | 2.045 | 2.03 | 0.075 [-0.13, 0.19] | 11.03 | 7.645 | -0.995 [-22.53, 13.05] |
| A | DK | 2.005 | 1.935 | -0.03 [-0.2, 0.23] | 3.03 | 2.9 | -0.155 [-0.79, 0.34] |
| A | GD | 2.015 | 2.04 | 0.015 [-0.16, 0.21] | 2.955 | 3 | 0.115 [-0.44, 0.48] |

### Sink agreement and convergence

`sink_agree_pct` is the rounded percentage of successful 2 s samples during the **active** window in which all three nodes reported the same selected `sink` in `getBlockDagInfo`. At about 7–8 blocks/s on the desk, a new block appears roughly every 120–140 ms (about 200 ms at the Linux Arm A rate of about 5 blocks/s), while each link delays delivery by 300 or 500 ms. The nodes therefore usually point to different latest sinks at the same instant, and low instantaneous agreement is expected. It does not measure whether the nodes converge after mining stops.

Convergence was checked separately after stopping the miners: the harness polled until all three nodes had the same sink **and** the same block count, for up to 90 s. **60/60 trials converged.**

| Arm | Engine | Active sink agreement %, median [range] | Converged | Settle time ms, median [range] |
| --- | --- | --- | --- | --- |
| B | DK | 1 [1, 4] | 10/10 | 1 [1, 2] |
| B | GD | 1 [1, 2] | 10/10 | 1 [1, 1] |
| C | DK | 0 [0, 1] | 10/10 | 2182 [1, 3893] |
| C | GD | 0 [0, 0] | 10/10 | 2591 [527, 9010] |
| A | DK | 1 [0, 2] | 10/10 | 1029.5 [785, 1040] |
| A | GD | 0 [0, 1] | 10/10 | 896 [519, 1802] |

### Orphan log counts

`orphan_lines` counts case-insensitive occurrences of the text `orphan` across the three nodes' console logs. This includes both "Orphaned" and "Unorphaned" messages, so it is not a count of distinct blocks.

| Arm | DK median [range] | GD median [range] |
| --- | --- | --- |
| B | 12 [6, 22] | 13 [4, 38] |
| C | 309 [159, 390] | 273.5 [126, 534] |
| A | 35 [6, 42] | 27 [6, 40] |

Node logs were deleted after each trial to limit disk use. A partial live snapshot was taken only in two Arm A trials, A:DK:9 and A:GD:9. In both, every matching line was an INFO message saying that a block arrived before its parents and was queued, or that the block was subsequently unorphaned; within each snapshot the orphaning and unorphaning message counts matched. Those sampled messages are consistent with transient out-of-order delivery. Counts were much higher in Arm C for both engines. Because the logs of the other trials were not retained, these counts are **not classified as benign for the run as a whole**.

## Host outages

Every gap, stall, missing sample, RPC or miner timeout, and session interruption is classified first as an **own/host outage**, separately from DK, GD, network and consensus behaviour. The interruptions below were infrastructure events in the remote monitoring session. The desk drivers were detached and kept running; one driver completed all 40 B/C trials, and a second driver completed Arm A. No trial was lost or duplicated. Where an interruption is given as a range, the bounds are the last successful check before it and the check after it, and every trial overlapping that range is flagged.

| Time (CET) | Category | Event | Overlapping trials |
| --- | --- | --- | --- |
| 12:45 | own/host outage (monitoring infrastructure) | monitoring session interrupted | B:DK:5 |
| 13:35 | own/host outage (monitoring infrastructure) | monitoring session interrupted | B:DK:10 |
| 15:14 | own/host outage (monitoring infrastructure) | monitoring session interrupted | C:DK:8 |
| 13:41–13:42 | own/host outage (monitoring infrastructure) | additional aborted monitoring poll | B:GD:8, B:GD:9 |
| 14:21–14:24 | own/host outage (monitoring infrastructure) | additional aborted monitoring poll | C:DK:3 |
| 15:35–15:36 | own/host outage (monitoring infrastructure) | additional aborted monitoring poll | C:GD:10 |
| 15:58–16:01 | own/host outage (monitoring infrastructure) | additional aborted monitoring poll | A:GD:1 |
| 16:49–16:51 | own/host outage (monitoring infrastructure) | additional monitoring session interruption | A:DK:8, A:GD:6 |
| 17:04–17:05 | own/host outage (monitoring infrastructure) | additional aborted monitoring poll | A:GD:8, A:DK:9 |

Host evidence for the desk during 11:50–17:26 CET:

- **Windows event logs:** the System and Application logs were readable. A query at the end found no recorded sleep, wake, unexpected restart or shutdown, WHEA hardware error, disk or storage warning, resource-exhaustion event, or application crash or hang for this interval. The only critical/error/warning entries seen earlier were repeated routine entries from an unrelated build tool. The desk had been up since 20 December 2026. See also [`audits/host-outage-investigation-desk-mini-2027-01-01.md`](../audits/host-outage-investigation-desk-mini-2027-01-01.md).
- **Sampling:** every trial has 150 samples. The largest interval between samples was 2.1 s, with 0 gaps > 3 s and 0 missing samples. In every successive sample the maximum block count increased, so no interval without block growth was recorded.
- **RPC and miner errors:** 0 miner RPC errors, 0 miner timeouts, 0 missing miner statistics, 0 node panics and 0 node errors across 60 trials.
- **Resources:** free RAM at trial start was 10.235 [9.68, 10.39] GB (median [range]); free space on the system drive after each trial was 23.935 [23.2, 24.63] GB.
- **Public TN14 load:** per active window, the public node used 39.815 [32.3, 53.14] CPU s and its miner 2410.095 [2408.23, 2412.89] CPU s.
- **Between trials:** four intervals between consecutive trials within the same driver exceeded 330 s, and in each case the following trial needed `addPeer` retries before mining. These delayed only the start of mining; the active windows were unaffected. They are not attributed to either engine. The longer interval between the last C trial and the first A trial was the manual transition between the two drivers.

No recorded desk-side sampling gap, stall or timeout was found in the overlapping trials. The desk evidence therefore points to interruptions of the monitoring session only. This does not exclude unrecorded host effects: total host CPU, disk latency and continuous memory usage were not recorded.

### Sensitivity excluding trials overlapping an outage

Two sensitivity analyses remove flagged trials and recompute Holm corrections with the same families: one removes the 3 trials overlapping the interruptions at 12:45, 13:35 and 15:14 CET; the other removes all 12 trials overlapping any listed monitoring interruption.

| Sensitivity | Arm | n DK/GD | CPU ms/block DK | CPU ms/block GD | CPU ms/block Holm p | Significant primary endpoints | Separated (3 of 4) | Absolute CPU Holm p |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Excluding 3 | B | 8/10 | 3.355 | 2.73 | 0.10878 | 0/4 | no | 0.0144 |
| Excluding 3 | C | 9/10 | 5.21 | 3.1 | 0.00017 | 1/4 (`cpu_ms_per_blk`) | no | 0.00004 |
| Excluding 3 | A | 10/10 | 4.43 | 3.46 | 0.00009 | 1/4 (`cpu_ms_per_blk`) | no | 0.00003 |
| Excluding 12 | B | 8/8 | 3.355 | 2.69 | 0.02067 | 1/4 (`cpu_ms_per_blk`) | no | 0.00249 |
| Excluding 12 | C | 8/9 | 5.215 | 2.98 | 0.00066 | 1/4 (`cpu_ms_per_blk`) | no | 0.00012 |
| Excluding 12 | A | 8/7 | 4.57 | 3.44 | 0.00124 | 1/4 (`cpu_ms_per_blk`) | no | 0.00062 |

The 3-of-4 reading is unchanged in both sensitivity analyses. In the broader exclusion, Arm B CPU ms per block drops below the adjusted 0.05 threshold, whereas it is above it in the primary analysis (Holm p = 0.06251); that single-endpoint result is therefore sensitive to which trials are included.

### Per-trial host telemetry

These fields are also in the CSV. Public TN14 CPU is measured over the active window. Disk free space and RAM are in GB.

| Trial | Start (CET) | TN14 node CPU s | TN14 miner CPU s | Free RAM start | Free disk end | Samples | Max sample interval s | Gaps > 3 s | Infra overlap |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B:GD:1 | 12:06:32 | 53.14 | 2411.38 | 10.3 | 23.58 | 150 | 2.1 | 0 |  |
| B:DK:1 | 12:11:59 | 40.69 | 2411.34 | 10.23 | 23.56 | 150 | 2.1 | 0 |  |
| B:GD:2 | 12:17:11 | 35.31 | 2408.94 | 10.2 | 23.54 | 150 | 2.1 | 0 |  |
| B:DK:2 | 12:22:38 | 39.75 | 2409.63 | 10.18 | 23.47 | 150 | 2.1 | 0 |  |
| B:DK:3 | 12:27:49 | 38.88 | 2410.22 | 10.35 | 23.4 | 150 | 2.1 | 0 |  |
| B:GD:3 | 12:33:01 | 37.55 | 2409.77 | 10.29 | 24.63 | 150 | 2.1 | 0 |  |
| B:DK:4 | 12:38:28 | 41.23 | 2411.13 | 10.23 | 24.58 | 150 | 2.1 | 0 |  |
| B:DK:5 | 12:43:55 | 37.08 | 2409.92 | 10.3 | 24.55 | 150 | 2.1 | 0 | yes |
| B:DK:6 | 12:49:21 | 34.75 | 2410.39 | 10.34 | 24.5 | 150 | 2.1 | 0 |  |
| B:GD:4 | 12:55:04 | 38.2 | 2410.03 | 10.26 | 24.46 | 150 | 2.1 | 0 |  |
| B:GD:5 | 13:00:16 | 42.38 | 2410.95 | 10.24 | 24.45 | 150 | 2.1 | 0 |  |
| B:DK:7 | 13:05:27 | 37.86 | 2410.98 | 10.19 | 24.4 | 150 | 2.1 | 0 |  |
| B:GD:6 | 13:10:39 | 39.48 | 2410.63 | 10.39 | 24.38 | 150 | 2.1 | 0 |  |
| B:GD:7 | 13:15:50 | 35.05 | 2410.8 | 10.39 | 24.31 | 150 | 2.1 | 0 |  |
| B:DK:8 | 13:21:02 | 39.14 | 2410.88 | 10.38 | 24.27 | 150 | 2.1 | 0 |  |
| B:DK:9 | 13:26:14 | 36.61 | 2410.06 | 10.37 | 24.26 | 150 | 2.1 | 0 |  |
| B:DK:10 | 13:31:26 | 35.8 | 2409.31 | 10.35 | 24.17 | 150 | 2.1 | 0 | yes |
| B:GD:8 | 13:36:37 | 36.16 | 2408.63 | 10.34 | 24.16 | 150 | 2.1 | 0 | yes |
| B:GD:9 | 13:41:49 | 36.64 | 2409.67 | 10.18 | 24.13 | 150 | 2.1 | 0 | yes |
| B:GD:10 | 13:47:01 | 39.77 | 2409.89 | 10.15 | 24.11 | 150 | 2.1 | 0 |  |
| C:GD:1 | 13:52:30 | 38.78 | 2409.73 | 10.19 | 24.03 | 150 | 2.1 | 0 |  |
| C:GD:2 | 13:57:46 | 32.3 | 2409.75 | 10.24 | 24.01 | 150 | 2.1 | 0 |  |
| C:DK:1 | 14:03:15 | 37.09 | 2408.92 | 10.26 | 23.98 | 150 | 2.1 | 0 |  |
| C:GD:3 | 14:08:33 | 39.86 | 2409.27 | 10.31 | 23.92 | 150 | 2.1 | 0 |  |
| C:DK:2 | 14:13:47 | 37.13 | 2409.64 | 10.32 | 23.87 | 150 | 2.1 | 0 |  |
| C:DK:3 | 14:19:00 | 36.34 | 2410.95 | 10.28 | 23.8 | 150 | 2.1 | 0 | yes |
| C:GD:4 | 14:24:31 | 38.72 | 2410.77 | 10.31 | 23.79 | 150 | 2.1 | 0 |  |
| C:GD:5 | 14:29:47 | 41.23 | 2408.94 | 10.13 | 23.74 | 150 | 2.1 | 0 |  |
| C:GD:6 | 14:35:04 | 43.23 | 2410.25 | 10.12 | 23.72 | 150 | 2.1 | 0 |  |
| C:GD:7 | 14:40:22 | 36.08 | 2409.33 | 10.09 | 23.68 | 150 | 2.1 | 0 |  |
| C:DK:4 | 14:45:37 | 36.14 | 2409.78 | 10.01 | 23.64 | 150 | 2.1 | 0 |  |
| C:DK:5 | 14:50:53 | 42.73 | 2409.09 | 10.12 | 23.62 | 150 | 2.1 | 0 |  |
| C:DK:6 | 14:56:10 | 34.2 | 2410.03 | 10.24 | 23.58 | 150 | 2.1 | 0 |  |
| C:GD:8 | 15:01:24 | 37.64 | 2409.56 | 10.24 | 23.54 | 150 | 2.1 | 0 |  |
| C:DK:7 | 15:06:54 | 40 | 2410 | 10.27 | 23.51 | 150 | 2.1 | 0 |  |
| C:DK:8 | 15:12:25 | 40.83 | 2410.58 | 10.26 | 23.45 | 150 | 2.1 | 0 | yes |
| C:DK:9 | 15:17:42 | 36.75 | 2408.23 | 10.24 | 23.42 | 150 | 2.1 | 0 |  |
| C:GD:9 | 15:22:58 | 41.33 | 2411.03 | 10.26 | 23.38 | 150 | 2.1 | 0 |  |
| C:DK:10 | 15:28:21 | 33.09 | 2408.81 | 10.23 | 23.32 | 150 | 2.1 | 0 |  |
| C:GD:10 | 15:33:51 | 36.55 | 2409.2 | 10.19 | 23.32 | 150 | 2.1 | 0 | yes |
| A:DK:1 | 15:41:16 | 44.05 | 2411.25 | 10.2 | 23.25 | 150 | 2.1 | 0 |  |
| A:DK:2 | 15:46:29 | 38.92 | 2410.31 | 9.93 | 23.2 | 150 | 2.1 | 0 |  |
| A:DK:3 | 15:51:41 | 42.17 | 2409.16 | 9.68 | 24.43 | 150 | 2.1 | 0 |  |
| A:GD:1 | 15:57:25 | 41.7 | 2409.81 | 9.87 | 24.44 | 150 | 2.1 | 0 | yes |
| A:GD:2 | 16:02:38 | 42.02 | 2411.03 | 9.88 | 24.39 | 150 | 2.1 | 0 |  |
| A:GD:3 | 16:07:50 | 44.58 | 2409.81 | 9.97 | 24.33 | 150 | 2.1 | 0 |  |
| A:GD:4 | 16:13:04 | 42.78 | 2412.89 | 9.96 | 24.28 | 150 | 2.1 | 0 |  |
| A:DK:4 | 16:18:17 | 41.75 | 2410.64 | 10.17 | 24.23 | 150 | 2.1 | 0 |  |
| A:GD:5 | 16:23:29 | 42.16 | 2411.58 | 10.15 | 24.18 | 150 | 2.1 | 0 |  |
| A:DK:5 | 16:28:42 | 40.56 | 2411.28 | 10.01 | 24.14 | 150 | 2.1 | 0 |  |
| A:DK:6 | 16:33:55 | 42.28 | 2409.91 | 9.99 | 24.09 | 150 | 2.1 | 0 |  |
| A:DK:7 | 16:39:07 | 44.59 | 2410.16 | 10.04 | 24.04 | 150 | 2.1 | 0 |  |
| A:DK:8 | 16:44:20 | 41.16 | 2410.13 | 10.02 | 24 | 150 | 2.1 | 0 | yes |
| A:GD:6 | 16:49:33 | 42.13 | 2412 | 10.24 | 23.95 | 150 | 2.1 | 0 | yes |
| A:GD:7 | 16:54:45 | 47.22 | 2412.31 | 10.29 | 23.92 | 150 | 2.1 | 0 |  |
| A:GD:8 | 16:59:58 | 41.63 | 2411.36 | 10.31 | 23.87 | 150 | 2.1 | 0 | yes |
| A:DK:9 | 17:05:26 | 42.81 | 2410.92 | 10.16 | 23.85 | 150 | 2.1 | 0 | yes |
| A:GD:9 | 17:10:39 | 40.52 | 2411.36 | 10.23 | 23.82 | 150 | 2.1 | 0 |  |
| A:DK:10 | 17:16:06 | 42.8 | 2409.3 | 10.26 | 23.74 | 150 | 2.1 | 0 |  |
| A:GD:10 | 17:21:19 | 42.61 | 2410.84 | 10.24 | 23.72 | 150 | 2.1 | 0 |  |

## Informational comparison with Linux

The Linux arms (`000b3dc`) are **exploratory and superseded**. The following medians are shown for information only; no cross-host test was performed.

| Arm | Engine | Desk realized blocks/s | Linux realized blocks/s (superseded) | Desk CPU ms/block | Linux CPU ms/block (superseded, untrusted) | Desk avg lag | Linux avg lag (superseded) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B | DK | 7.26 | 7.315 | 3.355 | 4.27 | 2.6 | 3 |
| B | GD | 7.27 | 7.35 | 2.73 | 3.205 | 2.5 | 2.85 |
| C | DK | 7.37 | 7.265 | 5.215 | 7.54 | 11.95 | 12.9 |
| C | GD | 7.315 | 7.335 | 3.1 | 3.795 | 11.7 | 14.4 |
| A | DK | 8.145 | 5.08 | 4.43 | 4.055 | 2.95 | 2.55 |
| A | GD | 8.15 | 5.125 | 3.46 | 3.38 | 2.95 | 2.55 |

## Limitations and deviations

- **Amendment 3 timing:** Amendment 3 replaced the B/C primary family after Arm B and part of Arm C had run, as recorded in the amendment. Individual desk rows had been displayed during progress checks before then.
- **Shared host:** the public TN14 node and miner ran continuously alongside the private nodes. The three private nodes were pinned to disjoint cores, but other host resources were shared.
- **Settle window:** the desk used up to 90 s, as pre-registered in Amendment 2, whereas Linux used 30 s. All desk trials converged within 9.01 s.
- **Carried-over thresholds:** storm > 10 and laggy > 100 were carried over from earlier runs; the laggy cut was originally chosen after seeing Stage 9 data. With only 10 trials per engine, only large differences are reliably detectable.
- **Scope:** this is a three-node loopback private devnet with 300 s trials at 300 and 500 ms. It does not establish behaviour on public networks or at higher delays.

The desk driver exited normally at 17:26 CET, and all private desk processes started for these trials had stopped. Node data directories were removed after every trial.
