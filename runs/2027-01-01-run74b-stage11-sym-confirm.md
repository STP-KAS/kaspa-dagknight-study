# Run 74b — Symmetric 3-cycle desk4 DK, 500 ms vs 300 ms

> Experimental. [Disclaimer](../DISCLAIMER.md). Pre-registered in MC-18 Amendment 15 (`9853a7f`). Deviation record: Amendment 17 (`5d883e4`). Closed-lab private devnet on desk, uninstrumented build. Sanitized per Standing Rule 15.

## Result

Run 74b finished 20/20. The Amendment 9 decision rule is **not met**. Only CPU ms/block separates 500 ms from 300 ms. Route-full rejects and found-minus-realized BPS are 0 in every trial. Max tips is 4 in most trials (5 in two 500 ms trials, 3 in two 300 ms trials). No trial stormed, and no trial reached onset, so the log-rank onset comparison has no events.

"Rule not met" means no storms were observed (0/10, exact 95% upper bound 30.8%), not no effect. Symmetric 500 ms DK still showed 2.2x the CPU, about 10x the steady-state lag (30.25 vs 3.00 blocks) and about 18x the settle time (12.1 vs 0.65 s). [Superseded 2027-01-01 — see correction below] 74b changed two factors together (it removed the hub and halved the maximum pairwise delay), so Run 75 is what separates them.

This is a result for this symmetric desk4 private-devnet setup only. It does not by itself rewrite the earlier star-harness results, but it does mean the 500 ms backlog seen on the star was not reproduced when every pair had one delayed hop.

| Endpoint | Median 500 ms | Median 300 ms | HL difference | Exact 95.67% CI | Rank-biserial | Exact MW p | Holm p |
|---|---:|---:|---:|---|---:|---:|---:|
| Route-full rejects | 0 | 0 | 0 | [0, 0] | 0 | 1 | 1 |
| CPU ms/block | 9.485 | 4.32 | 5.11 | [3.12, 5.65] | 1.000 | 1.08e-5 | 4.33e-5 |
| Found-minus-realized BPS | 0 | 0 | 0 | [0, 0] | 0 | 1 | 1 |
| Max tips | 4 | 4 | 0 | [0, 1] | 0.360 | 0.139 | 0.418 |

Onset: 500 ms 0/10, 300 ms 0/10. Storms: 0/10 and 0/10.

## Per-trial rows

