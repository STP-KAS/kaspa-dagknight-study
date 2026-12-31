# Grok Bot cross-audit of Stage 9 and Stage 10 (Runs 22, 24 and 25)

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of `STP-KAS/kaspa-dagknight-study` at commit `6b82c92` (31 Dec 2026). Closed-lab devnet results on one Linux host, `rusty-kaspa@9e266408`. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream.

## 1. Scope and method

**Read:** [SUMMARY.md](../SUMMARY.md), the [Run 22](../linux/2026-12-31-run22-live-latency-audit.md), [Run 24](../linux/2026-12-31-run24-tipstorm-contention.md) and [Run 25](../linux/2026-12-31-run25-stage10.md) reports, [audits/method-challenge.md](method-challenge.md) (sections 9 and 10), the MC-16 entry in [audits/method-changes.md](method-changes.md), and the [MC-17 pre-registration](mc-17-stage10-preregistration.md). The Run 20 CSV was used only to check the single-trial figures that Run 22 audits.

**Recomputed from the committed CSVs:** [Run 22 live](../linux/2026-12-31-run22-live-latency-audit.csv), [Run 22 simpa](../linux/2026-12-31-run22-simpa-matched-delay.csv), [Run 24](../linux/2026-12-31-run24-tipstorm-contention.csv) and [Run 25](../linux/2026-12-31-run25-stage10.csv), plus the Run 25 intermediate CSV commits in git history. The scripts were plain Python 3 (standard library only).

**Statistics used:**

- Mean, sample SD and median per cell.
- Clopper-Pearson exact 95% intervals for proportions.
- Two-sided Fisher exact tests for 2x2 storm and laggy counts.
- Two-sided exact Mann-Whitney tests (full enumeration) and Cliff's delta for continuous outcomes.
- Percentile bootstrap intervals (20,000 resamples, fixed seed) for ratios of medians.
- Threshold sweeps for the storm cut (average tips above 5, 8, 10, 12, 15, 20) and the laggy cut (average lag above 50, 75, 100, 125, 150, 200), re-applying the pre-registered H1 and H2 decision rules at each cut.

**Not available in the repo:** the 2 s time series, the node and miner logs, and any per-trial merkle-root line counts. Claims that rest only on those (storm onset timing, the H3 precursor counts, the merkle-root line counts) could not be recomputed and are marked as such.

## 2. Top findings, ranked by severity

1. **The H1 "supported" verdict rests on a comparison that is not significant on its own, and on a block-rate confound check anchored to a storm-depressed baseline.** Split DK at 500 ms stormed in 1 of 5 trials, against 5 of 5 pinned (Fisher two-sided p = 0.048, which is 0.19 after a Bonferroni correction for the four Stage 10 decisions). The unpinned DK arm at 500 ms, where the miner is also not confined to the node's two cores, stormed in 2 of 5. Split and unpinned do not differ (1 of 5 versus 2 of 5, p = 1.0). The split layout also lowered the block rate of the GD control from a median of 7.50 to 4.92 blocks/s (exact Mann-Whitney p = 0.008). The pre-registered confound line of 2.90 blocks/s was 80% of the pinned DK median of 3.62, and all five pinned DK trials at 500 ms were storms. A layout that slowed block production by about a third would still pass that check.
2. **The H2 verdict at 500 ms depends on the laggy threshold, which was chosen after seeing the Stage 9 data.** With the fixed cut of 100, unpinned DK was laggy in 4 of 5 trials and pinned DK in 4 of 5, so the rule refutes H2. With a cut of 150, the counts are 2 of 5 and 1 of 5, and the same rule supports H2. Two pinned DK trials sit at exactly 149.4. With a cut of 200 the verdict is "refute" again. Pre-registering a post hoc threshold stops later tuning, but it does not make the threshold meaningful.
3. **The two unpinned DK "storms" at 300 ms are marginal, and the 300 ms comparison has almost no power.** Their average tips were 11.34 and 13.12. At a storm cut of 12 the count is 1 of 3, and at 15 it is 0 of 3. With 3 versus 5 trials, the smallest attainable two-sided Fisher p for any outcome is 0.107. The report's "neither supported nor refuted" is the right label, but no count rule on 3 trials could have decided H2 at 300 ms.
4. **The pinned layout is the outlier at 500 ms, which points to the two-core cap on node plus miner rather than to shared cores in general.** DK storms at 500 ms: pinned 5 of 5, unpinned 2 of 5, split 1 of 5. Pooling the two layouts that do not confine node and miner to two cores gives 3 of 10 (exact 95% CI 0.07 to 0.65), against 5 of 5 pinned (p = 0.026). This is a post hoc pooling and is descriptive only. It suggests that the Stage 9 pinned storms at 500 ms may overstate what an unconstrained node does at that delay.
5. **Several headline ratios are regime mixtures, and the Run 22 ratios are not distinguishable from 1.** At 150 ms in Run 22, the DK/GD ratio of medians is 3.88, with a bootstrap 95% interval of 0.17 to 218.9 (exact Mann-Whitney p = 0.70). The DK mean is 287.04 against a median of 32.06. Across all 48 DK trials in Runs 22, 24 and 25, CPU per block correlates with average tips at r = 0.94. CPU per block therefore mostly reports which regime a trial landed in.
6. **The numerical reporting is accurate.** Every summary value checked in the Run 22, 24 and 25 reports and in SUMMARY.md was reproduced from the CSVs (section 3). The `storm` column agrees with "average tips above 10" in every row of the Run 24 and 25 CSVs. The Run 25 intermediate commits only add rows, so no scored trial was dropped. MC-17 was committed at 14:58 CET, before the first Stage 10 data commit at 15:22 CET, and was never edited afterwards.

