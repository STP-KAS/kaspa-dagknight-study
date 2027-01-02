# Cross-audit: A28 stage 2 (1862dba) and the A30 endpoint and fixed time

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Author:** TN10 ops2
- **Scope:** Part A, a cross-audit of the Amendment 29 A28 stage 2 report published as exploratory in 1862dba. Part B, the two open A30 design questions: the fixed settle time, and whether the primary endpoint should stay sink agreement.
- **Method:** read-only analysis of committed data only. The desk was not accessed. Stage 2 has no per-second processed-block counter, so busy status is taken from the per-second `kaspad` CPU samples, and the periodic processed logs are used only as supporting evidence.
- **Host rule:** host and own-process causes are classified before any result is attributed to DAG Knight, the patch or the network.

## Summary

| Claim or question | Verdict |
| --- | --- |
| Stage 2 sinks equal: GD 5/5, DK 1/5, DK21 3/5; Holm all 1.00 | **Confirmed** from the raw rows. |
| Combined stage 1+2, descriptive: 10/10, 3/10, 8/10 | **Confirmed.** |
| DK21 t8 and t9 stayed busy through the 900 s cap and disagreed, like DK t6, t8 and t9 | **Confirmed** from CPU. All 15 nodes in those five trials were busy in every sample of the final 60 s, and the sinks were unequal at the end and at every earlier settle sample. |
| 16 sink changes in the capped trials, each near logged acceptances, none back to an earlier sink | **Confirmed**, with a limit: the link to acceptances is timing, not a block-level match. 16 of 16 have an acceptance log in the expanded window, 5 of 16 between the two samples, and 0 of 206 stage 2 changes return to an earlier sampled sink. |
| No host outage | **Supported by the committed desk host capture**, with the limit that samples about every 6 s cannot exclude a shorter interruption. No recorded sign of a host outage was found. |
| Build hashes, and DK21 ran v2.1 | **Confirmed.** GD and DK used binary `4C34B5FC`, DK21 used `648F33FC`, and only DK21 logged post-sink calls, including in the two capped DK21 trials. |
| v2.1 does not fix busy-through-settle | **Supported as "does not eliminate it".** Not supported as "v2.1 makes no difference". The busy-through-cap rate and the settle workload are lower for DK21, on small exploratory counts. |
| A30 fixed time | **Keep 900 s.** Do not move to 1200 s without observations beyond 900 s. A short raised-cap pilot is useful only if the question is eventual quiescence, and it is not required to define agreement by 900 s. |
| A30 primary | **Keep sink agreement at 900 s**, n = 15 per arm. Do not switch to the composite, to time-to-quiescence, or to a co-primary. |

## Part A. Audit of 1862dba

### Per-arm counts and Holm

Recomputed from the stage 2 trial rows, not from the report tables.

| Arm | Trials | Sinks equal at settle end | vp-quiescent | Binary | Post-sink calls | Fallbacks |
| --- | --- | --- | --- | --- | --- | --- |
| GD | t6–t10 | 5/5 | 5/5 | `4C34B5FC` | 0 | 0 |
| DK | t6–t10 | 1/5 | 2/5 | `4C34B5FC` | 0 | 0 |
| DK21 | t6–t10 | 3/5 | 3/5 | `648F33FC` | 18,365 | 4 |

DK disagreements: t6, t7, t8 and t9. DK21 disagreements: t8 and t9. DK t7 reached vp-quiescence and still disagreed.

Exploratory stage 2 tests, DK21 versus DK, recomputed independently:

| Endpoint | Result | Raw p | Holm p |
| --- | --- | --- | --- |
| E1 sinks equal | Fisher, 3/5 vs 1/5 | 0.5238 | 1.00 |
| E2 CPU ms/block | Mann-Whitney U = 14 | 0.8413 | 1.00 |
| E3 max tips | Mann-Whitney U = 16.5 | 0.4286 | 1.00 |

These match the report. Combined stage 1+2, descriptive only: GD 10/10, DK 3/10, DK21 8/10 sinks equal, and vp-quiescent GD 10/10, DK 5/10, DK21 8/10. A Fisher test on the combined agreement counts, DK21 8/10 versus DK 3/10, gives p = 0.0698. That comparison is descriptive and is not a confirmatory result.

### Busy through the cap

Stage 2 has no per-second processed-block counter. The settle series is sampled about once per second and records `node_cpu_delta_ms`. Busy here means a CPU delta of at least 50 ms in that sample, the same rule as the report. The final `end: true` sample is excluded because it repeats the previous CPU delta.