| Order | Delay | Trial | Route-full | CPU ms/block | Found BPS | Realized BPS | Gap | Max tips | Storm | Onset | Avg lag | Converged | TN14 node CPU s | TN14 miner CPU s | Free RAM GB |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---|---:|---:|---:|
| 1 | 300 | 1 | 0 | 4.32 | 8.29 | 8.29 | 0 | 4 | false | none | 3 | true | 44.86 | 2395.38 | 10.53 |
| 2 | 500 | 1 | 0 | 7.44 | 8.09 | 8.09 | 0 | 5 | false | none | 29.1 | true | 42.7 | 2395.14 | 10.56 |
| 3 | 300 | 2 | 0 | 4.32 | 8.31 | 8.31 | 0 | 4 | false | none | 3.1 | true | 43.53 | 2396.14 | 10.57 |
| 4 | 300 | 3 | 0 | 4.38 | 8.08 | 8.08 | 0 | 4 | false | none | 2.8 | true | 45.61 | 2395.45 | 10.56 |
| 5 | 500 | 2 | 0 | 9.7 | 8.23 | 8.23 | 0 | 4 | false | none | 28.1 | true | 40.19 | 2395.52 | 10.57 |
| 6 | 300 | 4 | 0 | 3.92 | 8.06 | 8.06 | 0 | 4 | false | none | 2.8 | true | 43.03 | 2399.2 | 10.64 |
| 7 | 300 | 5 | 0 | 4.38 | 8.1 | 8.1 | 0 | 4 | false | none | 2.8 | true | 154.06 | 2395.7 | 10.66 |
| 8 | 500 | 3 | 0 | 6.62 | 8.15 | 8.15 | 0 | 4 | false | none | 24.8 | true | 246.42 | 2397.08 | 10.71 |
| 9 | 500 | 4 | 0 | 9.93 | 8.18 | 8.18 | 0 | 4 | false | none | 43.3 | true | 250.69 | 2396.77 | 10.78 |
| 10 | 300 | 6 | 0 | 4.19 | 8.17 | 8.17 | 0 | 4 | false | none | 3 | true | 262.73 | 2396.03 | 10.77 |
| 11 | 500 | 5 | 0 | 9.4 | 8.1 | 8.1 | 0 | 4 | false | none | 28.3 | true | 255.19 | 2396.02 | 10.81 |
| 12 | 300 | 7 | 0 | 4.46 | 7.94 | 7.94 | 0 | 4 | false | none | 2.9 | true | 201.88 | 2397.22 | 10.75 |
| 13 | 500 | 6 | 0 | 9.57 | 8.27 | 8.27 | 0 | 4 | false | none | 41.6 | true | 41.77 | 2396.92 | 10.75 |
| 14 | 300 | 8 | 0 | 4.16 | 7.78 | 7.78 | 0 | 3 | false | none | 3 | true | 39.66 | 2397.41 | 10.9 |
| 15 | 500 | 7 | 0 | 10.27 | 8.39 | 8.39 | 0 | 5 | false | none | 29.5 | true | 41.92 | 2395.56 | 11.02 |
| 16 | 500 | 8 | 0 | 9.03 | 8.05 | 8.05 | 0 | 4 | false | none | 40 | true | 46.44 | 2396.67 | 10.97 |
| 17 | 500 | 9 | 0 | 7.28 | 8.06 | 8.06 | 0 | 4 | false | none | 31 | true | 36.98 | 2397.28 | 10.92 |
| 18 | 300 | 9 | 0 | 4.16 | 8.49 | 8.49 | 0 | 3 | false | none | 3 | true | 41.53 | 2397.41 | 10.93 |
| 19 | 300 | 10 | 0 | 5.2 | 8.11 | 8.11 | 0 | 4 | false | none | 3 | true | 47.81 | 2395.34 | 10.91 |
| 20 | 500 | 10 | 0 | 10.72 | 8.3 | 8.3 | 0 | 4 | false | none | 31.5 | true | 41.95 | 2396.06 | 10.86 |

Started times are UTC.

## TN14 CPU spike

Public TN14 node CPU seconds were elevated on orders 7–12:

| Order | Delay | TN14 node CPU s |
|---:|---:|---:|
| 7 | 300 | 154.06 |
| 8 | 500 | 246.42 |
| 9 | 500 | 250.69 |
| 10 | 300 | 262.73 |
| 11 | 500 | 255.19 |
| 12 | 300 | 201.88 |

That is 3 trials at 300 ms and 3 at 500 ms. Order 13 (500 ms) was back to 41.77. The spike is not concentrated on one delay.

Covariate balance, exact two-sided Mann-Whitney:

| Covariate | Median 500 ms | Median 300 ms | U | p |
|---|---:|---:|---:|---:|
| Public TN14 node CPU s | 42.33 | 45.24 | 42 | 0.579 |
| Public TN14 miner CPU s | 2396.37 | 2396.09 | 46 | 0.779 |
| Desk free RAM at start GB | 10.80 | 10.71 | 64.5 | 0.288 |

No covariate imbalance between the two delays.

## Deviation and harness issue

Amendment 17 records the mid-run addPeer retry. Orders 1–7 ran before it. The completed order 8 and later orders ran with the retry present.

The retry actually fired, once each, on:
- order 15, 500 ms trial 7
- order 17, 500 ms trial 9
- order 18, 300 ms trial 9

Each retry was followed by the symmetric topology before miners started. Two earlier order-8 setup attempts failed the assertion and produced no row.

Open harness issue: inbound h2 handshake failures (`h2 protocol error: error reading a body from connection`) occurred during setup on the two failed order-8 attempts, and again on 500 ms trial 7, 500 ms trial 9, and 300 ms trial 9. Cause not established.

**2027-01-01, 15:40 Brussels reclassification:** this h2 handshake issue is a **host-outage candidate until host-side causes are ruled out**. See the Host outages section below.

## DAG Knight runtime marker

After Run 74b ended, one short symmetric trial at 500 ms was run with `--loglevel=kaspa_consensus=debug`, 60 s active window. It is a marker check, not part of the 20-trial comparison.

