# Audit of the Amendment 30 draft revision 6cc60c5

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Author:** TN10 ops2
- **Scope:** read-only review of the changes since [fcec3c7](ops2-audit-of-a30-draft-rev.md), offline runs of the analyzer on synthetic data, and the uncommitted Linux dry-run files available on the Linux box. No desk access and no new trials.
- **Verdict:** **changes needed** before item 4 and launch. The analyzer fixes and the relay recording are confirmed. The best/worst sensitivity analysis does not compute the extreme assignments for the DK21 versus DK comparison.

## 1. Busy, not-busy and unknown disagreements: partly closed

The analyzer splits disagreements at 900 s per arm into busy, not busy and unknown, with trial identifiers and counts, and lists crash-missing trials among them. This matches the revised amendment.

**Definition of busy.** `busy_at_fixed_time` is defined before launch and is objective: at least one node had a `kaspad` CPU delta of 50 ms or more in the primary sample. It is **not** derived from the per-second processed-block counter. CPU use does not necessarily mean that blocks are waiting to be processed: the sustained CPU in Stage 1 DK t4 and t5 is still unexplained. The flag also uses a single one-second sample.

**Primary test.** The primary remains one two-sided Fisher exact test, DK21 versus DK, at alpha 0.05, on `sinks_equal_at_fixed_settle_900s`. The amendment says the primary stays agreement at 900 s and that a confirmatory claim describes agreement by 900 s. The sensitivity cannot change which result is reported as the primary. It is labelled "Sensitivity analysis" in the amendment and written to `sensitivity_busy_disagreements` by the analyzer. Neither explicitly calls it secondary/exploratory; adding that label would make the distinction uniform with E2 and E3.

**Best and worst are not the bounds for the comparison.** In the reported "best" assignment, every busy disagreement in **both** arms becomes agreement. In the reported "worst", every busy disagreement stays a disagreement, which is identical to the primary. The assignment most favourable to DK21 makes DK21 busy disagreements agreements and leaves DK busy disagreements as disagreements. The least favourable one does the reverse. The existing missing-slot sensitivity already uses directional assignments.

A synthetic run with all disagreements marked busy, DK21 12/15 and DK 6/15:
- primary: p = 0.0604, no confirmatory improvement;
- reported "best": 15/15 versus 15/15, p = 1;
- reported "worst": 12/15 versus 6/15, p = 0.0604;
- the analyzer reports that the conclusion does not differ between best and worst;
- actual most favourable assignment: 15/15 versus 6/15, p = 0.0007, which would be a confirmatory improvement.

So the check can fail to warn that the conclusion depends on unfinished trials.

Disagreements whose busy flag is unknown remain disagreements in both assignments. This is documented, but they are also unknown.

## 2. Analyzer fixes: closed

`python3 desk/a30/analyze_a30.py --selftest` passes 34 of 34 checks offline. The committed tests include the previous case, in which an `end: true` snapshot at 900,000 ms follows an unequal last loop sample, and the reverse case. I reran my original timing (unequal sample at 899,200 ms, equal `end: true` snapshot at 900,000 ms) through the full analysis: the primary stayed disagreement.

With a `--series-dir` and one missing series file, the analyzer refuses by default and names the trial and `series_file_missing`. With `--allow-incomplete`, it ignores the row value, leaves the trial out of the primary denominator, and includes it in the missing-slot sensitivity. An unreadable file is tested the same way in the self-test.

## 3. Harness relay recording and layout: closed in code

- The new proxy continues recording through setup, active and settle. Its delay sampling and FIFO scheduling are the same as in the previous proxy; the additions decode and write records.
- It writes per-block records for full block messages on all six directions, with the time the proxy received the block and the time it forwarded it. The harness replaces block hashes with trial-local labels.
- The harness samples per-direction proxy statistics every second through settle and writes per-direction differences between settle start and end.
- Each trial writes to `LOGROOT/<trial_id>/`, which matches the analyzer's `--series-dir`.
- All committed JavaScript files in `desk/a30/` pass a syntax check.

**Dry run.** The dry-run artefacts are **not committed**. I checked the uncommitted Linux files as supplementary evidence: one trial per arm, 20 s active and 25 s settle. With the analyzer's fixed time set to 25 s, all three trials reproduced the harness values for the primary, the primary sample time, the busy flag and the time to stable agreement. Relay blocks were recorded during settle in all three (120, 139 and 121 for DK, DK21 and GD), across all six directions, with 25 settle proxy samples each. Every representative acceptance label also appeared in the proxy block records. The DK trial was run before the other two, and its decoder status file shows zero messages despite having block records; the two later trials, run with the same proxy as committed, show matching block counts and no decode errors. The dry run does not test the Windows harness or a full 900 s trial.

## 4. "Accepted" log fallback

