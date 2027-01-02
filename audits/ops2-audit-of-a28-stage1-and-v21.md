# Cross-audit: proposed DK sink-determinism patch v2.1 (15aba96) and A28 stage 1 (d48791a)

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Author:** TN10 ops2
- **Scope:** Part 1, a light review of v2.1 ([`fixes/2027-01-02-dk-sink-determinism`](../fixes/2027-01-02-dk-sink-determinism/), 15aba96), focused on where the release-build DK `resolve_virtual` cost comes from. Part 2, a cross-audit of the Amendment 29 A28 stage 1 report ([`desk/a28-v21/stage1`](../desk/a28-v21/stage1/), d48791a).
- **Target:** unmerged DAG Knight draft, rusty-kaspa PR #1200 at 9e266408, where DAG Knight activation is never enabled by default. This is public documentation of draft work.
- **Method:** offline `cargo` tests on private copies only (release profile, devnet parameters, skip-PoW), plus analysis of committed stage 1 data. No desk or Mini access, no nodes or network trials.

## Summary

| Item | Verdict |
| --- | --- |
| v2.1 diff, README table, counters | **Agree.** v2.1 differs from v2 only in the attempt limit (8 to 4) and two diagnostic counters with one debug line. The counters are correct and cheap. |
| Where the 55–184 ms DK `resolve_virtual` cost comes from | **Mostly inherent to the draft DK sink search, not added by v2.1.** In the unpatched baseline, release `resolve_virtual` already takes 12–187 ms on these shapes, and 75–97% of it is sink search. v2.1 adds post-sink work on some shapes (up to about +63 ms on cross-linked seed 202) and is similar or faster on others. |
| Part 2 (1): DK t4/t5 anomaly | **Host causes: not independently checkable from committed data. Churn hypothesis: not supported by the committed data, and not refuted.** The per-trial summaries fit continued work on late-arriving blocks at least as well as sink-flip churn. |
| Part 2 (2): stage 2 trigger | **Deviation from the literal trigger, or at best ambiguous.** The band explicitly says "primary Holm-adjusted p", and E1 Holm is 0.50. Stage 2 should be labelled exploratory, and stage 2 should be reported stand-alone as well as combined. |

---

## Part 1. v2.1 review

### Diff against v2

Comparing the sources after applying 0002 and 0003 to 9e266408, the only differences are:
- two `AtomicU64` counters on `VirtualStateProcessor` (`dk_post_sink_attempts`, `dk_post_sink_fallbacks`), initialised to 0;
- `MAX_POST_SINK_RANDOM_ATTEMPTS` lowered from 8 to 4;
- the post-sink loop now records the successful draw instead of returning early, so the attempt count and fallback flag are known before logging;
- a debug line `DK post-sink pick: attempts=N fallback=BOOL total_attempts=X total_fallbacks=Y`.

No other logic changed.

### Counters

- `attempts` counts the random draws actually made in this call (1 to 4). `fallback` is true only when no draw kept DK's selected parent equal to the sink, in which case the deterministic pick runs. Both are correct.
- `total_attempts` adds this call's attempts, and `total_fallbacks` counts calls that fell back. The fallback rate is therefore `total_fallbacks / number of "DK post-sink pick" lines`, not `total_fallbacks / total_attempts`. The stage 1 report uses calls (9 / 11,695), which is right.
- `Relaxed` ordering is enough for diagnostic totals.
- Cost: one or two atomic updates and, only when debug logging is enabled for the module, one formatted log line per post-sink pick. This is negligible next to tens of milliseconds of DK work. Note that the A28 DK21 arm runs with `--loglevel=debug`, while GD and DK baseline use `info` with processor debug, so DK21 writes one extra debug line per post-sink pick.

### README attempts table

The aggregate in the README (limit 2/3/4/8: mean time 71.8 / 74.8 / 77.5 / 86.8 ms, fallback 59.5 / 53.2 / 48.7 / 38.9%) is consistent with the per-shape rows in `v2.1-attempts.tsv`. Going from 8 to 4 attempts saves about 9 ms on that weighted average, about 10%. The choice of 4 trades some diversity and more fallbacks for a lower worst-case number of draws, as the README says.

### Release timing split

Private copies of baseline (9e266408) and v2.1 were instrumented in test builds only with timing guards around `resolve_virtual`, the sink-search call and the post-sink parent pick, plus a counter and timer around every `dagknight()` call. Each shape was built once, then `resolve_virtual` was called 30 times on the final DAG with no new blocks, after 3 warm-up calls. Times are means in ms on this Linux box, release profile.