`Dagknight selected candidate` lines: node 1: 145, node 2: 145, node 3: 126. `Dagknight conflict ordered parents` lines matched those counts.

Supporting comparison, not proof: symmetric DK 500 ms CPU ms/block ranged 6.62–10.72, while Run 74a symmetric GD 500 ms was 3.53–4.04.

## Scope

Applies to desk4, symmetric directed 3-cycle, uninstrumented build, 500 vs 300 ms, this session. It does not identify the code path behind the CPU difference, and it does not test 1000 ms per link. Run 75 is the pre-registered cross-check for that.

## Files

- [runs/2027-01-01-run74b-stage11-sym-confirm.csv](2027-01-01-run74b-stage11-sym-confirm.csv)

## Addendum (2027-01-01, 09:20 Brussels): promised per-trial fields

Amendments 15 and 17 expected each completed row to carry the peer topology, and later reports were asked to keep per-node orphan counts. The committed Run 74b CSV omitted `peer_topology`, `peer_topo_retries`, and the per-node relay and orphan counts. Those columns are now backfilled:

- `peer_topology` comes from the per-trial JSONL row written by the harness. All 20 completed trials are `2/1/1;2/1/1;2/1/1` (total/outbound/inbound on nodes 1, 2 and 3).
- `peer_topo_retries` comes from the harness console logs. It is 1 on orders 15, 17 and 18, and 0 on every other completed trial. The two failed order-8 setup attempts produced no row.
- Per-node active-window relay and orphan counts come from the node logs, using the same active-window rule as the sanitized extracts.

The 2 s series is [runs/2027-01-01-run74b-stage11-series.csv](2027-01-01-run74b-stage11-series.csv). The sanitized log extracts are [runs/2027-01-01-run74b-raw-log-extracts.md](2027-01-01-run74b-raw-log-extracts.md). No promised field was left unrecovered.

The debug-marker trial had exited before this addendum: its JSONL row is complete, and no study kaspad or miner process from that trial was still running.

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
| Sampling | [`2027-01-01-run74b-stage11-series.csv`](2027-01-01-run74b-stage11-series.csv), 20 trials, 149 samples per trial; first samples 2.5–2.9 s, last samples 300.2–300.7 s; largest interval 2.1 s. No missing, duplicate, out-of-order or late sampling interval was found: every interval is between 2.0 and 2.1 s, and no trial ends early. | [series](2027-01-01-run74b-stage11-series.csv) |
| 74b order 8, first setup attempt, 07:41:55 Brussels — host-outage candidate | Inbound h2 handshake failure on node 1 according to Amendment 17 (`stage11/RESUME.md` names node 3; the committed records disagree). Topology assertion failed before mining; the harness exited and no trial row was produced. | `audits/mc-18-stage11-preregistration.md`, Amendment 17 |
| 74b order 8, second setup attempt, 07:51 Brussels — host-outage candidate | Inbound h2 handshake failure on node 3. Topology assertion failed before mining; no trial row was produced. The completed order 8 used no retry. | `audits/mc-18-stage11-preregistration.md`, Amendment 17 |
| 74b order 15, 500 ms t7 — host-outage candidate | One addPeer retry; handshake failures n1/n2/n3 = 0/1/1. Symmetric topology was reached before mining. | `runs/2027-01-01-run74b-raw-log-extracts.md` |
| 74b order 17, 500 ms t9 — host-outage candidate | One addPeer retry; handshake failures 1/0/0. Symmetric topology was reached before mining. | `runs/2027-01-01-run74b-raw-log-extracts.md` |
| 74b order 18, 300 ms t9 — host-outage candidate | One addPeer retry; handshake failures 0/1/0. Symmetric topology was reached before mining. | `runs/2027-01-01-run74b-raw-log-extracts.md` |
| 74b debug-marker trial — no candidate recorded | No anomalies recorded. The report says the marker trial had exited afterwards, with a complete row and no study process still running; no exit code is recorded, and this describes the end of the trial rather than an unexpected exit. | this report, Addendum |

### Tier H2 — node-state stalls

No Tier H2 event recorded.

### Host-load covariate