## 3. Recomputed values and agreement with the reports

### 3.1 Run 22 (median of 3 trials)

| Delay (ms) | DK median CPU ms/block | GD median CPU ms/block | Ratio of medians | Paired ratios (t1, t2, t3) | Report agrees |
| ---: | ---: | ---: | ---: | --- | --- |
| 50 | 8.74 | 48.04 | 0.18 | 0.35, 0.83, 0.18 | yes |
| 100 | 8.56 | 20.69 | 0.41 | 2.45, 0.12, 46.30 | yes |
| 150 | 32.06 | 8.26 | 3.88 | 3.88, 1.58, 24.18 | yes |
| 200 | 52.03 | 45.38 | 1.15 | 9.05, 12.33, 0.09 | yes |
| 300 | 40.31 | 27.92 | 1.44 | 2.55, 0.18, 18.43 | yes |

- DK trials with average tips above 10: 4 of 15 (100 ms trial 3, 150 ms trial 3, 200 ms trial 1, 300 ms trial 3). GD: 0 of 15, with a maximum GD average of 6.04. This matches the report.
- Those four DK trials have CPU per block of 410.67 to 958.05 ms and 1.71 to 3.00 blocks/s, matching the reported ranges.
- Proxy median delivery delay: the largest excess over the configured delay is 4.2% (300 ms, p50 up to 312.6 ms). This matches "within about 4%".

### 3.2 Run 22 simpa matched delay (3 trials per engine)

| simpa delay | DK median validation s | GD median validation s | Ratio of medians | DK parents | GD parents | Report agrees |
| ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.15 s | 0.1696 | 0.0553 | 3.07 | 2.59 | 2.55 | yes |
| 0.20 s | 0.1503 | 0.0554 | 2.71 | 2.91 | 3.05 | yes |
| 0.50 s | 2.2841 | 0.0947 | 24.12 | 5.57 | 5.88 | yes |

At 0.50 s the three DK validation times are 2.8104, 2.2841 and 1.1882 s, so the DK/GD ratio spans about 12.5 to 29.7 depending on the DK trial.

### 3.3 Run 24 and Run 25 cells