| Shape | Baseline DK total | Baseline sink search | Baseline post-sink pick | v2.1 DK total | v2.1 sink search | v2.1 post-sink pick | GD total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 74blk-49tips | 51.7 | 45.8 | 4.6 | 66.1 | 45.3 | 20.0 | 1.1 |
| wide-antichain-32 | 50.8 | 45.1 | 4.9 | 58.4 | 44.3 | 13.4 | 0.3–0.5 |
| wide-antichain-60 | 186.7 | 180.9 | 5.1 | 185.5 | 173.7 | 11.0 | — |
| 12-tips-disjoint-8 (mergeset limit 48) | 132.7 | 111.9 | 19.3 | 127.0 | 106.6 | 19.0 | — |
| cross-linked-seed-101 | 120.9 | 102.6 | 16.6 | 156.6 | 117.3 | 38.0 | 1.9–2.0 |
| cross-linked-seed-202 | 118.7 | 96.7 | 20.1 | 169.4 | 85.0 | 82.7 | 2.1–2.2 |
| cross-linked-seed-303 | 132.8 | 113.1 | 18.1 | 112.9 | 93.0 | 18.6 | 1.7–1.9 |
| deep-forks (mergeset limit 48) | 16.5 | 12.7 | 2.9 | 16.8 | 13.1 | 2.9 | — |
| equal-work-3way-12tips | 12.2 | 7.5 | 3.8 | 11.9 | 7.3 | 3.7 | — |
| equal-work-3way-30tips | 27.5 | 22.4 | 4.0 | 41.1 | 22.9 | 17.2 | — |

"Other" time in `resolve_virtual` (UTXO diff, virtual state commit and the rest) was 0.7–2.2 ms in every row.

**`dagknight()` calls per `resolve_virtual`:** baseline about 5 on most shapes (3 on equal-work-3way-12tips); v2.1 5.0–9.0, the extra calls coming from post-sink attempts and the fallback. One `dagknight()` call costs about 2.5–37 ms depending on shape, so a handful of calls already adds up to tens or hundreds of milliseconds.

**Reading.**
- The baseline cost is already 51–187 ms on the wide and cross-linked shapes, and sink search is 75–97% of it. The post-sink pick in the baseline, which also re-runs DK selection on the virtual parents inside `remove_bounded_merge_breaking_parents_v2`, is 4–20 ms.
- v2.1 does not change sink-search cost in any systematic way (for example 45.8 vs 45.3 ms on the 74-block DAG, 180.9 vs 173.7 ms on the 60-tip antichain). Its added cost is in the post-sink pick, where each attempt re-runs parent selection and DK selection: +15 ms on the 74-block DAG, +8 ms on the 32-tip antichain, +21 ms on seed 101, +63 ms on seed 202, +13 ms on equal-work-3way-30tips. On seed 303 and the mergeset-limited shapes v2.1 was similar or slightly faster, within run-to-run noise.
- So the attempt limit can only save the post-sink part. That matches TN10 ops' statement that it saves about 10%, and it means the bulk of the cost is the draft DK's own sink search, which calls `dagknight()` several times per resolution.
- Baseline sink counts over the 30 repeated resolutions were above 1 on several shapes (14 on the 74-block DAG, 13 on the 60-tip antichain), consistent with the agreed nondeterminism finding. v2.1 kept 1 sink on every shape.

**Throughput note, scoped.** At 10 BPS a block arrives every 100 ms on average. On these synthetic shapes, a single DK `resolve_virtual` of about 50–190 ms in release is on the order of, or longer than, that interval, while GD stays near 1–2 ms. If virtual resolution runs once per processed block, this would limit DK throughput on such shapes. This is an offline, synthetic, skip-PoW measurement on one Linux box with repeated resolution of a fixed DAG. It does not measure a live network, real arrival patterns, or how often resolution runs per block, and it is not a statement about GD or about DK on narrow DAGs (12–17 ms on the small shapes).

### Part 1 recommendations

1. Profile `dagknight()` itself (rank search, colouring, cascade voting) in the sink-search loop, since that is where most of the time goes.
2. Check whether sink search can reuse DK results between retries instead of recomputing them.
3. Keep the attempt limit as a tail-latency control, but do not expect it to close the gap to GD.
4. Report `total_attempts` and `total_fallbacks` together with the number of post-sink calls, so the fallback rate is unambiguous.

---

## Part 2. A28 stage 1

### (1) DK baseline t4/t5 anomaly

**Host causes first.** The stage 1 commit contains the report, the per-trial JSONL, the trials CSV and the analysis JSON. It does not contain the host-capture files or summaries named in the JSONL, nor the per-second settle series. From the committed fields: `clock_jumps_over_500ms` is 0 in all 15 trials, panics and errors are 0, free RAM at start is 12.3–12.6 GB, and the proxy delay is normal (p50 about 1038 ms). These are consistent with no host problem, but the report's statements about host capture completion, sample intervals, process exits, processor queue and background load cannot be checked from committed data. Under the rule that host causes must be ruled out with evidence, the host question stays open until the host-capture files for stage 1 are committed. Nothing in the committed data points to a host cause.

