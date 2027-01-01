> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Run 30 (Stage 11): interleaved desk4 DK at 300 and 500 ms, 5 + 5

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on desk, rusty-kaspa@9e266408. Not mainnet, not public TN14. Nothing posted upstream.

**Pre-registration:** [MC-18 Amendment 7](../audits/mc-18-stage11-preregistration.md), committed as a0e1b72 before any interleaved data. Order fixed before launch in [the order record](2026-12-31-run30-interleaved-order.md) (70506f6): 500, 300, 300, 500, 500, 500, 500, 300, 300, 300 (mulberry32 seed 20261231).
**Data:** [checkpoint CSV](2027-01-01-stage11-run30-interleaved.csv).

**Gap addressed:** Run 27 (desk4, 500 ms, DK 7/10 storms) and Run 27b (desk4, 300 ms, DK 0/10 storms) ran one after the other, so delay was confounded with time of day and background load. Run 30 alternates the two delays within one session and logs public TN14 CPU per trial.

## Result

All 10 trials completed with active_s = 302. No trial was cut off.

| Order | Delay | Trial | Started (UTC) | Realized BPS | Found BPS | Submitted BPS | Route-full | CPU ms/block | Avg tips | Max tips | Storm | Avg lag | Converged | TN14 node CPU s | TN14 miner CPU s | Desk free RAM GB |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---|---:|---:|---:|
| 1 | 500 | t1 | 2027-01-01T00:24:48Z | 6.58 | 7.83 | 6.51 | 339 | 144.98 | 9.02 | 53 | no | 149.1 | yes | 43.94 | 2408.48 | 10.61 |
| 2 | 300 | t1 | 2027-01-01T00:31:23Z | 8.41 | 8.41 | 8.41 | 0 | 4.69 | 1.91 | 4 | no | 6.9 | yes | 41.28 | 2409.84 | 10.67 |
| 3 | 300 | t2 | 2027-01-01T00:36:44Z | 8.10 | 8.10 | 8.10 | 0 | 5.23 | 1.83 | 4 | no | 22.3 | yes | 40.48 | 2409.23 | 10.67 |
| 4 | 500 | t2 | 2027-01-01T00:42:05Z | 6.64 | 7.70 | 7.17 | 101 | 88.92 | 5.30 | 54 | no | 119.8 | no | 41.33 | 2409.34 | 10.53 |
| 5 | 500 | t3 | 2027-01-01T00:48:55Z | 6.88 | 7.95 | 6.88 | 322 | 141.53 | 10.97 | 74 | **yes** | 199.5 | yes | 39.33 | 2407.80 | 10.72 |
| 6 | 500 | t4 | 2027-01-01T00:55:35Z | 4.47 | 7.87 | 4.64 | 885 | 282.00 | 30.18 | 96 | **yes** | 75.0 | no | 36.64 | 2407.98 | 10.72 |
| 7 | 500 | t5 | 2027-01-01T01:02:25Z | 7.43 | 7.75 | 7.42 | 71 | 119.17 | 5.65 | 42 | no | 193.2 | no | 43.92 | 2408.72 | 10.70 |
| 8 | 300 | t3 | 2027-01-01T01:09:14Z | 8.11 | 8.11 | 8.11 | 0 | 3.93 | 1.97 | 4 | no | 6.1 | yes | 42.73 | 2408.80 | 10.72 |
| 9 | 300 | t4 | 2027-01-01T01:14:34Z | 8.12 | 8.12 | 8.12 | 0 | 4.27 | 1.88 | 4 | no | 5.5 | yes | 42.72 | 2409.58 | 10.72 |
| 10 | 300 | t5 | 2027-01-01T01:19:54Z | 8.24 | 8.24 | 8.24 | 0 | 4.00 | 1.92 | 3 | no | 7.2 | yes | 41.25 | 2410.47 | 10.72 |

| Summary | 500 ms DK | 300 ms DK |
|---|---:|---:|
| Storms (avg tips > 10) | 2/5 | 0/5 |
| Storms at tips > 15 | 1/5 | 0/5 |
| Storms at tips > 20 | 1/5 | 0/5 |
| Trials with route-full rejects | 5/5 (71-885) | 0/5 |
| Median realized BPS | 6.64 | 8.12 |
| Median found BPS | 7.83 | 8.12 |
| Median CPU ms/block | 141.53 | 4.27 |
| Median avg tips | 9.02 | 1.91 |
| Median avg lag | 149.1 | 6.9 |
| Converged within 90 s | 2/5 | 5/5 |

Fisher exact two-sided p for 2/5 vs 0/5 = 0.444.

## Decision against Amendment 7

