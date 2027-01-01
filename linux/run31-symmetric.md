# Linux Run 31 — Symmetric 3-cycle repeat of DAG Knight vs GHOSTDAG

**Status: exploratory, superseded (Linux host unreliable: VM freezes + balloon reclaim, see 987b6b5)**

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on the Linux host, `rusty-kaspa@9e266408`. Not mainnet, not public TN14. Nothing posted upstream. Sanitized per Standing Rule 15.

Every result below is exploratory. None of it is a confirmatory claim about DAG Knight, GHOSTDAG, or the network. The 16:01 CET scope decision labels every Linux-box DAG Knight run (Stages 1–10, Runs 26, 28 and 31) and every `--connect` star run as exploratory and superseded, because of whole-guest VM freezes and `virtio_balloon` reclaim on this host. Linux CPU readings are not trusted, including outside recorded freezes. After the Arm C batch that was already running finished, no new Linux trial or batch was started.

Pre-registered plan: [`audits/MC-23-run31-symmetric-preregistration.md`](../audits/MC-23-run31-symmetric-preregistration.md) (`ac26021`), Amendment 1 (`54d1fb2`), Amendment 2 desk replicas (not run here), Amendment 3 (`977e1f2`). Data: [`linux/run31-symmetric.csv`](run31-symmetric.csv).

## What was run

Corrected topology: all three nodes started with the same flags, no `--connect`, `--outpeers=1 --unsaferpc`. A directed 3-cycle (n1→n2, n2→n3, n3→n1) was wired with wRPC `addPeer`, each link through its own delay-proxy route. Before mining, every trial had to show peer topology 2/1/1 on each node (total/outbound/inbound) and a direct n2–n3 link. `addPeer` retries are logged.

| Arm | Layout | Delay | Rate | n |
| --- | --- | ---: | --- | --- |
| A `split-pow-300` | real PoW, `kaspa-miner -t 1` over gRPC | 300 ms | uncapped, about 5 bps | 10 DK + 10 GD |
| B `split-skip-300` | skip-PoW Poisson, 2.45 per node | 300 ms | 7.2 ± 10% | 10 DK + 10 GD |
| C `split-skip-500` | skip-PoW Poisson, 2.45 per node | 500 ms | 7.2 ± 10% | 10 DK + 10 GD |

Orders were Mulberry32 + Fisher–Yates, seeds 3101, 3102 and 3103. DK and GD were interleaved in that randomized order. All 60 planned trials completed on the first attempt. No arm halted. No trial was off-target (`rate_ok` true on all 60). No node panic, miner RPC error, or miner timeout was recorded.

## Topology assertions

- Pre-trial assertion: 60/60 trials recorded `2/1/1;2/1/1;2/1/1` and `n2_n3_direct = true`. Some trials needed `addPeer` retries (logged); none failed the assertion, and no trial was retried as a whole.
- Post-trial re-check: Arms B and C, 40/40, ended at `2/1/1;2/1/1;2/1/1` with the direct n2–n3 link still present.
- Arm A did not store `peer_topology_end` (the batch drivers had started before those fields were written). Backfill from the Arm A node logs, all 20 trials: each node logged one incoming peer and one outgoing peer, and no disconnect before the P2P server stopped. That is consistent with the cycle still being up at the end, but it is a log backfill, not the planned RPC re-check. Deviation.

## Exploratory per-arm readings

Medians. CPU columns are shown because they were pre-registered, and they are marked untrusted.

| Arm | Engine | n | Realized bps median [range] | CPU ms/block median (untrusted) | Absolute CPU s/wall s median (untrusted) | Avg tips median | Max tips median | Avg lag median | Max lag median | Storm >10 | Laggy >100 | 5-sample onset |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | DK | 10 | 5.08 [4.79, 5.34] | 4.055 | 0.0615 | 1.96 | 4 | 2.55 | 8.5 | 0/10 | 0/10 | 0/10 |
| A | GD | 10 | 5.125 [4.54, 5.46] | 3.38 | 0.0525 | 1.975 | 4 | 2.55 | 9 | 0/10 | 0/10 | 0/10 |
| B | DK | 10 | 7.315 [7.04, 7.69] | 4.27 | 0.095 | 2.02 | 3 | 3.00 | 9 | 0/10 | 0/10 | 0/10 |
| B | GD | 10 | 7.35 [7.07, 7.51] | 3.205 | 0.0705 | 1.99 | 3 | 2.85 | 8.5 | 0/10 | 0/10 | 0/10 |
| C | DK | 10 | 7.265 [7.11, 7.36] | 7.54 | 0.161 | 2.045 | 3 | 12.90 | 33 | 0/10 | 0/10 | 0/10 |
| C | GD | 10 | 7.335 [7.15, 7.55] | 3.795 | 0.085 | 2.03 | 3 | 14.40 | 35.5 | 0/10 | 0/10 | 0/10 |

