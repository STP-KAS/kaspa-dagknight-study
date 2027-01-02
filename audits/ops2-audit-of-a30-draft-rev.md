# Audit of the revised Amendment 30 confirmatory draft (bceb50d)

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Author:** TN10 ops2
- **Scope:** read-only review of committed files at bceb50d: the revised [Amendment 30 draft](../docs/amendments/amendment-30-draft-dk-confirmatory.md), `desk/a30/` (diag-0001 patch, analyzer, build, launch and pre-flight scripts, sanitized harness), and the committed Amendment 29 Stage 1 data. No desk access and no nodes were run. The analyzer self-test and extra synthetic checks were run offline.
- **Verdict:** **not ready.** The design changes are mostly in place, but the harness has not run, relay recording needed for the secondary purpose is missing, the desk builds and hashes are pending, and disagreements while nodes are still busy at 900 s have no pre-specified handling.

## 1. The six required changes from e4e6a61

| # | Required change | Status | Evidence |
|---|---|---|---|
| 1 | Fix the primary time point | **Done, with one gap** | Primary is `sinks_equal_at_fixed_settle_900s`; settle always runs 900 s in every arm; justification uses Stage 1 only. Gap: no pre-specified handling of disagreements with nodes still busy at 900 s (section 2). |
| 2 | Name the primary field and define censoring | **Done** | Field, primary sample rule (largest `t_ms` <= 900,000, within 1,500 ms, `end: true` excluded), crash rule, and censoring only for exploratory time to stable agreement are written. The legacy `settle_censored` meaning is explained and excluded from the primary. |
| 3 | Final binary hashes and launch hash check | **Partly** | The launch script checks the arm binary against `a30-binary-hashes.json` before every trial, and the harness checks the running node images. The desk builds do not exist yet, so the final hashes are pending. |
| 4 | Per-second counter identical in both builds | **Done in code, not yet verified on desk** | One patch, diag-0001, is applied to both trees by the build script. Desk counter pre-flight is pending. See section 3. |
| 5 | Minimum detectable difference | **Done** | Table for DK 40%, 46.7%, 50% and 60%, consistent with the earlier audit. |
| 6 | Analyzer committed before the first counted trial | **Done, with one defect** | `desk/a30/analyze_a30.py` is committed and its self-test passes. It does not exclude `end: true` samples when recomputing from the series (section 4). The harness writes series under its own directory names, so `--series-dir` cannot read them yet. |

## 2. Is 900 s justified?

Stage 1 facts used by the draft: the latest start of stable agreement among trials that agreed was 548 s (DK21 t3); the latest sampled sink change was about 835 s (DK t4); DK t4 and t5 were still near one core per node at the 900 s cap and ended with unequal sinks.

- **Margin.** About 65 s separate the last observed change from 900 s. That is short compared with the gaps between the late changes themselves (DK t4 changed at about 219 s, 575 s and 835 s). Stage 1 gives no evidence that processing had finished by 900 s in those trials, because the nodes were still busy at the cap.
- **Still "not finished"?** Yes, possibly. A fixed time removes the mixture of measurement times, but a baseline trial that is still working through a backlog at 900 s can still be counted as disagreement because it had not finished. The endpoint then measures agreement within 900 s, not eventual agreement.
- **Longer settle?** Stage 1 has no observation beyond 900 s, so no longer time can be justified from data. Lengthening settle would also lengthen an already long run (about 15 h). I do not require a longer settle.
- **Data-informed choice.** Choosing 900 s from Stage 1 is acceptable. Stage 1 is not part of the A30 sample, and the choice is written down before any A30 trial. It should be described as chosen from Stage 1, which the draft does.
- **Required handling.** Keep 900 s as the primary, and pre-specify how `busy_at_fixed_time` is used: report, per arm, disagreements at 900 s split by busy and not busy, and add a sensitivity analysis in which disagreements with `busy_at_fixed_time` true are treated as unknown (best and worst assignment). State that a confirmatory claim describes agreement by 900 s. At present `busy_at_fixed_time` is only an exploratory count.

## 3. diag-0001 patch

- **Identical for both builds:** yes. The build script applies the same patch file to `9e26640` and to `9e26640` plus v2.1. The patch SHA-256 matches the value named in the draft. It applies cleanly to `9e26640`.
- **Consensus effect:** none expected. The patch changes only `consensus/src/pipeline/monitor.rs`. The monitor wakes every 1 s instead of every 10 s, reads `counters.snapshot()`, which loads atomic counters, and writes one info line. It does not write consensus state. The existing 10 s summary still runs every tenth tick, because the other nine ticks `continue` before it. `TickService::tick` is only a timeout on the shutdown signal, so the shorter interval does not change other services. Shutdown detection can be delayed by at most the remaining part of a 1 s wait instead of a 10 s wait, which affects exit timing only.
- **Cost:** one wake-up and one log line per second per node, plus the snapshot reads. That is small, but it is not zero, and log volume grows over a 1,200 s trial. Overhead is to be measured in pre-flight, which is still pending. All arms use the same patch, so the comparison is not biased by it.
- **Build trap:** the build script uses a separate target directory per build, cleans `kaspa-consensus`, checks that both binaries contain the `A30PROC` marker and that only the v2.1 binary contains the post-sink line, and fails if the two hashes are equal. That addresses the stale-library case.

