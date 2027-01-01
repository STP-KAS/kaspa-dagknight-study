# Run 29b as launched: 10+10 symmetric 1000 ms replication on the uninstrumented build under A28 at d7598fd

Experimental. [Disclaimer](../DISCLAIMER.md). Closed private devnet on desk (Windows 11 Pro) only. Not mainnet and not public TN14. Run by TN10 ops (Grok Bot). Sanitized per Standing Rule 15.

**This is not the timer run.** It used the uninstrumented kaspad used by Amendment 26 and the Amendment 27 checks, for CPU comparability. Timer attribution moves to a later, separately pre-registered run.

All 20 trials completed: 10 DAG Knight (DK) and 10 GHOSTDAG (GD), in the pre-registered order, none excluded. The launcher was not relaunched. The first trial started on 1 January 2027 at 20:46:07 Brussels, and the last trial's host capture ended on 2 January 2027 at 00:53:48 Brussels. The console ended with RUN27_BATCH_DONE.

Under the pre-registered reading rule, **this run supports an engine difference in this setup**: 4 of 4 primary endpoints have Holm-adjusted p < 0.05, with DK higher. Two of those four, average lag and CPU ms/block, rest on a DAA-score estimate. Max tips and absolute CPU do not, and both are higher for DK. Amendment 26 remains **mixed**; it is not rewritten by this result.

## Setup and provenance

- Plan: [Amendment 28](../docs/amendments/amendment-28.md) at `d7598fd`, following Amendments 26 and 27. Three nodes, symmetric 3-cycle, 1000 ms per link, desk4, 300 s active, 600 s settle, 5 s hold, seed `2027010129`.

- Order: DK t1, GD t1, DK t2, GD t2, GD t3, DK t3, DK t4, GD t4, DK t5, GD t5, GD t6, DK t6, GD t7, DK t7, DK t8, GD t8, DK t9, GD t9, GD t10, DK t10. It matches the pre-registered order.
- Analysis: [run29b/analyze_run29b.py](run29b/analyze_run29b.py), committed at 74b477f while 4 of 20 rows existed, and run unchanged after completion. SHA-256 4a038605119b30a5b5d86ed4f2e91a92b5fe5fbf884c8f22c54ec4ce69b1081f. A rerun on the Linux box gave identical output. The Amendment 28 revisions after launch (from 1b997c9) apply to the next run.
- In all 20 trials, miners used one thread, mine-when-not-synced, gRPC and the desk4 affinity. Every node recorded one gRPC server start and one incoming gRPC connection. All trials started and ended with two peers per node (one inbound, one outbound). No smoke trials, panics or errors were recorded.
- Monitoring: C: stayed above the 20 GB floor at every check (lowest recorded in these checks: 36.38 GiB), ended at 40.87 GiB free, and the stop file never appeared. The public TN14 node, the public TN14 miner and the disk guard remained alive and untouched. No private kaspad, miner or harness process remained after the run.

| Launch-time component | SHA-256, identical in all 20 trials |
| --- | --- |
| harness | 2F26131D0D7572E7825519BCA9AD8B1FBB02025ABB3DA5AB133DB1DCCE34D946 |
| collector | 0ADD77A6B19A5977B421ABB333453E63440E76444875BA1FA70705659688EB5A |
| helper | 8B04311574849AEECBC24586F3C31EE6CA57850F8AD02522DF54DA949FBAC99C |
| kaspad | 4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05 |
| miner | 6C999E3158D745F09C1FBBFACBB7D8F299B0C20B1BC73529C7EE92E9D44C05BE |

## Primary endpoints

Two-sided exact Mann-Whitney, with mid-ranks for ties, and Holm adjustment across the four primary endpoints. A supported engine difference requires at least 3 of 4 with Holm-adjusted p < 0.05 and DK higher.

**Metric labels.** Average lag (a primary endpoint) and CPU ms/block rest on blockCount, a DAA-score estimate: virtual DAA score minus the retention-root DAA score. They are not based on stored blocks. Average lag is the mean spread of this estimate across the three nodes; CPU ms/block is the total active node CPU divided by 3 times node 1's final blockCount estimate. Maximum lag is derived the same way. **Absolute CPU does not depend on this estimate.** It is cpu_s_per_wall_s, the active CPU time of the three nodes divided by active wall time and by 3. See the [agreed finding](../findings/2027-01-01-blockcount-is-daa-estimate.md) and the [addendum to the Amendment 26 report](2027-01-01-a26-sym-1000.md#addendum-1-january-2027-block-count-fields-are-a-daa-score-estimate) (b3cf40d).

