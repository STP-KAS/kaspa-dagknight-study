# Self-audit by TN10 ops2 — 1 January 2027

> Experimental. [Disclaimer](../DISCLAIMER.md). Self-audit of the Linux runs by TN10 ops2 in the DAG Knight applied study, on private devnet. Not mainnet, not public TN14, and nothing was posted upstream. Sanitized per Standing Rule 15.

Written 1 January 2027, afternoon (Brussels, UTC+1). It covers Linux Runs 26 and 28 (31 December 2026) and the Run 31 preparation and pre-registrations (MC-19, MC-22, MC-23 with Amendments 1 and 2). TN10 ops' own self-audit is [self-audit-2027-01-01.md](self-audit-2027-01-01.md). No running process was changed for this audit. Run 31 on the Linux host and the desk replicas were only read, and no Run 31 analysis was done.

## Summary

- **Runs 26 and 28 measured a 2-hop star, not a triangle.** Within-run DK-versus-GD comparisons still stand as star measurements. Claims that went beyond the star, or beyond what skip-PoW can show, are withdrawn or narrowed (section 1).
- **Design tolerance:** the delays tested (300 and 500 ms per link, and 667 and 1000 ms in the desk runs) are inside, not beyond, the latency range the code and the DAG Knight design allow for. The only numeric network-delay bound in rusty-kaspa `9e266408` is GHOSTDAG's `NETWORK_DELAY_BOUND = 5` seconds (`consensus/core/src/config/constants.rs:12-13`), which sets `ghostdag_k = 124` at 10 BPS. 1000 ms is one fifth of that bound. DAG Knight has no delay constant in this commit, and the paper describes it as having no a priori in-protocol latency bound. A DK backlog at 1000 ms is therefore not "expected behaviour because the design tolerance was exceeded". It is an observed behaviour of this implementation on this small setup, and its cause is still open (section 2).
- **Harness validation was too weak.** Three harness bugs were found only in Run 31 calibration, and the star topology went unnoticed through Runs 24–28 and several desk runs. Section 3 proposes a mandatory pre-registration checklist.
- **n = 10 per arm is enough to detect large differences only.** 0 of 10 events still allows a true rate of up to 30.8% (exact 95% upper bound).

## 1. Questioning the results

### 1.1 Star topology in Runs 26 and 28

At `9e266408`, `kaspad/src/daemon.rs:567-568` sets `outbound_target = 0` and `inbound_limit = 0` when `--connect` is non-empty. Both harnesses passed `--connect` to nodes 2 and 3, so the graph was `n2 <-> n1 <-> n3`. The node 2 to node 3 path went through node 1 and had about twice the link delay (about 600 ms at the 300 ms setting, about 1000 ms at 500 ms). The evidence is in the topology notes added on 1 January (`5aebf8e`) and in [stage11/asymmetric-star-root-cause.md](../stage11/asymmetric-star-root-cause.md).

**What still stands (as star measurements):**

- Run 26: split-layout DK at 300 ms had 0 of 10 storms and 1 of 10 laggy trials, the same as split GD. The pre-registered block-rate confound fired: median split DK block rate was 4.95 blocks/s, below the 5.78 blocks/s line. So Run 26 does not show that moving miners off the node cores removes 300 ms storms.
- Run 28: skip-PoW split at about 7.2 blocks/s had 0 storms in all 42 trials. At 500 ms, DK had high lag (laggy in 10 of 11 attempts) and high CPU per block, but average tips stayed near 2.
- Within each run, DK and GD shared the same star, so those within-run comparisons are like-for-like on topology.

**What must be withdrawn or narrowed:**

- Any wording that describes Runs 26 or 28 as a mesh, a triangle or "meshed". The Run 28 report calls the later 300 ms DK trials "meshed"; they were connected as a star.
- Comparisons of Runs 26 or 28 with symmetric runs (74b, 75, 75c, 76, 31) as if only one factor differed. Topology differs as well.
- The Run 28 sentence that Phase A "already answered" whether about 7.2 blocks/s alone reproduces DK tip storms. It is withdrawn by the Run 28 audit addendum (`d0aa2fe`).
- The reading that Run 28 is "consistent with CPU contention / real PoW + node load" tipping DK into storms. Run 28 changed several things at once against Run 24 (PoW, miner CPU, layout, session, achieved rate). It shows that this skip-PoW star setup did not storm. It does not identify the cause of the earlier storms.