| Run | Arm | Engine | Delay | n | Storms | Laggy | Median blocks/s | Median CPU ms/block | Report agrees |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 24 | pinned | DK | 150 | 5 | 0 | 0 | 7.69 | 6.71 | yes |
| 24 | pinned | GD | 150 | 5 | 0 | 0 | 7.72 | 2.68 | yes |
| 24 | unpinned | DK | 150 | 5 | 0 | 5 | 5.52 | 92.13 | yes |
| 24 | unpinned | GD | 150 | 5 | 0 | 2 | 7.64 | 4.17 | yes |
| 24 | pinned | DK | 300 | 5 | 2 | 0 | 7.23 | 40.56 | yes |
| 24 | pinned | GD | 300 | 5 | 0 | 0 | 7.69 | 2.86 | yes |
| 24 | pinned | DK | 500 | 5 | 5 | 4 | 3.62 | 216.17 | yes |
| 24 | pinned | GD | 500 | 5 | 0 | 5 | 7.50 | 6.94 | yes |
| 25 | split | DK | 500 | 5 | 1 | 3 | 5.00 | 47.59 | yes |
| 25 | split | GD | 500 | 5 | 0 | 2 | 4.92 | 4.44 | yes |
| 25 | unpinned | DK | 500 | 5 | 2 | 4 | 4.83 | 140.91 | yes |
| 25 | unpinned | GD | 500 | 5 | 0 | 5 | 6.41 | 18.73 | yes |
| 25 | unpinned | DK | 300 | 3 | 2 | 2 | 5.95 | 143.63 | yes |
| 25 | unpinned | GD | 300 | 2 | 0 | 1 | 6.71 | 5.34 | yes |

Derived ratios also match: pinned DK/GD at 150 ms is 2.50, and unpinned DK/GD at 150 ms is 22.09. In every CSV, `blocks` agrees with `bps x active_s` within 1%, and `cpu_ms_per_blk` agrees with `cpu_pct_node`, `active_s` and `blocks`. **No mismatch was found between the committed CSVs and the reported summary numbers.**

## 4. Statistics with n = 3 to 5

### 4.1 Exact intervals for the storm and laggy rates

| Cell | Storms | Exact 95% CI | Laggy | Exact 95% CI |
| --- | ---: | --- | ---: | --- |
| Run 24 pinned DK 300 ms | 2/5 | 0.05 to 0.85 | 0/5 | 0.00 to 0.52 |
| Run 24 pinned DK 500 ms | 5/5 | 0.48 to 1.00 | 4/5 | 0.28 to 0.99 |
| Run 25 split DK 500 ms | 1/5 | 0.01 to 0.72 | 3/5 | 0.15 to 0.95 |
| Run 25 unpinned DK 500 ms | 2/5 | 0.05 to 0.85 | 4/5 | 0.28 to 0.99 |
| Run 25 unpinned DK 300 ms | 2/3 | 0.09 to 0.99 | 2/3 | 0.09 to 0.99 |
| Run 24 pinned DK 150 ms | 0/5 | 0.00 to 0.52 | 0/5 | 0.00 to 0.52 |
| Run 24 unpinned DK 150 ms | 0/5 | 0.00 to 0.52 | 5/5 | 0.48 to 1.00 |

A cell of 5 trials cannot put a storm rate more precisely than about plus or minus 0.35. "1 of 5" is compatible with anything from a rare event to a majority outcome.

### 4.2 Do the differences survive?