The rule: the delay contrast survives interleaving if 500 ms DK storms in at least 3 of 5 and 300 ms DK storms in at most 1 of 5. Observed: **500 ms 2/5, 300 ms 0/5**. That is neither the survival condition nor "both or neither storm similarly" in a strict sense, but 2/5 is below the 3/5 threshold. Under the pre-registered rule this split is **inconclusive**.

What the interleaved data do show, consistently:
- Every 500 ms trial had route-full rejects, lower realized BPS than found BPS, CPU of 89-282 ms/block, and max tips of 42-96.
- Every 300 ms trial had 0 route-full rejects, realized = found BPS, CPU of 3.9-5.2 ms/block, and max tips of 3-4.
- So the delay-dependent DK backpressure reproduced under interleaving. The sustained tip storm (avg tips > 10) appeared in 2 of 5 trials at 500 ms, fewer than the 7 of 10 in Run 27.

Background covariates: public TN14 node CPU was 36.6-43.9 s per window and miner CPU 2407.8-2410.5 s, similar for both delays. Desk free RAM at start was 10.5-10.7 GB throughout. Nothing in these covariates separates the 500 ms storms from the 500 ms non-storms.

Pooled desk4 DK counts, descriptive only and not a pre-registered test: 500 ms 9/15 storms (Run 27 7/10 + Run 30 2/5), 300 ms 0/15 (Run 27b 0/10 + Run 30 0/5). The pooled runs are not exchangeable, because Run 27 and Run 27b were sequential.

## Bracket

Amendment 7 says to run four DK trials at 400 ms only if the interleaved series shows storms at 500 ms and not at 300 ms. Storms occurred at 500 ms (2/5) and not at 300 ms (0/5), so the literal condition is met, and the bracket is run as a descriptive check. Because the decision rule rates this split inconclusive, the bracket is read only as descriptive.

## Method notes and issues

- **Invalid first launch:** the first launch at 01:23 Brussels inherited ACTIVE_SEC=15 from the desk command environment. Its first trial ran 17 s and is excluded, as is the next partial trial, which was stopped before writing a row. The relaunch at 01:24:32 set ACTIVE_SEC=300 explicitly. All 10 rows above have active_s 302.
- Order 1 (500 ms) averaged 9.02 tips, just under the cut, with 339 route-full rejects. It is counted as no storm, as pre-registered.
- The storm metric is a threshold on a continuous quantity. Several 500 ms trials show strong backpressure without crossing avg tips > 10, so storm counts alone understate the 300 vs 500 difference.
- TN10 ops2's Linux rate-matched Run 28, cited only from its narrowed addendum (d0aa2fe): that skip-PoW setup showed 0 storms in 42 trials. It does not show that mining CPU caused the PoW-run storms, because Run 24 differs in PoW, CPU, layout, session and rate. Its 500 ms DK nodes reached about 78% CPU and 149.5 ms/block without storming, so high node CPU alone is not sufficient for a storm. The addendum lists protocol deviations, and its 500 ms DK arm has only 4 valid trials. This is consistent with Run 30, where 500 ms trials with high CPU per block did not all storm (orders 1, 4 and 7).

Started timestamps are UTC. Brussels is UTC+1.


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
| Sampling | [`2027-01-01-stage11-run30-series.csv`](2027-01-01-stage11-run30-series.csv), 10 trials, 150 samples per trial; first samples 2.5 s, last samples 301.8–302 s; largest interval 2.1 s. No missing, duplicate, out-of-order or late sampling interval was found: every interval is between 2.0 and 2.1 s, and no trial ends early. | [series](2027-01-01-stage11-run30-series.csv) |
| First launch, 1 Jan 01:23 Brussels — host-outage candidate | Two attempts used an inherited short active window. The first ran 17 s; the operator stopped the second before it wrote a row. Both were already excluded. This is documented as our launcher configuration error. | `stage11/RESUME.md` |

### Tier H2 — node-state stalls

