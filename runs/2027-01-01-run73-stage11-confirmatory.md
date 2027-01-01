> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Run 73 — confirmatory desk4 DK 500 vs 300 ms under Amendment 9 endpoints (Amendment 10)

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet on desk only. Not mainnet, not public TN14.

## Summary

- 20 of 20 trials completed in the pre-registered order, all with active_s 300 or 302, no panics or errors, uninstrumented binary.
- **Confirmatory rule met.** All four Amendment 9 primary endpoints are higher at 500 ms than at 300 ms, with no overlap between the two groups. Exact two-sided Mann-Whitney p = 1.08e-5 for each, Holm-adjusted p = 4.33e-5 for each. The rule required at least 3 of 4 at Holm p < 0.05 in that direction.
- Onset (mean tips across three nodes >= 10 sustained 10 s): 10 of 10 trials at 500 ms, 0 of 10 at 300 ms, log-rank chi-square 21.84, p = 3.0e-6.
- Secondary storm count (average tips over the active window > 10): 3 of 10 at 500 ms, 0 of 10 at 300 ms, Fisher exact p = 0.21. Storm counts remain secondary and are not decisive.

## Design

desk4 layout, DK only, 10 trials at 500 ms and 10 at 300 ms, interleaved in the fixed order of Amendment 10 (seed 20270101): 300, 500, 300, 300, 500, 500, 300, 300, 500, 500, 300, 300, 500, 300, 500, 500, 500, 300, 500, 300. 300 s active, 90 s settle. Launched 04:07:59 Brussels, finished about 06:10 Brussels, 1 Jan 2027. Fresh data; earlier runs are not pooled.

## Per-trial results

| Order | Delay (ms) | Trial | active_s | Realized BPS | Found BPS | Found - realized | Route-full rejects | CPU ms/block | Avg tips | Max tips | Storm | Onset (s) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| 1 | 300 | 1 | 302 | 8.32 | 8.32 | 0.00 | 0 | 4.16 | 1.89 | 4 | no | — |
| 2 | 500 | 1 | 302 | 7.73 | 8.06 | 0.33 | 79 | 41.66 | 3.47 | 36 | no | 271.8 |
| 3 | 300 | 2 | 302 | 7.57 | 7.57 | 0.00 | 0 | 3.98 | 1.91 | 4 | no | — |
| 4 | 300 | 3 | 300 | 7.83 | 7.83 | 0.00 | 0 | 3.43 | 1.94 | 4 | no | — |
| 5 | 500 | 2 | 302 | 6.61 | 7.61 | 1.00 | 110 | 55.11 | 4.55 | 55 | no | 265.8 |
| 6 | 500 | 3 | 302 | 6.85 | 8.09 | 1.24 | 253 | 151.08 | 9.73 | 80 | no | 107.0 |
| 7 | 300 | 4 | 302 | 8.47 | 8.47 | 0.00 | 0 | 4.33 | 1.95 | 4 | no | — |
| 8 | 300 | 5 | 302 | 7.97 | 7.97 | 0.00 | 0 | 3.44 | 1.89 | 4 | no | — |
| 9 | 500 | 4 | 302 | 5.96 | 7.81 | 1.85 | 428 | 130.02 | 13.63 | 82 | yes | 215.5 |
| 10 | 500 | 5 | 302 | 7.33 | 8.22 | 0.89 | 97 | 48.41 | 5.56 | 57 | no | 219.5 |
| 11 | 300 | 6 | 302 | 8.31 | 8.31 | 0.00 | 0 | 4.37 | 1.92 | 4 | no | — |
| 12 | 300 | 7 | 302 | 8.52 | 8.52 | 0.00 | 0 | 4.65 | 1.89 | 3 | no | — |
| 13 | 500 | 6 | 302 | 6.99 | 8.11 | 1.12 | 316 | 87.41 | 5.88 | 35 | no | 233.7 |
| 14 | 300 | 8 | 302 | 8.43 | 8.43 | 0.00 | 0 | 4.09 | 1.87 | 4 | no | — |
| 15 | 500 | 7 | 302 | 4.62 | 7.66 | 3.04 | 783 | 241.32 | 26.74 | 88 | yes | 169.3 |
| 16 | 500 | 8 | 300 | 6.84 | 7.73 | 0.89 | 248 | 104.33 | 7.43 | 54 | no | 227.7 |
| 17 | 500 | 9 | 302 | 6.31 | 7.76 | 1.45 | 418 | 155.71 | 14.49 | 86 | yes | 165.3 |
| 18 | 300 | 9 | 302 | 8.32 | 8.32 | 0.00 | 0 | 4.02 | 1.91 | 4 | no | — |
| 19 | 500 | 10 | 302 | 6.84 | 7.82 | 0.98 | 243 | 60.73 | 5.20 | 39 | no | 267.8 |
| 20 | 300 | 10 | 302 | 8.26 | 8.26 | 0.00 | 0 | 3.90 | 1.94 | 4 | no | — |