| Comparison | Outcome | Counts or ratio | Test | p |
| --- | --- | --- | --- | ---: |
| Split DK 500 vs pinned DK 500 | storms | 1/5 vs 5/5 | Fisher | 0.048 |
| Unpinned DK 500 vs pinned DK 500 | storms | 2/5 vs 5/5 | Fisher | 0.167 |
| Split DK 500 vs unpinned DK 500 | storms | 1/5 vs 2/5 | Fisher | 1.000 |
| Unpinned DK 300 vs pinned DK 300 | storms | 2/3 vs 2/5 | Fisher | 1.000 |
| Pinned DK 150 vs unpinned DK 150 | laggy | 0/5 vs 5/5 | Fisher | 0.008 |
| Unpinned DK 300 vs pinned DK 300 | laggy | 2/3 vs 0/5 | Fisher | 0.107 |
| Pinned DK 150 vs pinned GD 150 | CPU ms/block | ratio of medians 2.50, bootstrap 1.59 to 4.01 | exact MW | 0.008 |
| Run 22 DK 150 vs GD 150 | CPU ms/block | ratio of medians 3.88, bootstrap 0.17 to 218.9 | exact MW | 0.700 |
| Split DK 500 vs pinned DK 500 | avg tips | ratio of medians 0.07, bootstrap 0.06 to 0.86 | exact MW | 0.032 |
| Split DK 500 vs pinned DK 500 | CPU ms/block | ratio of medians 0.22, bootstrap 0.07 to 1.94 | exact MW | 0.151 |
| Split GD 500 vs pinned GD 500 | blocks/s | ratio of medians 0.66, bootstrap 0.65 to 0.69 | exact MW | 0.008 |
| Pooled DK vs GD, 500 ms, all layouts | storms | 8/15 vs 0/15 | Fisher | 0.002 |
| Pooled DK vs GD, 300 ms, all layouts | storms | 5/11 vs 0/10 | Fisher | 0.035 |
| Pooled DK vs GD, 150 ms, all layouts | storms | 1/13 vs 0/13 | Fisher | 1.000 |

The smallest two-sided p that 5 versus 5 trials can reach on a continuous outcome is 0.0079 (complete separation). Several rows sit exactly there, so they show separation, not a precise effect size.

### 4.3 Multiple comparisons

Stage 10 made four decisions (H1, H2 at 500 ms, H2 at 300 ms, H3), and Stages 8 and 9 compared several delays, arms and engines. None of the reports adjusts for this. With four decisions, a Bonferroni threshold is 0.0125. The H1 contrast (p = 0.048) does not pass it. The pinned versus unpinned lag contrast at 150 ms (p = 0.008) does. The pooled DK versus GD storm contrast at 500 ms (p = 0.002) does as well, but pooling across layouts is itself post hoc.

### 4.4 Means versus medians

Where trials split between regimes, the mean and median describe different things. Run 22 DK at 150 ms has mean 287.04 (SD 464.43) and median 32.06. Run 25 split DK at 500 ms has mean 113.94 (SD 170.98) and median 47.59, because one storm trial reached 418.63. The reports use medians, which is reasonable, but a median of 3 to 5 bimodal trials is one observation and moves in steps.

## 5. Storm and laggy definitions

- **Origin.** The storm cut (average tips above 10) was carried over from Run 22. The laggy cut (average lag above 100) was chosen after looking at the Stage 9 trials, as the Run 24 self-challenge says. MC-17 then fixed both before Stage 10. Fixing them in advance prevents Stage 10 tuning. It does not show that either cut separates distinct regimes.
- **Storm cut sensitivity.** At 500 ms the storm counts are stable for cuts from 5 to 15: pinned DK 5/5, split DK 1/5, unpinned DK 2/5 (3/5 at cuts of 5 and 8, because of trial 5 at 8.86). At 300 ms they are not stable. Unpinned DK is 2/3 at cuts of 8 and 10, 1/3 at 12, and 0/3 at 15 and 20. The two unpinned "storms" (11.34 and 13.12) are far weaker than the pinned storms at 300 ms (65.75 and 68.19). Counting them as the same outcome hides that difference.
- **Laggy cut sensitivity.** Applying the H2 rule at 500 ms:

| Laggy cut | Unpinned DK laggy | Pinned DK laggy | H2 at 500 ms under the pre-registered rule |
| ---: | ---: | ---: | --- |
| 50 | 4/5 | 5/5 | refute |
| 75 | 4/5 | 5/5 | refute |
| 100 (fixed) | 4/5 | 4/5 | refute |
| 125 | 3/5 | 3/5 | refute |
| 150 | 2/5 | 1/5 | support |
| 200 | 1/5 | 1/5 | refute |

  At 300 ms, H2 stays "neither" for every laggy cut from 50 to 200 and every storm cut from 8 to 15, because the unpinned laggy count (2 of 3) always exceeds the pinned count (0 or 1 of 5).
