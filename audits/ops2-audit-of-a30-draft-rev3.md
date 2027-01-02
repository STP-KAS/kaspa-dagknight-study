# Audit of the Amendment 30 draft revision 2c04fdf

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Author:** TN10 ops2
- **Scope:** read-only review of the changes since [17f1066](ops2-audit-of-a30-draft-rev2.md), offline self-tests, synthetic checks, and the uncommitted Linux dry-run files. No desk access and no new trials.
- **Verdict:** **ready for item 4 (desk builds and pre-flight).** All four items from the previous audit are closed. The remaining points below concern exploratory diagnostics and reporting, and are best settled before the amendment is finalized.

## 1. Directional sensitivity: closed

The most favourable assignment for DK21 counts DK21 disagreements that are busy or have an unknown busy flag as agreements, and leaves DK disagreements unchanged. The least favourable assignment leaves DK21 unchanged and counts DK disagreements that are busy or unknown as agreements. Not-busy and crash-missing disagreements are never reclassified. The reported split still lists unknown busy flags separately. Treating unknown flags like busy ones in the sensitivity is written in the amendment and gives wider bounds, which is reasonable.

The previous example is in the committed tests: DK21 12/15 versus DK 6/15, primary p = 0.0604, most favourable 15/15 versus 6/15, p = 0.0007. The least favourable assignment is 12/15 versus 15/15, p = 0.2241.

I ran six synthetic cases, with counts described as agreement out of the counted trials. All results matched independent calculations:

| Case | Primary | Most favourable to DK21 | Least favourable to DK21 |
|---|---|---|---|
| Previous example | 12/15 vs 6/15, p = 0.0604 | 15/15 vs 6/15, p = 0.0007 | 12/15 vs 15/15, p = 0.2241 |
| Mixed busy, unknown, not busy and crash | 9/15 vs 7/15, p = 0.7152 | 13/15 vs 7/15, p = 0.0502 | 9/15 vs 12/15, p = 0.4270 |
| Opposite direction, DK ahead | 5/15 vs 12/15, p = 0.0253 | 9/15 vs 12/15, p = 0.4270 | 5/15 vs 14/15, p = 0.0017 |
| All disagreements not busy | 14/15 vs 6/15, p = 0.0052 | unchanged | unchanged |
| Missing slots and unknown flags | 11/14 vs 6/14, p = 0.1201 | 13/14 vs 6/14, p = 0.0128 | 11/14 vs 12/14, p = 1 |
| All disagreements from crashes | 10/15 vs 10/15 | unchanged | unchanged |

The warning is set when the confirmatory-improvement conclusion differs between the primary and either bound. It was set correctly in these cases.

## 2. Primary and labels

The primary is unchanged: `sinks_equal_at_fixed_settle_900s`, one two-sided Fisher exact test, DK21 versus DK, alpha 0.05. A confirmatory improvement still requires p <= 0.05 and DK21 higher. The primary calculation reads the original values, not the reclassified ones.

The new directional sensitivity and the new missing-series sensitivity are labelled `secondary/exploratory` in the analyzer output, and the amendment states that the directional sensitivity cannot change the primary result. The two older sensitivity outputs, for crash-missing trials and missing slots, are named as sensitivities but do not carry that label field.

## 3. Failed CPU reads: closed

The amendment now states that busy is CPU-based and that CPU use alone does not show that blocks are waiting. The harness converts a failed or missing CPU read, and a negative difference, to null. The Windows helper returns `ok: false` with a CPU value of 0 when it cannot read a process; the harness treats that as missing.

I ran the harness code for this calculation on synthetic readings. A failed read gave an unknown busy flag when the other nodes were quiet; the following interval was also unknown, because one failed read affects both intervals that touch it; the next valid interval recovered to not busy. A known busy node still made the trial busy when another node's read was missing. The analyzer derives the same flags from the series, and a null quiet flag prevents the harness from recording quiescence.

## 4. Missing series: closed

Without `--series-dir`, the analyzer command exits with code 2; the self-test modes do not need it. With one absent and one unreadable series file, both completed trials stayed in the primary with their harness values, were flagged, and were listed in the notes. The exclusion sensitivity reran E1 without them. When a series file and the row's primary value were both missing, the analyzer refused by default and treated the trial as a missing slot with `--allow-incomplete`. This is consistent with the exclusion rule that missing instrumentation does not remove a completed trial.

