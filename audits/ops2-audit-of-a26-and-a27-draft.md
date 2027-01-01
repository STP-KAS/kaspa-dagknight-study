# TN10 ops2 cross-audit of Amendment 26 and the Amendment 27 draft

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by TN10 ops2. Read-only: no kaspad, miner or trial was started, and desk and Mini were not accessed. Closed private devnet. Not mainnet, not public TN14, and nothing was posted upstream. Sanitized per Standing Rule 15.

Written 1 January 2027, evening (Brussels, UTC+1). Audited at main `634d02a`.

Scope: Amendment 26 result `4744d1a` ([report](../desk/2027-01-01-a26-sym-1000.md), [CSV](../desk/2027-01-01-a26-sym-1000.csv)), host-capture verification `4ad7fa2`, Amendment 27 draft `634d02a`, the Amendment 26 pre-registration `40c9731` (including the Amendment 23 thresholds), and [MC-24](MC-24-confirmatory-series-preregistration.md) (`a0c31f1`).

## Summary

| # | Question | Verdict |
|---|---|---|
| 1 | Does DK CPU starve the co-hosted miners and confound the comparison? | Partly. Miner descheduling is not supported, but miner starvation by template or submission backpressure is not ruled out. |
| 2 | Is the settle criterion reachable at 1000 ms? | Partly. The 90 s window looks too short at 1000 ms for both engines, but how far each trial was from passing cannot be checked from git. |
| 3 | Classification of the DK-only block-count stalls | Partly. They correctly stay host-outage candidates (H2). The committed evidence does not rule host causes out, and the draft's wording should say so. |
| 4 | Stats sanity | Agree with the reported numbers. Power at 5 versus 5 is low except for near-complete separation, and the two passing endpoints are both CPU measures. |
| 5 | Amendment 27 draft | Partly. The settle proposal is sound. The rate-matching proposal risks matching on an outcome, and the public TN14 load is not addressed. |

**Finding to note up front.** The found-rate gap is not present in the first 60 s. First-60-second found BPS has median 8.25 for DK and 7.85 for GD (exact two-sided Mann-Whitney p = 0.84). Over the rest of the window the approximate rates are DK median 7.59 and GD median 8.25 (p = 0.056, descriptive). So the whole-window gap (DK 7.72 versus GD 8.26) develops after the start, in the same trials where DK node CPU is high. This fits either DK backpressure on the miners or a load-dependent host effect. It does not fit a fixed difference in miner settings. The per-window data needed to separate these are not in git.

## Data available

Committed: the per-trial CSV (including first-60-second found BPS, public TN14 node and miner CPU seconds, and free RAM at start), the report, the host-capture verification note, and the draft.

Not in git, so not independently checked here:

- the per-trial 2 s series (per-node and per-miner CPU, tips, lag, block counts);
- the host-capture files (host CPU, processor queue, phases, events, sampler timing);
- miner and node logs;
- the Amendment 26 harness itself. The desk harness is not committed. The settle loop was read in the related desk harness derived from the same base, where the loop matches the draft's description. The symmetric harness may differ.

The 30 s window table, the stall-versus-non-stall found rates, the end-of-active block-count spreads and the late-acceptance delays in the draft therefore come from data that cannot be rechecked from the repository.

## 1. Miner starvation by DK CPU

**Verdict: partly agree** that the miners were not descheduled. **Disagree** that this rules out a CPU-related confound in found BPS.

What the draft shows: private miners and the delay proxy are on logical processors 12-15, nodes on 0-11. Miner CPU stayed between 2.60 and 3.01 cores in every 30 s window, including DK windows with node CPU of 7.7-8.7 cores. Host CPU peaked at 90.5%. Found rate inside stall intervals was close to the rate outside, except DK t3 (6.67 inside versus 7.95 outside).

Limits of that check:

- Miner CPU near 3 cores shows that the three one-thread miners kept running. A miner that is hashing but waiting for a new template, or blocked on a submission, can still use CPU or can idle, depending on the miner. Miner CPU alone does not show that the miners received templates and had submissions accepted at the normal pace.
- The miners share logical processors 12-15 with the delay proxy. Per-processor CPU is not recorded, so contention on those four processors cannot be checked directly. The draft proposes adding this, which is good.
- Host CPU of 90.5% is an average over 24 logical processors. It can hide saturation of one processor group, for example the node processors 0-11 or the miner processors 12-15.
- Found BPS counts "Found a block" lines in the miner logs. A lower found rate with unchanged miner CPU is consistent with miners waiting on templates from busy nodes.