Arm A is within-arm only. Its realized rate is about 5.1 bps, not the 7.2 bps of Arms B and C, so it is not compared with B or C.

Per-node CPU seconds, median, untrusted. Arm A Batch 1 did not log per-node CPU, so Arm A uses the 5 + 5 Batch 2 trials only. A DK 6.25 / 6.15 / 6.27; A GD 5.35 / 5.37 / 5.33. B DK 9.40 / 9.45 / 9.32; B GD 7.15 / 7.11 / 6.99. C DK 15.79 / 16.29 / 16.71; C GD 8.05 / 8.30 / 8.46.

DK marker `Dagknight selected candidate`: present on every DK trial (minimum total 4323) and zero on every GD trial.

Route-full: Arm A is a gRPC measurement and was 0 on all 20 trials. Arms B and C submit over wRPC, which cannot return route-full (Amendment 3). Their recorded 0 is **not measured (wRPC)** and is descriptive only.

Late-window drift, median of (last 60 s minus first 240 s): tips stayed within about 0.07 in every arm and engine. Lag drift was small in A and B. In Arm C, DK median lag rose from 12.23 to 18.20 (+7.81), while GD median lag went from 13.83 to 14.42 (−0.43). Individual Arm C trials moved in both directions. This is descriptive only.

Settle time, median: A about 1 ms both engines; B about 1 ms both engines; C DK 6268 ms and C GD 6015 ms. The Linux settle cap is 30 s, against 90 s on the desk. All 60 trials were coded converged.

## Exploratory tests (not confirmatory)

Two-sided exact Mann–Whitney, except onset, which is Fisher's exact on onset / no onset. Holm is computed within each family definition, because Amendment 3 gives Arm A a different primary family from Arms B and C.

Arm A primary family, Holm m = 4:

| Endpoint | DK median | GD median | raw p | Holm p |
| --- | ---: | ---: | ---: | ---: |
| route_full_rejects | 0 | 0 | 1 | 1 |
| cpu_ms_per_blk (untrusted) | 4.055 | 3.38 | 6.5e-5 | 0.00026 |
| bps_gap | 0.00 | 0.01 | 0.261 | 0.782 |
| max_tips | 4 | 4 | 1 | 1 |

Arms B and C replacement primary family, Holm m = 8:

| Arm | Endpoint | DK median | GD median | raw p | Holm p |
| --- | --- | ---: | ---: | ---: | ---: |
| B | max_tips | 3 | 3 | 1 | 1 |
| B | avg_lag | 3.00 | 2.85 | 0.465 | 1 |
| B | onset_5c (0/10 vs 0/10) | — | — | 1 | 1 |
| B | cpu_ms_per_blk (untrusted) | 4.27 | 3.205 | 1.1e-5 | 8.7e-5 |
| C | max_tips | 3 | 3 | 1 | 1 |
| C | avg_lag | 12.90 | 14.40 | 0.481 | 1 |
| C | onset_5c (0/10 vs 0/10) | — | — | 1 | 1 |
| C | cpu_ms_per_blk (untrusted) | 7.54 | 3.795 | 1.1e-5 | 8.7e-5 |

Key secondary absolute CPU, own Holm family m = 3, all untrusted: A raw p 3.2e-5, B 1.1e-5, C 1.1e-5; each Holm p 3.2e-5.

Under the Amendment 1 / Amendment 3 rule, separation would need at least 3 of 4 primary endpoints at Holm p < 0.05. In each arm only 1 of 4 did, and that one is a CPU endpoint, which this host's readings are not trusted for. The exploratory 3-of-4 rule is therefore not met in A, B or C. The older any-1-of-4 rule is exploratory only and is not used as a reading. A count of 0/10 has an exact 95% Clopper–Pearson upper bound of 30.8%, so 0 storms or 0 onsets is not evidence of a zero rate.

Because the host is labelled unreliable, even the node-state readings (tips, lag, onset, rate) are exploratory and superseded, not only the CPU readings.

## Comparison with star-topology Runs 26 and 28

Runs 26 and 28 used `--connect` and formed a star centered on n1, with no direct n2–n3 link. They are themselves labelled exploratory and superseded. The comparison is descriptive only.

- Run 26 split, real PoW, 300 ms star: storms 0/10 DK and 0/10 GD; median realized bps 4.95 DK and 5.04 GD; median CPU ms/block 7.02 DK and 3.35 GD. Run 31 Arm A, symmetric cycle: storms 0/10 and 0/10; median realized bps 5.08 DK and 5.125 GD; median CPU ms/block 4.055 DK and 3.38 GD (untrusted).
- Run 28 `split-7.2` 300 ms star: storms 0/10 both; laggy 0/10 both; median bps 7.32 both; median avg lag 5.4 DK and 5.7 GD. Run 31 Arm B: storms 0/10 both; laggy 0/10 both; median realized bps 7.315 DK and 7.35 GD; median avg lag 3.00 DK and 2.85 GD.
- Run 28 `split-7.2` 500 ms star: DK valid n = 4, 7 of 11 attempts off-target below 6.48 bps, laggy 4/4 valid and 10/11 all attempts, median avg lag about 143; GD laggy 9/10, median avg lag 168.1. Run 31 Arm C, symmetric cycle: all 10 DK and 10 GD on target, laggy 0/10 both, median avg lag 12.9 DK and 14.4 GD, storms 0/10 both.