| Trial | Settle duration | End sinks equal | Equal at any settle sample | Busy at the last sample | Busy samples in the final 60 s, n1 / n2 / n3 | Settle CPU s, n1 / n2 / n3 |
| --- | --- | --- | --- | --- | --- | --- |
| DK t6 | 900.9 s | no | no | yes, yes, yes | 60 / 60 / 60 | 1024 / 936 / 967 |
| DK t8 | 900.4 s | no | no | yes, yes, yes | 60 / 60 / 60 | 922 / 933 / 915 |
| DK t9 | 900.8 s | no | no | yes, yes, yes | 60 / 60 / 60 | 932 / 933 / 927 |
| DK21 t8 | 901.0 s | no | no | yes, yes, yes | 60 / 60 / 60 | 915 / 924 / 930 |
| DK21 t9 | 900.8 s | no | no | yes, yes, yes | 60 / 60 / 60 | 922 / 927 / 926 |
| DK t7 | 871.4 s | no | no | no, no, no | 0 / 44 / 0 | — |

The five capped trials match the claim. DK t7 is different: it reached vp-quiescence, was not busy at the end, and still disagreed. Its last sink change was on n2 at 855.3 s, from label 7 to label 8, and quiescence followed at about 856 s.

After the last sink change, the capped trials stayed at about one CPU-second per wall-second on each node until the cap:

| Trial | Last sink change | Busy span after that change | DAA estimate from 5 s after the last change to the end |
| --- | --- | --- | --- |
| DK t6 | 362.1 s | about 534 s, all three nodes busy in every sample | unchanged |
| DK t8 | 570.8 s | about 325 s, all three busy | unchanged |
| DK t9 | 742.5 s | about 153 s, all three busy | n1 rose from 1876 to 1918 at 791.9 s; n2 and n3 unchanged |
| DK21 t8 | 507.5 s | about 388 s, all three busy | unchanged |
| DK21 t9 | 391.4 s | about 504 s, all three busy | unchanged |

So the late CPU use is mostly not accompanied by a sampled sink change, and in four of the five capped trials it is not accompanied by a change in the DAA estimate either. DK t9 n1 is the exception: its DAA estimate moved once, about 49 s after the last sink change, without a further sink change.

The periodic processed logs stop reporting processed blocks well before the cap. In the capped trials the last periodic processed-block line is between 157 s and 748 s, while CPU stays near one core per node to 900 s. Those logs are not a per-second queue measurement, and some node logs end early. They do not show how much work, if any, was still queued.

### The 16 sink changes

The five capped trials contain 16 sampled sink changes: DK t6 4, DK t8 4, DK t9 4, DK21 t8 2, DK21 t9 2.

| Check | Result |
| --- | --- |
| Returns to a previously sampled sink, these 16 | 0 |
| Returns, all 206 stage 2 sink-change rows | 0 |
| Acceptance log between the two samples | 5/16 |
| Acceptance log within 1 s of the interval | 12/16 |
| Acceptance log in the expanded window, 5 s before the earlier sample to 5 s after the later sample | 16/16 |
| Across all DK and DK21 stage 2 trials | 42 changes, 0 returns, 42/42 in the expanded window |

The acceptance logs are batched and can appear about 1 s after the sample that shows the new sink. The association is consistent with deferred processing. It does not identify which block caused a change, and it does not explain the CPU use that continued after the last change.

### Host classification for the stage 2 window

The committed desk host capture covers 13:17:49 to 17:04:52 Brussels on 2 Jan 2027, all 15 trials.

| Check | Result |
| --- | --- |
| Capture status | completed, all 15 |
| Failed active-sampler samples | 0 |
| Capture write errors | 0 |
| Largest host-sample interval | 5.90 s; no gap over 10 s |
| Clock jumps over 500 ms | 0 in every trial row |
| Process exits | 7 of 7 planned, SIGTERM, in every trial |
| Minimum free RAM | 9.80 GB, DK t7 |
| Minimum free disk | 30.11 GB, DK21 t8 |
| Background public testnet miner | 7.98 cores in every trial |
| OS events | 190, all Application log, provider incredibuild, event 88. 185 are warning level. 5 are error level, all in DK t8. System log status ok, with no System events in these records. |
| Recorded classification | "no host outage recorded" for all 15 |

The automatic labels `block_count_stall` and `settle_timeout` are not host-outage records. A stall means the DAA-based block-count estimate did not rise for 10 s, and all of those events are in the active window. A settle timeout uses equal sinks and equal block counts, which is not the quiescence gate.