Started times are UTC in the raw rows; the first trial started 03:08:14 UTC = 04:08:14 Brussels.

## Primary analysis

| Endpoint | Median 500 ms | Median 300 ms | Hodges-Lehmann difference | Rank-biserial | Exact MW p | Holm p |
|---|---:|---:|---:|---:|---:|---:|
| Route-full rejects | 250.5 | 0 | 250.5 | 1.000 | 1.08e-5 | 4.33e-5 |
| CPU ms/block | 95.87 | 4.06 | 91.83 | 1.000 | 1.08e-5 | 4.33e-5 |
| Found-minus-realized BPS | 1.06 | 0.00 | 1.06 | 1.000 | 1.08e-5 | 4.33e-5 |
| Max tips | 56 | 4 | 52.5 | 1.000 | 1.08e-5 | 4.33e-5 |

Onset: 500 ms 10/10 (median onset about 224 s), 300 ms 0/10; log-rank chi-square 21.84, p = 2.97e-6.

## Secondary

- Storms: 500 ms 3/10 (orders 9, 15, 17), 300 ms 0/10, Fisher exact two-sided p = 0.21.
- Sensitivity, average tips > 15: 500 ms 1/10, 300 ms 0/10. Average tips > 20: 500 ms 1/10, 300 ms 0/10.
- The storm count is much lower than the onset count: at 500 ms every trial had a sustained period with mean tips >= 10, but only 3 had average tips above 10 over the whole window. This matches the earlier observation that storm counts swing while the continuous endpoints separate cleanly.

## Scope and caveats

- Applies to the desk4 layout, DK, uninstrumented build, 500 vs 300 ms, this session.
- The 500 ms block-count lag between node 1 and nodes 2 and 3 (stage11/gd-node1-lag-recheck.md) is present in this setup and is not explained yet. It is a property of the 500 ms setup and is part of what the endpoints measure; it does not change the confirmatory comparison between delays.
- Converged within settle: all 300 ms trials yes; 500 ms trials mixed.

## Files

- [runs/2027-01-01-run73-stage11-confirmatory.csv](2027-01-01-run73-stage11-confirmatory.csv)
- [runs/2027-01-01-run73-stage11-series.csv](2027-01-01-run73-stage11-series.csv)

---

## Addendum (2027-01-01, per MC-18 Amendment 14 & Grok Bot cross-audit `5dd7694`)

### Exact 95.67% Hodges-Lehmann confidence intervals (Amendment 9)

For n = 10 vs n = 10, the exact two-sided Mann-Whitney critical value at α ≤ 0.05 is U = 23 (two-sided tail 0.0433, exact coverage 95.67%; 24th and 77th order statistics of the 100 pairwise differences 500 ms − 300 ms):

| Endpoint | HL median difference | Exact 95.67% CI |
|---|---:|---:|
| Route-full rejects | 250.5 | [110, 418] |
| CPU ms/block | 91.83 | [50.95, 147.10] |
| Found-minus-realized BPS | 1.06 | [0.89, 1.45] |
| Max tips | 52.5 | [35, 78] |

### Kaplan-Meier onset survival table (Amendment 9)

At 300 ms, 0 of 10 trials reached onset (all 10 right-censored at active window end, S(t) = 1.00 throughout). At 500 ms, 10 of 10 trials reached onset:

| Time t (s) | At risk (500 ms) | Events | S(t) (500 ms) | S(t) (300 ms) |
|---:|---:|---:|---:|---:|
| 0.0 | 10 | 0 | 1.00 | 1.00 |
| 107.0 | 10 | 1 | 0.90 | 1.00 |
| 165.3 | 9 | 1 | 0.80 | 1.00 |
| 169.3 | 8 | 1 | 0.70 | 1.00 |
| 215.5 | 7 | 1 | 0.60 | 1.00 |
| 219.5 | 6 | 1 | 0.50 | 1.00 |
| 227.7 | 5 | 1 | 0.40 | 1.00 |
| 233.7 | 4 | 1 | 0.30 | 1.00 |
| 265.8 | 3 | 1 | 0.20 | 1.00 |
| 267.8 | 2 | 1 | 0.10 | 1.00 |
| 271.8 | 1 | 1 | 0.00 | 1.00 |

### Background covariates (Amendment 10)

All 20 trials detected the public TN14 node and miner (`tn14_pids_found = 1+1`). Exact two-sided Mann-Whitney balance checks between 500 ms and 300 ms trials show no covariate imbalance:

| Covariate | Median 500 ms | Median 300 ms | Exact MW U | Exact MW p |
|---|---:|---:|---:|---:|
| Public TN14 node CPU (s) | 40.56 | 41.10 | 41.5 | 0.542 |
| Public TN14 miner CPU (s) | 2409.08 | 2408.64 | 52.0 | 0.896 |
| Desk free RAM at start (GB) | 10.30 | 10.25 | 51.5 | 0.926 |

### Confound acknowledgment (Grok Bot cross-audit `5dd7694`)

Grok Bot's cross-audit established that at 500 ms, nodes 2 and 3 already trail node 1 by a median of ~103 and ~91 blocks before onset, node 1 reaches 10 tips first in 8 of 10 trials, and GHOSTDAG exhibits the same 500 ms lag. Because the desk4 harness wires node 1 as inbound-only (`--outpeers=0`), Run 73 confirms the 500 vs 300 ms split in this asymmetric harness only and cannot attribute it to pure DAG Knight scaling until replicated on a symmetric topology.

### Additional committed artifacts

- [runs/2027-01-01-run73-stage11-metadata.csv](2027-01-01-run73-stage11-metadata.csv)
- [runs/2027-01-01-run73-raw-log-extracts.md](2027-01-01-run73-raw-log-extracts.md)


## Correction note (2027-01-01, 09:15 Brussels)

[Superseded 2027-01-01 — see correction below] The delay-dependent DAG Knight backlog or storm results in this report hold only for the star topology used by the earlier 3-node harness. In that harness, nodes 2 and 3 were started with `--connect`, which sets `inbound_limit = 0` (`kaspad/src/daemon.rs:566-568`), so node 2 could not accept node 3. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the configured link delay. On the symmetric 3-cycle, Run 74b found no backlog at 500 ms: route-full rejects 0 in all 20 trials, onset 0/10 at 500 ms and 0/10 at 300 ms, and only CPU ms/block differed (median 9.485 vs 4.32). See [stage11/asymmetric-star-root-cause.md](../stage11/asymmetric-star-root-cause.md) (`53057ba`) and [runs/2027-01-01-run74b-stage11-sym-confirm.md](../runs/2027-01-01-run74b-stage11-sym-confirm.md) (`bcb7ba2`).

"Rule not met" means no storms were observed (0/10, exact 95% upper bound 30.8%), not no effect. Symmetric 500 ms DK still showed 2.2x the CPU, about 10x the steady-state lag (30.25 vs 3.00 blocks) and about 18x the settle time (12.1 vs 0.65 s). [Superseded 2027-01-01 — see correction below] 74b changed two factors together (it removed the hub and halved the maximum pairwise delay), so Run 75 is what separates them.

## Follow-up correction (2027-01-01, 09:55 Brussels)

This dated follow-up narrows three sentences in the correction note above. The earlier text is left in place.