**What the committed data shows for DK t4 and t5.**
- Settle CPU per node: t4 851–953 s, t5 899–920 s, over about 900 s of settle, so about one core per node for the whole cap. Other DK trials used 156–331 s per node in settle, and DK21 t3/t4 used 488–732 s.
- Both trials were censored at the 900 s cap and ended with equal tip sets but unequal sinks (t4 virtual DAA 1734, 1734, 1456; t5 1850, 1596, 1281).
- `proc_blocks` equals `blocks_found` on every node (2131 in t4, 2509 in t5), so by the end every found block had been processed. `acc_blocks` is lower (t4 1931–2066, t5 1944–2094).
- Sink-search retry counts are small: t4 [3, 3, 2], t5 [2, 1, 1], against DK t1–t3 totals of 10, 26 and 25. Cycle-guard hits are 0.
- "Dagknight selected candidate" markers: t4 [1697, 925, 1621], t5 [1744, 1750, 1742], against 509–901 per node in DK t1–t3. The marker is logged once per sink-search iteration, so higher counts mean more sink-search work, but the committed data does not split them between the active window and settle.

**Churn versus backlog.** The churn hypothesis needs sink changes while no new blocks arrive. The backlog explanation needs sink changes that follow late block arrivals. The committed data has no time series of sinks, tips, block counts or relay batches during settle, so neither can be tested directly. Two committed observations lean towards continued processing rather than repeated resolution of an unchanged DAG:
- the report itself notes large late relay batches (about 100–650 blocks per node) minutes after mining stopped;
- the offline churn seen in the agreed finding happens on wide tip sets, while t5 ended with 3 tips per node and t4 with 22.

**Is one core for 900 s consistent with repeated `resolve_virtual`?** Arithmetically yes, but it does not identify the cause. At 55–184 ms per call, one busy core corresponds to roughly 5–18 resolutions per second, or about 5,000–16,000 over 900 s. At 12–50 ms, as on narrower shapes, it would be more. Late blocks arriving in batches would trigger resolutions too, and a backlog of DK work can keep a core busy without any churn on an unchanged DAG. The CPU level alone cannot separate the two.

**Virtual parents, retries and counters.** Per-node virtual parents are recorded only at settle end (t5 counts 3, 3, 2; intersection 0, union 8). Retry counts are low, which does not suggest heavy sink-search retrying, but retries are not the churn mechanism in the finding anyway. There are no post-sink counters for the baseline arm.

**Verdict: not supported** by the committed data, in the sense that the data neither shows churn nor rules it out. It is not evidence against the hypothesis either.

**Data that would settle it in stage 2:**
- per-second settle series per node: sink, tip set, processed block count, virtual parents and node CPU;
- relay-proxy arrival times per node, to mark when late batches arrived;
- timestamps of sink changes, classified as "no new block processed since the previous change" (churn) or "after new blocks were processed" (backlog);
- the stage 1 host-capture files, to close the host question.

If stage 2 baseline DK trials show sink changes with flat processed-block counts, churn is supported. If every sink change follows newly processed blocks, backlog is supported.

### (2) Stage 2 trigger

Amendment 29 says stage 2 is "triggered only if Stage 1 results are statistically informative to extend (e.g., primary Holm-adjusted `p` in `[0.02, 0.25]`, or any non-zero `DK21` disagreement or unexpected CPU shift warranting tighter intervals)".

- The band explicitly refers to the primary **Holm-adjusted** p. E1 Holm is 0.50, outside [0.02, 0.25]. The raw E1 p of 0.1667 is inside the band but is not the quantity named.
- DK21 disagreement was zero (5/5 sinks equal).
- E2 (CPU ms per block) showed no DK21 vs DK difference (Holm 1.00). The "unexpected" split is within the baseline DK arm (t4/t5), which is a reason to want tighter intervals on the baseline, but it is not a CPU shift between DK21 and DK.

So the extension does not meet the literal trigger. The report itself calls it a judgement call. I read it as a deviation from the pre-registered trigger, with the "tighter intervals" clause as the only possible ambiguity.

**Recommended labelling:** stage 2 is exploratory. Stage 1 stays the confirmatory analysis, and it is inconclusive.

**Recommended analysis of stage 2:**
- Report stage 2 (trials 6–10) stand-alone, with the same endpoints and Holm across the 3 endpoints, labelled exploratory.
- Report the combined n=10 per arm as a descriptive or exploratory pooled result, not as a confirmatory test, because the decision to extend was made after seeing stage 1 and did not follow the pre-registered rule. A naive pooled p would be biased towards significance.
- If a combined confirmatory statement is wanted later, it needs a pre-specified sequential design (for example an alpha-spending boundary fixed before looking at stage 2) or a fresh pre-registered run.
- Keep DK t4/t5 in the primary analysis, as Amendment 29 defines no exclusion rule.

## Limits

- Release timings are from one Linux box, synthetic DAGs, skip-PoW, and repeated resolution of a fixed DAG. They are not live-network measurements.
- The timing guards add a small overhead, the same in both builds.
- Stage 1 host-capture files and settle time series are not in the stage 1 commit, which limits the anomaly check.

STP-KAS