No recorded host outage is present. The sustained CPU in the capped trials is therefore not explained by a recorded host interruption. Sampling about every 6 s cannot exclude an interruption shorter than that interval. The five error-level incredibuild events in DK t8 are not accompanied by a capture gap, an unplanned exit, a clock jump, or a resource shortage, and they are not treated as a host outage.

### Build hashes and whether DK21 ran v2.1

Every stage 2 row records the same launch hashes. The baseline binary prefix is `4C34B5FC` and the v2.1 binary prefix is `648F33FC`. The binary actually used, from `node_bin_sha256`, is `4C34B5FC` for every GD and DK trial and `648F33FC` for every DK21 trial. GD has no DAG Knight markers. DK and DK21 have them on all three nodes.

Post-sink calls are zero in GD and DK. DK21 calls by trial: t6 2,330, t7 4,597, t8 4,982, t9 4,975, t10 1,481, total 18,365, with 4 fallbacks. The capped DK21 trials t8 and t9 both logged post-sink calls, so those two trials did run the v2.1 path.

One logging difference remains, as the stage 2 report notes: DK21 used `node_loglevel` debug, while GD and DK used info with the virtual-processor module at debug. CPU comparisons between DK21 and the other arms include that difference.

### Does v2.1 fail to address busy-through-settle?

The narrow claim is supported: v2.1 did not eliminate busy-through-settle. DK21 t8 and t9 reached the 900 s cap, stayed busy on all three nodes, and disagreed, with the same CPU pattern as the capped DK trials.

The broader reading, that v2.1 does not change this behaviour, is not supported by the rates or by the amount of settle work.

| Measure, stage 1+2 | DK | DK21 |
| --- | --- | --- |
| Busy through the 900 s cap | 5/10 (stage 1 t4, t5; stage 2 t6, t8, t9) | 2/10 (stage 2 t8, t9) |
| Stage 2 only, busy through the cap | 3/5 | 2/5 |
| Disagreements | 7/10 | 2/10 |
| Of which busy at the cap | 5 | 2 |
| Of which quiescent and still unequal | 2 (stage 1 t1, stage 2 t7) | 0 |
| Median settle duration | 886 s | 561 s |
| Median settle CPU, three nodes summed | 2,557 s | 1,686 s |

Inside the capped trials the workload looks alike: each capped node used about 915 to 1,024 CPU-seconds over about 900 s, in both arms. The difference is how often a trial entered that state, and how long the trials that did finish kept working. Fisher on the combined busy-through-cap counts, 2/10 versus 5/10, is p = 0.35, so the rate difference is not established.

Logged settle processed-block totals in the capped trials are also similar in size, and they stop being logged before the cap, so they are not a measure of remaining backlog. Stage 2 cannot say whether the queued work differed between DK and DK21. What it can say is that DK21 still produced the busy-through-cap pattern, less often in these ten trials per arm, and that the pattern is not a recorded host outage.

## Part B. The two A30 questions

The current A30 draft keeps a fixed 900 s settle in every trial, a single primary of sink agreement at 900 s, two-sided Fisher for DK21 versus DK, and 15 trials per arm. Disagreements are already split by busy status as a secondary sensitivity analysis. The recommendations below are for the draft before counted A30 trials. Changing the endpoint or the time after launch, or after looking at A30 outcomes, would be outcome switching. Doing it now, from exploratory stage 2, is acceptable if the change and the reason are written into the draft before launch.

### (1) Should the fixed time move past 900 s?

**Recommendation: keep 900 s.**

A fixed observation time is defensible when some trials are still busy at that time, if the claim is limited to agreement by that time. It is not an estimate of when busy nodes would finish. The A30 draft already says a confirmatory claim describes agreement by 900 s, not eventual agreement.

The busy trials are right-censored at 900 s. Nothing in stage 1 or stage 2 observes them later. Stage 1's latest sampled sink change was about 835 s, and stage 2's was 855.3 s, in DK t7, which then became quiet and still disagreed. Those late changes show that 900 s is not far past the last observed change. They do not show what a busy trial would do at 1200 s. Moving to 1200 s would replace one censored time with another, with no data in between.

Cost, using the draft's figure of about 20 minutes per trial and about 15 hours for 45 trials when every settle lasts 900 s:

| Settle length | Extra settle per trial | Extra for 45 trials | Approximate total |
| --- | --- | --- | --- |
| 900 s | — | — | about 15 h plus setup |
| 1200 s | 300 s | 3.75 h | about 18.75 h plus setup |
| 1800 s | 900 s | 11.25 h | about 26.25 h plus setup |