| Candidate | Evidence available | Source |
|---|---|---|
| 500 ms t1 — host-outage candidate | Block-count stall: n1 3, n3 2 intervals. Longest n1, 233.6–299.9 s (66.3 s), series line 867. | [series](2027-01-01-stage11-run30-series.csv) |
| 500 ms t2 — host-outage candidate | Block-count stall: n1 3 intervals. Longest n1, 277.7–301.8 s (24.1 s), series line 1039. | [series](2027-01-01-stage11-run30-series.csv) |
| 500 ms t3 — host-outage candidate | Block-count stall: n2 3 intervals. Longest n2, 223.4–273.6 s (50.2 s), series line 1162. | [series](2027-01-01-stage11-run30-series.csv) |
| 500 ms t4 — host-outage candidate | Block-count stall: n1 4, n2 3, n3 6 intervals. Longest n1, 175.3–245.6 s (70.3 s), series line 1288. All three nodes simultaneously: 6 intervals, longest 18.1 s. | [series](2027-01-01-stage11-run30-series.csv) |
| 500 ms t5 — host-outage candidate | Block-count stall: n1 1 interval. Longest n1, 277.9–293.9 s (16 s), series line 1489. | [series](2027-01-01-stage11-run30-series.csv) |
| Settle timeout — host-outage candidate | 3 of 10 trials did not converge within the 90 s settle window: 500 ms t2, 500 ms t4, 500 ms t5. | [trial CSV](2027-01-01-stage11-run30-interleaved.csv) |


**Checks with no recorded event.** No RPC-timeout line was found in the committed data checked for this run (the trial CSV and this report), and no unexpected node or miner exit is recorded for a completed trial. Route-full rejects are miner-RPC admission messages and are kept separate from timeouts. Zero recorded panics or node errors does not establish that miner logs contained no RPC errors. The committed files do not contain per-process exit codes for these trials.

**Host evidence.** Desk free RAM at trial start 10.53–10.72 GB; public TN14 node CPU per trial 36.64–43.94 s. No Windows event log, OOM or kill log, CPU-steal measurement, or continuous host-load and disk record is committed for the candidate events. Host-side causes are therefore **not ruled out**.

#### Tier H2 adjacency check

Trials are ordered by recorded start time. An adjacent trial is the immediately preceding or following trial. Both arms ran on desk. Run 76 compares DK and GD at 667 ms; Run 30 compares DK at 500 ms and 300 ms.

A block-count stall is at least 10 s without an increase on any node. Settle timeouts are shown separately. Free RAM is the value at trial start; no commit-charge or per-trial disk series is committed for these trials.

| Order | Trial | Start (Brussels) | Block-count stall intervals n1/n2/n3 | Longest flat interval n1/n2/n3 (s) | Settle timeout | Public TN14 node CPU (s) | Public TN14 miner CPU (s) | Free RAM at start (GB) |
|---:|---|---|---|---|---|---:|---:|---:|
| 1 | 500 ms t1 | 01:24:48 | 3/0/2 | 66.3/0/14.1 | no | 43.94 | 2408.48 | 10.61 |
| 2 | 300 ms t1 | 01:31:23 | 0/0/0 | 0/0/0 | no | 41.28 | 2409.84 | 10.67 |
| 3 | 300 ms t2 | 01:36:44 | 0/0/0 | 0/0/0 | no | 40.48 | 2409.23 | 10.67 |
| 4 | 500 ms t2 | 01:42:05 | 3/0/0 | 24.1/0/6 | yes | 41.33 | 2409.34 | 10.53 |
| 5 | 500 ms t3 | 01:48:55 | 0/3/0 | 8/50.2/0 | no | 39.33 | 2407.8 | 10.72 |
| 6 | 500 ms t4 | 01:55:35 | 4/3/6 | 70.3/40.2/26.1 | yes | 36.64 | 2407.98 | 10.72 |
| 7 | 500 ms t5 | 02:02:25 | 1/0/0 | 16/4.1/0 | yes | 43.92 | 2408.72 | 10.7 |
| 8 | 300 ms t3 | 02:09:14 | 0/0/0 | 0/0/0 | no | 42.73 | 2408.8 | 10.72 |
| 9 | 300 ms t4 | 02:14:34 | 0/0/0 | 0/0/0 | no | 42.72 | 2409.58 | 10.72 |
| 10 | 300 ms t5 | 02:19:54 | 0/0/0 | 0/0/0 | no | 41.25 | 2410.47 | 10.72 |

The next table lists each stall trial's immediate neighbours and its nearest trials from the other arm.

