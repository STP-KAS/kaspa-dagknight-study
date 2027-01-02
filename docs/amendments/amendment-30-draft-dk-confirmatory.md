# Amendment 30 — Fresh Confirmatory Run: DK Baseline vs DK v2.1, with GD Control

> **DRAFT — not launched.** Not yet a final pre-registration.
>
> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.
>
> Drafted 2027-01-02 (Europe/Brussels, UTC+1) using only Amendment 29 Stage 1 and its audits.

## Purpose

Confirm in a fresh run whether the proposed DAG Knight v2.1 patch increases sink agreement across nodes compared with baseline DAG Knight, on the same desk setup as [Amendment 29](amendment-29-a28-parent-set-v21.md). A secondary purpose is to distinguish late or deferred block processing from sink changes that occur without new blocks.

Only trials from this amendment will be used. No Amendment 29 trial, from Stage 1 or from the exploratory Stage 2 described in [Amendment 29a](amendment-29a-deviation.md), will be pooled into this analysis. Conclusions will be limited to the tested branches and setup.

## Arms, Binaries and Topology

- **DK:** baseline DAG Knight, release `kaspad` at rusty-kaspa `9e26640`. Amendment 29 SHA-256 `4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05`.
- **DK21:** the same release build plus proposed patch v2.1 (`15aba96`, `fixes/2027-01-02-dk-sink-determinism/0003-dk-deterministic-sink-search-v2.1.patch`), four post-sink attempts. Amendment 29 SHA-256 `648F33FCD7A5A5915A557120CD307CB533E3E24E852D392F27DF49E2AFC6C62C`.
- **GD control:** GHOSTDAG, using the same binary as DK with the GHOSTDAG parameter override.
- **Setup:** the same three-node symmetric cycle and relay proxy with 1000 ms delay (15% jitter) in both directions of every configured link, as in Amendment 29. Same `desk4` CPU pinning. One 1-thread gRPC miner per node with `--mine-when-not-synced`, real proof-of-work. Each trial starts from fresh node data. Verify before mining that each node has one inbound and one outbound peer.
- **Active window:** 300 s per trial.
- **Settle gate:** same `vp-quiescence` gate as Amendment 29. Poll every 1 s, up to 900 s. A node is quiet when its `kaspad` CPU delta is below 50 ms in a 1 s interval. Settle ends when all three nodes are continuously quiet with equal tip sets for 15 s, or after 30 s of continuous quiet if tip sets differ. Agreement itself does not end the trial.
- **Logging:** all three arms use `info,kaspa_consensus::pipeline::virtual_processor::processor=debug`. The DK21 `"DK post-sink pick:"` line is emitted by that module. This removes the logging difference between arms in Amendment 29. Verify in the pre-flight check that the line is present for DK21.
- **Synchronization:** capture and preserve crash output. Flush logs before stopping each trial's own nodes where possible, and record the final instrumentation sample before stopping them.

If diagnostic logging changes are needed to record processed blocks (below), apply equivalent diagnostic-only changes to the baseline and DK21 builds, run the relevant tests, verify that the changes do not affect consensus, and record the new binary hashes before finalizing this amendment. Otherwise use the Amendment 29 binaries unchanged.

## Sample Size and Schedule

**Single fixed sample: 15 trials per arm, 45 trials in total.** No interim efficacy analysis, no alpha spending, and no extension of this run. At the Amendment 29 Stage 1 pace this is roughly 9 hours; the maximum is about 15 hours plus setup.

**Power.** Using only Amendment 29 Stage 1 for planning (DK 2/5, DK21 5/5), the exact power of a two-sided Fisher test at 0.05 with 15 per arm is:

| DK agreement | DK21 agreement | Power |
|---|---|---|
| 40% | 100% | 0.991 |
| 40% | 95% | 0.886 |
| 60% | 95% | 0.519 |
| 50% | 90% | 0.536 |
| 40% | 80% | 0.447 |

The five Stage 1 trials per arm are a very rough basis, and a smaller real effect may well be missed. A non-significant result will be reported as inconclusive, not as evidence that the arms are equivalent.

**Order:** balanced blocks of three, one trial per arm, generated with Python `random.Random(2027010230)`. The list of all six permutations, repeated twice, followed by the three cyclic rotations starting GD, DK and DK21, was shuffled once. Each arm appears five times in each position within a block.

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

**Single confirmatory primary endpoint — E1, sink agreement at the end of settle.** `settle_end_sinks_equal` is true only if all three nodes report the same sink at the final settle sample, whether settle ended by quiescence or at the 900 s cap. If a private node crashes and no final sink is available for all three nodes, the trial counts as disagreement. Test: two-sided Fisher's exact test, **DK21 vs DK**, alpha **0.05**, used entirely at the single final analysis. Report both proportions, the risk difference, and a 95% Newcombe confidence interval for that difference. A confirmatory improvement is claimed only if p ≤ 0.05 and DK21 agreement is higher. A significant result in the opposite direction will also be reported.

**Secondary endpoints, DK21 vs DK:**
- **E2:** active CPU ms per block, defined as in Amendment 29.
- **E3:** maximum tip count during the active window, defined as in Amendment 29.