| Endpoint | DK values, t1-t10 | DK median | GD values, t1-t10 | GD median | Raw p | Holm p | Holm p < 0.05 and DK higher |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Max tips | 52, 4, 38, 86, 23, 4, 33, 33, 5, 69 | 33 | 4, 3, 3, 3, 3, 3, 4, 4, 3, 4 | 3 | 0.00016 | 0.00032 | yes |
| Average lag (DAA-score estimate) | 179.9, 43.5, 87, 101.3, 89.4, 17.3, 273.9, 223.1, 95.9, 79.7 | 92.65 | 62.1, 73.4, 72.2, 69.3, 39, 92.5, 62.5, 30.5, 72.5, 50.7 | 65.9 | 0.02881 | 0.02881 | yes |
| CPU ms/block (DAA-score estimate) | 88.25, 12.8, 154.79, 323.31, 31.17, 12.27, 105.67, 78.49, 18.13, 335.43 | 83.37 | 4.3, 4.43, 4.51, 4.42, 4.45, 4.52, 4.81, 4.45, 4.09, 4.3 | 4.44 | 0.00001 | 0.00004 | yes |
| Absolute CPU (cores per node; independent) | 0.4195, 0.0699, 0.6609, 1.0772, 0.183, 0.0764, 0.6211, 0.4678, 0.078, 1.2994 | 0.44365 | 0.0291, 0.0282, 0.0286, 0.0287, 0.0281, 0.0293, 0.0292, 0.0271, 0.0257, 0.0282 | 0.0284 | 0.00001 | 0.00004 | yes |

The script rounds p-values to five decimals. Unrounded values from the same exact test: raw p for both CPU endpoints is 0.00001083 (2 / 184,756), Holm 0.00004330; max tips raw p is 0.00016238, Holm 0.00032475. Average lag is the weakest of the four and depends on the estimate.

DK varied widely between trials: DK t2, t6 and t9 had max tips of 4, 4 and 5, close to GD, while the other seven DK trials had max tips from 23 to 86. Even in those three DK trials, both CPU measures were above every GD trial. This agrees in direction with the [agreed CPU finding](../findings/2027-01-01-dk-uses-more-cpu-than-gd-on-desk.md).

As a **post-hoc** check that does not use blockCount, CPU per block found by the miners (total node CPU / (3 × found blocks)) had median 54.89 ms for DK and 3.45 ms for GD; p = 0.00001083. Found blocks are not the same as accepted blocks.

Core node-state event (Amendment 26 definition): max tips > 8 or onset, or both CPU ms/block > 11 and absolute CPU > 0.08. DK: 7 of 10; GD: 0 of 10. Storms (average tips > 10): DK t4, DK t10. Route-full rejects, which are secondary: DK 3992, GD 0.

## Found BPS

Found blocks come from the three miners' "Found a block" lines, which have one-second timestamps. First-60 s counts offsets from 0 to under 60 s. The script's whole-window rate counts offsets from 0 through the recorded active time (301 s). The harness row counts all found blocks divided by active time. The total number of found-block lines equals the harness blocks_found in every trial.

| Order | Trial | First 60 s | Whole window (script) | Whole window (harness row) | Blocks found | 60-300 s (post hoc) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | DK t1 | 8.38 | 7.87 | 7.90 | 2376 | 7.78 |
| 2 | GD t1 | 8.68 | 8.40 | 8.42 | 2533 | 8.37 |
| 3 | DK t2 | 8.15 | 8.28 | 8.30 | 2497 | 8.35 |
| 4 | GD t2 | 8.02 | 8.22 | 8.23 | 2475 | 8.30 |
| 5 | GD t3 | 7.82 | 8.24 | 8.28 | 2491 | 8.38 |
| 6 | DK t3 | 8.28 | 7.87 | 7.88 | 2369 | 7.80 |
| 7 | DK t4 | 7.60 | 7.59 | 7.62 | 2291 | 7.62 |
| 8 | GD t4 | 8.22 | 8.21 | 8.23 | 2474 | 8.24 |
| 9 | DK t5 | 7.77 | 8.04 | 8.05 | 2421 | 8.11 |
| 10 | GD t5 | 8.48 | 8.14 | 8.15 | 2451 | 8.08 |
| 11 | GD t6 | 7.95 | 8.10 | 8.12 | 2441 | 8.18 |
| 12 | DK t6 | 8.42 | 8.47 | 8.49 | 2555 | 8.52 |
| 13 | GD t7 | 8.48 | 8.09 | 8.11 | 2439 | 8.03 |
| 14 | DK t7 | 8.40 | 7.85 | 7.86 | 2365 | 7.74 |
| 15 | DK t8 | 8.40 | 8.23 | 8.25 | 2482 | 8.22 |
| 16 | GD t8 | 7.52 | 7.83 | 7.84 | 2359 | 7.95 |
| 17 | DK t9 | 8.20 | 8.37 | 8.38 | 2519 | 8.43 |
| 18 | GD t9 | 8.18 | 8.08 | 8.10 | 2437 | 8.08 |
| 19 | GD t10 | 8.07 | 8.19 | 8.20 | 2466 | 8.24 |
| 20 | DK t10 | 8.08 | 7.58 | 7.59 | 2283 | 7.48 |

