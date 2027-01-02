# Audit of the Amendment 30 confirmatory draft (2b640a6), with checks of fbf618e and 7c87964

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Author:** TN10 ops2
- **Scope:** read-only review of committed data. [`docs/amendments/amendment-30-draft-dk-confirmatory.md`](../docs/amendments/amendment-30-draft-dk-confirmatory.md) (2b640a6), [`docs/amendments/amendment-29a-deviation.md`](../docs/amendments/amendment-29a-deviation.md) (fbf618e), and the stage 1 host capture (7c87964). No desk access and no new trials.
- **Verdict on the A30 draft:** **ready with changes.** The design is sound in outline: fresh trials, fixed n, one primary test, no interim look. Several definitions must be fixed before launch, listed below.

## 1. Was fbf618e committed before any stage 2 data?

Yes, as far as the repository shows. fbf618e was committed at 13:32:55 Brussels on 2 Jan 2027 and adds only `docs/amendments/amendment-29a-deviation.md`. No commit in the repository adds Amendment 29 stage 2 data or a stage 2 report, and there are no other branches. The later commits are 7c87964 (13:35:33, stage 1 host capture) and 2b640a6 (13:36:56, A30 draft). The note itself says stage 2 was still running and its author had not read any stage 2 results. Commit times are author and committer times in git, which show order but cannot prove when results were viewed.

The note records the stage 2 extension as a deviation, keeps stage 1 as the confirmatory analysis (inconclusive), labels stage 2 exploratory and stand-alone, keeps the pooled n=10 descriptive only, keeps DK t4 and t5, and requires a fresh pre-registered run for any confirmatory claim. This matches the recommendation in [02a2349](ops2-audit-of-a28-stage1-and-v21.md).

## 2. Stage 1 host capture (7c87964) and the host-outage rule

The commit adds host summaries and host samples for all 15 stage 1 trials, per-second active, settle and proxy series, and derived CSVs for DK t4/t5.

Checked directly:
- All 15 captures have status `completed`, 0 failed sampler samples, 0 write errors, and a maximum host-sample interval of 5.9 s, with no gap over 10 s.
- All 7 processes in every trial exited as `planned`.
- DK t4 and t5: minimum free RAM 11.0 and 11.2 GB, maximum processor queue 11 and 2, maximum disk queue 6 and 4, minimum free disk 35.7 and 32.8 GB. Mean host CPU during settle was about 49% in both, the same as the other DK trials.
- Background public TN14 load was present in every trial (about 7.98 miner cores).
- OS events are warning-level entries from one application provider, present in all trials, plus one DistributedCOM warning in DK t1.
- The JSONL records 0 clock jumps over 500 ms in all trials.

**Is the host question closed for DK t4/t5?** Yes for a host outage. The committed capture shows no stall, gap, unplanned exit, memory pressure or clock jump in either trial, and their host load is within the range of the other trials. The sustained node CPU during settle is a separate question about what the nodes were computing, and the addendum correctly leaves it open. It is not evidence of a host outage.

**Addendum on sink changes.** The sink-change CSV lists 5 changes (t4: n2 at 219 s and 835 s, n3 at 575 s; t5: n3 at 485 s, n2 at 640 s). None returned to a previously sampled sink, and each is within about 1 s of acceptance log lines. I reproduced the settle-series picture: DK t4 and t5 never had equal sinks in any of 894 settle samples, and nodes stayed near one core per minute through the cap, except DK t4 node 2 in the last minute. The addendum's reading, deferred processing rather than visible churn, is consistent with this. One caveat in the CSV: the processed-block log is periodic, so "processed between samples = 0" cannot show that no block was processed in that second. That is exactly why A30 requires a per-second processed-block counter.

## 3. A30 draft audit

### 3.1 Primary comparison and family

- The primary is **DK21 vs DK baseline**, one **two-sided Fisher exact test** on `settle_end_sinks_equal`, alpha 0.05, with a confirmatory improvement only if p <= 0.05 and DK21 is higher. GD is a descriptive control and does not enter the primary test.
- With one primary test, no multiplicity correction is needed for the primary. E2 and E3 are secondary with Holm across those two only.
- If a confirmatory statement about GD were ever wanted, it would need its own pre-specified family. As written, the family is one test, which is fine.
- One ambiguity: a crash with a missing final sink counts as disagreement. That is conservative for the arm that crashes, but it mixes node failure with disagreement. Pre-specify that such trials are also reported separately.

### 3.2 Power

Exact power of the two-sided Fisher test at alpha 0.05, n = 15 per arm, computed by enumeration:

| DK agreement | DK21 agreement | Power, n=15 | Power, n=10 |
| ---: | ---: | ---: | ---: |
| 40% | 100% | 0.991 | 0.834 |
| 40% | 95% | 0.886 | 0.633 |
| 50% | 100% | 0.941 | 0.623 |
| 50% | 95% | 0.736 | 0.431 |
| 50% | 90% | 0.536 | 0.295 |
| 60% | 100% | 0.783 | 0.367 |
| 60% | 95% | 0.519 | 0.238 |
| 70% | 100% | 0.485 | 0.150 |
| 40% | 80% | 0.447 | 0.253 |

These match the draft's table where they overlap. The actual type I error is about 0.016 at equal rates, because the exact test is conservative.

Plausible baseline rates: A28 stage 1 DK 2/5 (40%), Run 29b DK 5/10 (50%), pooled 7/15 (47%). DK21 and GD were 5/5 in stage 1, and GD 10/10 in Run 29b.