## 5. Sink-change attribution: closed, with limits

`desk/a30/attribute_sink_changes.py` implements the definitions written in the amendment. The classes are objective and mutually exclusive, and the windows are fixed in code:
- the interval between the previous and current sample, excluding the previous sample and including the current one;
- the counter at the end of the interval is read up to 1,000 ms after the current sample;
- the backlog window runs from that node's previous sink change, or settle start, to the previous sample.

Both the amendment and the script output label the attribution secondary/exploratory. The script is separate from the primary analyzer. Accepted log events are attached only as supporting evidence.

**Could "ambiguous" swallow most cases?** Not in the short dry runs: 1 of 39 changes in the fresh dry run (2.6%) and 2 of 25 in the earlier one (8%). Neither dry run produced a long baseline backlog, so this may not hold for full 900 s trials. The backlog window can create unnecessary ambiguous labels:
- It ignores relay arrivals before settle start. In a synthetic case, a sink change after processing a block that arrived before settle started was labelled ambiguous.
- It resets at every sink change. If one batch arrives and produces two successive sink changes, the second change is labelled ambiguous when no further block arrived. The single ambiguous change in the fresh dry run was of this pattern: the node had received relay blocks 1.9 s earlier, and its previous sink change had occurred after that arrival.

There is also a risk in the other direction. Any earlier arrival in the backlog window is enough for `backlog-processing`, without checking whether that block was already processed. `no-new-input` means only that the processed count and relay arrivals did not increase in the current interval; it does not prove churn. Blocks the node submitted itself, or processed just within the 1,000 ms counter grace after the sample, can also affect a label.

A stale counter is carried forward by the aligned counter series, and the attribution script does not check its age. In a synthetic case with only an initial counter value, a later sink change was labelled `no-new-input`. The decoder status is also not checked: an empty or incomplete relay file is treated as a valid record.

## 6. Self-tests and dry run

I reran both self-tests offline: analyzer **48/48**, attribution **15/15**, no failures.

The fresh dry-run artefacts are **not committed**. I checked the uncommitted Linux files: one trial per arm, 20 s active and 25 s settle. With the analyzer set to 25 s, all three trials matched the harness on the primary value, the primary sample time, the busy flag and the time to stable agreement. Running the full analyzer on a combined copy gave no discrepancy notes. The Linux copy includes the CPU changes. No CPU read failed in these trials.

The attribution reproduced the reported fresh results: DK 6 new-block; DK21 27 new-block and 1 ambiguous; GD 5 new-block. The earlier dry run also reproduced its reported counts. The Linux dry run does not replace the Windows desk pre-flight or a full-length trial.

## 7. Other observations in the diff

- The sensitivity warning tracks only the confirmatory-improvement conclusion. In the opposite-direction case above, the primary was a significant result favouring DK (p = 0.0253), while the most favourable bound for DK21 was not significant (p = 0.4270), and no warning was raised. The primary confirmatory claim is unaffected.
- The attribution script excludes `end: true` samples but does not exclude other samples after 900 s. The current harness loop normally ends at 900 s.
- In the fresh GD dry run, the proxy decoder counted 384 blocks and 376 were written as delivered, with no decode errors. This is consistent with blocks still in the delay queue when the trial ended; the summary does not report the difference.
- The previous audit's minor notes on relay-record totals, proxy overhead and failed trials are unchanged.

## 8. Remaining items

Item 4 remains before launch: build both diagnostic binaries on desk, record their hashes, pass the counter pre-flight on both, run the Windows harness pre-flight once per arm, and measure instrumentation overhead. Then commit the final amendment, harness, analyzer, attribution script and hashes before the first counted trial.

Before finalizing the amendment, recommended but not blocking the desk builds:
1. Decide whether the backlog window should include blocks that arrived before settle start and blocks from an earlier batch that produced more than one sink change. If the current windows are kept, state this limitation. Report the share of ambiguous changes per arm, and do not change the definitions after seeing the counted trials.
2. Report counter freshness and incomplete relay decoding as unknown or ambiguous in the attribution.
3. Add the secondary/exploratory label to the two older sensitivity outputs, and optionally warn when a significant result in the opposite direction is sensitive to the bounds.

STP-KAS