- **Window averages hide episodes.** 22 of the 32 DK trials that are not storms by the window average still reached a maximum of 10 or more tips on some sample, and so did 8 of 47 GD trials. The H3 onset marker, "first sample with a node at 10 or more tips", is therefore not specific to storms. The Run 25 report already notes this for the lag precursor.
- **Sampling interval.** MC-17 defines average tips over 2 s samples. MC-16 says Run 22 sampled tips less often than every 2 s ("more often than every 10 s" was asked for in later trials). If so, Run 22 averages and Run 24/25 averages are not computed identically. The Run 22 storm counts are still clear-cut, because its four storm trials have average tips from 39.57 to 94.73.
- **Lag and storms are different outcomes.** This is confirmed: pinned GD at 500 ms is laggy in 5 of 5 trials with average tips of 1.65 to 1.76, and pinned DK storm trials at 300 ms have average lag of 37.7 and 39.3.

## 6. Do the CPU-layout conclusions follow?

**What was varied.** Three layouts were tested at 500 ms:

- Pinned: each node and its miner share two cores.
- Split: each node keeps two cores, and the three miners and the proxy share two other cores.
- Unpinned: everything may run on all 8 cores.

**What follows from the data:**

- DK storms at 500 ms were less frequent in the split layout (1 of 5) and the unpinned layout (2 of 5) than in the pinned layout (5 of 5). The pinned layout is the one that confines each node and its miner to two cores.
- The split and unpinned layouts differ in where the miners run, yet their DK storm counts are similar (1 of 5 versus 2 of 5). On these counts, the data do not single out "miner sharing the node's cores" as opposed to "node confined to two cores".

**What does not follow:**

- H1 states that the pinned storms "were caused by each node sharing two cores with its miner". The split layout changes at least three things at once: the miner leaves the node cores, the node is no longer capped together with a miner, and the three miners plus the proxy are packed onto two cores. The last change lowered the GD block rate from 7.50 to 4.92 blocks/s. A lower block rate lowers realized `2Dλ`, which is a plausible route to fewer storms. The design cannot separate these changes.
- The confound check did not protect against this. Its reference, the pinned DK median of 3.62 blocks/s, comes from five storm trials (storm trials run slower: across all DK trials, storm trials ran at 1.71 to 5.95 blocks/s and non-storm trials at 4.75 to 8.05). The split DK median of 5.00 clears 2.90 easily, even though the split GD control ran at 66% of its pinned rate.
- "Supported" is a rule outcome at the boundary, with 1 of 5 storms. It is not evidence that the core cap is the cause. The Run 25 wording ("supports H1 at the boundary", "consistent with") is careful. SUMMARY section 9 says delay is not shown to be irrelevant, which is also fair. The remaining risk is that later summaries shorten this to "the core cap caused the storms".

**Block rate by layout at 500 ms (median blocks/s):**

| Arm | DK | GD |
| --- | ---: | ---: |
| pinned | 3.62 | 7.50 |
| split | 5.00 | 4.92 |
| unpinned | 4.83 | 6.41 |

## 7. simpa versus live comparability

- **Different metrics.** simpa reports validation seconds for a generated DAG. The live runs report CPU ms per block summed over three `kaspad` processes, which includes P2P relay, IBD, storage and catch-up work. A ratio of 3.07 in simpa and 3.88 live are not the same quantity, so their closeness is weak evidence of agreement.
- **Different DAG shapes.** simpa at `D = 0.15 s` has median parents of about 2.6. Live Run 22 DK trials at 150 ms have average parents of 1.62, 1.10 and 1.08. The live storm trials have parents of 1.01 to 1.08, but so do some non-storm lag trials (DK 50 ms trial 2: parents 1.01, lag 459.3; DK 200 ms trial 2: parents 1.01, lag 291.6). Parents near 1 is therefore not specific to storms.
- **Realized rate.** simpa holds a fixed block rate. Live realized rates vary from 1.71 to 8.05 blocks/s in DK trials, so the realized `2Dλ` differs from the nominal one at the same delay. MC-16 already notes this.
- **Delay model.** simpa uses a constant delay. The live proxy uses a FIFO delay with ±15% jitter, on one host, with a userspace proxy. Neither is a WAN.
- **What can be said:** in the tested runs, simpa at matched delay did not reproduce the live storm shape (parents near 1, tips piled up). The numerical closeness of 3.07 and 3.88 at 150 ms should not be read as simpa predicting live cost, because the live ratio is unstable (bootstrap interval 0.17 to 218.9) and the metrics differ.

