> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Run 29 — per-function timing trials, desk4, 500 ms, instrumented build (Stage 11, Amendment 6)

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet on desk only. Not mainnet, not public TN14. Diagnostic run; not added to Run 27 storm counts.

## Summary

- 6 of 6 trials completed, all with active_s 302, no panics or errors. DK stormed in 2 of 3 trials (t1, t3); GD in 0 of 3.
- Before the run, the agreement check found instrumented and uninstrumented nodes reaching the same sink and virtual state in DK and GD without delay ([stage11/run29-agreement-check.md](../stage11/run29-agreement-check.md)).
- **Verdict, limited to what the instrument can show:** the instrument cannot attribute the extra DK time to exclusive components, so H6 is **neither supported nor revised by Run 29; it stays fits, not established**. What the timers do show is that the inclusive wall time of HeaderProcessor \`dagknight()\` calls was larger than the inclusive wall time of \`resolve_virtual()\` in all three DK trials (about 1.9 to 3.3 times). Because the header timer includes nested \`KColouringLockKey\` wait and hold, and the times are wall times that include blocking, this does not identify where CPU goes.
- The template stale flag never fired after startup, but the flag cannot observe a stale parent set (see caveats), so it is not evidence for or against stale templates.
- CPU ms/block of the instrumented DK trials is within or close to the range of uninstrumented DK 500 ms trials with similar tip counts; no large timer overhead is visible, but a modest overhead cannot be excluded with n = 3.

## Setup

- desk4 layout, 500 ms delay proxy, 3 DK and 3 GD trials alternating, 300 s active, 90 s settle. Launched 03:20:35 Brussels, finished about 04:02 Brussels, 1 Jan 2027.
- Instrumented binary: private build of rusty-kaspa@9e266408 with DKTIMING timers ([stage11/run29-instrumented-build-note.md](../stage11/run29-instrumented-build-note.md), [diff](../stage11/run29-instrumentation.diff)). All three private nodes ran the instrumented binary (checked from process paths and DKTIMING lines).

## Per-trial results

| Trial | Started (Brussels) | Blocks | BPS | Found BPS | Submitted BPS | Route-full rejects | CPU ms/block | Node CPU % | Avg tips | Max tips | Storm |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| DK t1 | 03:20:52 | 1139 | 3.77 | 7.31 | 4.08 | 889 | 464.05 | 174.9 | 48.38 | 123 | yes |
| GD t1 | 03:27:41 | 2490 | 8.24 | 8.24 | 8.24 | 0 | 3.91 | 3.2 | 1.85 | 4 | no |
| DK t2 | 03:34:31 | 2189 | 7.24 | 8.00 | 7.20 | 216 | 88.38 | 64.0 | 5.44 | 36 | no |
| GD t2 | 03:41:21 | 2438 | 8.07 | 8.07 | 8.07 | 0 | 4.56 | 3.7 | 1.89 | 4 | no |
| DK t3 | 03:48:11 | 2014 | 6.66 | 7.93 | 6.74 | 357 | 155.37 | 103.6 | 14.11 | 68 | yes |
| GD t3 | 03:55:00 | 2399 | 7.94 | 7.94 | 7.94 | 0 | 5.07 | 4.0 | 1.73 | 4 | no |

All trials report converged = false with settle_ms -1, including GD. Run 30 also has trials with this flag, so it is not specific to the instrumented build; it is not used in the verdict.

## Timer sums (inclusive wall time, seconds, three nodes summed, whole log including settle)

| Trial | resolve_virtual | HeaderProcessor dagknight() | KColouringLockKey wait (logged) | KColouringLockKey hold (logged) | header / resolve_virtual | lock wait / resolve_virtual |
|---|---:|---:|---:|---:|---:|---:|
| DK t1 | 669.1 | 2077.3 | 510.8 | 747.4 | 3.10 | 0.76 |
| DK t2 | 341.1 | 657.8 | 173.5 | 317.4 | 1.93 | 0.51 |
| DK t3 | 354.3 | 1152.3 | 368.3 | 445.9 | 3.25 | 1.04 |
| GD t1 | 76.0 | 0 | 0 | 0 | — | — |
| GD t2 | 69.7 | 0 | 0 | 0 | — | — |
| GD t3 | 76.7 | 0 | 0 | 0 | — | — |

resolve_virtual calls longer than 1 s: DK t1 75, t2 31, t3 59; GD 0 in all three. Longest single resolve_virtual: DK t1 36.7 s, t2 62.9 s, t3 25.8 s (per node maxima).

GD resolve_virtual wall time is uneven across nodes: in each GD trial node 1 sums about 4 to 6 s while nodes 2 and 3 sum about 29 to 41 s, with p95 around 100 to 150 ms. The cause is not identified; it may include waiting or logging. It does not change the DK vs GD contrast.

## Template parent-set age

| Trial | age p50 (ms) | age p95 (ms) | age max (ms) | same_as_last_commit = false after startup |
|---|---:|---:|---:|---:|
| DK t1 | 0 | 1 | 7 | 0 |
| DK t2 | 0 | 1 | 9 | 0 |
| DK t3 | 0 | 1 | 9 | 0 |
| GD t1 | 0 | 1 | 2 | 0 |
| GD t2 | 0 | 1 | 2 | 0 |
| GD t3 | 0 | 1 | 1 | 0 |

Each node logged exactly one \`same_as_last_commit=false\`, the first template at startup with age_ms -1 (no commit yet).

## Caveats of the instrument

1. **Overlap.** \`dagknight()\` calls \`fill_zone_data\`, which takes the \`KColouringLockKey\` write lock, so the HeaderProcessor \`dagknight()\` duration includes lock wait and hold. \`resolve_virtual()\` also calls \`dagknight()\`, so its duration includes virtual-path DK work and any lock waits inside it. The three Amendment 6 buckets are not disjoint, and shares of "extra DK time" cannot be computed from them.
2. **Wall time, not CPU.** The timers measure elapsed wall time, which includes time blocked on locks or scheduling. In DK t1 the summed inclusive wall times (resolve_virtual 669 s plus header 2077 s) far exceed the node CPU time of that trial (about 528 CPU-seconds, from 1139 blocks at 464 ms). Sums across threads also exceed wall-clock trial length. Wall sums therefore cannot be read as CPU shares.
3. **Lock threshold.** \`kcolour_lock\` lines were written only when wait >= 1 ms or hold >= 5 ms. Short acquisitions are missing, so the logged wait and hold sums are lower bounds on counts and an unknown bound on totals; hold time of long acquisitions is included even when wait was short.
4. **Stale flag cannot fire.** \`build_block_template()\` reads the committed virtual state under the virtual read lock, after the instrumentation point's lock acquisition. While \`resolve_virtual()\` holds the write lock, the template waits and then sees the newly committed parents. So \`same_as_last_commit\` compares the committed set with itself, and "no stale templates" carries no information about what a miner would have built had it not waited.
5. **Settle included.** Sums cover the whole node log, including the 90 s settle.

## CPU overhead comparison (questioning the instrument)

| Run 29 DK trial | CPU ms/block | Avg tips | Nearest uninstrumented DK 500 ms trials |
|---|---:|---:|---|
| t1 | 464.05 | 48.38 | Run 27 t8: 401.91 at tips 41.89, BPS 3.79 (Run 29 t1 BPS 3.77) |
| t2 | 88.38 | 5.44 | Run 30 500 ms t2: 88.92 at tips 5.30; Run 27 t10: 74.89 at tips 4.12 |
| t3 | 155.37 | 14.11 | Run 27 t2: 143.56 at tips 12.50; Run 27 t4: 118.61 at tips 12.59 |

- DK t1 is about 15% above the highest uninstrumented DK value (401.91), at a somewhat higher tip count. DK t2 and t3 are within the uninstrumented spread for similar tips.
- GD: Run 29 3.91, 4.56, 5.07 vs Run 27 GD median 3.81, range 3.51 to 4.59. GD t3 is slightly above that range.
- Node logs are larger with instrumentation (about 0.5 to 0.8 MB per node vs about 0.05 MB in Run 30), so logging adds I/O.
- Reading: no large, consistent CPU inflation is visible, but with 3 DK trials and storm severity varying between trials, a modest overhead (order of 10 to 20%) cannot be excluded. The instrument changes timing behaviour in ways this comparison cannot fully separate from trial-to-trial variation.

## Decision against Amendment 6

- "Supported as dominant" requires resolve_virtual to account for the majority of extra DK wall time and stale templates during those calls. Neither part can be established: the buckets overlap, and the stale flag cannot fire. Not supported.
- "Revised" applies if header dagknight or lock wait accounts for a comparable or larger share. Inclusive header wall time is larger than inclusive resolve_virtual wall time in all three DK trials, which points in that direction, but the header figure includes lock time and blocking, so it is not an exclusive share. Not sufficient to revise.
- **H6 stays fits, not established.** Amendment 11 pre-registers an instrument fix (Run 29b, plan only).

## Files

- [runs/2027-01-01-run29-stage11-timing.csv](2027-01-01-run29-stage11-timing.csv) — per-trial harness rows.
- [runs/2027-01-01-run29-stage11-dktiming.csv](2027-01-01-run29-stage11-dktiming.csv) — per-node timer summaries.


## Correction note (2027-01-01, 09:15 Brussels)

[Superseded 2027-01-01 — see correction below] The delay-dependent DAG Knight backlog or storm results in this report hold only for the star topology used by the earlier 3-node harness. In that harness, nodes 2 and 3 were started with `--connect`, which sets `inbound_limit = 0` (`kaspad/src/daemon.rs:566-568`), so node 2 could not accept node 3. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the configured link delay. On the symmetric 3-cycle, Run 74b found no backlog at 500 ms: route-full rejects 0 in all 20 trials, onset 0/10 at 500 ms and 0/10 at 300 ms, and only CPU ms/block differed (median 9.485 vs 4.32). See [stage11/asymmetric-star-root-cause.md](../stage11/asymmetric-star-root-cause.md) (`53057ba`) and [runs/2027-01-01-run74b-stage11-sym-confirm.md](../runs/2027-01-01-run74b-stage11-sym-confirm.md) (`bcb7ba2`).

"Rule not met" means no storms were observed (0/10, exact 95% upper bound 30.8%), not no effect. Symmetric 500 ms DK still showed 2.2x the CPU, about 10x the steady-state lag (30.25 vs 3.00 blocks) and about 18x the settle time (12.1 vs 0.65 s). [Superseded 2027-01-01 — see correction below] 74b changed two factors together (it removed the hub and halved the maximum pairwise delay), so Run 75 is what separates them.

## Follow-up correction (2027-01-01, 09:55 Brussels)

This dated follow-up narrows three sentences in the correction note above. The earlier text is left in place.

- The earlier delay-dependent DAG Knight backlog and storm results were obtained on the star topology (`--connect`, `inbound_limit = 0`), with an effective delay of about twice the link delay on the node 2 to node 3 pair. They were not reproduced at 500 ms per link on the symmetric 3-cycle (Run 74b). Run 75 shows that backlog also occurs on the symmetric 3-cycle at 1000 ms per link.
- In Run 74b, among the four pre-registered primary endpoints, only CPU ms/block differed (median 9.485 vs 4.32). Steady-state lag and settle time, which are not primary endpoints, also differed.
- Run 74b changed two factors together (it removed the hub and halved the maximum pairwise delay). Run 75 shows that a hub is not necessary for backlog at 1000 ms per link. Run 75 does not separate the two factors at 500 ms: it set all three links to 1000 ms, so its mean pairwise delay is about 1000 ms, against about 667 ms in the 500 ms star, and it had no GHOSTDAG arm. Run 75c is the pre-registered GHOSTDAG control at symmetric 1000 ms.

See [audits/grok-bot-cross-audit-run75.md](../audits/grok-bot-cross-audit-run75.md) (`4c75368`).

## Host outages (2027-01-01, 15:40 Brussels)

Dated note under stp's rule relayed at 15:36 Brussels on 1 January 2027. Every candidate below is first placed in its own **host-outage candidate** category. None is attributed here to DK, GD, the network or TN10. Engine labels only identify the trial. The earlier text and primary analysis are retained. Based on committed files at `b38101f`. For this retrospective check, a block-count stall is an interval of at least 10 s during which a node's block count does not increase between consecutive samples, including decreases. A sampling gap would be an interval greater than 1.5 times the recorded sampling cadence, a non-increasing timestamp, a late start or an early end. Run 71 used a recorded cadence of about 5 s.

**Tier split (dated note, 2027-01-01, 15:43 Brussels).** The 15:40 Brussels classification put every block-count stall together with measurement and session failures. That mixed measurement failures with the outcome being measured. The original evidence is retained below and divided into two tiers. The rule is unchanged: consider our own host first, and attribute an event to another cause only when evidence rules host causes out.

- **Tier H1 — measurement or session failures:** sampler gaps, RPC timeouts, dropped sessions, setup/h2/addPeer failures, early log ends, process exits and agent interruptions. These remain host-outage candidates.
- **Tier H2 — node-state stalls:** block count flat for at least 10 s, long `resolve_virtual()` calls and settle timeouts. These remain host-outage candidates until ruled out, and the available within-run evidence is recorded below. Related node-state observations previously listed here, such as zero-UTXO windows, node drift and resynchronization without a recorded disconnect, are also placed in H2.

### Tier H1 — measurement or session failures

| Candidate | Evidence available | Source |
|---|---|---|
| Sampling | no per-sample time series is committed for this run, so missing or late 2 s samples cannot be checked. This is a limit of the record, not evidence that sampling was complete. | — |

### Tier H2 — node-state stalls

| Candidate | Evidence available | Source |
|---|---|---|
| All 3 Run 29 DK trials — host-outage candidate | `resolve_virtual()` calls longer than 1 s: DK t1 75, t2 31, t3 59; longest 36.7 s, 62.9 s and 25.8 s respectively. GD had none longer than 1 s. | this report, Timer sums |
| Settle timeout — host-outage candidate | 6 of 6 trials did not converge within the 90 s settle window: DK t1, GD t1, DK t2, GD t2, DK t3, GD t3. | [trial CSV](2027-01-01-run29-stage11-timing.csv) |


**Checks with no recorded event.** No RPC-timeout line was found in the committed data checked for this run (the trial CSV and this report), and no unexpected node or miner exit is recorded for a completed trial. Route-full rejects are miner-RPC admission messages and are kept separate from timeouts. Zero recorded panics or node errors does not establish that miner logs contained no RPC errors. The committed files do not contain per-process exit codes for these trials.

**Host evidence.** No per-trial host resource measurements are committed for this run. No Windows event log, OOM or kill log, CPU-steal measurement, or continuous host-load and disk record is committed for the candidate events. Host-side causes are therefore **not ruled out**.

#### Tier H2 within-run evidence

This run alternated DK and GD trials. The committed data give the following within-run comparison.

Recorded order (S = block-count stall in the committed series, T = settle timeout): DK t1 [T], GD t1 [T], DK t2 [T], GD t2 [T], DK t3 [T], GD t3 [T].

Long `resolve_virtual()` calls were recorded only in the three DK trials. All three GD trials, adjacent to them, recorded none longer than 1 s. All six trials had settle timeouts. No per-sample series is committed.

- DK: public TN14 node CPU not committed; free RAM at start not committed.
- GD: public TN14 node CPU not committed; free RAM at start not committed.

This is **indirect evidence, not proof**. A host slowdown could affect only one trial, or affect the two arms differently. Proof requires the Amendment 23 host telemetry, which is why the interleaved Amendment 26 repeat is next. Tier H2 remains **host-outage candidate until ruled out**.

### Outage-excluded sensitivity check

**Dated note (2027-01-01, 15:43 Brussels).** The calculated sensitivity results below are retained. Labels now identify the tiers. Prefer the Tier H1-only exclusion when assessing measurement or session failures; excluding Tier H2 trials can remove the outcome being measured.


Post hoc and descriptive. The primary analysis still includes every completed trial. Medians are shown for continuous endpoints; p-values are two-sided exact Mann-Whitney values, with Holm correction across the four continuous endpoints in each table, and two-sided Fisher exact tests for counts. Dropping stall trials removes trials partly because of the phenomenon being measured, so those exclusions can bias the remaining sample.

**Tier H1 and H2 sensitivity.** **Also excluding block-count or processing stalls.** Dropped: DK t1, DK t2, DK t3.

No trials remain for DK. The original comparison cannot be made on the remaining data; **not assessable**.

H6 remains neither supported nor revised, because the same instrument limitations apply regardless of these trials.

**Tier H1 and H2 sensitivity.** **Also excluding settle timeouts.** Remaining trials: DK 0, GD 0.

At least one arm has no trials left, so **the comparison cannot be assessed** in this broadest check.

[Disclaimer](../DISCLAIMER.md)