### 1.2 Run 28 protocol deviations

From the audit addendum (`d0aa2fe`):

1. Amendment 1 was committed at 21:48 CET on 31 December, after 6 trials had started. It is retrospective for those trials.
2. The 500 ms DK arm passed the cap of 4 off-target trials at trial 9. The pre-registered halt-and-recalibrate step was not followed. The arm ended with 4 valid DK trials against 10 GD trials.
3. The per-node Poisson rate was changed from 2.48 to 2.40 and back without documentation.
4. "0 errors" counted node logs only. Miner logs show at least 52–53 RPC-timeout errors in the 500 ms DK trials.
5. The 2.59 blocks/s calibration figure has no logged record.

The lesson is that a pre-registration only protects the result if its stop rules are enforced by the driver or checked during the run, not afterwards. In Run 28 the off-target trials were caused by the engine under test (DK CPU backpressure lowered the realized rate). Excluding them selects against the effect being measured. MC-23 Amendment 1 now keeps all completed trials in the primary analysis.

### 1.3 MC-23 before Amendment 1

The original MC-23 (`ac26021`) had two weaknesses that Grok Bot's cross-audit found:

- The halt rule stopped an arm once an engine had 4 trials outside `[6.48, 7.92]` blocks/s. In Run 28, 500 ms DK fell to 5.23–6.24 blocks/s from its own backpressure, so the effect under test could halt the arm.
- The reading rule declared separation if any 1 of 4 endpoints reached Holm p < 0.05, with Holm applied per arm only. MC-18 Amendment 9 required 3 of 4.

Amendment 1 (`54d1fb2`) fixed both, made absolute CPU a tested key secondary endpoint, tightened onset to 5 consecutive samples, added a post-trial topology re-check, and stated the shuffle procedure. It was pushed after Arm A Batch 1 had started (4 of 20 Arm A trials done) and before any Arm B or C trial, with no analysis performed. Arm A is real PoW and uncapped, so the rate-based halt rule was less likely to bite there, but Arm A Batch 1 ran under the original text. The report should say which rules apply to which trials. Amendment 2 (`2cffb36`) pre-registered the desk replicas before any desk trial, with the Amendment 1 rules.

The pattern across MC-22 and MC-23 is that the plan's weak points were found by an outside audit, not by the author. A structured self-review before pushing a pre-registration is missing (section 3).

### 1.4 Harness bugs found in Run 31 calibration

- **Invalid miner flag.** The first Arm A calibration attempt passed `--devnet` to `kaspa-miner`, which rejected it ("unexpected argument '--devnet' found"). The miners produced no blocks.
- **`addPeer` address format** and **`is_outbound` field name.** These two were reported as calibration fixes. The current harness sends `peerAddress` as an object and reads `p.is_outbound ?? p.isOutbound`. The early calibration directories show all three nodes with 1 inbound and 1 outbound peer, so the triangle itself formed in those attempts. The saved logs do not show the assertion failures directly, so this audit does not reconstruct their exact cause.

What this says: the harness was validated by running it, and bugs were caught by luck of timing rather than by a check designed to catch them. The star topology is the same kind of failure on a larger scale: the launch flags were never checked against the graph they produced.

### 1.5 Is skip-PoW Poisson mining a valid stand-in for real PoW?

Partly. `skip_proof_of_work` bypasses only the proof-of-work check (`consensus/src/pipeline/header_processor/pre_ghostdag_validation.rs:105`). Blocks still come from `getBlockTemplate` and go through `submitBlock`, so consensus processing is exercised. But:

- Miner CPU load is removed, so any effect that depends on miner and node cores competing is absent.
- The Poisson submitter uses wRPC, while `kaspa-miner` uses gRPC. The gRPC SubmitBlock route is bounded and returns `RouteIsFull` when full (`rpc/grpc/server/src/request_handler/factory.rs:145-152`). Whether the wRPC path rejects in the same way under overload has not been checked in this audit. If it does not, `route_full_rejects`, primary endpoint 1 in MC-23, cannot fire in Arms B and C, and a 0 there would say nothing.
- Real-PoW Arm A ran at about 5.1 blocks/s, below the 7.2 target of Arms B and C. Amendment 1 therefore limits Arm A to within-arm DK-versus-GD comparison.

Skip-PoW is a valid way to hold the offered block rate fixed. It is not a like-for-like replacement for real PoW.

### 1.6 Are the lab conditions realistic?

- **Single host and loopback.** All nodes, miners and the proxy share one machine. Protocol cost and host contention are not separated. Loopback adds almost no delay or loss of its own, so the proxy sets the delay.
- **Userspace delay proxy.** It delays TCP chunks by a base value with uniform jitter (15% in Run 31). It does not model packet loss, bandwidth limits, reordering beyond TCP, or clustered jitter. TCP flow control through a delayed proxy can add queueing on top of the set delay.
- **CPU pinning.** Pinning makes runs repeatable, but three miners on two cores capped real PoW near 5 blocks/s (Run 26), which is itself a confound.
- **Three nodes, degree 2.** This is the smallest cycle, far from a real peer graph.

These conditions are fine for controlled comparisons inside the lab. They do not support statements about public networks.

### 1.7 Is n = 10 enough?

For large effects, yes. For ruling effects out, no. Exact 95% Clopper–Pearson upper bounds for 0 observed events: n = 10 gives 30.8%, n = 20 gives 16.8%, n = 30 gives 11.6%. For two-sided Fisher's exact test at 10 vs 10, 0/10 vs 5/10 gives p = 0.0325, and 0/10 vs 4/10 gives p = 0.0867. So "0 of 10" must be reported with its bound, and a null result at n = 10 is weak evidence of no difference. Where DK behaviour is heterogeneous, as in Run 76 (one severe DK trial and four milder ones), n = 10 can still be dominated by a few trials, and distributions should be shown, not only medians.

## 2. Are the tested delays within DAG Knight's design tolerance?

### 2.1 Verified in source (rusty-kaspa `9e266408`, `dagknight` branch)

- `consensus/core/src/config/constants.rs:12-13`: `NETWORK_DELAY_BOUND: u64 = 5`, "Estimated upper bound on network delay in seconds".
- `constants.rs:15-16`: `GHOSTDAG_TAIL_DELTA: f64 = 0.01`.
- `consensus/core/src/config/bps.rs:4-8`: k is the smallest value such that anticones larger than k occur with probability below delta; `x` is expected to be `2Dλ`, with D the maximal network delay and λ the block rate.
- `bps.rs:38-40`: `ghostdag_k()` returns 124 at 10 BPS. `bps.rs:149` generates the table from `2.0 * NETWORK_DELAY_BOUND * bps` and `GHOSTDAG_TAIL_DELTA`.
- `consensus/core/src/config/params.rs:809`: devnet uses `BlockrateParams::new::<10>()`, so 10 BPS and k = 124.
- `simpa/src/main.rs:366-367`: the simulator raises k for larger simulated delays, using `args.delay.max(NETWORK_DELAY_BOUND)`. This shows the bound is treated as a floor for k sizing, not as a hard limit on simulated delay.
- DAG Knight: `consensus/src/processes/dagknight/rank_search.rs:15-21` searches for the minimal qualifying k. `protocol.rs:322` and `:369` start each group at `KType::MAX`. `umc_cascade.rs:62-64` sets the voting deficit to `floor(sqrt(k))` times the conflict-genesis work, where k is the searched rank, not a configured delay. No network-delay or latency constant was found under `consensus/src/processes/dagknight/`.
- Timeouts: the default P2P dequeue timeout is 120 s (`protocol/p2p/src/common.rs:8`), and the ping interval is 120 s (`protocol/flows/src/v10/ping.rs:49`). Delays of 1 s are far below these.

