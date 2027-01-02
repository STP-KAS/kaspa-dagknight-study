# Grok Bot Cross-Audit: Run 29b Replication (Symmetric 1000 ms, 10+10)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

## 1. Scope and method

This audit checks the Run 29b replication report (`desk/2027-01-02-run29b-replication.md` at `14f741f`), the committed evidence and pre-specified analysis (`63b9afa`, script from `74b477f`), the post-hoc corrections (`ba4b411`), and the governing plans (Amendment 27 at `3629b8f` and Amendment 28 at `d7598fd`). Every cited file was read in full. The pre-specified reproduction script was run on the committed evidence, all primary and secondary statistics were recomputed independently, and the settle-series and host-capture records were checked across all 20 trials.

Because the unequal-sink / equal-tips observation touches consensus-layer virtual selection in `rusty-kaspa` (`9e266408`), code-level mechanism details and any reproduction recipe are kept high-level here pending a private maintainer check under upstream `SECURITY.md`.

## 2. Headline findings

1. **The pre-registered replication verdict reproduces: 4 of 4 primary endpoints pass Holm at p < 0.05, with DK higher.** Re-running `desk/run29b/reproduce_from_evidence.py` matches the committed `analysis.json` byte-for-byte, and independent exact Mann-Whitney, Holm, and Hodges-Lehmann calculations reproduce every reported primary number.
2. **Pre-registration was followed on order, build, endpoints and reading rule, with one disclosed mid-run timing nuance.** Amendment 28 (`d7598fd`) was committed at 20:45:44 Brussels, 8 s before DK t1 host capture started (20:45:52) and 23 s before the first active window (20:46:07). Seed `2027010129` matches the 20-trial order exactly, and all five launch component hashes match across all 20 trials, using the uninstrumented `kaspad` build as specified. However, `analyze_run29b.py` (`74b477f`) was committed at 21:45:53 Brussels while 4 of 20 rows already existed; that is mid-run pre-specification rather than pre-launch, and it is disclosed in the commit and report.
3. **The two post-hoc bug fixes in `ba4b411` are justified corrections, not outcome-driven changes.** Both fix genuine input-interpretation errors in `analyze_run29b.py` (`miner_cpu_ms` per-interval deltas treated as cumulative counters; `clock_wall_minus_mono_ms` differenced twice), and neither changes any primary verdict, the starvation conclusion (0/10), or the clock-jump count (0).
4. **The four primary endpoints are strongly coupled, not four independent effects.** Within DK, Spearman rho is 0.976 between `cpu_ms_per_blk` and absolute CPU, 0.939 between `max_tips` and `cpu_ms_per_blk`, and 0.909 between `max_tips` and absolute CPU. Two primaries (`avg_lag`, `cpu_ms_per_blk`) depend on the `blockCount` DAA estimate, while `max_tips` and absolute CPU (0.4437 vs 0.0284 cores/node, exact p = 0.00001083, HL = 0.416 cores/node) do not. Even the three quiet DK trials (t2, t6, t9, max tips 4–5) used ~2.5x more absolute CPU than every GD trial.
5. **The five DK trials with equal tip sets and unequal sinks split into two distinct empirical cases.** In four of them (DK t2, t5, t6, t9), host CPU in the final quartile of the 600 s settle stayed elevated at 48.8%–49.6% (roughly 10 percentage points above the ~36%–39% idle floor seen in GD settle), consistent with virtual-state processing still running behind updated body tips. In the fifth (DK t4, 86 tips), host CPU dropped to 36.1% (idle) while sinks remained unequal (`[1, 1, 7]`) and unchanged for 527 s despite equal tip sets across 548/550 settle samples. GD had 0 samples with equal tips and unequal sinks across all 10 trials.
6. **Virtual parent sets were not recorded in this run, and the idle equal-tips / unequal-sink case warrants a private maintainer check.** Because `virtualParentHashes` was not logged under `d7598fd`, the run cannot separate virtual-parent-set differences from sink-selection differences directly from the committed series. The idle DK t4 pattern should be verified locally on a minimal deterministic test and handled privately under upstream `SECURITY.md` before any public mechanism details are posted.

## 3. Pre-registration and provenance