The fallback is usable only as supporting evidence. At `9e26640`, the block event logger flushes after 1 s or after `bps * 10` events. At 10 blocks per second that is up to 100 events. It groups relayed and locally submitted blocks, and a batched line names only one representative block, which for a mixed line is a submitted block.

- In the Linux dry run, 260 of 270 acceptance lines were batched, with up to 13 blocks per line.
- In Stage 1, lines during settle reached 100 blocks. DK t5 node 2 changed its sink between 639.4 s and 640.4 s with no acceptance logged inside that interval; the nearest acceptance lines came just after it.
- The Stage 1 addendum also noted that late acceptance logs occurred after the cumulative processed count had reached its final value. An acceptance log can therefore lag behind processing, and its timestamp is not the time a block was processed.

Per-block node-side processing timestamps are **nice-to-have**, not required for launch. The primary depends only on sink equality at 900 s. For the secondary purpose, the per-block proxy arrival times and the per-second `A30PROC` counter together show when a block was delivered and when that node's processed count advanced, to about one second, independently of the acceptance logs. The acceptance logs add counts and distinguish local submissions from relayed blocks. Use the combination as the basis for separating backlog from churn, and label acceptance data as batched and delayed. Cases that remain ambiguous should be reported as ambiguous.

## 5. Other issues in the diff

1. **Failed CPU reads can become "not busy".** The harness reads settle CPU with `x.cpu_ms || 0`, and clamps a negative difference to zero. If a CPU read is missing and no other node is busy, the trial is marked not busy. The amendment says a failed CPU read is recorded as missing, not as zero. This now affects the new disagreement split and its sensitivity analysis.
2. **The analyzer does not read the new relay records.** Its sink-change classification uses only the processed-block counter. The raw relay and acceptance files are retained, so the data will not be lost, but the events described in the amendment (relay arrivals in the same interval, relay arrivals since the previous sink change, time since the last relay arrival) are not produced by the committed analyzer. The relay records also use their own label numbering, separate from the sink labels in the settle series, so only timing can be compared directly.
3. **Missing series files conflict with the general exclusion rule.** The exclusion section says missing instrumentation in an otherwise completed trial does not remove that trial from E1. The new rule removes a completed trial from E1 when its settle series is absent, even if the row contains a primary value. The analyzer also still allows a final analysis without `--series-dir`, in which case it only adds a note.
4. **Per-direction totals count received chunks.** The proxy increments its counters when it receives a chunk, whereas block and chunk records are assigned to a phase by forward time. The final snapshot is also taken after the settle loop. In the dry run, the per-direction settle totals therefore differ from the number of forwarded chunk records marked as settle. This is explainable but should be documented.
5. **Relay status freshness and failures.** The proxy writes its decode status every 5 s and appends block and chunk records synchronously. A missing start or end proxy reading silently produces zero differences. If a node read fails, that settle iteration records the missing sink but skips the proxy sample. If a trial fails before the relay records are labelled, the raw proxy file remains in the trial directory and must not be published.
6. **Overhead and volume.** Synchronous decoding and disk writes share the proxy's event loop. In the short dry run, the relay files were about 0.53–0.63 MB per trial, with chunks stored twice (original and labelled). The desk pre-flight should measure delay and disk use on the new proxy.

## 6. Required changes

1. Change the busy sensitivity to directional bounds: most favourable to DK21, DK21 busy disagreements become agreements and DK busy disagreements stay disagreements; least favourable, DK21 busy disagreements stay disagreements and DK busy disagreements become agreements. Include unknowns in an explicitly stated way, label the sensitivity secondary/exploratory, and update the tests.
2. Record failed or missing CPU reads as missing, so that the busy flag is unknown when no node is known to be busy and at least one CPU reading is missing.
3. Reconcile the missing-series rule with the exclusion rule that missing instrumentation does not remove a completed trial from E1, and require `--series-dir` for the final analysis.
4. Before the first counted trial, commit the code that combines per-block relay arrivals, the per-second processed-block counter and acceptance events for each sink change, with fixed time windows and labels for ambiguous cases.

Previously open item 4 remains: desk builds of both diagnostic binaries, recorded hashes, counter pre-flight, the per-arm Windows harness pre-flight and the overhead measurement. The Windows pre-flight should confirm that the launcher's harness loads the committed relay proxy and its two helper modules, because the proxy path can be overridden by an environment variable.

## 7. Nice to have

- Report, alongside the CPU-based busy flag, a counter-based description of the last seconds before 900 s: changes in processed blocks and the difference between relay arrivals and processed blocks.
- Document whether per-direction totals count received or forwarded chunks, and flag failed proxy readings.
- Preserve and sanitize relay records if a trial ends with an error.
- Per-block node-side processing timestamps.
- Commit a sanitized copy of the dry-run artefacts.

STP-KAS