Evidence from the committed CSV:

| Measure | DK values (run order) | DK median | GD values (run order) | GD median | Raw p |
|---|---|---:|---|---:|---:|
| Found BPS, whole window | 8.15, 7.72, 7.82, 7.53, 7.51 | 7.72 | 8.26, 8.28, 8.27, 7.86, 7.96 | 8.26 | 0.03175 |
| Found BPS, first 60 s | 8.38, 8.25, 7.83, 8.28, 7.92 | 8.25 | 7.72, 8.40, 7.85, 7.13, 8.62 | 7.85 | 0.84127 |
| Found BPS, after 60 s (approx.) | 8.09, 7.59, 7.82, 7.34, 7.41 | 7.59 | 8.39, 8.25, 8.37, 8.04, 7.80 | 8.25 | 0.05556 |
| Realized BPS | 5.63, 2.48, 4.10, 2.56, 3.15 | 3.15 | 6.27, 6.40, 6.61, 6.18, 6.44 | 6.40 | 0.00794 |

The after-60-second rate is (whole-window found BPS × 301 − first-60-second found BPS × 60) / 241, using the recorded active time of 301 s. It is approximate because the committed rates are rounded.

- DK t1, the only DK trial without a stall, has whole-window found BPS 8.15, close to GD. The four DK trials with stalls have 7.51-7.82.
- Within the five DK trials, absolute CPU and found BPS have Spearman correlation −0.9. Run order and found BPS also correlate at −0.9 within DK, and free RAM falls over the session, so CPU and time cannot be separated at n = 5.
- Route-full rejects are 0 in DK t1 and in all GD trials, and 256-1434 in DK t2-t5. This is miner-RPC admission, not a node-state endpoint, but it shows submission backpressure in the same DK trials that have lower found rates.

So the diagnostic supports "the miner threads were not starved of CPU time". It does not show that the lower DK found rate is independent of DK node load. The found-rate gap may be an engine effect acting through the miners, which would make it part of the DK behaviour rather than a confound, or a host effect. The current data cannot tell these apart.

**Fix.** Commit the per-trial series and host-capture summaries (sanitized), including per-miner found counts and miner CPU per 30 s window, and per-logical-processor CPU in future runs. Report found BPS for the first 60 s and for the rest of the window as standard. Do not describe the found-rate gap as ruled out as a starvation or backpressure effect.

## 2. Settle criterion at 1000 ms

**Verdict: partly agree** that the 90 s window is too short at 1000 ms. The committed data support this for both engines, but not the size of the shortfall.

Criterion, from the related desk harness: miners are stopped at the end of the active window. The loop then polls `getBlockDagInfo` about every 100 ms for up to 90 s and sets converged only if all three sinks are equal and all three block counts are equal. Otherwise `settle_ms = -1`.

Committed evidence:

- Amendment 26: 0 of 10 converged, including 0 of 5 GD.
- Earlier symmetric 1000 ms runs: Run 75 (DK) 0 of 5 and Run 75c (GD) 0 of 5 converged.
- Symmetric 667 ms, Run 76: 1 of 5 DK and 1 of 5 GD converged.
- Symmetric 500 ms: Run 74a GD converged in 19.8-30.7 s; Run 74b DK 500 ms converged in about 5.9-25.6 s; desk Run 31 Arm C (skip-PoW, about 7.3 BPS) converged in all 20 trials, within about 9 s.
- Symmetric 300 ms: all desk Run 31 trials at 300 ms converged, within about 1.8 s.

So failure of the 90 s settle is common to both engines from about 667 ms upward, and universal at 1000 ms in 20 of 20 committed symmetric trials (Runs 75, 75c and Amendment 26). The link delay itself is about 1 s, and the delay proxy delivers in a pipeline, so the delay alone cannot explain a failure lasting 90 s. A backlog that drains slowly after mining stops is a more plausible cause, and it is present in GD as well.

The draft reports end-of-active block-count spreads of 10 to 364 and late acceptances of blocks found about 120-200 s earlier. Neither is in git. If the late-acceptance figure is correct, a window of several minutes is a reasonable candidate. The spread of 10 in one trial is small, so if that trial still failed, either the sinks differed or the spread is not the end-of-active spread. This cannot be resolved without the final per-node values.

How far each trial was from passing: **not determinable from git.** The final sinks and block counts were not saved, as the draft states.