## 8. The BadMerkleRoot IBD observation

The reports describe `invalid merkle root` rejects and IBD disconnects, identified as `RuleError::BadMerkleRoot`. The merkle-root line counts are not in any committed CSV, so the counts quoted in Run 24 (for example unpinned DK trials 2 to 5: 14, 24, 23 and 26 lines) **could not be verified**. The CSV does have `ibd_lines`, which counts all IBD lines, not merkle-root failures.

**What the observation shows, if the log reading is accurate:**

- During IBD in some trials, a received body did not match the merkle root in the header it was paired with, and the IBD flow was disconnected.
- It was logged on both DK and GD trials, so it is not specific to DAG Knight.
- It was logged mostly in unpinned trials. Run 25 says no split-layout trial logged it.

**What it does not show:**

- It does not show a consensus fault. The report says the body processor deliberately does not mark the block invalid on this error, and nodes continued to accept blocks.
- It does not show data corruption, a proxy defect, or a DK-specific defect. None of these was tested.

**Alternative explanations that the committed data cannot exclude:**

1. Header and body paired by position during IBD. If a body response is missing, duplicated or reordered on a connection, a body could be checked against the wrong header. The userspace FIFO proxy delays each direction and could interact with request pipelining.
2. Repeated IBD attempts. The failures repeated about every 30 s in one log, which fits a retry loop re-triggering the same mismatch rather than independent events.
3. Host load. The errors cluster in unpinned trials, where lag was also high. Scheduling delays could change response ordering or timing.
4. Pruning or body availability during catch-up, where a peer serves a body that does not correspond to the requested header.

The `ibd_lines` column does not track lag cleanly. For example, unpinned GD 150 ms trial 1 has 19 IBD lines with average lag 14.1, and pinned GD 300 ms trial 4 has 21 IBD lines with average lag 11.6. So IBD activity is not limited to laggy trials. This says nothing direct about merkle-root failures.

## 9. Were MC-16 and MC-17 followed?

**MC-16 (Stage 9 self-critique, committed 10:34 CET, before the first Run 24 data commit at 11:59 CET).** MC-16 is a critique and a proposed test, not a pre-registration with decision rules.

- Followed: the proposed test was run as written. Each node was pinned with its miner to two cores, the proxy to one core, with an unpinned control, logs kept, and 2 s sampling.
- Went beyond the plan: pinned trials at 300 and 500 ms were added without an unpinned control. The Run 24 report says this openly. The pinned 300 ms arm was first reported at 3 trials per engine ("1 of 3"), then extended to 5 (final 2 of 5). Nothing suggests the extension was outcome-driven, but the target n for 300 and 500 ms was not fixed in advance.
- The laggy threshold was introduced during Stage 9 after seeing the data, which the Stage 9 self-challenge discloses.

**MC-17 (Stage 10 pre-registration, committed 14:58 CET, before the first Stage 10 data commit at 15:22 CET; never modified later).**

- Followed: definitions reused unchanged; order followed (split 500, unpinned 500, unpinned 300, precursor alignment, merkle-root characterization); split layout as written; H1 decided by the stated rule; H2 at 500 ms decided by the stated rule; H3 decided by the stated rule.
- Deviations and gaps:
  - The unpinned 300 ms arm stopped at 3 DK trials (the minimum) and 2 GD trials (below the minimum of 3). The report discloses this.
  - H2 compares raw counts. At 300 ms the counts come from 3 and 5 trials, so equal counts mean different rates (2 of 3 versus 2 of 5). The report calls rates descriptive only, which follows the plan, but the plan's count rule is not meaningful for unequal n.
  - The H1 confound line was anchored to a storm-depressed DK baseline (section 6). This is a design weakness in the pre-registration, not a deviation from it.
  - H2 at 500 ms uses the laggy count because pinned storms were 5 of 5. That makes the decision depend on the post hoc laggy cut (section 5).
  - H3's support rule requires a precursor in every storm trial and rarity in non-storm trials. With 12 storms, one exception refutes. The refutation is correct under the rule, but the rule is strict, and the onset marker is not specific to storms (section 5).