Minimum detectable DK21 rate for 80% power at n=15: about 93% if DK is 40%, about 97% if DK is 50%. If the baseline agreement rate is 60% or higher, even DK21 at 100% gives less than 80% power (0.783 at 60%, 0.485 at 70%).

So n=15 is adequate only if the effect is large, roughly a 45–55 percentage-point difference. The draft says this honestly. It should also state the minimum detectable difference explicitly.

### 3.3 Is "sinks equal at settle" still the right primary?

Settle ends by the `vp-quiescence` gate or at the 900 s cap, so the primary is measured at different times in different trials. In stage 1:
- DK21 reached quiescence after about 94–624 s and agreed 5/5.
- DK baseline t2 and t3 reached quiescence and agreed; DK t1 reached quiescence (about 294 s) but ended with unequal sinks, so disagreement is not only a matter of running out of time.
- DK t4 and t5 hit the 900 s cap while still near one core per node, with unequal sinks, and their last sink changes came late (about 835 s in t4, about 640 s in t5).

Given the addendum, a disagreement at the cap can mean "not finished" rather than "will never agree". The endpoint still answers a practical question, whether the nodes agree when settle ends under this rule, but it mixes finishing time with agreement.

Recommendation:
- Keep a single primary, but define it at a **fixed settle time** that is the same for every trial, for example agreement at 900 s after mining stops, with every trial's settle run to that time regardless of quiescence. Justify 900 s from the data: it is the current cap, and in stage 1 the DK21 trials that agreed did so by 64–548 s of stable agreement, while DK t4/t5 were still changing after 600 s.
- Add, as exploratory, time to first stable sink agreement with censoring at the fixed time, and whether each node was still busy (CPU) at that time.
- If the fixed-time design is not adopted, keep the current endpoint but pre-specify that disagreements at the cap with nodes still busy are reported separately, and add a sensitivity analysis treating them as unknown.

Also note that `settle_censored` in the stage 1 JSONL does not match the vp-quiescence outcome (for example DK21 t2 is marked censored but reached vp-quiescence). The host-capture README explains a similar mismatch for `settle_timeout`. A30 should define exactly which field is the primary and how censoring is recorded.

### 3.4 Interleaving, seeds, stop rules, exclusions, host handling

- **Interleaving:** balanced blocks of three, one trial per arm, seed `2027010230`. I regenerated the schedule and it matches the draft exactly, with each arm five times in each position.
- **Seeds:** the schedule seed and the permutation seed for secondary tests are named. Miner or node randomness is not seeded, which is normal, but say so.
- **Stop rules:** no interim efficacy analysis, no extension. Good. Safety stops (disk guard, free space) are defined.
- **Exclusions:** no outcome-based exclusion; every completed trial is kept. Replacement only for documented host outage, disk-guard stop or launch error, at most one per slot, with best/worst sensitivity if a slot stays missing. Good.
- **Host handling:** "any gap or interruption is classified as a host outage first" is stated, and host capture runs through settle. Require that the host-capture files are committed with the report, as was done for stage 1 in 7c87964.
- **Builds:** DK baseline is named (rusty-kaspa 9e26640, Amendment 29 hash), and DK21 is named (same plus v2.1 patch 15aba96, Amendment 29 hash). But the draft allows diagnostic changes for the processed-block counter, which would change both hashes. The final hashes are to be recorded before launch, which is right, but the final text must name them.
- **Processed-block counter:** required to be identical in both builds, diagnostic only, with tests. The draft says the run must not start if only a 10 s source is available. Good. Add a launch check that compares the running binary hashes with the committed ones for every trial.
- **Logging:** all arms use the same log level, which removes the Amendment 29 difference. Good.

### 3.5 Secondary endpoints and open choices

- E2 and E3 are labelled secondary, with Holm across the two. They should also be labelled exploratory or secondary consistently in the report.
- Diagnostics (sink-change classification, high-CPU unchanged periods, fallback rates) are descriptive. Good.
- Open choices to close:
  - the exact primary field and time point (3.3);
  - the final binary hashes after instrumentation;
  - the definition of "stable" agreement for any time-to-agreement diagnostic;
  - the Mann-Whitney method is specified as exact if feasible, otherwise Monte Carlo with a named seed, which is acceptable;
  - how a missing final sink from a crash is reported (3.1).

## 4. Required changes before launch

1. Fix the primary time point: either agreement at a fixed settle time, the same for all trials, with the length justified from stage 1, or keep end-of-settle and pre-specify separate reporting and a sensitivity analysis for disagreements at the cap while nodes are still busy.
2. Name the exact primary field and define how censoring and quiescence are recorded, since the stage 1 fields are inconsistent.
3. Record the final SHA-256 hashes of the baseline and DK21 builds after any diagnostic counter change, and check the running binary hash against them at every trial launch.
4. Implement the per-second processed-block counter identically in both builds, and confirm in pre-flight that it is per-second. Do not launch on the 10 s log totals.
5. State the minimum detectable difference at n=15 in the power section.
6. Commit the analyzer before the first counted trial, as the pre-flight list already requires, and make sure it implements the final primary definition.

## 5. Nice to have

- Add time to stable sink agreement with censoring, and busy-at-time flags, as exploratory diagnostics.
- Report crash-related missing sinks separately from genuine disagreement.
- State that miner and node randomness is not seeded.
- Commit host-capture files with the report.
- Label E2 and E3 consistently as secondary/exploratory.

STP-KAS
