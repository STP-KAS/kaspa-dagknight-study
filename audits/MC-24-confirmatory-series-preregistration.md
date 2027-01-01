# MC-24 — Confirmatory series pre-registration: desk and Mini only (2027-01-01, 16:03 Brussels)

> Experimental only. [Disclaimer](../DISCLAIMER.md). Closed private devnet. Not mainnet and not public TN14. Sanitized per Standing Rule 15.
>
> **Status:** pre-registered plan. Written before any trial of this confirmatory series. This document starts no run. See [Study status, 1 Jan 2027](../README.md#study-status-1-jan-2027).

## 1. Decision and scope

At 16:00 Brussels on 1 January 2027, we chose a clean restart of the measured runs on **desk and Mini only**, keeping the history. This file incorporates [MC-18](mc-18-stage11-preregistration.md) Amendments 23 and 26, reproduced in Appendices A and B, as the governing protocol for every phase below.

- All trials, including calibrations, smoke tests, agreement checks and marker checks, run on desk or Mini. **The Linux box is never used for trials.** It may still be used for documentation, git and offline analysis of saved data.
- Phases 1–5 run on desk. Mini joins in the final two-host phase, unless a dated amendment committed before launch changes that allocation.
- Every Linux-box run (Stages 1–10 and TN10 ops2's Runs 26, 28 and 31) and every `--connect` star run (Stage 11 Runs 27, 27b, 29, 30, the 400 ms bracket, 71 and 73) are **exploratory and superseded**. Reasons: the star topology; Linux VM freezes and balloon reclaim ([987b6b5](host-outage-investigation-linux-2027-01-01.md)), which make Linux CPU readings untrustworthy even outside the freezes; and route-full being a miner-RPC measure. Superseded data are not used as baselines, controls or pooled observations.
- Where MC-18 or its amendments conflict with this file, this file takes precedence. Sections 1–5 of this file take precedence over historical wording in its appendices.

## 2. Pilot basis

The design builds on the desk symmetric directed 3-cycle, wired with `addPeer` and without `--connect`, with 2 peers per node (1 inbound, 1 outbound):

| Pilot | Use in this protocol | Known limits |
|---|---|---|
| [74a](../runs/2027-01-01-run74a-stage11-sym-gd-validation.md) | GHOSTDAG validation at 500 ms; source of threshold reference data | 3 GD trials; node-1 drift of unexplained cause in trials 2 and 3 |
| [74b](../runs/2027-01-01-run74b-stage11-sym-confirm.md) | DAG Knight at 500 and 300 ms on the verified topology | DK only; h2 handshake failures and addPeer retries |
| [75](../runs/2027-01-01-run75-stage11-sym-1000ms.md) and [75c](../runs/2027-01-01-run75c-stage11-sym-gd-1000ms.md) | Basis for repeating 1000 ms; 75c contributes threshold reference data | Sequential engine blocks, confounding engine with time; unmatched found rates (DK median 7.73, GD median 8.12); addPeer retry in 75 |
| [76](../runs/2027-01-01-run76-stage11-sym-667ms.md) | Interleaved DK and GD at 667 ms; source of threshold reference data | Its earlier reading rule used route-full; hub versus delay remains unsettled |

All pilots are small, ran on desk only, and ran in separate sessions. At high delay many trials of both engines did not converge within the settle window. Runtime DK markers were recorded only in [separate marker trials](../stage11/run76-marker-only-note.md), and continuous host telemetry was not recorded. The Amendment 26 thresholds, derived from 13 GD pilot trials in 74a, 75c and 76, remain fixed. Pilots are not pooled with confirmatory trials.

## 3. Requirements for every phase

1. **Pre-registration.** Before the first calibration or trial of a phase, commit and push that phase's registration or dated supplement. It fixes hosts, build and harness, topology, delays, sample size, seed and complete order, primary and secondary endpoints, decision rule, and any valid exclusion rule. The phase 1 registration is complete in this file. Later phases commit a supplement before launch. Changes after data are seen are dated deviations; no trial is added or removed to change a result.
2. **Seeded interleaving.** Commit the seed, the generator and the full generated order. Interleave DK and GD, and interleave other comparison arms where the phase has them, within one session where practicable. Use fresh controls; do not substitute historical trials.
3. **Per-trial DK marker.** Every trial records runtime marker evidence from every node, including the observer and the Mini node when present. Record the engine configuration actually loaded as well. Unless a supplement commits another marker before launch, use `--loglevel=info,kaspa_consensus::pipeline::virtual_processor::processor=debug` in both engines. Each DK node must show `Dagknight selected candidate`, and each GD node must show zero such lines while its corresponding debug log continues to write. Record per-node counts. This replaces Amendment 26's allowance for configuration evidence alone and changes its default info-only log level. If an alternative low-overhead marker is chosen, commit it before the phase and use the same build and logging in both arms. Disclose the logging change when comparing with info-level pilots; marker overhead was not cleanly measured in the [marker pilot](../stage11/marker-pilot-note.md). A marker mismatch pauses the phase for diagnosis. Retain the affected trial, report it as a deviation, add a sensitivity analysis without it, and do not claim a confirmatory engine result whose engine identity is unverified.
4. **Amendment 23 setup gate.** Before miners start, record the topology, delay settings, log level, engine override, CPU affinity, binary and harness hashes, disk and free RAM, and public TN14 covariates. Assert 2/1/1 on every node of the three-node cycle before and after each trial; other graphs assert their pre-registered peer counts on every node. Record miner transport evidence: `route_full` is produced only by gRPC SubmitBlock, and a wRPC zero is not a measurement. Do not start miners if the topology, engine or required capture check fails. Record setup failures and retries.
5. **Amendment 23 host telemetry.** Before setup, verify the host collector on every participating host and save a baseline. Capture host memory, commit, CPU, processor queue and disk metrics before setup, at least every 5 s through setup, active window and settle, and after shutdown, together with sampler timing, process exits and Windows event logs as specified in Appendix A. Required host capture must work before a confirmatory trial starts; a trial without it is not confirmatory. Integrate capture into the **symmetric** harness: the existing generator was described for a desk harness derived from `run27_desk.mjs`, and the [collector](../stage11/README-host-capture.md) has been tested offline on Linux only.
6. **Host-first classification.** Every gap, stall, missing sample, timeout or dropped session is first a host-outage candidate. **Tier H1** covers measurement and session failures; **Tier H2** covers node-state stalls. Attribute an event to DK, GD or the network only after dated review cites host evidence ruling host causes out. Missing telemetry does not rule them out. Planned disturbances in Amendments 24 and 25 are labelled as planned interventions, while unexpected events during those trials still follow the host-first rule. Every report has a **Host outages** section. Keep all completed trials in the primary analysis unless the pre-registration says otherwise, and add a post hoc sensitivity check without affected trials.
7. **Node-state primary endpoints.** The default primary family is max tips, average block-count lag, CPU ms/block and absolute CPU, compared with two-sided exact Mann-Whitney U and Holm correction across the four endpoints. Later phases may define a different node-state primary family suited to their question, such as chosen k, recovery time or agreement, in their pre-launch supplement. Route-full is secondary, is always labelled miner-RPC drops, and never decides a confirmatory reading. Onset, censoring, storm severity and core node-state events use the fixed definitions in the appendices.
8. **Rates and reporting.** Record found and realized rates. Apply Amendment 26's rate-matching reporting rule; do not exclude a trial for its rate. Keep phases separate in analysis unless a pre-registration says otherwise. Cross-audit each phase before moving to the next, and log every run, including calibrations and misses, in tn-master. Scope conclusions to the tested hosts, builds and setups.

Safety floors already recorded for this study remain: desk C: at least 20 GB; Mini C: at least 18 GB; desk at most 4 private kaspad. Do not stop or change public nodes.

## 4. Ordered series

| Phase | Run | Governing details |
|---|---|---|
| 1 | **Amendment 26 — interleaved repeat at 1000 ms** | Appendix B: three-node symmetric cycle on desk, 1000 ms ± 15%, 300 s active, 90 s settle, 5 DK + 5 GD. Seed 2027010126: GD t1, DK t1, GD t2, DK t2, DK t3, GD t3, GD t4, DK t4, DK t5, GD t5. Per-trial marker logging as in section 3. No observer in this phase unless a change is committed before launch. |
| 2 | **Run 29b — timers** | [Amendments 11, 13 and 21](mc-18-stage11-preregistration.md), with the Amendment 23 queue-depth and handler counters if ready. Planned symmetric 1000 ms, 3 DK + 3 GD, seed 2027010129. Follow phase 1's consequence rule before fixing the delay. Diagnostic only. If none of the 3 DK trials shows a core node-state event, report timings descriptively rather than as an attribution of a cascade; route-full no longer decides this. |
| 3 | **Amendment 24 — adaptation** | [Amendment 24](mc-18-stage11-preregistration.md): chosen-k logging, then latency steps with interleaved DK and GD. |
| 4 | **Amendment 22 — 583 ms and no-hub asymmetric** | [Amendment 22](mc-18-stage11-preregistration.md): first symmetric 583 ms, then asymmetric 500/500/1000 ms 3-cycle with no hub, with the Amendment 23 observer. Decision rules are those of Amendment 26, not the older route-full rule. |
| 5 | **Amendment 25 — disturbances** | [Amendment 25](mc-18-stage11-preregistration.md): jitter and emulated loss, partition and heal, and withheld release. Partition-heal and withheld release plan five or six nodes, above the recorded desk limit of four private kaspad. Before this phase, a committed supplement must resolve the node placement and limits using only desk and Mini. |
| 6 | **Run 72 — two-host with Mini** | [Amendment 8](mc-18-stage11-preregistration.md) is only a starting plan. Exactly **one private node on Mini**; all other private nodes on desk. Symmetric or otherwise pre-registered topology without `--connect`. Before every Mini trial, Mini needs **at least 1.5 GB available RAM**, and free commit at least 3 GB as previously recorded. Collect host telemetry on both hosts. Commit a new supplement with seeded interleaved DK and GD trials and fresh concurrent desk controls. Amendment 8's reuse of Runs 27 and 71 and its star layout do not carry over. |

No phase starts until the preceding phase and its cross-audit are complete, or a dated amendment records a change of order.

## 5. Recording and publication

Record dated deviations in this file or in linked supplements. Publish sanitized data only, under Rule 15, and link the [Disclaimer](../DISCLAIMER.md) under Rule 24.


## Appendix A — Amendment 23

Reproduced from MC-18 as committed before MC-24. Sections 1–5 above override any conflicting statement below.

**Status:** plan only. No trial of this amendment has been run. It does not change the order already set: Run 29b, then Amendment 22 (a) at symmetric 583 ms, then Amendment 22 (b), with Run 72 last. Nothing here starts a run.

This amendment responds to Grok Bot's audit of the self-audit (`67dd00c`) and to the follow-up in [audits/self-audit-2027-01-01.md](self-audit-2027-01-01.md).

#### 1. Pre-trial setup gate

Before miners start, the gate already planned for topology, delay settings, log level and engine override also records:

- **Miner transport.** The miner program and whether it submits over gRPC or wRPC, with one evidence line per run: the launch argument that selects the listener, or a committed log line that shows the transport. `route_full` is produced only by the gRPC SubmitBlock route (`rpc/grpc/server/src/request_handler/factory.rs:149`). A wRPC submitter reads 0, and that 0 is not a measurement. If the transport cannot be shown, the run records "to verify on desk" and does not treat route-full 0 as an absence of backpressure.
- **Onset-window censoring.** Onset needs 5 consecutive 2 s samples, so an onset that starts after about 292 s of a 300 s window cannot be observed. Each trial records whether the window ended with tips at or above the onset threshold but without a completed onset, and reports that as censored rather than as no onset.

Current transport status: Runs 73, 75 and 76 have committed miner route-full lines, which only gRPC produces, so those runs used gRPC. Runs 74a, 74b and 75c have route-full 0 in every committed row. Their transport is **gRPC, verified read-only by TN10 ops2 on desk** (see the dated note below).

**2027-01-01, 13:49 Brussels — miner transport for Runs 74a, 74b and 75c: gRPC, verified read-only by TN10 ops2 on desk.** This replaces the earlier "to verify on desk" status for those three runs.

- `launch_run74a_gd_val.ps1:8`, `launch_run74b_sym.ps1:8` and `launch_run75c_sym_gd.ps1:8` all run `stage11/run74_symmetric.mjs`.
- `run74_symmetric.mjs:241-242` spawns `kaspa-miner.exe` with `-s <loopback> -p rpcPorts[i]` (`rpcPorts` defined at `run74_symmetric.mjs:237`). Each value equals that node's `--rpclisten` gRPC listener (`run74_symmetric.mjs:158-160`), not the borsh or json wRPC listeners. `run75_marker.mjs` agrees (`run75_marker.mjs:239`, `:243-244`).
- `run74a-logs/*/miner1.log` shows `kaspa_miner::client`, "Kaspad version: 2.0.1" and "Block submitted successfully!", from kaspa-miner 0.2.6, the gRPC client.
- Route-full is counted by the `/route is full/` regex at `run74_symmetric.mjs:346` and `run75_marker.mjs:348`.

The route-full count of 0 in these three runs is therefore a gRPC measurement.

**Host-outage capture for future runs (dated note, 2027-01-01, 15:40 Brussels).** Under the operator's rule relayed at 15:36 Brussels on 1 January 2027, any gap, stall, missing sample, timeout or dropped session is first classified as **our own host outage**, in a separate host-outage category. Attribute it to DK, GD, the network or TN10 only when host-side causes are ruled out with evidence: OOM or kill logs, CPU steal or load, disk, and sampling gaps. This addition applies starting with the next trial, which is the Amendment 26 repeat, and to every later run, on desk and on Mini. It is a plan; the harness has not been changed by this note.

Before setup starts, verify that the host collector works on every participating host and save a baseline. If required host capture is unavailable, do not start the trial until it is restored or a dated deviation is recorded.

- **Sampler gaps.** Record for every sample the scheduled time, actual start and end time, host, and whether each node responded. Use both monotonic time and UTC. Flag an interval greater than 3 s for the normal 2 s sampler, a missing or empty node value, a duplicate or backwards timestamp, a late first sample, or an early end. Write an explicit missing-sample record instead of silently skipping it. Also flag RPC timeouts in node, miner, proxy and harness logs, failed handshakes, addPeer retries, dropped peer sessions, block counts that do not increase for at least 10 s, and settle timeouts. Keep route-full rejects as their own miner-RPC field.
- **Process exits.** For every private node, miner, proxy, observer and harness process, record start and exit time, exit code or signal, and whether the stop was planned by the harness, stopped by a guard, or unexpected. Preserve stderr and crash dumps before any restart.
- **Windows event logs and OOM checks, desk and Mini.** Before and after each trial, query the Windows **System** and **Application** event logs for the period from setup through settle and shutdown. Include unexpected shutdown and reboot (for example System event 41, 6005, 6006, 6008), disk and filesystem errors, application crashes and hangs (for example Application events 1000 and 1002), and Windows Resource-Exhaustion-Detector events for low memory (System event 2004). Also record disk-guard and RAM-guard stops and any operator or harness kill. If a Linux host participates, check its kernel log for OOM kills and record CPU steal; on Windows record CPU load, processor queue length and per-node CPU, and record steal as not available unless the host exposes it.
- **Memory, CPU and disk, per trial and per host.** Record free physical RAM, commit charge, commit limit and free commit; host CPU utilization and processor queue length; and free disk space on the volumes holding node data and logs, plus disk I/O latency or queue length where available. Capture these before setup, at least every 5 s during setup, the active window and settle, and after shutdown. Write start, minimum free-resource value, maximum load and end value to the trial CSV.
- **Public TN14 node CPU.** Record the public TN14 node's CPU seconds and the public TN14 miner's CPU seconds separately for each trial on each participating host, with the measurement window. Record missing readings as missing, not zero. Do not stop or change the public nodes.

When an event occurs, the harness writes a separate host-outage record with the trial, phase, time, event type, duration and links to the saved local evidence. Preserve the record even if setup fails before a trial row exists. After the trial, publish sanitized counts and timestamps only, per Rule 15; raw Windows event logs may contain hostnames, usernames or addresses and are not committed unsanitized.

Every future run report has a separate **Host outages** section. A candidate remains in that category until a dated review cites the host evidence that rules host causes out. Missing host telemetry does not rule them out. Keep all completed trials in the primary analysis unless the pre-registration says otherwise, and add a post hoc sensitivity check with affected trials removed.

**h2 handshake reclassification (2027-01-01, 15:40 Brussels).** The open h2 inbound handshake issue from Amendment 17 is a **host-outage candidate until host-side causes are ruled out**. This covers the two failed Run 74b order-8 setup attempts, the addPeer retries in Run 74b orders 15, 17 and 18, and Run 75 trial 2.

**Tier split and implementation (dated note, 2027-01-01, 15:48 Brussels).** Future host-outage records separate **Tier H1**, measurement or session failures (sampler gaps, RPC timeouts, dropped sessions, setup/h2/addPeer failures, early log ends, process exits and agent interruptions), from **Tier H2**, node-state stalls (block count flat for at least 10 s, long `resolve_virtual()` calls and settle timeouts). Both remain host-outage candidates until host causes are ruled out with evidence. The rule is unchanged. The shared collector and patches for the Linux and desk harnesses are described in [stage11/README-host-capture.md](../stage11/README-host-capture.md). They have been tested offline on Linux only and have not been applied to a running harness.

#### 2. P2P-only observer node

Add a 4th node with no local miner, connected into the cycle through the delay proxy. It receives blocks only by relay, so it never serves a SubmitBlock call. Its tips, lag against the mined nodes, and orphan counts become endpoints that the miner RPC path cannot produce directly.

Before any analyzed trial, assert and record the observer's peer counts, and record that it has no miner. The observer changes the graph: the three mined nodes no longer have degree 2 everywhere once a fourth peer is attached. The assertion must state the intended peer counts for all four nodes, and the result is scoped to that graph. This is a plan; the wiring is not built here.

#### 3. Queue-depth and handler-occupancy counter

Build-diff plan only, for the Run 29b instrumented build. No build is made in this amendment.

- Count, per gRPC connection, the SubmitBlock route queue depth and the number of SubmitBlock handlers busy, sampled on each enqueue, drop and completion.
- Log a drop with the queue depth at that moment, so a route-full reject can be matched to a full queue.
- Keep the existing Run 29 timing fields. The new counters are additional.

The purpose is to test the hypothesis that slow virtual processing keeps SubmitBlock handlers busy until that connection's queue of 20 (at 10 BPS) fills. It is not a result.

#### 4. Amendment 22 hub-versus-delay decision

Amendment 22 (b) decides hub versus delay mainly from the median DK route-full count against half the star median (125.25), together with onset. Because route-full is an RPC-admission measure, that rule is changed before any Amendment 22 trial:

- The decision uses node-state endpoints first: onset, max tips, and lag, plus the observer node's tips, lag and orphans.
- Route-full is reported beside them, labelled as RPC admission, and does not decide the question by itself.
- Onset and route-full are reported separately, not as one combined "onset or route-full" count.
- The numeric thresholds for the node-state decision are not set here. They must be written in a dated amendment before launch, using the same node-state definitions already recorded.

Amendment 22 (a) at 583 ms likewise reports route-full as RPC admission and reports onset, tips and the observer separately.

#### 5. Storm severity

Report storm severity, not only binary storm counts. Severity is the area under the tips curve above the threshold: for each 2 s sample, `max(0, tips - 10) * 2` seconds, summed over the active window. Report it per node and for the mean across nodes, with the binary storm count beside it. A trial with one short excursion and a trial with a long high plateau can share a binary count and differ in this area.

#### 6. Read cited reports at their final commit

Any claim that a cited report is missing a result, or that a result belongs to another run, is checked against that report at its final commit, not at an earlier revision. The Run 75c audit's statement about Run 24 was withdrawn in `6c3ae75` because the final Run 24 report contains the pinned repeats at 300 ms and 500 ms.

#### 7. Optional local-only larger route queue

Optional, local only, and not for any published binary. In a separate instrumented build, raise the SubmitBlock handler count and queue size above 10 and 20. If route-full falls while tips, onset and CPU stay, route-full is an admission limit downstream of the slowdown. If the node-state backlog shrinks too, dropped submissions were feeding it. This build is not run unless a later dated note says so, and its result would be scoped to that build.

## Appendix B — Amendment 26

Reproduced from MC-18 as committed before MC-24. Sections 1–5 above override any conflicting statement below.

**Status:** plan only. No trial of this amendment has been run, and no Run 29b or Amendment 22 trial has started. Closed private devnet only; not mainnet and not public TN14. [Disclaimer](../DISCLAIMER.md). This amendment responds to the [TN10 ops2 audit](https://github.com/STP-KAS/kaspa-dagknight-study/commit/6bcf362).

**Order:** Amendment 26 runs **before Run 29b**, because the Run 29b delay choice (1000 ms, Amendment 21) leans on Runs 75 and 75c. The resulting order is Amendment 26, Run 29b, Amendment 24, Amendment 22 (a), Amendment 22 (b), Amendment 25, and Run 72 last. This changes the order stated in Amendments 24 and 25.

#### 1. Interleaved repeat at symmetric 1000 ms

**Why:** Runs 75 and 75c ran as back-to-back engine blocks, about 11 minutes apart between the last DK start and the first GD start, so engine and time are confounded. Found BPS was not matched (DK median 7.73, GD median 8.12, two-sided exact MW p = 0.0317).

**Design:** desk4 private devnet, the same symmetric directed 3-cycle as Runs 75, 75c and 76, built with `--addpeer` and without `--connect`. Delay 1000 ms ± 15% on every link in both directions. Uninstrumented build at the same source pin, info log level, 300 s active window and 90 s settle. Both engines use the same build, miner, one miner thread per node, difficulty settings and gRPC miner transport. Record the transport evidence required by Amendment 23.

This repeat keeps the original three-node layout so that it is directly comparable with Runs 75 and 75c. It does not add the Amendment 23 observer, which changes the peer graph. The observer thresholds in section 2 apply to both Amendment 22 runs and to any later run that includes the observer. If the observer can be added and a change is desired, that change must be committed before launch.

**Sample and order:** n = 5 DK and n = 5 GD. Five adjacent pairs, each containing one DK and one GD trial, in one session. Seed **2027010126**, Python `random.Random(2027010126)`: for each pair i from 1 to 5, shuffle `[DK ti, GD ti]`. Order:

`GD t1, DK t1, GD t2, DK t2, DK t3, GD t3, GD t4, DK t4, DK t5, GD t5`

A larger balanced sample is allowed only if a dated note committed before the first trial fixes the new n and the complete order. No trial is added or removed after seeing results. All completed trials are included. Incomplete pairs are recorded as a deviation; a stopped run is reported as incomplete and is not presented as the pre-registered test.

**Setup gate:** apply Amendment 23. Assert 2/1/1 on all three nodes before and after every trial. Record per-trial CPU affinity, binary and harness hashes, disk and free RAM, and public TN14 covariates. For DK activation, record the engine configuration actually loaded by every node at startup in every trial. If a low-overhead info-level activation marker is available, use the same build for both engines; otherwise, do not switch only some primary trials to debug logging, and state that configuration evidence is not a runtime marker.

**Rates:** both engines use identical miner settings. Record found BPS per trial for the whole active window and for the first 60 s, and record realized BPS. Report median, range and two-sided exact MW p for found BPS. If the median found BPS differs between engines by more than 5% of the GD median, or the two-sided p is below 0.05, describe the comparison as not rate-matched and report both early and whole-window rates. No trial is excluded for its rate. This 5% value is a reporting rule fixed now; it does not prove equivalence when it is not exceeded.

**Primary endpoints:** max tips, average block-count lag, CPU ms/block, and absolute CPU. Absolute CPU is the mean across the three mined nodes, in CPU-seconds per wall-second, measured directly from per-node CPU over the active window. Report each node's CPU as well. Compare DK and GD with two-sided exact Mann-Whitney U, using midranks and twice the smaller tail, capped at 1, with Holm correction across these **four** primary endpoints. At 5 versus 5 the smallest attainable two-sided p is 0.00794 and the smallest Holm p is 0.0317.

**Secondary endpoints:** combined and per-node onset, with the censoring categories below; onset counts compared with two-sided Fisher exact and exact log-rank tests; storm count and storm severity; convergence; found-minus-realized BPS. Route-full is reported separately and labelled miner-RPC drops. It does not decide any reading below.

**Reading rule:**
- An engine difference at symmetric 1000 ms is supported if at least **3 of the 4** primary endpoints have Holm-adjusted p < 0.05 with DK higher, and at least 3 of 5 DK trials are core node-state events under section 2, with fewer such events in GD.
- If no primary endpoint has Holm-adjusted p < 0.05 and DK has core node-state events in at most 1 of 5 trials, this repeat does not reproduce the earlier 1000 ms engine difference.
- Anything else is mixed. If GD has core node-state events in 3 or more of 5 trials, also report that node-state backlog at 1000 ms is not specific to DK in this setup.
- If the rate check finds unmatched found BPS, retain the reading with that qualification.
- The endpoints are coupled and are not independent confirmations. Do not pool this repeat with Runs 75 and 75c in the primary analysis.

**Consequence for Run 29b:** if at least 3 of 5 DK trials show core node-state events, including at least 3 with elevated max tips or combined onset, Run 29b stays at symmetric 1000 ms. Otherwise, pause before Run 29b and commit a dated amendment that reconsiders its delay. If the repeat is incomplete, Run 29b also waits for a dated amendment.

#### 2. Numeric node-state thresholds for Amendment 23

These thresholds fill in Amendment 23 section 4 before any Run 29b or Amendment 22 trial. They use the **13 existing desk4 symmetric GD trials**: Run 74a at 500 ms (3), Run 75c at 1000 ms (5) and Run 76 at 667 ms (5), on the uninstrumented build at info level. Run 74b is not used because it was DK. All values below refer to the 300 s active window unless stated otherwise. "Above" means strictly greater than the threshold.

| Endpoint | Existing symmetric GD values | Threshold fixed now | Rationale |
|---|---|---|---|
| Max tips, largest tip count on any of the three mined nodes | 3–4 | **> 8** | Twice the highest GD value. A single short spike can cross this; onset is recorded separately to show whether the change persisted. |
| Average tips, mean over samples of the three-node mean | 1.64–1.98 | **> 4** | About twice the highest GD value. The earlier storm definition, average tips > 10, is retained and reported separately. |
| Average lag, spread between highest and lowest mined-node block counts | 19.3–113.5 blocks; at 1000 ms, 59.8–91.5 | **> 140 blocks** | About 25% above the highest GD average lag (113.5 × 1.25 = 141.9, rounded down to 140). GD itself lags at high delay, so lag alone does not make a core node-state event. The earlier laggy definition, > 100 blocks, is retained separately; one Run 76 GD trial crossed it. |
| Max lag | 55–198 blocks across the 13 trials | **> 250 blocks** | About 25% above the highest GD maximum (198 × 1.25 = 247.5, rounded up to 250). |
| Combined onset | 0 of 13 trials; highest three-node mean in the 75c and 76 series was 3 | **Mean tips ≥ 10 for 5 consecutive 2 s samples** | Retains the Amendment 9 definition. It is consistent with the doubled tip threshold and is well above the GD series. An arm shows repeated onset if at least **3 of 5** trials have confirmed onset. |
| CPU ms/block | 3.53–5.26 | **> 11 ms/block** | Slightly more than twice the highest GD value (10.52), rounded up. |
| Absolute CPU, per-node mean | 0.0257–0.0387 CPU-s per wall-s | **> 0.08 CPU-s per wall-s** | Slightly more than twice the highest GD value (0.0774), rounded up. Absolute CPU does not depend on dividing by realized blocks. |
| Observer max tips and average tips | No observer trial yet; use mined GD nodes as proxy | **Max tips > 8; average tips > 4** | Same tip thresholds as the mined nodes. The observer also records onset when its own tips are **≥ 10 for 5 consecutive 2 s samples**. |
| Observer lag | No observer trial yet; use mined GD nodes as proxy | **Average > 140 blocks; max > 250 blocks** | Observer lag at each sample is the absolute difference between the observer's block count and the highest block count among the three mined nodes. Use the same thresholds as mined-node lag and report signed differences as well. |
| Observer orphans | No observer trial yet; individual mined GD nodes had 39–223 active-window orphans (median 87, 39 node-trial values) | **> 450 orphans** | Twice the highest mined-node GD count is 446, rounded up to 450. Orphan counts varied widely with delay, and the observer only receives relayed blocks, so this is a provisional supporting flag and does not decide by itself. |

One set of thresholds is used for all delays so that the reading does not change between arms. The 13 GD trials span 500 to 1000 ms. They are a small reference set, and these are analysis thresholds, not claims about a physical limit.

**Onset and censoring.** Classify every trial into one of these categories:
1. **Confirmed onset:** the first sample of the first run of at least 5 consecutive samples with mean tips ≥ 10. Per-node and observer onset use the same rule on that node's own tips.
2. **Censored with incomplete terminal excursion:** no confirmed onset, and the active window ends with 1 to 4 consecutive samples at or above the threshold. Record as censored at the end of the window, not as confirmed onset, and flag the incomplete excursion.
3. **Censored without terminal excursion:** no confirmed onset and no such ending excursion. Censored at the end of the active window.
4. **Interrupted trial:** the trial stops before the end of the planned window without confirmed onset. Censor at the last recorded sample and record the interruption.

Missing samples break a consecutive run and are reported. The primary onset count uses confirmed onsets only. Also report an upper-bound sensitivity count that adds category 2. If adding those trials changes the arm-level reading, report the onset reading as inconclusive. Trials without confirmed onset are never assigned an onset time. No extrapolation beyond the window is made.

**Trial classification.** A trial is a **core node-state event** if either:
- its max tips are > 8 **or** it has a confirmed combined onset; or
- both its CPU ms/block are > 11 **and** its absolute CPU is > 0.08.

Report every component separately, including lag, which can be elevated in both engines. An observer is **elevated** if its max tips are > 8 or it has a confirmed onset; observer lag and orphans are reported separately. Combining these node-state components does not make them independent.

**Amendment 22 (b), replacement hub-versus-delay decision.** This replaces the Amendment 22 (b) decision based on route-full.
- **Node-state backlog occurs without a hub at this asymmetric delay pattern, consistent with delay as a contributor:** at least 3 of 5 DK trials are core node-state events, at least 3 of 5 DK trials have max tips > 8 or confirmed onset, and at least 3 of 5 DK trials have an elevated observer.
- **Node-state backlog is not reproduced without a hub:** at most 1 of 5 DK trials is a core node-state event, and at most 1 of 5 DK trials has an elevated observer. This is consistent with a contribution from the hub or another condition of the earlier star session.
- Anything else is **mixed and inconclusive**.
- If observer data are missing or the observer topology assertion fails, the full decision is inconclusive; report the available mined-node data descriptively.
- Separately, if at least 3 of 5 GD trials are core node-state events, report that the backlog is also present under GD, and that the historical GD baseline did not carry over unchanged.
- Report DK versus GD comparisons, lag and observer orphans alongside. Route-full remains labelled RPC admission and cannot turn a negative or mixed node-state result into a positive one.
- The earlier star reference remains from a different session, so even a clear result under this rule does not remove that limitation.

**Amendment 22 (a):** apply the same trial and arm counts at symmetric 583 ms. If at least 3 of 5 DK trials are core node-state events, node-state backlog is observed repeatedly at 583 ms in this setup; if at most 1 of 5, it is rarely observed; if 2 of 5, mixed. Report the observer in the same way.

**Run 29b:** record the same classifications descriptively. Run 29b uses an instrumented build and has 3 trials per engine, so do not treat it as a 5-versus-5 test. Its CPU thresholds are reference values only; compare its CPU primarily with its own concurrent GD arm, and report tips, lag and onset against the thresholds above.

**Later concurrent GD controls:** thresholds stay fixed after this commit. If concurrent uninstrumented GD trials frequently exceed them, report that fact and do not retune the thresholds for that run.


**Amendment 26, dated note (2027-01-01, 15:48 Brussels).** Run 75 versus Run 75c without Run 75 DK trial 2 gives Holm p = 0.0635 for route-full rejects, CPU ms/block and max tips, while separation remains complete. This is one more reason for this interleaved Amendment 26 repeat. The adjacency checks in Runs 76 and 30 are indirect evidence only; this repeat is the next step that records the Amendment 23 host telemetry.

[Disclaimer](../DISCLAIMER.md)