- **Governing plan:** Amendment 27 (`3629b8f`, 19:26:25 Brussels) and Amendment 28 (`d7598fd`, 20:45:44 Brussels). Later Amendment 28 revisions (`1b997c9` at 20:48:22, `b3cf40d` at 20:53:40) were committed after launch and explicitly apply to the next run.
- **Launch timing:** DK t1 host capture began at 20:45:52 Brussels (19:45:52.494 UTC), 8 s after `d7598fd`. DK t1 active phase started at 20:46:07 Brussels (19:46:07.182 UTC). DK t10 host capture ended at 00:53:48 Brussels (23:53:48.171 UTC).
- **Order:** Recomputing Python `random.Random(2027010129)` pair shuffles reproduces the exact 20-trial run order.
- **Build and components:** All 20 rows share identical launch hashes for harness (`2F26131D...`), collector, helper, uninstrumented `kaspad` (`4C34B5FC...`), and miner. As Amendment 28 specified, this run used the uninstrumented build rather than the older timer build.
- **Analysis script timing:** `desk/run29b/analyze_run29b.py` was committed at `74b477f` (21:45:53 Brussels) while 4 of 20 rows existed. Running `desk/run29b/reproduce_from_evidence.py` reproduces `analysis.json` identically.

## 4. Independent statistical recomputation

Exact two-sided Mann-Whitney (enumerating all 184,756 splits with mid-ranks), Holm adjustment across the four primaries, and Hodges-Lehmann (HL) shift with exact 95% confidence interval (order statistics 24 and 77 of the 100 pairwise differences, actual coverage 95.55%):

| Primary endpoint | DK median | GD median | U | Exact p | Holm p | HL (DK − GD) | Exact 95% CI |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Max tips | 33 | 3 | 96.0 | 0.00016238 (30/184,756) | 0.00032475 | 30 | [1, 49] |
| Average lag (DAA estimate) | 92.65 | 65.9 | 79.0 | 0.02880556 (5,322/184,756) | 0.02880556 | 29.05 | [6.3, 117.8] |
| CPU ms/block (DAA estimate) | 83.37 | 4.44 | 100.0 | 0.00001083 (2/184,756) | 0.00004330 | 78.92 | [13.68, 150.37] |
| Absolute CPU (cores/node; no denominator) | 0.44365 | 0.0284 | 100.0 | 0.00001083 (2/184,756) | 0.00004330 | 0.41615 | [0.0494, 0.6327] |

All four primary verdicts match the report. Removing the `blockCount` denominator leaves absolute CPU completely separated (DK min 0.0699 vs GD max 0.0293 cores/node). The post-hoc CPU-per-found-block check (median 54.89 vs 3.45 ms, exact p = 0.00001083) also agrees in direction.

## 5. Audit of post-hoc corrections (`ba4b411`)

| Item in `ba4b411` | What changed | Changes any verdict? | Assessment |
| --- | --- | --- | --- |
| `miner_cpu_ms` calculation | Sums per-interval deltas divided by elapsed time instead of treating the field as a cumulative counter | No (starvation stays 0/10; miner CPU rose +1.7% to +6.5% during stalls) | Justified bug fix; matches harness code |
| `clock_wall_minus_mono_ms` | Uses `abs(clock_wall_minus_mono_ms)` (max 2.1 ms) instead of differencing successive values (max 2.9 ms) | No (0 clock jumps > 500 ms either way) | Justified bug fix; matches harness code |
| Supplementary checks | Unrounded p-values, CPU per found block, 60–300 s found BPS, pooled template latency (trial-level p = 0.042), pooled logical-CPU table, settle last-change and equality counts, per-interval starvation | No | Properly labelled post hoc; descriptive |

None of the changes in `ba4b411` reads as outcome-driven. Keeping `analyze_run29b.py` and `analysis.json` untouched while putting corrections in a separate script and JSON file is good practice.

## 6. Coupling, covariates, order, onset, marker, topology and transport