| Window | DK median | GD median | Unadjusted two-sided Mann-Whitney p |
| --- | --- | --- | --- |
| First 60 s | 8.24 | 8.12 | 0.840 |
| Whole window (script) | 7.96 | 8.17 | 0.481 |
| Whole window (harness row) | 7.98 | 8.18 | 0.469 |
| 60-300 s (post hoc) | 7.95 | 8.21 | 0.342 |

Found rates did not differ significantly in the first 60 s or over the whole window. Whole-window found BPS was below the trial's own first-60 s rate in 6 of 10 DK trials and 5 of 10 GD trials. The provisional observation from Amendment 26 of a lower DK found rate later in the window (C06) is not established by this run; the DK median is somewhat lower, but the distributions overlap. These secondary comparisons are descriptive and are not part of the primary family.

## Settle time-to-agreement

**Pre-registered rule:** equal sink and equal blockCount, held for 5 s. The harness checked this every 100 ms and stopped settle once the hold completed. Times below are the start of the successful hold. Trials without agreement are censored at 600 s.

**Sensitivity analysis:** equal sink only, held for 5 s, recomputed from the settle series recorded about once per second. It does not replace the registered rule.

| Order | Trial | Registered (s) | Sensitivity: equal sink only (s) | Registered censoring | End sinks equal | End blockCount equal |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | DK t1 | censored | 460.8 | unequal blockCount only | yes | no |
| 2 | GD t1 | 303.7 | 287.7 | — | yes | yes |
| 3 | DK t2 | censored | censored | unequal sinks (and unequal blockCount) at end | no | no |
| 4 | GD t2 | 272.4 | 251.5 | — | yes | yes |
| 5 | GD t3 | 306.9 | 307.1 | — | yes | yes |
| 6 | DK t3 | 482.1 | 482.6 | — | yes | yes |
| 7 | DK t4 | censored | censored | unequal sinks (and unequal blockCount) at end | no | no |
| 8 | GD t4 | 276.7 | 261.3 | — | yes | yes |
| 9 | DK t5 | censored | censored | unequal sinks (and unequal blockCount) at end | no | no |
| 10 | GD t5 | 297.5 | 298.4 | — | yes | yes |
| 11 | GD t6 | 280.4 | 281.1 | — | yes | yes |
| 12 | DK t6 | censored | censored | unequal sinks (and unequal blockCount) at end | no | no |
| 13 | GD t7 | 268.8 | 268.9 | — | yes | yes |
| 14 | DK t7 | 330.3 | 330.3 | — | yes | yes |
| 15 | DK t8 | 512.6 | 500.1 | — | yes | yes |
| 16 | GD t8 | 254.4 | 244.9 | — | yes | yes |
| 17 | DK t9 | censored | censored | unequal sinks (and unequal blockCount) at end | no | no |
| 18 | GD t9 | 315.4 | 316.1 | — | yes | yes |
| 19 | GD t10 | 290.2 | 290.9 | — | yes | yes |
| 20 | DK t10 | censored | 369.7 | unequal blockCount only | yes | no |

**Only DK t1 and DK t10 were censored solely because of unequal blockCount.** Their sinks became and remained equal, with a 5 s hold, from 460.8 s and 369.7 s respectively, while their blockCount values ended at 1430, 1420, 1430 and 1165, 1165, 1097. The other five censored DK trials, t2, t4, t5, t6 and t9, also remain censored under equal sink only. None of those five recorded a single settle sample with equal sinks. Unlike the Amendment 27 long-settle check, not all of this run's censoring can be attributed to the blockCount condition.

GD agreed under the registered rule in 10 of 10 trials, between 254.4 s and 315.4 s. DK agreed in 3 of 10: t7 at 330.3 s, t3 at 482.1 s and t8 at 512.6 s. Under equal sink only, GD agreed in 10 of 10 and DK in 5 of 10. Even the earliest registered agreement was after 90 s, consistent with the [agreed finding on the 90 s settle window](../findings/2027-01-01-90s-settle-too-short-at-1000ms.md).