| 500 ms trial with block-count stall | Previous trial | Following trial | Nearest 300 ms trials before and after |
|---|---|---|---|
| 1 500 ms t1 | none (boundary) | 2 300 ms t1, 6.6 min between starts: no block-count stall; converged; TN14 41.28 s; RAM 10.67 GB | Before: none (boundary)<br>After: 2 300 ms t1, 6.6 min between starts: no block-count stall; converged; TN14 41.28 s; RAM 10.67 GB |
| 4 500 ms t2 | 3 300 ms t2, 5.4 min between starts: no block-count stall; converged; TN14 40.48 s; RAM 10.67 GB | 5 500 ms t3, 6.8 min between starts: **block-count stall**; converged; TN14 39.33 s; RAM 10.72 GB | Before: 3 300 ms t2, 5.4 min between starts: no block-count stall; converged; TN14 40.48 s; RAM 10.67 GB<br>After: 8 300 ms t3, 27.2 min between starts: no block-count stall; converged; TN14 42.73 s; RAM 10.72 GB |
| 5 500 ms t3 | 4 500 ms t2, 6.8 min between starts: **block-count stall**; settle timeout; TN14 41.33 s; RAM 10.53 GB | 6 500 ms t4, 6.7 min between starts: **block-count stall**; settle timeout; TN14 36.64 s; RAM 10.72 GB | Before: 3 300 ms t2, 12.2 min between starts: no block-count stall; converged; TN14 40.48 s; RAM 10.67 GB<br>After: 8 300 ms t3, 20.3 min between starts: no block-count stall; converged; TN14 42.73 s; RAM 10.72 GB |
| 6 500 ms t4 | 5 500 ms t3, 6.7 min between starts: **block-count stall**; converged; TN14 39.33 s; RAM 10.72 GB | 7 500 ms t5, 6.8 min between starts: **block-count stall**; settle timeout; TN14 43.92 s; RAM 10.7 GB | Before: 3 300 ms t2, 18.9 min between starts: no block-count stall; converged; TN14 40.48 s; RAM 10.67 GB<br>After: 8 300 ms t3, 13.6 min between starts: no block-count stall; converged; TN14 42.73 s; RAM 10.72 GB |
| 7 500 ms t5 | 6 500 ms t4, 6.8 min between starts: **block-count stall**; settle timeout; TN14 36.64 s; RAM 10.72 GB | 8 300 ms t3, 6.8 min between starts: no block-count stall; converged; TN14 42.73 s; RAM 10.72 GB | Before: 3 300 ms t2, 25.7 min between starts: no block-count stall; converged; TN14 40.48 s; RAM 10.67 GB<br>After: 8 300 ms t3, 6.8 min between starts: no block-count stall; converged; TN14 42.73 s; RAM 10.72 GB |

**Result:** none of the three 300 ms trials immediately adjacent to a 500 ms block-count stall had a block-count stall: 2 300 ms t1, 3 300 ms t2, 8 300 ms t3 (0/3). None of the five 300 ms trials stalled, and all five had block counts increasing at every recorded sample. If a host-side slowdown persisted across nearby trials, the 300 ms trials would have been expected to show similar stalls. They did not.

Run 30 was only partly interleaved. Orders 5 and 6, both 500 ms, had only 500 ms neighbours. Their nearest 300 ms trials are listed above so that the longer time separation is visible.

**Settle timeouts:** the three settle timeouts were in 500 ms orders 4, 6 and 7. All five 300 ms trials converged.

**Host covariates.** The five 500 ms stall trials had public TN14 node CPU of 36.64–43.94 s and free RAM of 10.53–10.72 GB; the three adjacent 300 ms trials had 40.48–42.73 s and 10.67–10.72 GB. Public TN14 miner CPU stayed at 2407.80–2410.47 s across all ten trials. Both arms used DK, so this check compares delays, not engines.

This is **indirect evidence, not proof**. A host slowdown could affect only one trial, or affect the two arms differently. Proof requires the Amendment 23 host telemetry, which is why the interleaved Amendment 26 repeat is next. Tier H2 remains **host-outage candidate until ruled out**.

### Outage-excluded sensitivity check

**Dated note (2027-01-01, 15:43 Brussels).** The calculated sensitivity results below are retained. Labels now identify the tiers. Prefer the Tier H1-only exclusion when assessing measurement or session failures; excluding Tier H2 trials can remove the outcome being measured.


Post hoc and descriptive. The primary analysis still includes every completed trial. Medians are shown for continuous endpoints; p-values are two-sided exact Mann-Whitney values, with Holm correction across the four continuous endpoints in each table, and two-sided Fisher exact tests for counts. Dropping stall trials removes trials partly because of the phenomenon being measured, so those exclusions can bias the remaining sample.

The two failed first-launch attempts were already excluded, so dropping them changes nothing.

**Tier H1 and H2 sensitivity.** **Also excluding block-count or processing stalls.** Dropped: 500 ms t1, 500 ms t2, 500 ms t3, 500 ms t4, 500 ms t5.

No trials remain for 500 ms. The original comparison cannot be made on the remaining data; **not assessable**.

**Tier H1 and H2 sensitivity.** **Also excluding settle timeouts.** Remaining trials: 500 ms 0, 300 ms 5.

At least one arm has no trials left, so **the comparison cannot be assessed** in this broadest check.

[Disclaimer](../DISCLAIMER.md)