- **Coupling:** Across all 20 trials, Spearman rho is 0.935 between `cpu_ms_per_blk` and absolute CPU, 0.851 between `max_tips` and `cpu_ms_per_blk`, and 0.865 between `max_tips` and absolute CPU. Within DK (n = 10), those correlations are 0.976, 0.939, and 0.909 respectively, while `avg_lag` correlates more weakly with the other three (0.345–0.409). The four primaries should therefore be read as one dominant tip/CPU syndrome plus a weaker DAA-estimate lag signal, not four independent confirmations.
- **Rate matching:** Found BPS did not differ significantly (first 60 s: DK 8.24 vs GD 8.12, p = 0.840; whole-window harness: 7.98 vs 8.18, p = 0.469). Submitted BPS was lower in DK (median 6.83 vs 8.18) because of 3,992 `route is full` rejects across the 7 high-tip DK trials (0 in quiet DK t2, t6, t9; 0 in all 10 GD trials).
- **Public TN14 covariate:** Balanced between engines (node CPU median 41.26 s DK vs 42.55 s GD, p = 0.853; miner CPU 2397.43 vs 2397.49 s, p = 0.811). Within DK, TN14 node CPU correlates negatively with all four primaries (rho = -0.248 to -0.794), so background TN14 load does not explain higher DK metrics.
- **Order and drift:** No monotonic drift across the 20-trial sequence (Spearman vs run index within DK: -0.024 to +0.248; within GD: -0.383 to +0.284).
- **Per-node onset and CPU asymmetry:** 6 of 10 DK trials hit trial-level onset (141.3–229.9 s) and 7 of 10 had at least one node reach per-node onset (113.2–244.1 s); GD had 0. DK per-node active CPU was asymmetric across nodes (medians n1 = 53.6 s, n2 = 152.6 s, n3 = 126.4 s vs GD 8.3, 7.7, 9.5 s).
- **DK marker:** Present on every node in every DK trial (40,771 total; 585–1,999 per node), 0 in all GD trials.
- **Topology and transport:** All 20 trials had identical `sym3cycle` topology (2 peers = 1 inbound, 1 outbound per node at start and end), 1 gRPC server start and 1 incoming gRPC connection per node, 0 panics, 0 `[ERROR` lines, and 0 smoke trials. Four trials (GD t3, DK t6, DK t8, GD t9) recorded 1 `addPeer` retry before reaching target topology.

## 7. Equal tip sets with unequal sinks during settle

- **Recording and timing:** Virtual parent sets (`virtualParentHashes`) were not recorded in Run 29b. The harness queries `getBlockDagInfo` concurrently across the three nodes (`Promise.all`), so the three snapshots are close in time though not atomic; because the pattern persisted for 261–548 consecutive ~1 s samples after all three nodes stopped changing, polling skew does not explain it.
- **Engine contrast:** GD recorded **0 samples** with `tips_equal && !sinks_equal` across all 10 trials. Every DK trial recorded that state (101–548 samples), including the three DK trials that eventually agreed (t3, t7, t8) and the five that never agreed on sinks (t2, t4, t5, t6, t9).
- **Two distinct empirical regimes in the five unequal-sink DK trials:**
  - **Still-active settle (DK t2, t5, t6, t9):** Host-capture CPU in the final quartile (Q4) of the 600 s settle remained elevated at 48.8%–49.6%, roughly 10 percentage points above the ~36%–39% idle settle floor seen in GD t1/t2 (38.9%–39.0%) and in idle DK t10 (35.8%). Because body-tip storage updates ahead of virtual-state resolution, a node whose virtual processor is still working through a backlog can report updated, matching `tipHashes` alongside an older `sink` and `virtualDaaScore`. These four trials therefore cannot be classified as permanent disagreement from 600 s alone.
  - **Idle settle with persistent sink mismatch (DK t4, 86 tips):** Host CPU dropped to 36.1% (Q4 median), matching the idle floor, while all three nodes stopped changing sink and virtual DAA by 73.3 s and stayed on different sinks (`[1, 1, 7]`) and different virtual DAA scores (`[1002, 1008, 992]`) through 600.1 s with identical 86-tip sets across 548/550 samples. (Similarly, DK t10 settled to idle host CPU at 35.8% with equal 69-tip sets and equal sinks, yet permanently unequal virtual DAA scores `[1165, 1165, 1097]`.)
- **Responsible handling:** The idle DK t4 pattern points to a possible non-determinism in how virtual parent selection interacts with DAG Knight sink selection when tip counts are large. Under upstream `rusty-kaspa` `SECURITY.md`, suspected consensus-layer non-determinism should be verified locally with a minimal deterministic test and shared privately with maintainers before publishing code-level specifics or a reproducer.

## 8. Could not verify

- Raw node and miner logs are not committed, so exact per-node virtual-processor queue depth, individual `resolve_virtual` durations, and which tips were dropped during settle cannot be read directly from logs.
- `virtualParentHashes`, sink blue score, pruning point, and retention root were not recorded in Run 29b.
- Per-process node CPU was not recorded during the settle phase (only host-level `cpu_pct` in `host.jsonl`), so the Q4 settle CPU distinction rests on host-level CPU above the GD idle baseline rather than per-`kaspad` process CPU.
- Whether the four still-busy unequal-sink DK trials (t2, t5, t6, t9) would have converged to equal sinks given a longer settle window cannot be determined from 600 s data.
- The exact cause of the monitoring session interruptions noted in the report is not recorded in the committed evidence.