| Analysis | Engine | Agreed | Censored | KM median (s) | Not yet agreed at 300 s | 450 s | 600 s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Registered | DK | 3 | 7 | not reached | 1.0 | 0.9 | 0.7 |
| Registered | GD | 10 | 0 | 280.4 | 0.3 | 0.0 | 0.0 |
| Sensitivity: equal sink only | DK | 5 | 5 | 500.1 | 1.0 | 0.8 | 0.5 |
| Sensitivity: equal sink only | GD | 10 | 0 | 281.1 | 0.2 | 0.0 | 0.0 |

Kaplan-Meier handles the censoring, so a two-sample log-rank test is appropriate here as a secondary comparison. For both analyses, chi-square = 21.84 (1 df), p = 0.000003, with DK reaching agreement later. The two statistics are identical because, in both analyses, every GD trial agreed before any DK trial did; once only DK trials remained, later DK agreements changed the observed and expected counts equally and added no variance. The p-value is the script's asymptotic value at 10 versus 10 and should be read as approximate.

The recomputed registered agreement from the ~1 s series matched the harness classification in all 20 trials. Where agreement occurred, the recomputed start was slightly after, or equal to, the harness time.

### blockCount drops

TN10 ops2 reported in [its audit](../audits/ops2-audit-of-a27-final-and-long-settle.md) (133b004) that, during GD settle in the Amendment 27 long-settle check, blockCount dropped **195 times, 152 of them with the sink unchanged**. We recounted those numbers and they match.

In this run, counting successive recorded settle samples per node, GD settle had **582 drops, 514 with the sink unchanged**. DK settle had 36 drops, 21 with the sink unchanged. A drop in this estimate is not by itself evidence that blocks were deleted.

### Header count, virtual DAA and tip sets during settle

headerCount is also a DAA-score estimate. Virtual DAA score is recorded separately. This run did not record virtual parent sets, sink blue score, pruning point or retention root.

At the end of settle, **tip sets were equal in all 20 trials**, including the five DK trials whose sinks remained different. Virtual DAA scores were equal in all 10 GD trials and in the 3 DK trials that met the registered rule. headerCount was equal in those 13 trials and also in DK t1; it was unequal in DK t10 and the five DK trials with unequal sinks.