A non-converging node is not excluded. The draft reports that at the end of the logs the three nodes did not share one split point. That shows they had not agreed by 90 s. It does not show whether they would agree later.

**Fix.** Adopt the draft's proposal to save each node's sink and block count through settle and to record time-to-agreement with censoring. Before choosing the window, run a short descriptive check with a long settle (for example 10 minutes) on both engines, and fix the window from that check in a dated note before the next run. Record separately whether sinks, block counts or both failed to match.

## 3. DK-only block-count stalls

**Verdict: partly agree.** The stalls are correctly kept as host-outage candidates in the Amendment 26 report. The draft's statement that they "stay node-state stalls" is acceptable only if it does not mean host causes are ruled out.

Definition, from the committed collector: a block-count stall is one node's `blockCount` not increasing for at least 10 s, checked on the 2 s sampler.

Committed evidence:

- Stalls: DK t2 13, DK t3 3, DK t4 8, DK t5 17. DK t1 and all GD trials: 0.
- Sampler: 149 node samples per trial, 0 failed samples, 0 sampler-gap events, maximum sampler interval 2.1 s. Host samples every 5.76-5.89 s at most. No unexpected process exit. This is from the report; the underlying files are not committed.
- OS events were informational application events only.

Assessment:

- **Sampling artefact:** unlikely if the reported sampler timing is right. With samples about every 2 s, a flat count over at least 10 s spans about five samples, so one slow RPC call would not create it. This rests on the report's summary, which cannot be rechecked here.
- **Miner starvation:** the draft's stall-interval found rates do not show a drop during stalls, except DK t3. This is weak evidence against miner starvation as the cause of the stalls, and it is not in git.
- **Host causes:** not ruled out. There is no per-logical-processor CPU, no record of processor clock or throttling, and no time-jump check in the committed report. Host CPU reached 85-90% in the DK stall trials, and the public TN14 miner used about 8 cores with full affinity. Missing telemetry does not rule host causes out.
- **Real DK behaviour:** possible, since the stalls occur only in DK trials and in the DK trials with high CPU and tips. Not established.

**Fix.** Keep the stalls in Tier H2 as host-outage candidates. In the draft, replace "stay node-state stalls" with wording that says they remain host-outage candidates until a dated review cites the host evidence. Add per-logical-processor CPU and a wall-clock versus monotonic time check to future host capture. Commit sanitized stall timestamps with the host CPU and processor queue at those times.

## 4. Statistics

**Verdict: agree** with the reported values.

Recomputed from the committed CSV with exact two-sided Mann-Whitney (full enumeration, midranks, doubled smaller tail) and Holm:

| Endpoint | Raw p | Holm p (4) |
|---|---:|---:|
| Max tips | 0.03968 | 0.07937 |
| Average lag | 0.42063 | 0.42063 |
| CPU ms/block | 0.00794 | 0.03175 |
| Absolute CPU | 0.00794 | 0.03175 |

- The order matches the pre-registered seed 2027010126 (checked by regenerating it).
- The family is the four pre-registered primary endpoints. Family size 4 is correct.
- The exact Mann-Whitney test is a permutation test on ranks and is appropriate for 5 versus 5.
- Two-sided was pre-registered. It is the conservative choice.
- At 5 versus 5 without ties, the attainable two-sided p-values start at 0.00794, 0.01587, 0.03175, 0.0556. With Holm across 4, only the minimum raw p can give Holm p < 0.05, because 4 × 0.01587 = 0.0635. So a Holm pass at this sample size requires complete or near-complete separation.
- The two passing endpoints are both CPU measures, and they are closely related. The reading rule needs 3 of 4, so the result is mixed, as reported. The core node-state count is 4 of 5 DK and 0 of 5 GD.
- Found BPS p = 0.03175 is a pre-registered rate check, not a primary endpoint, so it is not part of the Holm family. If it were added, Holm across 5 would give 0.095 for found BPS and for max tips, and 0.0397 for both CPU endpoints. This does not change the reading, but the rate check should stay labelled as a reporting rule.
- Power: in a small simulation with normal data, 5 versus 5 reaches raw p < 0.05 in about 20% of runs for a shift of 1 standard deviation, and reaches the Holm-eligible minimum p in about 7%. For 2 standard deviations the figures are about 68% and 39%. So 5 versus 5 is powered only for large, nearly separated effects. MC-18 target (b) asks for at least 10 trials per engine for decisive arms. At 10 versus 10 the minimum two-sided p is about 0.000011.
- CPU ms/block divides node CPU by node 1's block count after settle. Realized BPS is also based on that count, and no trial settled. Absolute CPU does not depend on the block count, and it separates the engines completely as well, so the CPU result does not depend on this choice.