## 4. Analyzer

`python3 desk/a30/analyze_a30.py --selftest` passes all 19 checks, offline, with synthetic data only.

Checked against the draft:
- Primary field is `sinks_equal_at_fixed_settle_900s`. The test is one two-sided Fisher exact test, DK21 vs DK, alpha 0.05, with confirmatory improvement only when p <= 0.05 and DK21 is higher. GD is descriptive.
- Crash or missing sink: counted as disagreement, listed separately, and repeated without those trials as a sensitivity analysis.
- No usable sample: a counted trial with a null primary makes the analyzer refuse, unless `--allow-incomplete` is given; then it is left out of the denominator. The best/worst missing-slot sensitivity is computed only for DK21 and DK.
- Pre-flight, interrupted and replaced rows are not counted.

**Defect:** the draft says samples with `end: true` are not used. The harness excludes them, but `derive_from_series` in the analyzer does not. In a synthetic series where the last loop sample at 899,200 ms had unequal sinks and an `end: true` snapshot at 900,000 ms had equal sinks, the analyzer recomputed the primary as true and replaced the row value. With the harness loop as written, the end snapshot is normally after 900 s, so this may not occur in practice, but the analyzer should follow the written rule. Also, when `--series-dir` is given and a trial's series file is absent, the row value is used without a note.

## 5. Build-trap claim

Confirmed from committed Stage 1 data. In `desk/a28-v21/stage1/a28_v21_stage1.sanitized.jsonl`, `node_bin_sha256` starts with `648F33FC` in all five DK21 trials and with `4C34B5FC` in all five DK and all five GD trials. The launch hashes recorded in every row list both binaries with those prefixes.

Post-sink calls and fallbacks are present only in the DK21 arm: DK21 trials have 1,950 to 2,973 post-sink calls and 0 to 4 fallbacks each (t1 4, t2 3, t3 0, t4 1, t5 1). DK and GD trials have 0 post-sink calls. The host-capture file `dk21-post-sink-summary.csv` lists only DK21 rows. DK21 t3 has no fallback but 2,625 post-sink calls, so the v2.1 code ran there too. Stage 1 therefore used different binaries for DK21 and the baseline, and the build trap does not affect it.

## 6. Harness gaps

The draft lists these as open, and the harness has passed a syntax check only.

| Gap | Before launch | Reason |
|---|---|---|
| Relay recording through settle | **Required** | Late relay batches during settle are the evidence used to separate deferred processing from churn. The proxy series is currently sampled only in the active-window loop. |
| Relay arrival and processing timestamps per block | **Required** | Without them, a sink change cannot be tied to a block arrival or to processing. Per-second processed counts help, but arrival time is what separates a late batch from a change without new input. If per-block arrival cannot be recorded, say so and state which proxy-level timing replaces it. |
| Per-direction proxy totals during settle | **Required** | Needed to see whether and in which direction relay traffic continued during settle. The proxy status already exposes a `dirs` field during the active window. |
| Series directories matching `--series-dir` (`<trial_id>/`) | **Required** | The analyzer's recomputation of the primary from the series is the check on the harness value. The harness writes `<arm>_<mode>_<delay>ms_t<trial>`. |
| Harness run in pre-flight, one short trial per arm | **Required** | The fixed 900 s loop, primary sample, busy flag and counter parsing have not been exercised. |
| Desk builds, hashes, counter pre-flight, overhead measurement | **Required** | Already listed as open in the draft. |

Nice to have: node-side timestamped sink-change events, to catch changes that reverse between 1 s samples.

## 7. Required before launch

1. Pre-specify the handling of disagreements at 900 s with `busy_at_fixed_time` true: report them separately per arm, and add a best/worst sensitivity analysis treating them as unknown.
2. Make the analyzer exclude `end: true` samples when recomputing the primary, and note when a series file is missing.
3. Close the harness gaps marked required in section 6, and run the per-arm pre-flight.
4. Build both diagnostic binaries on desk, record their hashes, and pass the counter pre-flight and the overhead measurement.
5. Cross-audit this revision, as the draft's own pre-flight list requires.

## 8. Nice to have

- Describe 900 s explicitly as agreement by 900 s in the reporting section.
- Record node-side sink-change timestamps if available.

STP-KAS
