> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# 400 ms bracket (Stage 11, descriptive): desk4 DK, four trials

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on desk, rusty-kaspa@9e266408. Not mainnet, not public TN14. Nothing posted upstream.

**Basis:** Amendment 7 bracket clause: four DK trials at 400 ms, descriptive, not a decisive arm. Run 30 had storms at 500 ms (2/5) and none at 300 ms (0/5), which meets the literal condition, although Amendment 7 rates the Run 30 split inconclusive.
**Data:** [bracket CSV](2027-01-01-stage11-400ms-bracket.csv). Ran 1 Jan 02:31-03:00 Brussels. ACTIVE_SEC=300 set explicitly. All trials active_s 302.

| Trial | Realized BPS | Found BPS | Submitted BPS | Route-full | CPU ms/block | Avg tips | Max tips | Storm | Avg lag | IBD lines | Converged | Proxy p50 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---|---:|
| 1 | 7.91 | 7.91 | 7.91 | 0 | 5.84 | 1.92 | 4 | no | 25.3 | 0 | yes | 409.6 |
| 2 | 8.33 | 8.33 | 8.33 | 0 | 6.36 | 1.81 | 4 | no | 51.1 | 0 | yes | 410.4 |
| 3 | 8.25 | 8.25 | 8.25 | 0 | 15.55 | 1.34 | 16 | no | 255.1 | 83 | no | 411.2 |
| 4 | 7.97 | 7.97 | 7.97 | 0 | 5.01 | 1.94 | 4 | no | 31.6 | 0 | yes | 410.3 |

**Result:** 0/4 storms. No route-full rejects in any trial. Realized BPS equals found BPS in all four. Trials 1, 2 and 4 look like the 300 ms DK trials (CPU 5-6 ms/block, max tips 4).

**Trial 3 anomaly:** average tips stayed low (1.34), but max tips reached 16, CPU was 15.55 ms/block, average lag 255, and the node logs show IBD episodes around 02:44 Brussels, including one "IBD ... completed with error: invalid merkle root". The per-node block counts diverged during the trial (for example 1012/499/649 at t=121 s, and 2471/1643/1818 at t=300 s). This is not a tip storm by the pre-registered cut. It looks like a sync/IBD disturbance rather than DK backpressure, since there were no route-full rejects. Cause not established.

**Reading:** in these four trials, 400 ms DK did not show the 500 ms backpressure signature. With four descriptive trials this does not locate the onset delay; it only suggests onset, if tied to delay, lies above 400 ms on this layout. Under Amendment 9 the continuous endpoints are the primary ones, and they are quiet here except for trial 3's CPU and lag.

Amendment 9 continuous endpoints for these trials: route-full 0/0/0/0; CPU ms/block 5.84/6.36/15.55/5.01; found-minus-realized 0 in all; max tips 4/4/16/4.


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
| 400 ms t3 — host-outage candidate | IBD episodes, including one completed with an invalid merkle root error; 83 IBD lines; block counts diverged and the trial did not converge. Cause not established. | this report, Trial 3 anomaly |
| Settle timeout — host-outage candidate | 1 of 4 trials did not converge within the 90 s settle window: t3. | [trial CSV](2027-01-01-stage11-400ms-bracket.csv) |


**Checks with no recorded event.** No RPC-timeout line was found in the committed data checked for this run (the trial CSV and this report), and no unexpected node or miner exit is recorded for a completed trial. Route-full rejects are miner-RPC admission messages and are kept separate from timeouts. Zero recorded panics or node errors does not establish that miner logs contained no RPC errors. The committed files do not contain per-process exit codes for these trials.

**Host evidence.** Desk free RAM at trial start 10.44–10.65 GB; public TN14 node CPU per trial 36.28–43.91 s. No Windows event log, OOM or kill log, CPU-steal measurement, or continuous host-load and disk record is committed for the candidate events. Host-side causes are therefore **not ruled out**.

#### Tier H2 within-run evidence

This run used only one engine or condition, so it has no alternate-arm adjacency check.

- DK: public TN14 node CPU 36.28–43.91 s; free RAM at start 10.44–10.65 GB.

This is **indirect evidence, not proof**. A host slowdown could affect only one trial, or affect the two arms differently. Proof requires the Amendment 23 host telemetry, which is why the interleaved Amendment 26 repeat is next. Tier H2 remains **host-outage candidate until ruled out**.

### Outage-excluded sensitivity check

**Dated note (2027-01-01, 15:43 Brussels).** The calculated sensitivity results below are retained. Labels now identify the tiers. Prefer the Tier H1-only exclusion when assessing measurement or session failures; excluding Tier H2 trials can remove the outcome being measured.


Post hoc and descriptive. The primary analysis still includes every completed trial. Medians are shown for continuous endpoints; p-values are two-sided exact Mann-Whitney values, with Holm correction across the four continuous endpoints in each table, and two-sided Fisher exact tests for counts. Dropping stall trials removes trials partly because of the phenomenon being measured, so those exclusions can bias the remaining sample.

**[Resynchronization, now Tier H2] Setup, handshake, resynchronization or log interruption excluded.** Dropped: t3.

| Endpoint | DK |
|---|---:|
| Route-full rejects | 0 |
| CPU ms/block | 5.84 |
| Found-minus-realized BPS | 0 |
| Max tips | 4 |
| Storms | 0/3 |
| Remaining trials | 3 |

Three trials remain, with no storms and CPU of 5.01–6.36 ms/block. The descriptive reading of the three quiet trials is unchanged; the trial 3 anomaly remains unresolved.

**Tier H1 and H2 sensitivity.** **Also excluding settle timeouts.** Remaining trials: DK 3.

This removes no additional trial beyond the preceding check.

[Disclaimer](../DISCLAIMER.md)