**Fix.** Keep the reported statistics. State in the report that at 5 versus 5 only the minimum p can pass Holm across four endpoints, and that the two passing endpoints are both CPU measures. Plan the confirmatory comparison at 10 or more trials per engine, as MC-18 target (b) asks.

## 5. Amendment 27 draft

**Verdict: partly agree.**

**Rate matching.** The draft proposes matching found BPS between DK and GD, for example by a miner-side rate cap or template pacing chosen from the Amendment 26 found rates.

- Found BPS is an outcome. Section 1 shows the gap is absent in the first 60 s and appears with DK load. If the lower DK found rate is caused by DK backpressure, lowering the GD rate to match it removes part of the engine effect being measured. If it is caused by host contention, matching hides that too.
- Choosing the cap from the Amendment 26 found rates uses the outcome of the run being followed up. That is acceptable only if the rule is fixed before the next run and applied equally.
- Real proof-of-work miners do not have a set offered block rate. A cap changes the offered hash rate. The offered input should be recorded (miner threads, miner CPU, and found counts per miner over time).

**Fix.** Keep identical miner settings for both engines, which already matches the offered input. Treat found BPS as an outcome and report it for the first 60 s and the whole window. If a controlled offered rate is wanted, use a rate-limited block source with the same offered rate for both engines, pre-registered as a separate arm, and do not tune it to the observed DK found rate.

**Public TN14 load.** The public TN14 node and miner run on the desk with full affinity and must not be touched. The draft notes that the public miner used about 7.98 cores, but it does not discuss this as a confound or propose a control.

From the committed CSV, the public TN14 miner used 2395.0-2397.1 CPU seconds per trial, and the public node 37.95-46.38 CPU seconds. The miner figure is about 7.98 cores over a 300 s window. The load was nearly constant across trials, and DK versus GD differences in these covariates are not significant (public node p = 0.15, public miner p = 0.10). So in this run the public load does not look like a differential confound between engines. It does reduce headroom: host CPU reached 90.5% in DK t2. Because the public processes have full affinity, they can run on the node processors 0-11 and the miner processors 12-15. Without per-processor data, overlap cannot be checked.

**Fix.** Do not change the affinity of the public processes. Keep recording per-trial public TN14 CPU as a covariate, and add per-logical-processor CPU so overlap with the private processors can be seen. Interleaving already balances slow drift. A Mini replicate can be a useful check, but Mini also runs a public TN14 node and miner, so it is not a load-free host. Treat the shared public load as a stated scope condition.

**Settle fix.** Agree with saving per-node sink and block count, recording time-to-agreement with a short hold, and reporting censored durations. Size the window from a descriptive long-settle check, fixed before the next run. Keep settle and agreement out of the primary endpoints.

**Stop rules.** The draft has no stop rules. Add the existing ones: desk disk floor, host-capture required before a trial, topology gate, marker mismatch handling, and no exclusion of trials for rate. Add a rule for what happens if the public TN14 load changes sharply during a trial.

**Primary endpoints.** The draft does not name primary endpoints. MC-24 requires node-state primary endpoints, with route-full secondary. State that the Amendment 26 primary family stays unchanged: max tips, average block-count lag, CPU ms/block and absolute CPU, with settle and time-to-agreement reported separately.

## Top fixes before finalizing Amendment 27

1. Do not match found BPS by tuning miner rates from the Amendment 26 outcomes. Keep identical miner settings, report found BPS as an outcome for the first 60 s and the whole window, and if a controlled rate is needed, pre-register a separate arm with the same offered rate for both engines.
2. Keep the DK-only block-count stalls as host-outage candidates (H2), and add per-logical-processor CPU and a clock-jump check so host causes can be tested. Commit the sanitized series, stall times and host summaries so the diagnostic can be rechecked.
3. Fix the settle change: save per-node sinks and block counts through settle, record time-to-agreement and censoring, and size the window from a descriptive long-settle check fixed before the next run. Also state the unchanged node-state primary endpoints, the stop rules, and the public TN14 load as a recorded covariate and scope condition.

## Not verified

- Per-window miner and node CPU, stall intervals, host CPU and processor queue per window, end-of-active spreads, and late-acceptance delays, because the raw files are not committed.
- The Amendment 26 harness source, which is not committed.
- Per-trial affinity, which is stated in the draft but not in the committed CSV.