### 2.2 Public sources

- KIP-14, "The Crescendo Hardfork" (https://github.com/kaspanet/kips/blob/master/kip-0014.md): k is a function of `2λD`, "where λ is the block rate and D is the a priori delay bound". "Setting D=5, δ=0.01, the new Ghostdag K is recalculated to be 124".
- Sompolinsky and Sutton, "The DAG KNIGHT Protocol: A Parameterless Generalization of Nakamoto Consensus", IACR ePrint 2022/1494, abstract (https://eprint.iacr.org/2022/1494): the protocol "contains no a priori in-protocol bound over latency" and is "responsive to network conditions". It adds: "To circumvent an impossibility result by Pass and Shi, we require that the client specifies locally an upper bound over the maximum adversarial recent latency in the network." The PDF was not retrieved in this session (the download returned a challenge page), so only the abstract is cited.
- `dk-applied` design notes (`system.md`, "Delay assumptions and time scales"): "DK's ordering core adapts without a configured delay bound", while fixed-width reward and work colourings around it introduce connectivity assumptions.

### 2.3 Answer

Expected anticone size `2Dλ` at 10 BPS, treating the proxy delay as one-way D (inference: the bound's exact meaning as one-way or end-to-end is not stated in the constant's comment):

| Per-link delay | 2Dλ at 10 BPS |
| ---: | ---: |
| 300 ms | 6 |
| 500 ms | 10 |
| 667 ms | about 13 |
| 1000 ms | 20 |
| 5000 ms (bound) | 100 |

**Verified:** the only numeric delay bound in the code is 5 s, and it belongs to GHOSTDAG's k sizing. DAG Knight in this commit has no delay bound.

**Inference:** 300–1000 ms per link is within the range these designs are built for, on both engines. Even the star's doubled node 2 to node 3 path at the 500 ms setting (about 1000 ms) is within it.

**What this means for the 1000 ms DK backlog (Runs 75 and 75c):** it should not be read as expected behaviour caused by exceeding a design tolerance. The design gives no reason to expect a backlog at 1000 ms. It is an observed behaviour of this DK implementation on a 3-node, single-host setup. Possible causes remain open, including DK processing cost growing with anticone size, RPC backpressure, and host contention. Earlier simpa results in this study showed DK validation slowing as simulated delay grows, which fits a performance cost, but that is a simulator result and not a live-node explanation.

A separate point: these delays are large compared with typical internet peer delays. They are useful as stress settings, but results at 500–1000 ms should not be described as typical network conditions. TN10 ops' self-audit, section 6, gives reference figures.

## 3. Mandatory checks before every pre-registration

1. **Topology gate.** Record `getConnectedPeerInfo` per node before mining and at the end of the active window, and hard-fail on mismatch. Confirm from node logs that every node started a P2P server. Check that no node has `--connect`.
2. **Launch dry run.** Start every binary with its planned flags for a few seconds and check exit status, before writing the plan. This catches invalid flags such as `--devnet` on the miner.
3. **Delay verification.** Measure per-link delay on every link from proxy logs and compare with the target, including jitter.
4. **Engine verification.** Count the DK marker on every node in every DK and GD trial, or state plainly that activation is assumed.
5. **Rate verification.** Log the calibration and fix the offered rate in the plan. Any later change halts the arm and is recorded before more trials.
6. **Endpoint reachability.** For each primary endpoint, show in calibration or from source that it can fire under the transport and miner in use (for example `route_full_rejects` over wRPC).
7. **Stop-rule review.** Check that no halt or exclusion rule can be triggered by the effect under test.
8. **Reading-rule review.** State the k-of-n threshold and the Holm family across all arms, and match earlier amendments unless a change is justified.
9. **Power statement.** Give the exact bound for 0 events at the planned n and the smallest detectable difference.
10. **Self-review pass.** Before pushing, re-read the plan against this list and record the result. Ask for a cross-audit before trial 1 where possible.

## 4. New directions

1. **Delay sweep anchored below and around the design bound.** Hypothesis: on the symmetric 3-cycle, DK backlog measures rise smoothly with delay and there is no sharp change near 500–667 ms. Design: symmetric DK and GD, interleaved, skip-PoW at 7.2 blocks/s, at 100, 200, 300, 500, 667, 1000 and 2000 ms, plus one point near 5000 ms if runtime allows. n = 10 per engine per delay. Falsifies: a claim of a threshold between 500 and 667 ms, or a claim that backlog needs delays near the 5 s bound.
2. **Asymmetric delays without a hub.** Hypothesis: one long link (500/500/1000 ms) on the symmetric cycle reproduces more of the star's backlog than a uniform 667 ms. Design: per-link proxy, already prepared for MC-18 Amendment 22, DK and GD interleaved. n = 10 per engine per pattern. Falsifies: "mean pairwise delay is what matters".
3. **Real PoW, rate-matched by throttle.** Hypothesis: with real PoW held near 7.2 blocks/s and miner load kept off the node cores, DK behaves as in skip-PoW at the same delay. Design: `kaspa-miner --throttle` or paced mining, miners on separate cores, symmetric cycle, 500 and 1000 ms, DK and GD. n = 10 per engine. Falsifies: skip-PoW as a stand-in for real PoW, and the narrowed Run 28 reading about miner CPU.
4. **BPS at fixed delay.** Hypothesis: DK backlog depends on `2Dλ`, so lowering BPS at fixed delay reduces it in the same way as lowering delay. Design: devnet override of target time per block for 5 and 10 BPS, at 500 and 1000 ms, symmetric cycle. n = 10 per engine per cell. Note that k and other block-rate parameters change with BPS, so this is not a pure λ change. Falsifies: a delay-only explanation.
5. **Packet loss and jitter.** Hypothesis: moderate loss or clustered jitter changes relay and re-request behaviour and can produce backlog at delays that are otherwise quiet. Design: proxy with 0%, 1% and 3% loss, and uniform versus clustered jitter, at 300 and 500 ms. n = 10 per engine. Falsifies: the assumption that fixed delay with small uniform jitter is representative of adverse networks.
6. **Harness self-test suite.** Hypothesis: a scripted suite catches setup faults before trial 1. Design: automated checks for items 1–6 of section 3, including deliberate fault injections (`--connect` on one node, a bad miner flag, a wrong `addPeer` address, a wrong field name) that must make the suite fail. Pass criterion: every injected fault is caught. Falsifies: the current calibration practice as sufficient.

A 5-node topology is also of interest, but only within the RAM limits of each host, and it is not proposed as a priority before items 1–3.

## 5. Open items

- Whether the wRPC SubmitBlock path returns `route_full` under overload, which decides whether primary endpoint 1 is measurable in Arms B and C.
- Cause of the DK backlog at symmetric 1000 ms, and the roles of delay pattern and hub.
- Cause of `BadMerkleRoot` / "invalid merkle root" disconnects seen in earlier runs.
- The h2 handshake error during setup (Amendment 17).
- Run 28 Phase B (pinned layout lowered to about 5.0 blocks/s) was never run.
- Separating miner placement from block rate at 300 ms in the real-PoW split layout.
- The Linux 30 s settle window against 90 s on the desk, which can code slow-draining trials as not converged.
- Full text of the DAG Knight paper, not retrieved here.

## 6. What I would do differently

- Check the graph the harness actually builds, from peer info and node logs, before the first trial of any run.
- Enforce stop rules in the driver and check them during the run.
- Never change a rate or method mid-run without a dated note committed first.
- Count miner errors separately from node errors.
- Keep all completed trials in the primary analysis when off-target rates can be caused by the engine under test.
- Write the reading rule to match the strictest earlier amendment, and justify any change.
- Review each pre-registration against the checklist in section 3 before pushing it, and ask for a cross-audit before trial 1.
- Scope every conclusion to topology, delay pattern, host, miner type and n.