- The earlier delay-dependent DAG Knight backlog and storm results were obtained on the star topology (`--connect`, `inbound_limit = 0`), with an effective delay of about twice the link delay on the node 2 to node 3 pair. They were not reproduced at 500 ms per link on the symmetric 3-cycle (Run 74b). Run 75 shows that backlog also occurs on the symmetric 3-cycle at 1000 ms per link.
- In Run 74b, among the four pre-registered primary endpoints, only CPU ms/block differed (median 9.485 vs 4.32). Steady-state lag and settle time, which are not primary endpoints, also differed.
- Run 74b changed two factors together (it removed the hub and halved the maximum pairwise delay). Run 75 shows that a hub is not necessary for backlog at 1000 ms per link. Run 75 does not separate the two factors at 500 ms: it set all three links to 1000 ms, so its mean pairwise delay is about 1000 ms, against about 667 ms in the 500 ms star, and it had no GHOSTDAG arm. Run 75c is the pre-registered GHOSTDAG control at symmetric 1000 ms.

See [audits/grok-bot-cross-audit-run75.md](../audits/grok-bot-cross-audit-run75.md) (`4c75368`).

## Host outages (2027-01-01, 15:40 Brussels)

Dated note under stp's rule relayed at 15:36 Brussels on 1 January 2027. Every candidate below is first placed in its own **host-outage candidate** category. None is attributed here to DK, GD, the network or TN10. Engine labels only identify the trial. The earlier text and primary analysis are retained. Based on committed files at `b38101f`. For this retrospective check, a block-count stall is an interval of at least 10 s during which a node's block count does not increase between consecutive samples, including decreases. A sampling gap would be an interval greater than 1.5 times the recorded sampling cadence, a non-increasing timestamp, a late start or an early end. Run 71 used a recorded cadence of about 5 s.

**Tier split (dated note, 2027-01-01, 15:43 Brussels).** The 15:40 Brussels classification put every block-count stall together with measurement and session failures. That mixed measurement failures with the outcome being measured. The original evidence is retained below and divided into two tiers. The rule is unchanged: consider our own host first, and attribute an event to another cause only when evidence rules host causes out.

- **Tier H1 — measurement or session failures:** sampler gaps, RPC timeouts, dropped sessions, setup/h2/addPeer failures, early log ends, process exits and agent interruptions. These remain host-outage candidates.
- **Tier H2 — node-state stalls:** block count flat for at least 10 s, long `resolve_virtual()` calls and settle timeouts. These remain host-outage candidates until ruled out, and the available within-run evidence is recorded below. Related node-state observations previously listed here, such as zero-UTXO windows, node drift and resynchronization without a recorded disconnect, are also placed in H2.

### Tier H1 — measurement or session failures

**Dated Windows-host evidence (2027-01-01, 15:53 Brussels).** [Desk and Mini investigation](../audits/host-outage-investigation-desk-mini-2027-01-01.md): 11 informational desk Time-Service events (35/37) overlap order 9 (500 ms t4), order 10 (500 ms t5), order 15 (500 ms t7). These report time synchronization, not a clock jump; the maximum recorded desk clock change in the investigation window was 6 ms. No sleep, restart, hardware, disk or application-crash event overlaps this run. Tier H1 remains a host-outage candidate until other host causes are ruled out.

| Candidate | Evidence available | Source |
|---|---|---|
| Sampling | [`2027-01-01-run73-stage11-series.csv`](2027-01-01-run73-stage11-series.csv), 20 trials, 149–150 samples per trial; first samples 2.5 s, last samples 300.1–302 s; largest interval 2.1 s. No missing, duplicate, out-of-order or late sampling interval was found: every interval is between 2.0 and 2.1 s, and no trial ends early. | [series](2027-01-01-run73-stage11-series.csv) |

### Tier H2 — node-state stalls

**Dated Windows-host evidence (2027-01-01, 15:53 Brussels).** [Desk and Mini investigation](../audits/host-outage-investigation-desk-mini-2027-01-01.md): 11 informational desk Time-Service events (35/37) overlap order 9 (500 ms t4), order 10 (500 ms t5), order 15 (500 ms t7). These report time synchronization, not a clock jump; the maximum recorded desk clock change in the investigation window was 6 ms. No sleep, restart, hardware, disk or application-crash event overlaps this run. In order 9, the two time-sync events occurred during flat block-count intervals that had begun on node 1 before those events; this is temporal overlap only. Tier H2 remains a host-outage candidate until other host causes are ruled out.