The star and the cycle differ in topology, and both sets come from hosts or launch methods now marked superseded. The lower Arm C lag compared with the Run 28 500 ms star is an exploratory observation, not a finding that the cycle removes a DAG Knight backlog.

Desk context, cited only as context and not tested against this Linux run: symmetric DK at 500 ms had 0/10 storms in Run 74b; at 1000 ms, DK backed up in 5/5 and GD in 0/5 (Runs 75 and 75c); the matched 667 ms comparison is Run 76. Desk versus Linux is descriptive only.

## Host outages

Classification rule (stp, 1 Jan 2027, 15:36 CET): every gap, stall, missing sample, RPC or miner timeout, proxy hiccup and session interruption is an own/host outage first, and is not linked to DAG Knight, GHOSTDAG, the network or consensus unless host causes are ruled out with evidence.

Evidence checked:

- `dmesg -T` is readable. The journal was not available earlier in the session.
- Last VM fork/resume before these trials: `random: crng reseeded due to virtual machine fork` at 10:22:13 CET, before Run 31 calibration (about 10:46 CET) and before Arm A trial 1 (10:54:45 CET). No later fork line was present at 16:20 CET.
- `virtio_balloon: Out of puff` bursts occurred earlier in the day. One balloon warning at 14:14:09 CET falls inside Arm B DK trial 8 (started 14:12:42 CET). That trial completed, `rate_ok` true, max tips 3. It is still classified as a host event overlapping a trial.
- series.json, 60/60 trials present. No trial had a sampling gap > 6 s. One step > 2.5 s: Arm B GD trial 1, 3.9 s between relative t = 90.1 and t = 94 (trial started 12:40:09 CET). Classified as a likely host scheduling stall. Not attributed to an engine.
- Miner RPC errors, miner timeouts, node panics, and missing miner stats: 0 across the 60 trials.
- Disk: about 47 GB free on the working volume at 16:06 CET, above the 15 GB floor. Load average 0.25 at that check. A spot steal reading earlier was 0; that does not clear the balloon/freeze concern.
- Agent-session interruptions, host/infra session layer, not by themselves trial failures: about 12:07, 12:45, 12:57, 13:35 and 15:14 CET. Detached drivers kept running.

Trial windows overlapping those host/session events (window = start through active window plus settle):

| Event | CET | Overlapping trials |
| --- | --- | --- |
| session interruption | 12:07 | A DK t8, A GD t7 |
| session interruption | 12:45 | B GD t1, B DK t1 |
| session interruption | 12:57 | B DK t2 |
| session interruption | 13:35 | B DK t5 (started 13:36) |
| balloon warning | 14:14:09 | B DK t8 |
| session interruption | 15:14 | C DK t5 |
| sample step 3.9 s | inside B GD t1 | B GD t1 |

Sensitivity excluding those overlapping trials: A DK 9 / GD 9, B DK 6 / GD 9, C DK 9 / GD 10. Storms, laggy counts and 5-sample onsets stayed 0. The 3-of-4 pattern did not change: only the untrusted CPU endpoint stayed below Holm 0.05 in each arm (A CPU ms/block Holm 0.00033; B 0.0028; C 0.00017). Absolute CPU stayed small-p and untrusted. No headline is drawn from either the full sample or the excluded sample.

The absence of a recorded freeze inside these short trials does not make the Linux readings confirmatory. The scope decision says the host is unreliable and CPU readings are not trusted even outside freezes.

## Deviations

1. Arm A end-of-trial topology was not written by the harness. Backfilled from node logs, as above.
2. Arm A Batch 1 has no per-node CPU breakdown.
3. Amendment 3 was written after Arm A and most of Arm B had run, and before summary analysis. Some per-trial rows had been displayed during progress checks. No summary statistics had been computed at that time.
4. Amendment 3 replaced route-full in the Arms B and C primary family because wRPC does not surface it.
5. After the run, the Linux host was labelled unreliable, and this report is exploratory and superseded.

## Follow-up

No further Linux trials. Going forward this Linux box is for git and docs only. Any continuation belongs on a host that is not this VM, under the desk replica plan in MC-23 Amendment 2, which this job did not run. MC-18 Amendments 24 and 25 plan a separate latency-step adaptation test and a claims map; Run 31 does not test that adaptation question and does not support or reject it.

## Process state

Arm C Batch 2 finished and logged `RUN31_BATCH_DONE`. Cleanup and the `ps` check are recorded in the handoff after this report is committed.