| Candidate | Evidence available | Source |
|---|---|---|
| 74b orders 7–12 — host-outage candidate | Host-load covariate: public TN14 node CPU was 154.06–262.73 s, against about 40–47 s in other trials. This is background-load evidence, not by itself a recorded outage. | this report, TN14 CPU spike |


**Checks with no recorded event.** No RPC-timeout line was found in the committed data checked for this run (`runs/2027-01-01-run74b-raw-log-extracts.md`), and no unexpected node or miner exit is recorded for a completed trial. Route-full rejects are miner-RPC admission messages and are kept separate from timeouts. Zero recorded panics or node errors does not establish that miner logs contained no RPC errors. The committed files do not contain per-process exit codes for these trials.

**Host evidence.** Desk free RAM at trial start 10.53–11.02 GB; public TN14 node CPU per trial 36.98–262.73 s. No Windows event log, OOM or kill log, CPU-steal measurement, or continuous host-load and disk record is committed for the candidate events. Host-side causes are therefore **not ruled out**.

#### Tier H2 within-run evidence

This symmetric GD run has no recorded block-count stall and no recorded settle timeout. Orders 7–12 had elevated public TN14 CPU, but the committed series shows no block-count stall in those trials.

- 300 ms: public TN14 node CPU 39.66–262.73 s; free RAM at start 10.53–10.93 GB.
- 500 ms: public TN14 node CPU 36.98–255.19 s; free RAM at start 10.56–11.02 GB.

This is **indirect evidence, not proof**. A host slowdown could affect only one trial, or affect the two arms differently. Proof requires the Amendment 23 host telemetry, which is why the interleaved Amendment 26 repeat is next. Tier H2 remains **host-outage candidate until ruled out**.

### Outage-excluded sensitivity check

**Dated note (2027-01-01, 15:43 Brussels).** The calculated sensitivity results below are retained. Labels now identify the tiers. Prefer the Tier H1-only exclusion when assessing measurement or session failures; excluding Tier H2 trials can remove the outcome being measured.


Post hoc and descriptive. The primary analysis still includes every completed trial. Medians are shown for continuous endpoints; p-values are two-sided exact Mann-Whitney values, with Holm correction across the four continuous endpoints in each table, and two-sided Fisher exact tests for counts. Dropping stall trials removes trials partly because of the phenomenon being measured, so those exclusions can bias the remaining sample.

**Tier H1 sensitivity.** **Setup, handshake, resynchronization or log interruption excluded.** Dropped: order 15 (500 ms t7), order 17 (500 ms t9), order 18 (300 ms t9).

| Endpoint | 500 ms | 300 ms | Two-sided exact p | Holm p |
|---|---:|---:|---:|---:|
| Route-full rejects | 0 | 0 | 1 | 1 |
| CPU ms/block | 9.485 | 4.32 | 8.23e-05 | 0.00033 |
| Found-minus-realized BPS | 0 | 0 | 1 | 1 |
| Max tips | 4 | 4 | 0.52941 | 1 |
| Storms | 0/8 | 0/9 | 1 (Fisher) | — |
| Onset | 0/8 | 0/9 | 1 (Fisher) | — |
| Remaining trials | 8 | 9 | — | — |

The conclusion is unchanged: only CPU ms/block differs among the four primary endpoints, and no storm or onset occurred.

**Also excluding the TN14 CPU spike in orders 7–12.** Dropped: order 7 (300 ms t5), order 8 (500 ms t3), order 9 (500 ms t4), order 10 (300 ms t6), order 11 (500 ms t5), order 12 (300 ms t7), order 15 (500 ms t7), order 17 (500 ms t9), order 18 (300 ms t9).

| Endpoint | 500 ms | 300 ms | Two-sided exact p | Holm p |
|---|---:|---:|---:|---:|
| Route-full rejects | 0 | 0 | 1 | 1 |
| CPU ms/block | 9.57 | 4.32 | 0.00433 | 0.01732 |
| Found-minus-realized BPS | 0 | 0 | 1 | 1 |
| Max tips | 4 | 4 | 0.54545 | 1 |
| Storms | 0/5 | 0/6 | 1 (Fisher) | — |
| Onset | 0/5 | 0/6 | 1 (Fisher) | — |
| Remaining trials | 5 | 6 | — | — |

The conclusion remains unchanged.

[Disclaimer](../DISCLAIMER.md)