A pilot with the cap raised to 1800 s, on a few DK trials, is the only way in this design to see whether busy nodes ever finish. Three such trials would take up to about 2 hours if they all ran to 1800 s, less if they became quiet earlier. That pilot would answer a different question from the confirmatory one. It is worth doing only if the team wants to know about eventual quiescence before choosing a time. It is not needed to keep "agreement by 900 s". If a pilot is run, its result should be written down before A30 counted trials, and it should not be used afterwards to change the primary.

Using exploratory stage 2 to choose the time before launch is legitimate if the draft records that stage 2 was used and why 900 s was kept.

### (2) Should the primary stay sink agreement?

**Recommendation: keep sink agreement at the fixed 900 s sample as the single primary.**

Observed stage 1+2 rates:

| Endpoint | DK | DK21 |
| --- | --- | --- |
| Sinks equal at settle end | 3/10 | 8/10 |
| Settled: sinks equal and vp-quiescent | 3/10 | 8/10 |
| Not busy through the cap | 5/10 | 8/10 |
| Busy through the cap | 5/10 | 2/10 |

The composite "not busy and sinks equal" matches agreement in these 20 DK and DK21 trials. Every trial that agreed was quiescent, and every trial that was busy at the cap disagreed. The two quiescent disagreements, DK stage 1 t1 and DK stage 2 t7, are already disagreements under agreement alone. The composite therefore does not change the observed counts, and it would not add power here. It would change the meaning of a future trial that agreed while still busy, which has not been observed.

Time to quiescence uses more of the trajectory, but it answers a different question, and quiescence is not agreement: DK t7 was quiescent and disagreed. A bootstrap log-rank comparison, resampling the ten observed quiescence times per arm and treating the capped trials as censored at 900 s, gives approximate power 0.38 at 15 per arm and 0.41 at 20 per arm. The observed log-rank p on the ten plus ten trials is 0.22. This is a rough calculation from small exploratory samples, but it does not favour replacing agreement.

A co-primary, agreement and not-busy, with Holm, spends alpha on the weaker contrast. Not busy is 5/10 versus 8/10, and its exact power at 15 per arm is about 0.25 if those rates held. Requiring both, or splitting alpha, would make the agreement question harder to answer without adding a result that the busy split does not already describe as a secondary.

Power of the current primary, two-sided Fisher at 0.05, if the combined rates 30% versus 80% held:

| n per arm | Agreement 30% vs 80% | Agreement 30% vs 70% | Not busy through cap, 50% vs 80% |
| --- | --- | --- | --- |
| 15 | 0.68 | 0.43 | 0.25 |
| 20 | 0.85 | 0.60 | 0.41 |
| 25 | 0.95 | 0.78 | 0.51 |

The draft's power table used stage 1 only, where DK was 2/5 and DK21 was 5/5, and gave higher power. The combined exploratory rates are a weaker planning basis. They are still not a reason to change the endpoint. They are a reason to keep the draft's statement that a non-significant result is inconclusive.

**Concrete recommendation**

- **Primary:** sink agreement at the fixed settle time of 900 s, two-sided Fisher, DK21 versus DK, alpha 0.05.
- **Fixed time and cap:** 900 s. Do not extend to 1200 s on the present data.
- **n:** 15 per arm, 45 trials. Raising n to 20 per arm would bring power to about 0.85 if the combined rates held, at about 20 hours instead of about 15. That is optional and is a sample-size choice, not an endpoint change. It should be decided before launch if it is decided at all.
- **Secondaries:** keep the busy split of disagreements, `busy_at_fixed_time`, `vp_quiescent_before_fixed_time`, and time to stable agreement censored at 900 s, all secondary or exploratory. Keep E2 and E3 as secondary/exploratory. Report the composite "equal and not busy" descriptively if wanted; do not promote it.
- **Pilot:** optional, exploratory, a few DK trials with the cap at 1800 s, only if eventual quiescence is a question the team wants answered before launch. Not a prerequisite for A30.

## Limits

- Stage 2 is exploratory, and the combined stage 1+2 figures are descriptive.
- Busy is CPU-based. CPU use does not by itself show that blocks are waiting.
- Stage 2 has no per-second processed-block counter, so backlog size cannot be measured directly.
- Acceptance timing is from batched logs, not from relay arrival times.
- The host capture cannot exclude interruptions shorter than its sampling interval.
- DK21 ran with a different node log level from GD and DK.