| Candidate | Evidence available | Source |
|---|---|---|
| 73 order 10, 500 ms t5 — host-outage candidate | 11 IBD lines; 0 panics and 0 errors recorded. Listed as a resynchronization candidate. | `runs/2027-01-01-run73-stage11-metadata.csv` |
| order 2 (500 ms t1) — host-outage candidate | Block-count stall: n3 1 interval. Longest n3, 283.8–293.9 s (10.1 s), series line 292. | [series](2027-01-01-run73-stage11-series.csv) |
| order 5 (500 ms t2) — host-outage candidate | Block-count stall: n1 2 intervals. Longest n1, 287.9–302 s (14.1 s), series line 743. | [series](2027-01-01-run73-stage11-series.csv) |
| order 6 (500 ms t3) — host-outage candidate | Block-count stall: n3 4 intervals. Longest n3, 111–135.1 s (24.1 s), series line 805. | [series](2027-01-01-run73-stage11-series.csv) |
| order 9 (500 ms t4) — host-outage candidate | Block-count stall: n1 3, n2 2, n3 3 intervals. Longest n1, 259.7–301.9 s (42.2 s), series line 1329. All three nodes simultaneously: 1 interval, longest 12.1 s. | [series](2027-01-01-run73-stage11-series.csv) |
| order 10 (500 ms t5) — host-outage candidate | Block-count stall: n1 1 interval. Longest n1, 273.8–285.8 s (12 s), series line 1486. | [series](2027-01-01-run73-stage11-series.csv) |
| order 13 (500 ms t6) — host-outage candidate | Block-count stall: n1 3, n3 1 interval. Longest n3, 247.7–302 s (54.3 s), series line 1923. | [series](2027-01-01-run73-stage11-series.csv) |
| order 15 (500 ms t7) — host-outage candidate | Block-count stall: n1 4, n2 4, n3 2 intervals. Longest n2, 207.5–259.7 s (52.2 s), series line 2203. All three nodes simultaneously: 3 intervals, longest 28.1 s. | [series](2027-01-01-run73-stage11-series.csv) |
| order 16 (500 ms t8) — host-outage candidate | Block-count stall: n1 1, n3 3 intervals. Longest n1, 215.6–275.9 s (60.3 s), series line 2357. | [series](2027-01-01-run73-stage11-series.csv) |
| order 17 (500 ms t9) — host-outage candidate | Block-count stall: n1 4, n2 4 intervals. Longest n2, 231.5–275.7 s (44.2 s), series line 2514. | [series](2027-01-01-run73-stage11-series.csv) |
| order 19 (500 ms t10) — host-outage candidate | Block-count stall: n1 3, n2 1 interval. Longest n1, 273.8–301.9 s (28.1 s), series line 2835. | [series](2027-01-01-run73-stage11-series.csv) |
| Settle timeout — host-outage candidate | 7 of 20 trials did not converge within the 90 s settle window: order 5 (500 ms t2), order 6 (500 ms t3), order 9 (500 ms t4), order 10 (500 ms t5), order 15 (500 ms t7), order 16 (500 ms t8), order 17 (500 ms t9). | [metadata CSV](2027-01-01-run73-stage11-metadata.csv) |


**Checks with no recorded event.** No RPC-timeout line was found in the committed data checked for this run (`runs/2027-01-01-run73-raw-log-extracts.md`), and no unexpected node or miner exit is recorded for a completed trial. Route-full rejects are miner-RPC admission messages and are kept separate from timeouts. Zero recorded panics or node errors does not establish that miner logs contained no RPC errors. The committed files do not contain per-process exit codes for these trials.

**Host evidence.** No per-trial host resource measurements are committed for this run. No Windows event log, OOM or kill log, CPU-steal measurement, or continuous host-load and disk record is committed for the candidate events. Host-side causes are therefore **not ruled out**.

