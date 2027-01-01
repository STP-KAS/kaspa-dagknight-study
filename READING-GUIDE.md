# Reading guide

## Study status, 1 Jan 2027

> **Dated 2027-01-01, 16:02 Brussels; decision recorded at 16:00 Brussels.** We are starting a clean measured series on **desk and Mini only**, retaining all earlier reports, data and commits as history. The governing protocol is [MC-24](audits/MC-24-confirmatory-series-preregistration.md). The Linux box is never used for trials from this decision onward.
>
> **1. Exploratory, superseded — historical measurements.** Every Linux-box run (Stages 1–10, including TN10 ops2's Linux Runs 26, 28 and 31) and every `--connect` star run (Stage 11 Runs 27, 27b, 29, 30, the 400 ms bracket, 71 and 73). These are no longer evidence for confirmatory conclusions.
>
> - **Topology:** `--connect` disables inbound connections, leaving a two-hop star centered on node 1 rather than the intended triangle ([root cause](stage11/asymmetric-star-root-cause.md)).
> - **Linux host:** VM freezes and virtio balloon reclaim make Linux CPU readings untrustworthy even outside the freezes ([Linux host investigation, 987b6b5](audits/host-outage-investigation-linux-2027-01-01.md)).
> - **Measurement:** route-full counts miner-RPC admission drops. It is not a node-state measure.
>
> These reasons apply to the affected setups; Linux Run 31 used a symmetric topology but remains superseded as a Linux-box run.
>
> **2. Pilot basis — desk symmetric runs.** [74a](runs/2027-01-01-run74a-stage11-sym-gd-validation.md), [74b](runs/2027-01-01-run74b-stage11-sym-confirm.md), [75](runs/2027-01-01-run75-stage11-sym-1000ms.md), [75c](runs/2027-01-01-run75c-stage11-sym-gd-1000ms.md) and [76](runs/2027-01-01-run76-stage11-sym-667ms.md), with the verified directed 3-cycle (2 peers, 1 inbound, 1 outbound per node). They inform the new protocol and are not pooled with confirmatory trials.
>
> Known limits: small samples, on desk only and across separate sessions; 74a and 74b used a single engine, 74a having unexplained node-1 drift; 75 and 75c ran as sequential engine blocks with unmatched found rates; only 76 interleaved DK and GD. h2 handshake failures and addPeer retries occurred during setup. Runtime DK activation was checked only in separate marker trials. Several older reading rules used route-full, and continuous host telemetry was not recorded. Settling failed in many trials of both engines at high delay. Hub versus delay remains unsettled.
>
> **3. Confirmatory series — desk and Mini only.** Every phase requires a pre-registration committed before launch, seeded interleaved order, a DK activation marker in every trial, Amendment 23 host telemetry and setup gate, and **node-state primary endpoints**. Private devnet only.
>
> 1. **Amendment 26:** interleaved DK/GD repeat at 1000 ms.
> 2. **Run 29b:** instrumented timers.
> 3. **Amendment 24:** adaptation, with k logging and latency steps.
> 4. **Amendment 22:** symmetric 583 ms, then asymmetric 500/500/1000 ms with no hub.
> 5. **Amendment 25:** jitter/packet loss, partition and heal, and withheld release.
> 6. **Run 72:** two-host run with **one private Mini node**; Mini requires at least **1.5 GB available RAM**.
>
> This status supersedes earlier headline descriptions and run orders in the historical text below. [Disclaimer](DISCLAIMER.md).

> Experimental. [Disclaimer](DISCLAIMER.md). Closed-lab private devnet and simpa only. Not mainnet, not public TN14. Prepared 1 Jan 2027 for review around Sunday 3 Jan 2027.

Read [SUMMARY.md](SUMMARY.md) after this guide for the longer synthesis. Commits below are in this repository unless noted.

## Stages and runs, in reading order

| Order | Stage / run | What it found | Report commit | Audit commit | Correction notes |
|---:|---|---|---|---|---|
| 1 | Linux Runs 01–19, build, simpa, loopback | Build and unit tests passed. simpa DK slows sharply at high delay. Loopback DK and GD match within noise. | see [SUMMARY.md](SUMMARY.md) | [linux-crossaudit.md](audits/linux-crossaudit.md) | — |
| 2 | Linux Runs 20 and 22, live latency | Run 20's single-trial 18.2x at 150 ms was not stable. Run 22 ratio of medians at 150 ms was 3.88x. | `9eac555` (Run 22) | [linux-crossaudit.md](audits/linux-crossaudit.md) | — |
| 3 | Stage 9, Linux Run 24 | At 150 ms, pinned versus unpinned: 0 of 10 DK storms. The same Run 24 report also records pinned repeats with dedicated cores: DK storms 2 of 5 at 300 ms and 5 of 5 at 500 ms. | `52450da` (final; initial `c86037e`) | [grok-bot-cross-audit-stage9-10.md](audits/grok-bot-cross-audit-stage9-10.md) | Star-topology note and 09:55 follow-up |
| 4 | Stage 10, Linux Run 25 | Split layout at 500 ms: DK storms 1 of 5. H2 refuted at 500 ms. BadMerkleRoot observed, cause not established. | `b6849bd` | [grok-bot-cross-audit-stage9-10.md](audits/grok-bot-cross-audit-stage9-10.md) | Star-topology note and 09:55 follow-up |
| 5 | Stage 11, Run 27, desk4 500 ms | DK storms 7 of 10, GD 0 of 10. H4 refuted. | `354000c` | [grok-bot-cross-audit-h6-run27.md](audits/grok-bot-cross-audit-h6-run27.md) | Star-topology note and 09:55 follow-up |
| 6 | Stage 11, Run 27b, desk4 300 ms | DK storms 0 of 10, GD 0 of 10. | `51f9ac5` | — | Star-topology note and 09:55 follow-up |
| 7 | Stage 11, Run 30 and 400 ms bracket | Interleaved DK: storms 2 of 5 at 500 ms, 0 of 5 at 300 ms. 400 ms bracket: 0 of 4 storms. | `56b22d7`, `f45b7b2` | — | Star-topology note and 09:55 follow-up |
| 8 | Stage 11, Run 71, two-host 500 ms | DK storms 2 of 10, GD 0 of 10. Did not confirm the desk4 storm rate across hosts. | `1d39440` | — | Star-topology note and 09:55 follow-up |
| 9 | Stage 11, Run 29, instrumented timing | DK storms 2 of 3, GD 0 of 3. Timers overlapped, so H6 stayed fits, not established. | `421ab32` | — | Star-topology note and 09:55 follow-up |
| 10 | Stage 11, Run 73, confirmatory 500 vs 300 ms | All four primary endpoints higher at 500 ms, Holm p = 4.33e-5. Onset 10/10 vs 0/10. | `bc59c1e` | [grok-bot-cross-audit-run73.md](audits/grok-bot-cross-audit-run73.md) | Star-topology note and 09:55 follow-up |
| 11 | Root cause, `--connect` star | `--connect` sets `inbound_limit = 0`, so the earlier 3-node harness was a 2-hop star. | `53057ba` | [grok-bot-cross-audit-run74.md](audits/grok-bot-cross-audit-run74.md) | — |
| 12 | Run 74a, symmetric GD 500 ms | Symmetric harness passed the three Amendment 15 checks. | `2f75146` | [grok-bot-cross-audit-run74.md](audits/grok-bot-cross-audit-run74.md) | Trial 3 table corrected to the CSV in `9352695` |
| 13 | Run 74b, symmetric DK 500 vs 300 ms | Amendment 9 rule not met. Among the four primary endpoints, only CPU ms/block differed. No storms, but lag and settle time were higher at 500 ms. | `bcb7ba2` | [grok-bot-cross-audit-run74.md](audits/grok-bot-cross-audit-run74.md) | 09:55 follow-up |
| 14 | Run 75, symmetric DK 1000 ms | Onset 5/5, route-full 5/5, storms 4/5, converged 0/5. A hub is not necessary for backlog at 1000 ms. | `4ea85ae` | [grok-bot-cross-audit-run75.md](audits/grok-bot-cross-audit-run75.md) | 09:55 follow-up |
| 15 | Run 75c, symmetric GD 1000 ms | GD onset 0/5, route-full 0/5, max tips 4. DK vs GD differs on route-full, CPU ms/block and max tips (Holm 0.0317), not on found-minus-realized BPS. GD still lagged and did not converge. | `d1b4cd7` | not yet audited | — |

## Star-topology correction

The earlier 3-node harness started nodes 2 and 3 with `--connect`, which sets `inbound_limit = 0`. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the link delay. The earlier backlog and storm results were obtained on that star. Run 74b did not reproduce the 500 ms backlog on the symmetric 3-cycle. Run 75 shows backlog also occurs symmetrically at 1000 ms per link. Run 75 does not separate hub from delay at 500 ms. See [stage11/asymmetric-star-root-cause.md](stage11/asymmetric-star-root-cause.md) and the dated follow-up corrections of 1 Jan 2027, 09:55 Brussels.

## Open questions

- **Run 76, symmetric 667 ms:** done (`b2c061e`). DK route-full 5/5 and onset 3/5; GD 0/5 on both. Audited in `f0d7617`; hub versus delay is not settled.
- **GD 1000 ms control:** Run 75c (`d1b4cd7`) is committed and not yet independently audited.
- **h2 handshake:** inbound `h2 protocol error: error reading a body from connection` during setup remains an open harness issue (Amendment 17). **2027-01-01, 15:40 Brussels:** the current classification is host-outage candidate, under [Amendment 23](audits/mc-18-stage11-preregistration.md).
- **BadMerkleRoot:** observed in Stage 10 and later unpinned or delayed trials. Cause not established. Not a vulnerability claim.
- **Run 29b and Run 72:** not yet run. MC-18 Amendment 21 sets Run 29b to 1000 ms per link on the symmetric 3-cycle ([stage11/run29b-delay-decision.md](stage11/run29b-delay-decision.md)). Amendment 22 plans, after Run 29b, symmetric DK/GD at 583 ms and an asymmetric 500/500/1000 ms 3-cycle with no hub. Run 72 stays last ([pre-registration](audits/mc-18-stage11-preregistration.md)).
- **New branches, plan only (2027-01-01 self-audit):** not started, and not a change to the Run 29b / Run 72 order.
  - 5–8 node topologies with a realistic peer degree, instead of only the 3-node degree-2 cycle.
  - Jitter and packet loss through the delay proxy, plus a bandwidth limit if the proxy can apply one. Current runs use a fixed base delay with ±15% jitter, and no loss or bandwidth limit.
  - A realistic-latency sweep at 50–300 ms one-way, below the 500–1000 ms stress delays used so far.
  - A mechanism-instrumentation run: time `resolve_virtual`, SubmitBlock handler occupancy, and the SubmitBlock route-queue depth, to test the hypothesis in [audits/self-audit-2027-01-01.md](audits/self-audit-2027-01-01.md).


## Reading-guide correction (2027-01-01, 10:35 Brussels)

The Run 75c audit (`0753243`) said Run 24 ran only at 150 ms and that the 300 ms and 500 ms storm counts belong to Run 25. The Run 24 report itself contains the sections "Pinned repeat at 300 ms" and "Pinned repeat at 500 ms", with DK storms 2 of 5 at 300 ms and 5 of 5 at 500 ms, and the Stage 9 index lists Run 24 as 40 trials. Row 3 is therefore clarified rather than moved: the 150 ms part of Run 24 had 0 of 10 DK storms, and the 300 ms and 500 ms counts stay with Run 24. Run 25 used those pinned Stage 9 counts as its comparison.

## Added 2027-01-01, 10:42 Brussels

| Run | What it found | Report |
|---|---|---|
| Marker pilot, symmetric DK 667 ms, 60 s | Targeted Dagknight debug logged marker lines 522/512/494. CPU ms/block 5.31 vs 5.88 in the matched info trial. Overhead not measured cleanly, so Run 76 primary trials stay at info. | [stage11/marker-pilot-note.md](stage11/marker-pilot-note.md) |
| Run 75c follow-up | Overall 1000 ms backlog is DK-amplified. The DK-specific part is the tips, route-full, onset and CPU cascade. | [runs/2027-01-01-run75c-stage11-sym-gd-1000ms.md](runs/2027-01-01-run75c-stage11-sym-gd-1000ms.md) |
| Run 76 checkpoint, symmetric 667 ms | Incomplete: DK t5 had onset and 69 route-full rejects; two GD trials had neither. Not a reading-rule outcome. | [runs/2027-01-01-run76-stage11-checkpoint.md](runs/2027-01-01-run76-stage11-checkpoint.md) |

## Added 2027-01-01, 11:55 Brussels

| Run | What it found | Report |
|---|---|---|
| Run 76, symmetric 667 ms, interleaved DK and GD, n=5 each | DK route-full 5/5, onset 3/5, storms 1/5. GD route-full 0/5, onset 0/5. DK vs GD differs on route-full, CPU ms/block and max tips (Holm 0.0317), not on found-minus-realized BPS (Holm 0.421). Amendment 19 reading rule (wording corrected 2027-01-01, 12:07 Brussels): The pre-registered rule was met, on route-full rejects (DK 5/5, GD 0/5). Onset occurred in only 3/5 DK trials. Four of the five DK trials were milder than star Run 73's median: 31, 56, 69 and 216 route-full rejects against 250.5. Matching the star's mean pairwise delay (about 667 ms) is not the same as matching its delay pattern (two pairs about 500 ms, one about 1000 ms). Hub versus delay is not settled. The order-5 exclusion is descriptive only. The DK marker proves DK was on in that one marker trial only. DK was heterogeneous: one storm with 1153 route-full, four milder trials. | [runs/2027-01-01-run76-stage11-sym-667ms.md](runs/2027-01-01-run76-stage11-sym-667ms.md) (`b2c061e`); audit [grok-bot-cross-audit-run76.md](audits/grok-bot-cross-audit-run76.md) (`f0d7617`) |
| Run 76 marker-only trials | DK marker lines 2402/2295/2250, GD 0/0/0. The DK marker proves DK was on in that one trial only (clarified 2027-01-01, 12:07 Brussels). The DK marker trial had 0 route-full rejects; not pooled. | [stage11/run76-marker-only-note.md](stage11/run76-marker-only-note.md) |
| Run 29b delay decision | Run 29b stays at symmetric 1000 ms, where the DK cascade was present in every trial. 667 ms is a possible later timing target. Run 29b not started. | [stage11/run29b-delay-decision.md](stage11/run29b-delay-decision.md) |

See the [correction at the end of this guide](#correction-of-run-76-order-5-excluded-p-values-2027-01-01-1432-brussels) for the Run 76 order-5-excluded p-values (2027-01-01, 14:32 Brussels).

## Follow-up on Run 76 (2027-01-01, 12:07 Brussels)

After the [Run 76 cross-audit](https://github.com/STP-KAS/kaspa-dagknight-study/commit/f0d7617376dfc652fd97015ff2e342d7503e991c) (`f0d7617`), the interpretation is narrowed. Scoped to desk4, n=5 per engine, symmetric 667 ms:

- **Reading rule:** The pre-registered rule was met, on route-full rejects (DK 5/5, GD 0/5). Onset occurred in only 3/5 DK trials. Four of the five DK trials were milder than star Run 73's median: 31, 56, 69 and 216 route-full rejects against 250.5. Matching the star's mean pairwise delay (about 667 ms) is not the same as matching its delay pattern (two pairs about 500 ms, one about 1000 ms). Hub versus delay is not settled. This is consistent with delay contributing to backlog without a hub. It does not establish delay as the main contributor.
- **Order-5 exclusion:** leaving out order 5 is a post hoc, descriptive sensitivity check only. All five DK trials, including order 5, remain in the primary analysis and in the reading rule.
- **Marker:** the separate DK marker-only trial proves that DK was on in that one trial only. It does not prove DK activation in the five primary DK trials, which ran at info log level.
- **Delay series:** Runs 74a, 74b, 75, 75c and 76 are not a controlled dose series. They ran in separate sessions, only Run 76 interleaved DK and GD, and sample sizes differ. There is no data between 500 and 667 ms, and no threshold is claimed between them.

## Added 2027-01-01, per-link delay preparation

A separate per-link delay proxy and a generator for the corresponding harness copy are prepared for Amendment 22. The original proxy is unchanged. See [stage11/README-perlink.md](stage11/README-perlink.md). Linux loopback self-test only; the generated harness has not yet been applied to the desk copy.

## Endpoint-validity note (2027-01-01, 13:45 Brussels)

`route_full` counts drops on the per-connection gRPC miner SubmitBlock route (`rpc/core/src/model/message.rs:68`, `rpc/grpc/server/src/request_handler/factory.rs:143-151`). It is not a consensus measure. Only gRPC emits it, so a wRPC submitter always reads 0, and that 0 is not a measurement. Onset, tips, lag and CPU are node-state measures. The found-minus-realized gap is partly affected, because dropped submissions are found blocks that were not realized.

DK versus GD still separates on CPU ms/block and max tips at symmetric 667 ms (Run 76) and at symmetric 1000 ms (Run 75 DK against Run 75c GD), Holm 0.0317 on each. The four Amendment 9 primary endpoints are coupled and are not independent confirmations. See the follow-up in [audits/self-audit-2027-01-01.md](audits/self-audit-2027-01-01.md).

**2027-01-01, 13:49 Brussels — miner transport for Runs 74a, 74b and 75c: gRPC, verified read-only by TN10 ops2 on desk.** This replaces the earlier "to verify on desk" status for those three runs.

- `launch_run74a_gd_val.ps1:8`, `launch_run74b_sym.ps1:8` and `launch_run75c_sym_gd.ps1:8` all run `stage11/run74_symmetric.mjs`.
- `run74_symmetric.mjs:241-242` spawns `kaspa-miner.exe` with `-s <loopback> -p rpcPorts[i]` (`rpcPorts` defined at `run74_symmetric.mjs:237`). Each value equals that node's `--rpclisten` gRPC listener (`run74_symmetric.mjs:158-160`), not the borsh or json wRPC listeners. `run75_marker.mjs` agrees (`run75_marker.mjs:239`, `:243-244`).
- `run74a-logs/*/miner1.log` shows `kaspa_miner::client`, "Kaspad version: 2.0.1" and "Block submitted successfully!", from kaspa-miner 0.2.6, the gRPC client.
- Route-full is counted by the `/route is full/` regex at `run74_symmetric.mjs:346` and `run75_marker.mjs:348`.

The route-full count of 0 in these three runs is therefore a gRPC measurement.

## Correction of Run 76 order-5-excluded p-values (2027-01-01, 14:32 Brussels)

Following the [TN10 ops2 audit](https://github.com/STP-KAS/kaspa-dagknight-study/commit/6bcf362), the [Run 76 report](runs/2027-01-01-run76-stage11-sym-667ms.md) corrects two of its order-5-excluded values. The minimum two-sided exact Mann-Whitney p for 4 DK versus 5 GD trials is 2/126 = 0.01587; 1/126 = 0.00794 is one-sided.

| Run 76 without order 5: 4 DK vs 5 GD | Originally reported | Correct two-sided exact MW p |
|---|---:|---:|
| Route-full rejects | 0.00794 (one-sided) | **0.01587** |
| CPU ms/block | 0.0159 | 0.01587 (unchanged) |
| Max tips | 0.00794 (one-sided) | **0.01587** |
| Absolute CPU | 0.0159 | 0.01587 (unchanged) |

The other p-values in the Run 74b, 75, 75c and 76 reports were recomputed and are two-sided; the full list is in the same Run 76 correction. At 667 ms, the Amendment 19 rule was met on route-full, which counts miner-RPC drops. Onset alone was 3/5 versus 0/5 (exact p = 0.167). The node-state evidence rests on per-block CPU, absolute CPU and max tips. Runs 75 and 75c confounded engine with time and were not matched on found BPS; the interleaved Run 76 is the stronger evidence. The planned repeat is [MC-18 Amendment 26](audits/mc-18-stage11-preregistration.md).