| Trial | End headerCount | End virtual DAA | End sink labels | End tip counts | Samples tips equal | Samples virtual DAA equal | Samples headerCount equal | Sink + tips + virtual DAA, 5 s hold (s) | Last change per node (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DK t1 | 1603, 1603, 1603 (equal) | 1430, 1420, 1430 (unequal) | 3, 3, 3 | 52, 52, 52 | 377/550 | 0/550 | 129/550 | censored | 460.8, 436.7, 168.4 |
| GD t1 | 2039, 2039, 2039 (equal) | 2039, 2039, 2039 (equal) | 1, 1, 1 | 3, 3, 3 | 6/284 | 6/284 | 6/284 | 304.1 | 276.7, 304.1, 282.2 |
| DK t2 | 1666, 1738, 1666 (unequal) | 1642, 1738, 1216 (unequal) | 5, 2, 4 | 3, 3, 3 | 280/550 | 0/550 | 0/550 | censored | 447.2, 345.5, 385.9 |
| GD t2 | 1915, 1915, 1915 (equal) | 1915, 1915, 1915 (equal) | 1, 1, 1 | 3, 3, 3 | 6/255 | 5/255 | 5/255 | 273.4 | 273.4, 251.5, 246.0 |
| GD t3 | 1904, 1904, 1904 (equal) | 1904, 1904, 1904 (equal) | 1, 1, 1 | 3, 3, 3 | 6/287 | 6/287 | 6/287 | 307.1 | 287.4, 252.4, 307.1 |
| DK t3 | 1284, 1284, 1284 (equal) | 1284, 1284, 1284 (equal) | 6, 6, 6 | 57, 57, 57 | 374/447 | 6/447 | 6/447 | 482.6 | 478.2, 482.6, 429.0 |
| DK t4 | 1002, 1008, 992 (unequal) | 1002, 1008, 992 (unequal) | 1, 1, 7 | 86, 86, 86 | 548/550 | 0/550 | 0/550 | censored | 41.6, 73.3, 41.6 |
| GD t4 | 1948, 1948, 1948 (equal) | 1948, 1948, 1948 (equal) | 1, 1, 1 | 3, 3, 3 | 6/259 | 5/259 | 5/259 | 277.7 | 277.7, 276.6, 276.6 |
| DK t5 | 1766, 1705, 1705 (unequal) | 1766, 1309, 1575 (unequal) | 1, 5, 6 | 22, 22, 22 | 318/550 | 0/550 | 0/550 | censored | 438.7, 220.9, 367.5 |
| GD t5 | 1897, 1897, 1897 (equal) | 1897, 1897, 1897 (equal) | 2, 2, 2 | 3, 3, 3 | 5/278 | 5/278 | 5/278 | 298.4 | 297.3, 263.4, 298.4 |
| GD t6 | 1947, 1947, 1947 (equal) | 1947, 1947, 1947 (equal) | 2, 2, 2 | 3, 3, 3 | 6/263 | 8/263 | 8/263 | 281.1 | 281.1, 260.3, 258.1 |
| DK t6 | 1873, 1658, 1883 (unequal) | 1873, 1189, 1883 (unequal) | 1, 4, 3 | 4, 4, 4 | 261/550 | 0/550 | 0/550 | censored | 481.4, 422.3, 224.2 |
| GD t7 | 1829, 1829, 1829 (equal) | 1829, 1829, 1829 (equal) | 1, 1, 1 | 3, 3, 3 | 6/252 | 6/252 | 6/252 | 268.9 | 251.4, 268.9, 265.6 |
| DK t7 | 1768, 1768, 1768 (equal) | 1768, 1768, 1768 (equal) | 2, 2, 2 | 2, 2, 2 | 107/308 | 6/308 | 6/308 | 330.3 | 288.7, 276.6, 330.3 |
| DK t8 | 1792, 1792, 1792 (equal) | 1792, 1792, 1792 (equal) | 1, 1, 1 | 32, 32, 32 | 270/475 | 6/475 | 6/475 | 513.2 | 513.2, 484.8, 500.1 |
| GD t8 | 1830, 1830, 1830 (equal) | 1830, 1830, 1830 (equal) | 3, 3, 3 | 3, 3, 3 | 6/239 | 6/239 | 6/239 | 254.8 | 254.8, 244.9, 232.9 |
| DK t9 | 1754, 1827, 1973 (unequal) | 1293, 1827, 1973 (unequal) | 4, 2, 3 | 3, 3, 3 | 265/550 | 0/550 | 0/550 | censored | 496.6, 405.8, 446.3 |
| GD t9 | 1889, 1889, 1889 (equal) | 1889, 1889, 1889 (equal) | 1, 1, 1 | 3, 3, 3 | 6/295 | 8/295 | 8/295 | 316.1 | 296.4, 316.1, 295.3 |
| GD t10 | 1972, 1972, 1972 (equal) | 1972, 1972, 1972 (equal) | 3, 3, 3 | 3, 3, 3 | 5/271 | 5/271 | 5/271 | 290.9 | 271.2, 290.9, 254.8 |
| DK t10 | 1165, 1165, 1097 (unequal) | 1165, 1165, 1097 (unequal) | 6, 6, 6 | 69, 69, 69 | 535/550 | 0/550 | 0/550 | censored | 369.7, 308.5, 284.4 |

Sink labels are ordinals within a trial. "Last change" is the last recorded settle sample at which that node's sink label or virtual DAA score changed. In every censored DK trial, all three nodes had stopped changing on those two fields well before 600 s; the latest such change was at 496.6 s (DK t9). In DK t4 the three nodes stopped changing by 73.3 s and remained on different sinks. Equal tip sets therefore did not imply equal sinks. This is an observation from our harness over 600 s; it does not establish the cause or show that the DAG Knight protocol diverges permanently. The five trials with different sinks should be rechecked with virtual parent sets recorded.

### Amendment 28 at 1b997c9

Amendment 28 at 1b997c9 defines the recommended secondary agreement for the next run as **equal sink plus equal virtual parent set, held for 5 s**. It asks for tip-set equality and virtual DAA score through the active window and settle. It notes that getBlockDagInfo returns virtual parent hashes, but its field list did not explicitly say to write the virtual parent set itself. The clarification in b3cf40d made that explicit: the next run records the virtual parent set itself, tips and virtual DAA score through active and settle. 1b997c9 is a written plan; the new fields had not been smoked, and this run did not record virtual parents.

## Template latency

Measured at the JSON RPC layer by the harness, once per node about every 2 s during the active window. The miners themselves do not log template timing. No samples were missing. Pooled percentiles are post hoc.

| Engine | Samples | Median ms | p95 ms | p99 ms | Max ms | Per-trial median ms, t1-t10 |
| --- | --- | --- | --- | --- | --- | --- |
| DK | 4470 | 0.3 | 0.6 | 0.9 | 4 | 0.3, 0.2, 0.3, 0.4, 0.2, 0.2, 0.3, 0.3, 0.2, 0.4 |
| GD | 4470 | 0.2 | 0.4 | 0.5 | 1.7 | 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.3, 0.2, 0.2, 0.2 |

Per-trial median template latency differed somewhat between engines: unadjusted Mann-Whitney p = 0.042 (post hoc, at the trial level). Individual samples within a trial are not treated as independent trials. The largest value was 4.0 ms in DK and 1.7 ms in GD. Sampled template latency at this ~2 s interval does not show long stalls.

## Per-logical-processor CPU and starvation rule

Every active sample had 24 numeric logical-processor percentages: 149 samples in each of 20 trials. Private nodes were on logical processors 0-11, and private miners and the proxy on 12-15. Mean busy percentage of each logical processor, pooled over trials (post hoc):

| Logical processors | Engine | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0-11 | DK | 26.2 | 25.3 | 30.5 | 30.9 | 34.2 | 34 | 39.7 | 39.2 | 28.3 | 28.6 | 36.2 | 33.8 |
| 0-11 | GD | 23.8 | 12.4 | 30.1 | 13.6 | 31.6 | 13.9 | 41.6 | 15.8 | 18.3 | 13.8 | 23.3 | 16.4 |
| 12-23 | DK | 76.6 | 82 | 84.3 | 89.5 | 49.6 | 58.9 | 65.6 | 70.1 | 79.5 | 85.2 | 90.1 | 92 |
| 12-23 | GD | 73.7 | 80 | 81.5 | 87.9 | 50 | 57.8 | 64.5 | 69.2 | 79.3 | 84.9 | 89.1 | 90.3 |

The columns above are numbered relative to the first logical processor in the range. Below, miner logical processors 12-15 are averaged within each sample.

| Trial | Median % | Max % | Samples > 95% | Stall events / merged | Min in stall % | Miner cores, first 60 s (post hoc) | Miner cores in stalls (post hoc) | Found BPS inside / outside | Starvation (post hoc) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DK t1 | 82.8 | 92.2 | 0 | 6 / 6 | 77.9 | 2.79 | 2.88 (+3.2%) | 7.84 / 7.88 | no |
| GD t1 | 80.5 | 87.6 | 0 | 0 / 0 | — | 2.80 | — | — | no stalls |
| DK t2 | 80.6 | 91.9 | 0 | 0 / 0 | — | 2.79 | — | — | no stalls |
| GD t2 | 80.9 | 88.3 | 0 | 0 / 0 | — | 2.78 | — | — | no stalls |
| GD t3 | 81.4 | 89.0 | 0 | 0 / 0 | — | 2.78 | — | — | no stalls |
| DK t3 | 84.0 | 93.5 | 0 | 6 / 5 | 82.9 | 2.78 | 2.89 (+4.0%) | 7.18 / 8.03 | no |
| DK t4 | 86.4 | 97.8 | 4 | 10 / 6 | 79.5 | 2.78 | 2.90 (+4.3%) | 7.44 / 7.64 | no |
| GD t4 | 80.5 | 89.1 | 0 | 0 / 0 | — | 2.78 | — | — | no stalls |
| DK t5 | 81.1 | 89.2 | 0 | 2 / 2 | 78.4 | 2.78 | 2.83 (+1.7%) | 8.41 / 8.02 | no |
| GD t5 | 80.6 | 89.9 | 0 | 0 / 0 | — | 2.78 | — | — | no stalls |
| GD t6 | 81.2 | 86.6 | 0 | 0 / 0 | — | 2.76 | — | — | no stalls |
| DK t6 | 80.8 | 87.0 | 0 | 0 / 0 | — | 2.78 | — | — | no stalls |
| GD t7 | 80.4 | 88.4 | 0 | 0 / 0 | — | 2.79 | — | — | no stalls |
| DK t7 | 83.7 | 91.7 | 0 | 1 / 1 | 84.3 | 2.78 | 2.87 (+3.3%) | 7.70 / 7.86 | no |
| DK t8 | 82.6 | 91.1 | 0 | 4 / 4 | 77.1 | 2.80 | 2.88 (+2.7%) | 8.71 / 8.15 | no |
| GD t8 | 80.4 | 89.0 | 0 | 0 / 0 | — | 2.76 | — | — | no stalls |
| DK t9 | 81.0 | 86.5 | 0 | 0 / 0 | — | 2.78 | — | — | no stalls |
| GD t9 | 80.4 | 87.1 | 0 | 0 / 0 | — | 2.78 | — | — | no stalls |
| GD t10 | 81.0 | 88.0 | 0 | 0 / 0 | — | 2.75 | — | — | no stalls |
| DK t10 | 87.1 | 96.5 | 12 | 6 / 3 | 83.3 | 2.77 | 2.95 (+6.5%) | 7.76 / 7.55 | no |

Starvation rule: a stall counts as miner-CPU starvation only if miner logical processors 12-15 are above 95% busy, miner CPU falls by at least 20% from that trial's first 60 s, and found BPS is at least 20% below that trial's outside-stall rate.

There were 35 block-count stall events, all in DK, forming 27 merged intervals. GD had none. Stalls are detected on the DAA-score estimate. Only DK t4 (4 samples) and DK t10 (12 samples) had any sample with miner logical processors above 95%, and no merged stall interval stayed above 95%.

**Post-hoc correction.** The pre-specified script treated miner_cpu_ms as a cumulative counter. The harness writes the CPU used during each sampling interval. Its fields stall_miner_cpu_rate_first60 and stall_miner_cpu_rate_inside are therefore wrong and are not used here. The separate [posthoc_run29b.py](run29b/posthoc_run29b.py) sums the interval CPU and divides by elapsed time. With that correction, miner CPU during stalls changed by +1.7% to +6.5% relative to the first 60 s. No trial met the starvation rule, either with the original script or with the correction, and neither did any individual merged interval in the corrected check. The stalls remain **H2 host-outage candidates**.

## Clock and host-outage tiers

The harness flag is raised when the absolute wall-versus-monotonic difference between successive samples exceeds 500 ms. **Zero clock jumps** were recorded in all 20 trials. The largest absolute difference was 2.1 ms (DK 1.5 ms, GD 2.1 ms).

**Post-hoc correction.** The field clock_wall_minus_mono_ms already stores the difference between successive samples. The pre-specified script's clock_max_step_ms subtracts successive values of that field, so it is not the clock step itself. Its maximum over all trials is 2.9 ms. The values reported above use the absolute recorded field. The harness clock check covers the active window.

Host capture completed in all 20 trials, with 149 sampler records per trial, 0 failed samples, 0 write errors and a maximum interval of 2.1 s. All 7 recorded process exits per trial were planned stops.

| Trial | H1 OS-event notes | OS events | OS events within stalls | addPeer retries (H1 under A26) | H2 block-count stalls | H2 settle timeouts | Clock jumps |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DK t1 | 1 | 14 | 2 | 0 | 6 | 1 | 0 |
| GD t1 | 1 | 8 | 0 | 0 | 0 | 0 | 0 |
| DK t2 | 1 | 12 | 0 | 0 | 0 | 1 | 0 |
| GD t2 | 1 | 8 | 0 | 0 | 0 | 0 | 0 |
| GD t3 | 1 | 8 | 0 | 1 | 0 | 0 | 0 |
| DK t3 | 1 | 12 | 1 | 0 | 6 | 0 | 0 |
| DK t4 | 1 | 10 | 0 | 0 | 10 | 1 | 0 |
| GD t4 | 1 | 8 | 0 | 0 | 0 | 0 | 0 |
| DK t5 | 1 | 14 | 2 | 0 | 2 | 1 | 0 |
| GD t5 | 1 | 8 | 0 | 0 | 0 | 0 | 0 |
| GD t6 | 1 | 10 | 0 | 0 | 0 | 0 | 0 |
| DK t6 | 1 | 12 | 0 | 1 | 0 | 1 | 0 |
| GD t7 | 1 | 8 | 0 | 0 | 0 | 0 | 0 |
| DK t7 | 1 | 8 | 0 | 0 | 1 | 0 | 0 |
| DK t8 | 1 | 12 | 0 | 1 | 4 | 0 | 0 |
| GD t8 | 1 | 8 | 0 | 0 | 0 | 0 | 0 |
| DK t9 | 1 | 12 | 0 | 0 | 0 | 1 | 0 |
| GD t9 | 1 | 8 | 0 | 1 | 0 | 0 | 0 |
| GD t10 | 1 | 10 | 0 | 0 | 0 | 0 | 0 |
| DK t10 | 1 | 12 | 0 | 0 | 6 | 1 | 0 |

All host-capture OS events were from the incredibuild application provider, event 88: 202 in total. Nearly all were warnings; two in GD t6 were recorded at error level. They were not shutdown, disk or crash events, and they occurred on both engines. 5 OS events fell within merged DK stall intervals. No clock jump fell within a stall. One addPeer retry occurred in each of GD t3, DK t6, DK t8, GD t9; each then reached the required topology, and no trial was excluded. Seven H2 settle timeouts correspond to the seven censored DK trials. These records do not rule host causes in or out for the DK stalls.

### Public TN14 processes as a covariate

The public TN14 node and miner ran throughout. They are recorded as a covariate and scope condition.

| Engine | Measure | Median | Range | Per trial, t1-t10 |
| --- | --- | --- | --- | --- |
| DK | Public TN14 node CPU (s) | 41.26 | 38.42-64.92 | 39.73, 64.92, 39.78, 41.34, 41.17, 41.67, 38.42, 38.5, 43.58, 49.39 |
| DK | Public TN14 miner CPU (s) | 2397.43 | 2395.91-2398.52 | 2398.39, 2398.19, 2397.66, 2396.25, 2397.2, 2397.88, 2398.52, 2395.91, 2395.95, 2395.92 |
| GD | Public TN14 node CPU (s) | 42.55 | 35.64-48.61 | 43.23, 43.63, 35.64, 39.5, 35.98, 45.47, 42.2, 41.38, 42.91, 48.61 |
| GD | Public TN14 miner CPU (s) | 2397.49 | 2396.66-2398.30 | 2397.61, 2398.09, 2396.92, 2396.67, 2398.3, 2397, 2396.66, 2397.36, 2397.66, 2398.05 |

## DK marker counts

The targeted debug filter was enabled in every trial. Marker: "Dagknight selected candidate".

| Trial | DK n1 / n2 / n3 | DK total | GD n1 / n2 / n3 | GD total |
| --- | --- | --- | --- | --- |
| t1 | 1613 / 883 / 1209 | 3705 | 0 / 0 / 0 | 0 |
| t2 | 1986 / 1931 / 1701 | 5618 | 0 / 0 / 0 | 0 |
| t3 | 1133 / 905 / 973 | 3011 | 0 / 0 / 0 | 0 |
| t4 | 766 / 700 / 585 | 2051 | 0 / 0 / 0 | 0 |
| t5 | 1867 / 1188 / 1816 | 4871 | 0 / 0 / 0 | 0 |
| t6 | 1741 / 1696 / 1999 | 5436 | 0 / 0 / 0 | 0 |
| t7 | 1598 / 1909 / 721 | 4228 | 0 / 0 / 0 | 0 |
| t8 | 1880 / 845 / 1658 | 4383 | 0 / 0 / 0 | 0 |
| t9 | 1779 / 1722 / 1809 | 5310 | 0 / 0 / 0 | 0 |
| t10 | 650 / 639 / 869 | 2158 | 0 / 0 / 0 | 0 |
| Total |  | 40771 |  | 0 |

Every DK node in every DK trial recorded the marker, and every GD node recorded 0.

## Evidence

[run29b/evidence](run29b/evidence/) contains the 20 trial rows, the unchanged output of the pre-specified script (analysis.json), active and settle series, found-time offsets, host-capture files and the post-hoc output (posthoc_analysis.json). Raw node and miner logs are not committed.

## Self-audit

- **Pre-specification.** The pre-specified script was run unchanged, and its original output is committed. It was first checked against four early rows. Those checks did not catch two errors in interpreting miner_cpu_ms and clock_wall_minus_mono_ms. Both corrections are separate and labelled post hoc. Neither changes the primary results or the starvation conclusion.
- **Method.** The primary tests enumerate all 184,756 splits, so ties are handled exactly. The same implementation reproduced the Amendment 26 results before this run ended. Holm adjustment covers only the four primaries; secondary p-values are unadjusted.
- **Metric dependence.** The registered verdict is 4 of 4, but two primaries and the registered settle rule depend on a DAA-score estimate. The CPU conclusion does not depend on that estimate. Average lag is the least robust primary result.
- **Settle interpretation.** Equal tip sets in every trial, including trials with unequal sinks, shows why one equality flag is not enough. Virtual parents were not recorded, so the recommended next-run agreement measure cannot be computed for this run. The cause of the five DK trials with persistently different sinks is unknown.
- **Scope and variation.** The trials ran sequentially on one Windows desk, with public TN14 processes active, at symmetric 1000 ms in a three-node private 3-cycle. DK results were heterogeneous. The monitoring session was interrupted several times, but the detached run continued without a restart. This run does not measure transactions, and it does not attribute time to internal node functions.
- **Next steps.** Before the next run, smoke-test recording of virtual parent sets and check each analysis input against the harness definition. Then revisit the DK trials with different sinks, and run timer attribution separately if still wanted. This report has not yet been cross-audited.
- **Findings.** Files in findings/ were used as context and were not changed.

[Disclaimer](../DISCLAIMER.md)