#### Tier H2 within-run evidence

Run 73 used only DK, so **it cannot provide the DK/GD adjacency check**. Unlike Runs 75 and 75c, however, its committed timestamps and design show that its 500 ms and 300 ms delay arms were interleaved. A supplementary comparison between those delay arms follows.

0/10 distinct adjacent 300 ms trials had a block-count stall. All 10 trials at 500 ms stalled; none of the 10 at 300 ms did.

500 ms order → previous and following neighbours: 2 → 1: 300 ms, no stall; 3: 300 ms, no stall | 5 → 4: 300 ms, no stall; 6: 500 ms, stall | 6 → 5: 500 ms, stall; 7: 300 ms, no stall | 9 → 8: 300 ms, no stall; 10: 500 ms, stall | 10 → 9: 500 ms, stall; 11: 300 ms, no stall | 13 → 12: 300 ms, no stall; 14: 300 ms, no stall | 15 → 14: 300 ms, no stall; 16: 500 ms, stall | 16 → 15: 500 ms, stall; 17: 500 ms, stall | 17 → 16: 500 ms, stall; 18: 300 ms, no stall | 19 → 18: 300 ms, no stall; 20: 300 ms, no stall.

- 300 ms: public TN14 node CPU 37.75–44.52 s; free RAM at start 8.94–10.69 GB.
- 500 ms: public TN14 node CPU 37.58–46.08 s; free RAM at start 9.73–10.68 GB.

This is **indirect evidence, not proof**. A host slowdown could affect only one trial, or affect the two arms differently. Proof requires the Amendment 23 host telemetry, which is why the interleaved Amendment 26 repeat is next. Tier H2 remains **host-outage candidate until ruled out**.

### Outage-excluded sensitivity check

**Dated note (2027-01-01, 15:43 Brussels).** The calculated sensitivity results below are retained. Labels now identify the tiers. Prefer the Tier H1-only exclusion when assessing measurement or session failures; excluding Tier H2 trials can remove the outcome being measured.


Post hoc and descriptive. The primary analysis still includes every completed trial. Medians are shown for continuous endpoints; p-values are two-sided exact Mann-Whitney values, with Holm correction across the four continuous endpoints in each table, and two-sided Fisher exact tests for counts. Dropping stall trials removes trials partly because of the phenomenon being measured, so those exclusions can bias the remaining sample.

**[Resynchronization, now Tier H2] Setup, handshake, resynchronization or log interruption excluded.** Dropped: order 10 (500 ms t5).

| Endpoint | 500 ms | 300 ms | Two-sided exact p | Holm p |
|---|---:|---:|---:|---:|
| Route-full rejects | 253 | 0 | 2.17e-05 | 8.66e-05 |
| CPU ms/block | 104.33 | 4.055 | 2.17e-05 | 8.66e-05 |
| Found-minus-realized BPS | 1.12 | 0 | 2.17e-05 | 8.66e-05 |
| Max tips | 55 | 4 | 2.17e-05 | 8.66e-05 |
| Storms | 3/9 | 0/10 | 0.08669 (Fisher) | — |
| Onset | 9/9 | 0/10 | 1.08e-05 (Fisher) | — |
| Remaining trials | 9 | 10 | — | — |

The confirmatory conclusion is unchanged: all four primary endpoints remain higher at 500 ms with Holm-adjusted p < 0.05.

**Tier H1 and H2 sensitivity.** **Also excluding block-count or processing stalls.** Dropped: order 2 (500 ms t1), order 5 (500 ms t2), order 6 (500 ms t3), order 9 (500 ms t4), order 10 (500 ms t5), order 13 (500 ms t6), order 15 (500 ms t7), order 16 (500 ms t8), order 17 (500 ms t9), order 19 (500 ms t10).

No trials remain for 500 ms. The original comparison cannot be made on the remaining data; **not assessable**.

**Tier H1 and H2 sensitivity.** **Also excluding settle timeouts.** Remaining trials: 500 ms 0, 300 ms 10.

At least one arm has no trials left, so **the comparison cannot be assessed** in this broadest check.

[Disclaimer](../DISCLAIMER.md)
