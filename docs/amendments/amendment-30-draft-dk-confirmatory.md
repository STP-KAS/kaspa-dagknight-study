# Amendment 30 — Fresh Confirmatory Run: DK Baseline vs DK v2.1, with GD Control

> **DRAFT — not launched.** Not yet a final pre-registration. The status becomes **READY TO LAUNCH** only after the desk builds of both diagnostic binaries exist and their SHA-256 hashes are recorded below, the counter pre-flight has passed, and the remaining harness items listed under "Open before launch" are closed.
>
> Revised 2027-01-02 (Europe/Brussels, UTC+1) to apply the six required changes and the nice-to-have items from [TN10 ops2's audit of this draft](../../audits/ops2-audit-of-a30-draft.md) (e4e6a61). Only Amendment 29 Stage 1 data and its audits were used. No Amendment 29 Stage 2 data were read.
>
> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.
>
> Drafted 2027-01-02 (Europe/Brussels, UTC+1) using only Amendment 29 Stage 1 and its audits.
>
> Revised again 2027-01-02 (Europe/Brussels, UTC+1) to apply [TN10 ops2's audit of the revised draft](../../audits/ops2-audit-of-a30-draft-rev.md) (fcec3c7): busy-disagreement reporting and sensitivity, analyzer fixes, and the harness relay, layout and pre-flight items. Still **DRAFT**. No Amendment 29 Stage 2 data were read, and desk was not used.
>
> Revised again 2027-01-02 (Europe/Brussels, UTC+1) to apply the four required changes from [TN10 ops2's re-audit](../../audits/ops2-audit-of-a30-draft-rev2.md) (17f1066): directional busy sensitivity, unknown busy flag on failed CPU reads, the missing-series rule reconciled with the exclusion rule, and committed sink-change attribution code. Still **DRAFT**. No Amendment 29 Stage 2 data were read, and desk was not used.
>
> Revised 2027-01-02 (Europe/Brussels, UTC+1) to apply the recommendations of [TN10 ops2's audit of 2c04fdf](../../audits/ops2-audit-of-a30-draft-rev3.md) (e2dcb84): wider counter-based backlog window, counter and relay data-quality flags, labels on the remaining sensitivity analyses, and committed Linux dry-run artefacts. Still **DRAFT**. No Amendment 29 Stage 2 data were read, and desk was not used.

> Revised 2027-01-02 (Europe/Brussels, UTC+1) after [TN10 ops2's cross-audit of A28 stage 2 and the A30 endpoint](../../audits/ops2-audit-of-a28-stage2-and-a30-endpoint.md) (11988b2), and after the desk builds and pre-flight checks. Records the decisions on the fixed time, the primary, n = 20 per arm, the secondary endpoints, the identical log level and the final desk binary hashes (see "Decisions after ops2 audit 11988b2"). Still **DRAFT**. No counted trial has been run.
>
## Purpose

Confirm in a fresh run whether the proposed DAG Knight v2.1 patch increases sink agreement across nodes compared with baseline DAG Knight, on the same desk setup as [Amendment 29](amendment-29-a28-parent-set-v21.md). A secondary purpose is to distinguish late or deferred block processing from sink changes that occur without new blocks.

Only trials from this amendment will be used. No Amendment 29 trial, from Stage 1 or from the exploratory Stage 2 described in [Amendment 29a](amendment-29a-deviation.md), will be pooled into this analysis. Conclusions will be limited to the tested branches and setup.

## Arms, Binaries and Topology

- **DK:** baseline DAG Knight, release `kaspad` at rusty-kaspa `9e26640`. Amendment 29 SHA-256 `4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05`.
- **DK21:** the same release build plus proposed patch v2.1 (`15aba96`, `fixes/2027-01-02-dk-sink-determinism/0003-dk-deterministic-sink-search-v2.1.patch`), four post-sink attempts. Amendment 29 SHA-256 `648F33FCD7A5A5915A557120CD307CB533E3E24E852D392F27DF49E2AFC6C62C`.
- **GD control:** GHOSTDAG, using the same binary as DK with the GHOSTDAG parameter override.
- **Setup:** the same three-node symmetric cycle and relay proxy with 1000 ms delay (15% jitter) in both directions of every configured link, as in Amendment 29. Same `desk4` CPU pinning. One 1-thread gRPC miner per node with `--mine-when-not-synced`, real proof-of-work. Each trial starts from fresh node data. Verify before mining that each node has one inbound and one outbound peer.
- **Active window:** 300 s per trial.
- **Settle period:** fixed length. Settle starts when mining stops (settle time 0) and **always runs for 900 s in every trial of every arm**, whether or not the nodes become quiet. Poll every 1 s. The Amendment 29 `vp-quiescence` conditions are still evaluated and recorded, but they no longer end settle: a node is quiet when its `kaspad` CPU delta is below 50 ms in a 1 s interval; quiescence is reached when all three nodes are continuously quiet with equal tip sets for 15 s, or after 30 s of continuous quiet if tip sets differ. Agreement itself does not end the trial.
- **Binaries:** both arms use builds that include the diagnostic patch [`desk/a30/diag-0001-per-second-counter.patch`](../../desk/a30/diag-0001-per-second-counter.patch) (SHA-256 `9C489DF45630226188254AA1F9939F819B4CA666E4F594EA561ED457B5040861`). DK and GD use `9e26640` plus diag-0001. DK21 uses `9e26640` plus v2.1 (`0003`) plus diag-0001. The patch only changes the consensus monitor's logging (see Instrumentation). Final desk SHA-256 hashes: base + diag-0001 (DK and GD) `853A85F8C825B643817718A5472F83A8F2224542C8651EBA9338F475DE0E65EF`; v2.1 + diag-0001 (DK21) `3B3059D304C0FD19F81C1C70ED10B59E390242167447B3B0EBD915485F214366`. Built on desk in separate target directories; marker checks: `A30PROC` in both, `DK post-sink pick:` only in the v2.1 binary.
- **Logging:** all three arms use `--loglevel=debug` (revised after ops2 audit 11988b2; earlier drafts said `info,kaspa_consensus::pipeline::virtual_processor::processor=debug`). The DK21 `"DK post-sink pick:"` line is emitted by that module. This removes the logging difference between arms in Amendment 29. Verify in the pre-flight check that the line is present for DK21.
- **Synchronization:** capture and preserve crash output. Flush logs before stopping each trial's own nodes where possible, and record the final instrumentation sample before stopping them.

The diagnostic logging change is needed, so the Amendment 29 binaries are not reused. The same diag-0001 patch is applied to both trees.

## Sample Size and Schedule

**Single fixed sample: 20 trials per arm, 60 trials in total** (revised from 15 per arm; see "Decisions after ops2 audit 11988b2"). No interim efficacy analysis, no alpha spending, and no extension of this run. At the Amendment 29 Stage 1 pace this is roughly 9 hours; the maximum is about 15 hours plus setup.

**Power.** Using only Amendment 29 Stage 1 for planning (DK 2/5, DK21 5/5), the exact power of a two-sided Fisher test at 0.05 with 15 per arm is:

| DK agreement | DK21 agreement | Power |
|---|---|---|
| 40% | 100% | 0.991 |
| 40% | 95% | 0.886 |
| 60% | 95% | 0.519 |
| 50% | 90% | 0.536 |
| 40% | 80% | 0.447 |

The five Stage 1 trials per arm are a very rough basis, and a smaller real effect may well be missed. A non-significant result will be reported as inconclusive, not as evidence that the arms are equivalent.

**Minimum detectable difference at n = 15.** Exact two-sided Fisher test, nominal alpha 0.05. Because the exact test is conservative, its actual type I error at equal rates is about 0.016 (0.0161 at 40%, 0.0164 at the pooled 7/15 = 46.7%, 0.0165 at 50%). Planning baselines are Amendment 29 Stage 1 DK 2/5 (40%), the pooled DK baseline 7/15 (46.7%) and 50%. In the improvement direction (DK21 above DK):

| DK agreement | Smallest DK21 rate with at least 80% power (continuous) | Smallest DK21 count out of 15 with at least 80% power | Power at that count | Power one count lower |
|---|---|---|---|---|
| 40% | 92.1% (difference 52.1 points) | 14/15 (93.3%) | 0.839 | 0.638 (13/15) |
| 46.7% (7/15) | 95.2% (difference 48.5 points) | 15/15 (100%) | 0.966 | 0.731 (14/15) |
| 50% | 96.6% (difference 46.6 points) | 15/15 (100%) | 0.941 | 0.667 (14/15) |
| 60% | not reached even at 100% | none | 0.783 at 15/15 | — |

So at n = 15 this run can reliably detect only a large improvement, roughly 47 to 52 percentage points, and only if the DK baseline is at or below about 50%.

**Randomness.** Only the schedule (seed `2027010230`) and the Monte Carlo fallback for the secondary tests (seed `2027010231`) are seeded. Miner, node and patch randomness, including the v2.1 post-sink random pick, is not seeded.

**Order (original n = 15 schedule, superseded by the n = 20 schedule under "Decisions after ops2 audit 11988b2"):** balanced blocks of three, one trial per arm, generated with Python `random.Random(2027010230)`. The list of all six permutations, repeated twice, followed by the three cyclic rotations starting GD, DK and DK21, was shuffled once. Each arm appears five times in each position within a block.

| Block | Order |
|---|---|
| 1 | DK21, DK, GD |
| 2 | GD, DK, DK21 |
| 3 | DK21, DK, GD |
| 4 | DK21, GD, DK |
| 5 | GD, DK21, DK |
| 6 | DK21, GD, DK |
| 7 | GD, DK, DK21 |
| 8 | DK, DK21, GD |
| 9 | DK, DK21, GD |
| 10 | DK, GD, DK21 |
| 11 | DK, GD, DK21 |
| 12 | DK, DK21, GD |
| 13 | GD, DK21, DK |
| 14 | GD, DK, DK21 |
| 15 | DK21, GD, DK |

## Endpoints and Analysis

The independent unit is the trial, not the node or the sample.

**Single confirmatory primary endpoint — E1, sink agreement at the fixed settle time of 900 s.**

- **Primary field:** `sinks_equal_at_fixed_settle_900s` in the trial JSONL row.
- **Primary sample:** the settle-series sample with the largest `t_ms` that is less than or equal to 900,000, where `t_ms` is milliseconds since mining stopped. That sample must be no more than 1,500 ms before 900,000. Samples with `end: true` (the extra snapshot written after the loop) are not used.
- **Value:** true only if all three nodes have a non-null sink label in the primary sample and the three labels are equal. Otherwise false.
- **Crash or missing sink:** if any node has no sink in the primary sample, for example because it crashed or its RPC read failed, `sinks_equal_at_fixed_settle_900s` is false and `primary_missing_reason` is `crash_missing_sink`. Such trials count as disagreement in the primary analysis and are also listed separately per arm. A sensitivity analysis (secondary/exploratory) repeats E1 without them (`sensitivity_excluding_crash_missing`).
- **No usable sample:** if there is no sample within the tolerance, `primary_missing_reason` is `no_sample_within_tolerance` or `no_sample_before_fixed_time`. The trial is then treated as a missing slot under "Exclusions and Interruptions", not carried forward from an earlier sample.
- **Series files:** the final analysis **requires** `--series-dir`; the analyzer exits with an error without it, except in self-test mode (`--selftest` or `--self-test`). With the series directory, the analyzer recomputes the primary from `<trial_id>/settle_series.json` with the same rule, including ignoring samples with `end: true`, and reports any difference from the row field. If that file is absent or unreadable for a completed trial, the trial **stays in the primary**, in line with "Missing instrumentation in an otherwise completed trial does not remove that trial from E1": the harness's own live-computed `sinks_equal_at_fixed_settle_900s` (and its `busy_at_fixed_time`) in the row is used, and the trial is flagged `series_file_missing` (`series_missing`), reported in the analyzer notes and in `series_files.missing`. A secondary/exploratory sensitivity analysis repeats E1 without the flagged trials (`sensitivity_excluding_series_missing`). If the series file is missing **and** the row has no usable primary value, the trial is a missing slot under "Exclusions and Interruptions". If the series file is present but has no usable sample within the tolerance, the series-derived result applies and the trial is a missing slot as described under "No usable sample".
- **Test:** two-sided Fisher's exact test, **DK21 vs DK**, alpha **0.05**, used entirely at the single final analysis. Report both proportions, the risk difference, and a 95% Newcombe confidence interval for that difference. A confirmatory improvement is claimed only if p ≤ 0.05 and DK21 agreement is higher. A significant result in the opposite direction will also be reported.
- The analyzer recomputes the primary value from each trial's `settle_series.json` when the series directory is given, and reports any difference from the row field.

**Why a fixed time, and why 900 s (from Amendment 29 Stage 1 only).** End-of-settle in Amendment 29 was reached either by quiescence or at the 900 s cap, so it was measured at different times: from about 109 s (DK21 t5) to 900 s (DK t4 and t5). A disagreement at the cap while nodes were still busy could mean "not finished yet" rather than "will not agree". A fixed time removes that mixture. Stage 1 settle series (`desk/a28-v21/stage1/host-capture/trials/*_settle_series.json`) show:

| Trial | Settle ended (s) | vp-quiescent | Sinks equal at end | Agreement stable from (s) | Last sampled sink change (s) |
|---|---|---|---|---|---|
| GD t1–t5 | 250–340 | yes | yes, 5/5 | 209–293 | — |
| DK t1 | 309 | yes | **no** | — (equal only from 280 to 293) | 293 |
| DK t2 | 229 | yes | yes | 213 | 213 |
| DK t3 | 323 | yes | yes | 271 | 271 |
| DK t4 | 900 (cap) | no | no | — | 835 |
| DK t5 | 900 (cap) | no | no | — | 640 |
| DK21 t1 | 374 | yes | yes | 358 | 358 |
| DK21 t2 | 374 | yes | yes | 358 | 358 |
| DK21 t3 | 639 | yes | yes | 548 | 548 |
| DK21 t4 | 555 | yes | yes | 539 | 539 |
| DK21 t5 | 109 | yes | yes | 64 | 64 |

- The latest start of stable agreement among trials that agreed was 548 s (DK21 t3). Any fixed time before about 550 s would have counted DK21 t3 as disagreement although it agreed at its own settle end.
- The latest sampled sink change in Stage 1 was at about 835 s (DK t4), and DK t5 changed at about 640 s. A fixed time before about 840 s would measure DK t4 before its last change.
- 900 s is the existing Amendment 29 cap, later than both of these, with about 65 s after the last observed change. Stage 1 gives no basis for a time later than 900 s, because no Stage 1 trial was observed beyond it.
- In Stage 1, agreement at every fixed time from 600 s to 900 s, carrying each finished trial's last observation forward, gives the same classification as end-of-settle: GD 5/5, DK 2/5, DK21 5/5. The fixed time therefore does not change the Stage 1 picture; it removes the variable measurement time.
- DK t1 shows why agreement at one instant is not the same as stable agreement: its sinks were equal from about 280 s to 293 s, then node 3 changed, and it ended in disagreement after reaching quiescence. Time to stable agreement is therefore reported separately as exploratory.
- **Limit of this justification:** Stage 1 stopped sampling when quiescence was reached, so it does not show whether a trial that agreed at quiescence would still agree at 900 s. In Stage 1 no trial went from equal to unequal sinks after reaching agreement, except DK t1 before its quiescence. Because A30 keeps every trial running to 900 s, the primary does not rely on carrying earlier observations forward.
- **Cost:** every trial takes the full 900 s of settle, so a trial lasts about 20 minutes plus setup, and 45 trials about 15 hours plus setup. At 20 per arm, 60 trials take about 20 hours plus setup.

**Quiescence and censoring definitions for A30.**

- `vp_quiescent_before_fixed_time`: true if a vp-quiescence condition (above) was first met at a settle time of at most 900 s. `vp_quiescent_ms` is the start of the quiet period that satisfied it, as in Amendment 29, or -1 if not reached. `vp_quiescent_sample_ms` is the sample time at which it was detected.
- `busy_at_fixed_time`: **CPU-based**, not derived from the processed-block counter. It is true if at least one node had a `kaspad` CPU delta of 50 ms or more in the primary sample's 1 s interval, and false only if all three nodes had a known CPU delta below 50 ms. A failed or missing CPU read is recorded as missing (`null` in `node_cpu_delta_ms` and `vp_quiet_nodes`), never as 0; a negative delta is also recorded as missing. If no node is known to be busy and at least one node's CPU reading is missing, `busy_at_fixed_time` is unknown (`null`). A settle sample recorded after a failed RPC read has no CPU fields and is unknown. CPU use does not by itself show that blocks are waiting to be processed.
- **Disagreements while busy (pre-specified).** The primary stays agreement at 900 s and is analysed as defined above. A confirmatory claim describes **agreement by 900 s**, not eventual agreement: a trial still working through a backlog at 900 s can be counted as disagreement because it had not finished. In addition:
  - Per arm, the disagreements at 900 s are reported split into **busy** (`busy_at_fixed_time` true), **not busy** (`busy_at_fixed_time` false) and **busy flag unknown** (missing or non-boolean), with trial identifiers and counts. Crash-missing trials among them are listed too.
  - **Sensitivity analysis (secondary/exploratory):** disagreements with `busy_at_fixed_time` true are treated as unknown, and disagreements whose busy flag is unknown are treated the same way, as unknown. The bounds are directional for DK21 versus DK:
    - **Most favourable to DK21:** DK21's busy or unknown-flag disagreements count as agreement, and DK's stay disagreements.
    - **Least favourable to DK21:** DK21's stay disagreements, and DK's busy or unknown-flag disagreements count as agreement.
    Crash-missing trials stay disagreements in both, and not-busy disagreements are never reclassified. Each bound is reported for DK21 and DK with its two-sided Fisher exact p-value, and GD descriptively. If the confirmatory-improvement conclusion (p ≤ 0.05 and DK21 higher) differs between the primary and either bound, this is reported, and the primary result is read together with that warning. This sensitivity cannot change which result is reported as the primary. For reference, with DK21 12/15 and DK 6/15 and all disagreements busy, the primary p is 0.0604, the most favourable bound is 15/15 versus 6/15 with p 0.0007, and the least favourable bound is 12/15 versus 15/15.
- **Censoring:** the primary endpoint is not censored, because every completed trial is observed at 900 s. Censoring applies only to the exploratory time to stable agreement, which is censored at 900 s when the trial does not agree at 900 s.
- **Legacy fields:** in Amendment 29, `settle_censored` started true and became false only when equal sinks **and** equal `blockCount` values were held for 5 s (`converged`). It did not record quiescence or the 900 s cap. That is why DK21 t2, DK t2, DK21 t3, DK t3 and DK21 t4 are `settle_censored: true` although they reached vp-quiescence and ended with equal sinks, and why DK t1 is `settle_censored: true` and quiescent but ended with unequal sinks. The host-capture `settle_timeout` event used the same equal-sinks-and-counts condition. A30 keeps writing the legacy fields for continuity, labels them as legacy, and never uses them for the primary, for quiescence or for censoring.

**Secondary endpoints, DK21 vs DK:**
- **E2:** active CPU ms per block, defined as in Amendment 29.
- **E3:** maximum tip count during the active window, defined as in Amendment 29.

E2 and E3 are labelled secondary/exploratory everywhere in the report. They use two-sided Mann-Whitney U tests with Holm-Bonferroni correction across these two tests only. Because exact enumeration can be expensive at 15 per arm, use the precommitted analyzer: exact if feasible, otherwise 100,000 Monte Carlo label permutations with seed `2027010231` and the add-one correction. These two are designated secondary so that the full primary alpha goes to the agreement question.

**Exploratory diagnostics (no hypothesis test):**
- Time to stable agreement: the start of the final uninterrupted run of equal sinks that lasts through the primary sample, censored at 900 s if the primary is false.
- `busy_at_fixed_time` and `vp_quiescent_before_fixed_time` per trial.
- Sink-change classes from the per-second counter, high-CPU unchanged periods, and DK21 fallback rates, as defined below.

**GD control:** report GD agreement and the same measures descriptively, and compare DK21 and DK with GD only as descriptive benchmarks. GD does not enter the primary test. If GD disagrees in more than 1 of its 20 trials, investigate the host and harness and report the primary result together with that warning; do not discard the data.

**Monitoring during the run:** automated health checks may report completion, disk, host health and instrumentation failures. No one will compute or inspect comparative outcomes or primary-test results before all trials are complete. Any access to partial outcomes will be documented.

## Exclusions and Interruptions

- Keep every completed trial, including disagreements, settle timeouts, high CPU, low tip counts, narrow or wide DAGs, and route-full rejects. There is no exclusion based on an outcome.
- Any gap or interruption is classified as a host outage first.
- A trial may be replaced only if it could not start or complete because of a documented host outage, a disk-guard safety stop, or a recorded launch error (wrong binary, wrong arm, wrong delay or failed topology) identified without using comparative outcomes. Preserve the interrupted trial and its evidence, record the reason before knowing other trials' results, and run one replacement at the end of the schedule under a new trial identifier. At most one replacement per scheduled slot.
- If a slot is still missing, run no further replacements. Report the available trials and a sensitivity analysis (secondary/exploratory) of E1 under the best and worst assignments of the missing binary outcomes (`sensitivity_missing_slots`). If the conclusion differs between those assignments, report E1 as inconclusive.
- Missing instrumentation in an otherwise completed trial does not remove that trial from E1. Report the missing fraction; classify affected diagnostic events as unknown.

## Instrumentation

Record continuously during the active window and the whole settle period, through the final sample. Write each record incrementally so an interruption does not lose earlier data. All records carry the trial, phase, a common harness monotonic timestamp and Brussels wall time with its offset. Record clock-versus-monotonic differences.

### Per-second, per-node samples

For each node, every 1 s:
- **Sink:** a trial-local integer label, shared across the three nodes so equality can be compared without publishing hashes.
- **Tips:** tip count and the full tip set as trial-local labels.
- **Processed-block count:** a cumulative, monotonically increasing count of newly processed unique blocks at that node. Also record cumulative accepted blocks separately, including singular and plural acceptance messages. Do not substitute `blockCount`, `headerCount` or virtual DAA score; those are recorded only as separate fields, because they are DAA-based estimates (see the [block-count metric check](../../desk/2027-01-01-block-count-metric-note.md)).
- **Virtual parents:** the full ordered virtual-parent list as trial-local labels, its count, and whether its first entry equals the sink.
- **kaspad CPU:** cumulative process CPU time, the delta since the previous sample, and CPU as a fraction of the actual elapsed interval. Use the OS process CPU time; a failed read is recorded as missing, not as zero.
- RPC and CPU-read start and end times, and any read errors.

The existing node logs report processed blocks only about every 10 s. **Per-second counter (diag-0001).** The patch changes only `consensus/src/pipeline/monitor.rs`. The consensus monitor wakes every 1 s instead of every 10 s and writes one info line per second:

`A30PROC seq=<n> uptime_ms=<ms> body_counts=<n> header_counts=<n>`

`body_counts` is the existing cumulative count of block bodies processed by the body processor, the same counter behind the periodic "Processed N blocks" line. The existing 10 s summary line is still written every tenth tick, with its previous behaviour. The patch does not read or change consensus state. It applies cleanly to `9e26640` and to `9e26640` plus v2.1. On the Linux box both release builds compiled, and each wrote `A30PROC` lines once per second with consecutive `seq` values (intervals 1.000–1.002 s over 24 and 14 lines). The desk builds and hashes are still pending. The harness parses these lines into `a30proc_series.json`, aligned by wall clock to settle time. The run must not start if the counter pre-flight fails.

Each final record must not duplicate a CPU delta for summation. If a duplicate final snapshot is written, mark it and exclude its CPU delta.

### Relay arrival times

Continue relay recording through settle as well as the active window. Implemented in [`desk/a30/delay_proxy_a30.mjs`](../../desk/a30/delay_proxy_a30.mjs), a copy of `delay_proxy_stats_win.mjs` with the same FIFO delay logic, plus [`desk/a30/relay_decode_a30.mjs`](../../desk/a30/relay_decode_a30.mjs) and [`desk/a30/blake2b.mjs`](../../desk/a30/blake2b.mjs).
- At the relay proxy, for every delivered chunk, record sender, receiver, the time the proxy received the chunk, the time it forwarded it toward the receiver, and its size. Keep the existing FIFO delay behaviour unchanged. Proxy chunks are TCP data and are not necessarily blocks.
- At the receiving node, record the time each block arrives through relay and the time it is processed, as distinct from when it is accepted. Use trial-local block labels.
- Record local miner submissions separately, so a locally submitted block is distinguished from a relayed one.
- Also retain per-second proxy aggregates per direction: delivered chunks and bytes, and in-flight queue size.

**How this is recorded (harness revision after fcec3c7).**
- The proxy decodes the P2P stream passively (HTTP/2, gRPC framing, protobuf) and writes `relay_blocks_proxy.jsonl`: every full block message on each of the six directions, with the time the proxy finished receiving it and the time it finished forwarding it. On loopback, the forward time is the relay arrival time at the receiving node. The harness replaces block hashes with trial-local labels (`relay_blocks.jsonl`) and deletes the raw file. `relay_chunks.jsonl` records every delivered chunk with direction, receive time, forward time and size.
- Per-block processing time at the node is **not** available directly: a local check found that the node's JSON RPC did not answer `blockAdded` subscription requests. Instead, the node logs' `Accepted ... via relay` / `via submit block` lines are parsed into `node_block_events.jsonl` with their log timestamps. These are acceptance events written after processing, they are batched, and a batched line names only one representative block, so per-block acceptance is partial. Processing progress per node per second comes from the `A30PROC` counter.
- Local submissions are distinguished by the `via submit block` counts in those lines; relayed blocks by `via relay` and by the proxy records toward that node.
- The proxy status is sampled every second through settle as well as the active window (`proxy_settle_series.json`), and per-direction chunk and byte totals at settle start and end, with their differences, are written to `proxy_settle_totals.json`.
- Node-side sink-search candidates: the debug line `Dagknight selected candidate: <hash>` (DK arms only) is recorded with its log timestamp and a trial-local label in `node_dk_candidates.jsonl`. It is a candidate within sink search, not the final sink, and GD has no such line.
- Output layout: each trial writes to `LOGROOT/<trial_id>/`, so `LOGROOT` is exactly the analyzer's `--series-dir`.
- Linux-box check (not desk): three short private-devnet trials, one per arm, 20 s active and 25 s settle, loopback only, with a Linux copy of the harness whose Windows process helper was replaced by `/proc` reads. All three completed; relay block records, chunk records, acceptance events, settle proxy samples and per-direction settle totals were written; every representative acceptance label and DK candidate label was also seen in the proxy block records; the decoded block hashes matched the nodes' block lists in an earlier two-node check. With the fixed time set to the dry run's 25 s, the analyzer recomputed the same primary value, sample time and busy flag as the harness row for all three trials. The Windows harness itself has not been run on desk.

### Classification of sink changes

Implemented before the first counted trial in [`desk/a30/attribute_sink_changes.py`](../../desk/a30/attribute_sink_changes.py) (secondary/exploratory). For each change of a node's sampled sink between consecutive settle samples it combines the per-second `A30PROC` counter, the per-block relay arrival times at that node from the relay proxy, and the node's Accepted events (supporting evidence only, batched and possibly delayed). Fixed windows: the interval (previous sample, current sample]; the counter is read at the last `A30PROC` sample at or before the current sample plus 1,000 ms; the backlog window contains the relay blocks that arrived up to the previous sample and are estimated not yet processed, as defined below. Classes:
- **`new-block-since-previous-sample`:** the processed count increased and a relay block arrived at the node in the interval.
- **`backlog-processing`:** the processed count increased, no relay block arrived in the interval, but the backlog window contains at least one estimated unprocessed relay block.
- **`no-new-input`:** the processed count did not increase and no relay block arrived in the interval.
- **`ambiguous`**, with a reason: counter missing, relay records missing, processed count increased without any relay arrival in the interval or backlog window (possible local submission or unrecorded arrival), or relay arrival in the interval without an increase in the processed count. A stale or inconsistent counter, unknown counter freshness, or incomplete relay records also make the change ambiguous.

**Backlog window, pre-specified after [TN10 ops2's audit](../../audits/ops2-audit-of-a30-draft-rev3.md) (e2dcb84).** This secondary/exploratory rule is fixed before the first counted trial and will not be changed after seeing counted trials.
- For each node, start at the beginning of the recorded trial, including setup and the active period. Each distinct relay block delivered to that node (first delivery of its trial-local `block_label`; a record without a label counts separately) enters a first-in, first-out queue at its arrival time.
- At each actual `A30PROC` counter line (`a30proc_raw.json`), first add relay arrivals at or before that line, then remove from the front of the queue as many blocks as the counter increased, stopping when the queue is empty. If raw counter lines are unavailable for a node, the aligned series is used for this estimate and counter freshness is flagged as unknown.
- The backlog window starts at the beginning of the trial or at the last reset, and ends at the previous sample. At the start of the change interval (`t_prev`), the backlog count is the number of blocks still queued. The counter is evaluated continuously up to that point, so a backlog that the counter cleared between sink changes is not carried forward.
- Crossing into settle does not reset the window. A sink change resets it only if, at the current sample, the queue is empty and the counter evidence for that change is fresh and consistent. If blocks remain, or the counter cannot show that the backlog cleared, the window continues.
- **Reasoning:** the previous window discarded every arrival before settle and restarted at every sink change. A block that arrived before settle could still be waiting, and one batch could cause several successive sink changes. Both cases produced unnecessary `processed_without_relay_arrival` labels. Conversely, the previous window treated any earlier arrival in its range as backlog even if it had already been processed. Tracking the counter from the start of the trial ties the window to estimated unfinished processing instead of to settle or sink-change boundaries.
- **Limitations:** the queue is an estimate, because the counter identifies neither blocks nor whether they were submitted locally. It counts locally submitted blocks as well as relayed ones, so local processing can make the estimated backlog look cleared too early. A block that the node already had and later received through relay for the first time can leave an estimated backlog that the counter does not clear. The counter ticks about once per second. `backlog-processing` therefore remains a timing-based label, not proof of which block caused a sink change.

**Data-quality flags in the attribution output.** These are checked when the script reads a trial directory.
- **Stale counters:** freshness uses the actual lines in `a30proc_raw.json`, converted to settle time with `proxy_settle_totals.json` (or a consistent offset derived from timestamped records). The aligned series carries values forward and cannot show freshness. A counter line may report the same value as the previous line and still be fresh. For each sink change, examine the interval from the last counter line at or before `t_prev` through `t_cur`, including `t_prev` and `t_cur`, and any counter line in the following 1,000 ms grace period that the delta can use. A gap of **more than 2,000 ms** without a counter line is stale; exactly 2,000 ms is not. Missing sequence numbers and decreases in the counter are also flagged. If the actual lines or their time alignment are missing, freshness is unknown. Each node's gaps over the whole settle period are listed, even where no sink changed.
- **Incomplete relay records:** relay records are flagged if `relay_blocks.jsonl` is missing, unreadable or empty; if it contains malformed lines or invalid records; if the recording summary is missing or disagrees with the file; if the harness recorded malformed proxy lines; if decoder status is missing or lacks any of the six directions; if the decoder reports errors, undecoded connections or no connections; or if decoder and recorded block counts disagree. Direction-specific problems flag the receiving node; problems affecting the whole file flag all three nodes. The harness now counts malformed proxy lines instead of silently dropping them. Before stopping the proxy, it requests a final decoder-status write over loopback, including on Windows.
- The proxy records `pending_delivery_blocks`, the decoded blocks not yet forwarded. A difference fully explained by that count is reported as a note. Older recordings, including the committed Linux dry run, lack this count; an unexplained excess of decoded over delivered blocks is reported separately as a note and in the per-direction counts, because it may be blocks left in the delay queue at the end.
- Each affected event lists `data_quality_flags`, is classified as `ambiguous`, and retains the timing-only classification in `timing_class`. The output also gives counts before applying these flags (`counts_from_recorded_timing`). Missing data are not treated as evidence of a complete record. None of these flags removes a trial from the primary analysis or changes the primary value.
- Report attribution counts and the share of ambiguous sink changes per arm, with the flagged share, separately from the primary result.

The Accepted events are reported beside each change and never decide its class. Relay block labels and sink labels are numbered separately, so only timing is compared. The older counter-only classes `after_new_block`, `no_new_block` and `unknown` in the analyzer are kept as a simpler cross-check. The attribution covers the settle period.

Checks on the Linux box (not desk): the attribution self-test passes 43 of 43 synthetic checks. The previous version (2c04fdf) and the revised version were compared on the same Linux dry-run series ([comparison](../../desk/a30/dry-run-linux/attribution-comparison.json)).
- **Repeat dry run** (one short trial per arm, 25 s settle; [sanitized artefacts](../../desk/a30/dry-run-linux/README.md)): before, 1 of 39 sink changes was ambiguous; after widening the backlog, 1 of 39; after also applying data-quality flags, 1 of 39. No event changed class. In the remaining ambiguous DK21 change (n2), the raw counter at the previous sample showed the earlier distinct relay blocks cleared, and no new relay block arrived in the change interval. The node logs two accepted relay blocks in that interval; the counter alone does not identify the cause. The aligned counter had not yet reflected the latest raw line, so the two counter sources can differ slightly. No counter was stale and no relay record was flagged incomplete. The GD trial has a note that the old decoder status counted 8 more blocks than were recorded as delivered, consistent with blocks left in the delay queue at the end.
- **Earlier dry run** (25 changes): before, 2 of 25 were ambiguous. Widening the backlog changed both to `backlog-processing`, giving 0 of 25. Its DK trial had a decoder status of all zeros despite recorded relay blocks, so the data-quality check flags all 5 of that trial's sink changes, giving 5 of 25 ambiguous. Their timing-only classes remain in the output. Only its comparison results are included here; its input series are not committed.
- These short trials are checks of the code, not results, and neither produced a long backlog like the ones possible in 900 s trials.

For every change in a node's sampled sink between consecutive samples, write an event:
- **`after_new_block`:** that node's cumulative processed-block count increased since the previous sample.
- **`no_new_block`:** the processed-block count did not increase since the previous sample.
- **`unknown`:** either sample or its processed-block count is missing.

Also record the previous and new sink labels, whether the new sink was seen before on that node, the relay arrivals and accepted blocks in the same interval, relay arrivals since the node's previous sink change, and the time since the last processed block and last relay arrival. Windows are (previous sample, current sample].

A `no_new_block` change is a churn **candidate**, not proof: a block may have arrived or been accepted earlier, or the change may complete work started before the interval. Likewise, an `after_new_block` change shows only coincidence within the interval. Report counts per trial and per node, separately for active and settle periods. In addition, report periods longer than 30 s during which a node uses at least 80% of one core while its processed-block count and sink remain unchanged. These diagnostics are descriptive.

If timestamped sink-change events from the node itself are available, record them as well and use them to check for changes that reversed between 1 s samples. The primary classification remains the per-sample one.

### DK21 fallbacks

Use the debug line `"DK post-sink pick:"` (`attempts=N fallback=BOOL total_attempts=X total_fallbacks=Y`).
- Fallback rate per DK21 node and trial = number of these lines with `fallback=true` / number of these lines. Do not divide by the sum of attempts.
- Report the distribution of attempts, and separate active and settle periods.
- Check the counts against the final cumulative counters, and report any discrepancy, which may indicate lost log lines.
- Also record DAG Knight retries and cycle-guard hits for both DK arms.

### Host capture

Continue the host resource capture through setup, active, settle and shutdown. Record RAM, host CPU, processor and disk queues, disk free space, background public TN14 load, and process exits. The sanitized host-capture files and the instrumentation series (settle series, active series, `a30proc` series), or summaries with SHA-256 hashes of the raw files if they are too large, are committed together with the report, as was done for Amendment 29 Stage 1.

## Pre-flight

Before changing this document from draft to final and launching:
1. Finish the Amendment 29 run first; do not overlap the two runs on desk.
2. Obtain a cross-audit of this plan and its instrumentation.
3. Run separate, short pre-flight checks of the new harness, one per arm, outside the 60 trials. Verify topology, real proof-of-work, all recorded fields, relay and processed-block timestamps, the DK21 debug line, and log volume. Log these checks separately.
4. Measure instrumentation overhead in the pre-flight and report it.
5. Commit the final amendment, the harness and analyzer (sanitized), and the SHA-256 hashes of all binaries, parameter files, harnesses, relay proxy and analyzer **before the first counted trial**. Any later change is recorded as a dated deviation.
6. Counter pre-flight: run [`desk/a30/preflight_a30_counter.ps1`](../../desk/a30/preflight_a30_counter.ps1) on both diagnostic binaries. Each must write at least 25 `A30PROC` lines in 30 s, with consecutive `seq`, intervals between 900 and 1,100 ms by `uptime_ms`, and non-decreasing `body_counts`.
7. Binary hashes: at every trial launch, [`desk/a30/launch_a30.ps1`](../../desk/a30/launch_a30.ps1) checks the SHA-256 of the binary for that arm against `a30-binary-hashes.json` and stops on mismatch. The harness checks again before starting the nodes and hashes the executable image of each running node process.
8. Analyzer: [`desk/a30/analyze_a30.py`](../../desk/a30/analyze_a30.py) is committed before the first counted trial. Its self-test uses synthetic data only.

**Open before launch.**

- Desk builds of both diagnostic binaries and their SHA-256 hashes (not done while Amendment 29 Stage 2 uses desk).
- Counter pre-flight on desk, and the per-arm harness pre-flight checks on desk (`launch_a30.ps1 -Preflight`, one trial per arm, marked `preflight`, separate output files).
- Harness on Windows: the revised [`desk/a30/run_a30.sanitized.mjs`](../../desk/a30/run_a30.sanitized.mjs) adds relay recording through settle, per-block relay arrival records, per-direction proxy totals during settle, the `<trial_id>/` layout and node-side acceptance and DK candidate events. It has been run only as a Linux copy on the Linux box (see Instrumentation). It also fixes a pre-existing defect: the default hash-manifest path had an unescaped backslash, which only mattered when `A30_HASH_MANIFEST` was not set; the launcher sets it.
- Per-block node-side processing timestamps remain unavailable (see Instrumentation); acceptance events and the per-second counter are used instead.
- Cross-audit of this revision.

## Decisions after ops2 audit 11988b2

Recorded 2027-01-02 (Europe/Brussels, UTC+1), before any counted trial. Source: [TN10 ops2's cross-audit](../../audits/ops2-audit-of-a28-stage2-and-a30-endpoint.md) (11988b2), Part B, and the desk checks in [`desk/a30/desk-preflight/`](../../desk/a30/desk-preflight/README.md). Amendment 29 Stage 2 is exploratory; it is used here only to review design choices, never pooled into this analysis.

1. **Fixed time stays 900 s.** Amendment 29 Stage 2 was considered: its latest sampled sink change was in DK t7 on node 2 at 855.3 s, and DK t7 then became quiet but still disagreed. Stage 1's latest change was about 835 s. The margin between the latest observed change and 900 s is therefore about 45 s. Even so, 900 s stays, following ops2: the claim of this run is **agreement by 900 s**, and trials still busy at 900 s are right-censored. No data beyond 900 s exist, so 1200 s would be just as arbitrary, and it would add about 3.75 h (about 5 h at 60 trials); 1800 s would add more. A longer-cap pilot is optional and only relevant if eventual quiescence becomes the question. The busy split and the directional busy sensitivity analysis report how many disagreements at 900 s were still busy.
2. **Primary stays sink agreement at 900 s**, two-sided Fisher's exact test, DK21 vs DK, alpha 0.05, as defined under Endpoints and Analysis. ops2 found that the composite (not busy AND sinks equal) gives the same classification as agreement in the observed Amendment 29 data, that time to quiescence answers a different question (DK t7 was quiet but disagreed) with low power, and that a busy co-primary would spend alpha on a weak contrast.
3. **n = 20 per arm, 60 trials.** With the combined exploratory Amendment 29 rates (DK 3/10, DK21 8/10), ops2 estimated the power of the primary at about 0.68 for n = 15, about 0.85 for n = 20 and about 0.95 for n = 25. Recomputed here: 0.680, 0.846 and 0.946. n = 20 was chosen as the recommendation that reaches about 0.85. At n = 20 the smallest DK21 agreement with at least 80% power is 16/20 if DK is 30%, 18/20 if DK is 40%, and 19/20 if DK is 50%. A non-significant result remains inconclusive. The schedule was regenerated with seed `2027010230`: all six orderings of GD, DK and DK21 three times, plus the cyclic rotations starting GD and DK, shuffled once. Each arm appears 6 or 7 times in each position within a block.

| Block | Order | Block | Order |
|---|---|---|---|
| 1 | DK21, DK, GD | 11 | DK, GD, DK21 |
| 2 | DK21, DK, GD | 12 | GD, DK21, DK |
| 3 | GD, DK, DK21 | 13 | DK, DK21, GD |
| 4 | GD, DK, DK21 | 14 | DK21, DK, GD |
| 5 | DK21, GD, DK | 15 | DK, DK21, GD |
| 6 | DK, DK21, GD | 16 | GD, DK, DK21 |
| 7 | DK, DK21, GD | 17 | DK21, GD, DK |
| 8 | GD, DK, DK21 | 18 | DK, GD, DK21 |
| 9 | GD, DK21, DK | 19 | GD, DK21, DK |
| 10 | DK21, GD, DK | 20 | DK, GD, DK21 |

   The analyzer's expected count per arm is now 20, and its self-test was updated (51 checks pass). The historical ops2 example (DK21 12/15 vs DK 6/15) is kept as a 15-trial calculation and analysed with the incomplete-run flag.
4. **Secondary endpoints.** Secondary or exploratory, as recommended by ops2: `busy_at_fixed_time`, `vp_quiescent_before_fixed_time`, time to stable agreement censored at 900 s, the busy / not busy / unknown split of disagreements at 900 s with the directional sensitivity analysis, and E2 (CPU ms per block) and E3 (maximum tips). The composite (not busy AND sinks equal at 900 s) is reported descriptively only.
5. **Identical log level.** In Amendment 29, DK21 ran with `node_loglevel` debug, while GD and DK used info with the virtual-processor module at debug (ops2 11988b2, Part A). That affects CPU and maybe timing. For A30 every arm runs at `--loglevel=debug`, the level DK21 used in Amendment 29. [`launch_a30.ps1`](../../desk/a30/launch_a30.ps1) sets it and refuses to start if `NODE_LOGLEVEL` is anything else or `V21_LOGLEVEL` is set. The harness fixes the level to debug, refuses the same overrides, reads the command line of each of the three running node processes and stops the trial unless all show `--loglevel=debug`. After every trial the launcher checks that the row records debug and that all rows so far share one level. [`check_a30_loglevel.ps1`](../../desk/a30/check_a30_loglevel.ps1) fails if any arm is missing, any row is not debug, the arms differ, or a row lacks a passed command-line check.
6. **Final desk binary hashes.** base + diag-0001: `853A85F8C825B643817718A5472F83A8F2224542C8651EBA9338F475DE0E65EF`; v2.1 + diag-0001: `3B3059D304C0FD19F81C1C70ED10B59E390242167447B3B0EBD915485F214366`.

**Expected duration.** In the desk pre-flight and overhead checks, one trial took about 96–97 s for 30 s active plus 45 s settle, and about 125–126 s for 60 s active plus 45 s settle, so setup and shutdown take about 21 s per trial. A counted trial (300 s active, 900 s settle) is therefore about 20.3 minutes, and 60 trials about 20.3 hours plus the initial start.

**Still DRAFT.** ops2 asked for one quick last check of the final version before the first counted trial.

## Desk Safety Rules

- Public TN14 `kaspad` and `kaspa-miner` PIDs (`21676`, `45072`) and disk-guard PID (`36444`) untouched. Verify the identity of these processes before launch without changing them.
- At most 3 private `kaspad` processes (below the 4-process cap).
- `C:` free space above 20 GB at all times; disk-guard stop file respected before every trial. Also check free space and the stop file during each trial; if either limit is reached, stop only this run's private trial processes, preserve evidence, and do not start another trial.
- Rotate or compress verbose logs after each trial. Preserve crash evidence.
- Any gap or interruption is classified as a host outage first.
- CPU mining only, on the closed private devnet. No mainnet.

## Reporting and Self-check

Publish all trials, interruptions, replacements, primary and secondary results, and diagnostics, with a link to the disclaimer. The primary is reported as agreement by 900 s, together with the busy, not-busy and unknown split of disagreements and the directional busy sensitivity analysis (secondary/exploratory). Report the result only for this three-node, 1000 ms, single-host setup. Before publishing, check the analysis against the committed raw-derived data, look for host or harness explanations, and have it cross-audited.

**Draft review notes.** A fixed 15 per arm avoids optional stopping but will miss moderate effects; it is also a long desk run. The added instrumentation may increase CPU and disk use, which is why all arms get the same instrumentation and the pre-flight measures overhead. The previous-sink (`prev_sink`) dependence of DK sink search remains a separate open item and is not resolved by this design.