E2 and E3 use two-sided Mann-Whitney U tests with Holm-Bonferroni correction across these two tests only. Because exact enumeration can be expensive at 15 per arm, use the precommitted analyzer: exact if feasible, otherwise 100,000 Monte Carlo label permutations with seed `2027010231` and the add-one correction. These two are designated secondary so that the full primary alpha goes to the agreement question.

**GD control:** report GD agreement and the same measures descriptively, and compare DK21 and DK with GD only as descriptive benchmarks. GD does not enter the primary test. If GD disagrees in more than 1 of its 15 trials, investigate the host and harness and report the primary result together with that warning; do not discard the data.

**Monitoring during the run:** automated health checks may report completion, disk, host health and instrumentation failures. No one will compute or inspect comparative outcomes or primary-test results before all trials are complete. Any access to partial outcomes will be documented.

## Exclusions and Interruptions

- Keep every completed trial, including disagreements, settle timeouts, high CPU, low tip counts, narrow or wide DAGs, and route-full rejects. There is no exclusion based on an outcome.
- Any gap or interruption is classified as a host outage first.
- A trial may be replaced only if it could not start or complete because of a documented host outage, a disk-guard safety stop, or a recorded launch error (wrong binary, wrong arm, wrong delay or failed topology) identified without using comparative outcomes. Preserve the interrupted trial and its evidence, record the reason before knowing other trials' results, and run one replacement at the end of the schedule under a new trial identifier. At most one replacement per scheduled slot.
- If a slot is still missing, run no further replacements. Report the available trials and a sensitivity analysis of E1 under the best and worst assignments of the missing binary outcomes. If the conclusion differs between those assignments, report E1 as inconclusive.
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

The existing node logs report processed blocks only about every 10 s. **Before launch, provide a counter with per-second resolution**, for example by adding the same diagnostic event to both builds that records each newly processed block, and tail that event from the harness. If a periodic 10 s source is the only one available, the run must not be started under this plan; change and finalize the amendment first, and mark the resulting coarser classifications accordingly.

Each final record must not duplicate a CPU delta for summation. If a duplicate final snapshot is written, mark it and exclude its CPU delta.

### Relay arrival times

Continue relay recording through settle as well as the active window.
- At the relay proxy, for every delivered chunk, record sender, receiver, the time the proxy received the chunk, the time it forwarded it toward the receiver, and its size. Keep the existing FIFO delay behaviour unchanged. Proxy chunks are TCP data and are not necessarily blocks.
- At the receiving node, record the time each block arrives through relay and the time it is processed, as distinct from when it is accepted. Use trial-local block labels.
- Record local miner submissions separately, so a locally submitted block is distinguished from a relayed one.
- Also retain per-second proxy aggregates per direction: delivered chunks and bytes, and in-flight queue size.

### Classification of sink changes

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

Continue the host resource capture through setup, active, settle and shutdown. Record RAM, host CPU, processor and disk queues, disk free space, background public TN14 load, and process exits. Commit the sanitized host-capture files and the instrumentation series, or summaries with SHA-256 hashes of the raw files if they are too large, together with the report.

## Pre-flight

Before changing this document from draft to final and launching:
1. Finish the Amendment 29 run first; do not overlap the two runs on desk.
2. Obtain a cross-audit of this plan and its instrumentation.
3. Run separate, short pre-flight checks of the new harness, one per arm, outside the 45 trials. Verify topology, real proof-of-work, all recorded fields, relay and processed-block timestamps, the DK21 debug line, and log volume. Log these checks separately.
4. Measure instrumentation overhead in the pre-flight and report it.
5. Commit the final amendment, the harness and analyzer (sanitized), and the SHA-256 hashes of all binaries, parameter files, harnesses, relay proxy and analyzer **before the first counted trial**. Any later change is recorded as a dated deviation.

## Desk Safety Rules

- Public TN14 `kaspad` and `kaspa-miner` PIDs (`21676`, `45072`) and disk-guard PID (`36444`) untouched. Verify the identity of these processes before launch without changing them.
- At most 3 private `kaspad` processes (below the 4-process cap).
- `C:` free space above 20 GB at all times; disk-guard stop file respected before every trial. Also check free space and the stop file during each trial; if either limit is reached, stop only this run's private trial processes, preserve evidence, and do not start another trial.
- Rotate or compress verbose logs after each trial. Preserve crash evidence.
- Any gap or interruption is classified as a host outage first.
- CPU mining only, on the closed private devnet. No mainnet.

## Reporting and Self-check

Publish all trials, interruptions, replacements, primary and secondary results, and diagnostics, with a link to the disclaimer. Report the result only for this three-node, 1000 ms, single-host setup. Before publishing, check the analysis against the committed raw-derived data, look for host or harness explanations, and have it cross-audited.

**Draft review notes.** A fixed 15 per arm avoids optional stopping but will miss moderate effects; it is also a long desk run. The added instrumentation may increase CPU and disk use, which is why all arms get the same instrumentation and the pre-flight measures overhead. The previous-sink (`prev_sink`) dependence of DK sink search remains a separate open item and is not resolved by this design.