## 10. Other places the team may be fooling itself

- **Regime labels stand in for causes.** "Storm", "laggy" and "quiet" are useful descriptions. Because CPU per block tracks average tips closely (r = 0.94 across DK trials), DK/GD CPU ratios mostly compare regime mixes. A ratio between two cells is interpretable only if both cells are in the same regime.
- **The pinned layout may be a worst case.** Stage 9 concluded that contention is not necessary for storms, which is correct. But the pinned 500 ms storms (5 of 5) may also reflect the two-core cap itself. If so, the delay effect at 500 ms on an unconstrained node is smaller than Stage 9 suggests (unpinned 2 of 5, split 1 of 5).
- **Storm frequency at 150 ms is not estimated, and neither is it at other delays.** Pooling DK trials across layouts gives 1 of 13 at 150 ms, 5 of 11 at 300 ms and 8 of 15 at 500 ms. This is consistent with more storms at higher delay, but layouts differ and the intervals overlap (300 ms: 0.17 to 0.77; 500 ms: 0.27 to 0.79).
- **Single-host loopback.** All nodes, miners and the proxy share one host. Layout effects measured here may not carry over to separate hosts.
- **Live sink agreement is very low in delayed trials.** `sink_agree_pct` is 0 in 24 of 30 Run 22 trials, and at most 4 in Run 24 and 3 in Run 25. The reports do not define this column. If it means the share of samples in which the three nodes report the same sink, then agreement during mining was rare under delay, for both engines. This deserves a definition and a look, but it is not interpreted here.

## 11. Recommendations

1. **Report storm outcomes as continuous measures as well as counts.** Give the distribution of average tips and the fraction of the window with a node at 10 or more tips, so that marginal trials (11.34, 13.12) are visible.
2. **Replace threshold counts with threshold-free or pre-justified measures for lag.** Report median average lag per cell, or fix a cut from a baseline distribution measured before the comparison.
3. **Anchor block-rate confound checks to a non-storm baseline,** for example the GD control in the same layout, or the non-storm DK trials.
4. **Separate the layout factors.** To test the core cap, compare pinned against a layout that changes only one factor. For example, give each node two cores and its miner a third core of its own, or run miners on a second host. Keep the block rate matched, for example by throttling miners to a fixed rate.
5. **Increase n where decisions are close.** To estimate a storm rate to within ±0.15 needs about 28 to 43 trials per cell. To detect a difference such as 0.4 versus 0.8 with about 80% power needs about 23 trials per group (normal approximation). For 0.2 versus 0.8, about 10 per group is enough. Stage 10 decisions that hinge on 1 or 2 trials need at least about 10 to 15 trials per cell.
6. **Pre-register rate comparisons when n may be unequal,** and state a minimum n below which a hypothesis is reported as undecided.
7. **Commit the 2 s series and per-trial log counts** (including merkle-root lines) so onset and IBD observations can be recomputed.
8. **Test the merkle-root observation directly:** repeat IBD under controlled conditions, log the requested header hash and the received body hash for each mismatch, and compare with and without the proxy.
9. **Define `sink_agree_pct`** in the run reports.

## 12. Limitations of this audit

- Only committed files were examined. Onset timing, H3 counts and merkle-root counts could not be recomputed.
- Trials are treated as independent. Trials ran sequentially on one host over one day, so time trends or host drift cannot be excluded.
- Bootstrap intervals with 3 to 5 observations are coarse, and exact tests with these n have low power. A non-significant result here is not evidence of no difference.
- Threshold sweeps are exploratory. They show sensitivity and do not replace the pre-registered decisions.
- Pooling across layouts and runs is post hoc and descriptive.
- No code was executed and no trial was rerun. The `BadMerkleRoot` code path was not inspected.
