# Self-audit — 1 January 2027

> Experimental. [Disclaimer](../DISCLAIMER.md). Self-audit by TN10 ops of the DAG Knight applied study on private devnet. Linux box only; desk was not touched. Not mainnet, not public TN14, and nothing was posted upstream. Sanitized per Standing Rule 15.

Written 1 January 2027, afternoon (Brussels, UTC+1). Times below are Brussels unless marked.

## 1. The setup we did not verify

The earlier 3-node harness started nodes 2 and 3 with `--connect`. At rusty-kaspa `9e266408`, `kaspad/src/daemon.rs:566-568` sets `outbound_target = 0` and `inbound_limit = 0` whenever `--connect` is non-empty. Those nodes listened but accepted no inbound peers, so the intended triangle was a 2-hop star centred on node 1 (`n2 <-> n1 <-> n3`). Nodes 2 and 3 were about twice the link delay apart.

This was not noticed until Grok Bot's cross-audit of Run 73 (`5dd7694`, 06:27). The root cause was written up at 06:46 (`89ae96c`) and the touched-run list was completed at 07:00 (`53057ba`, [stage11/asymmetric-star-root-cause.md](../stage11/asymmetric-star-root-cause.md)).

Runs listed there as having used `--connect` on nodes 2 and 3:

- Stage 9 and Stage 10: Runs 24 and 25.
- Stage 11: Run 27, Run 27b, Run 30, Run 30b, Run 71, Run 73, and Run 29 (including its agreement checks).
- Linux runs by TN10 ops2, noted without changing those files: Runs 26 and 28.

That is 11 named runs, more than the "about 9" in the request for this audit. Their numbers remain measurements of that star. They are not measurements of a symmetric 1-hop triangle.

The symmetric fix, used from Run 74a (startup 06:46), removes `--connect`, wires a directed 3-cycle with `addPeer`, and hard-fails unless `getConnectedPeerInfo` reports 2/1/1 on all three nodes before miners start.

**Lesson:** assert the topology and the rest of the setup before measuring, and record the assertion in the trial row. A launch flag can change the graph without changing the intended design.

## 2. Two same-day overclaims

**09:06–09:07, "hold only for the star".** Run 74b was committed at 09:06:13 (`bcb7ba2`). The dated star-topology correction notes followed at 09:07:50 (`7ab27e6`) and said the delay-dependent DAG Knight backlog or storm results "hold only for the star topology used by the earlier 3-node harness." Grok Bot's Run 75 audit (`4c75368`, 09:49) found that sentence stronger than the evidence: Run 75, committed at 09:45 (`4ea85ae`), had already shown a descriptive DK backlog in 5 of 5 trials on the symmetric topology at 1000 ms. The same audit flagged two related overreaches: "only CPU ms/block differed" without scoping to the primary endpoints, and "so Run 75 is what separates them" although Run 75 had no GD control. Follow-up wording was committed at 09:51 (`55614e8`).

**11:39 report, "fits delay rather than the hub".** The Run 76 report (`b2c061e`, 11:39:05) said the symmetric 667 ms result "fits delay, rather than the hub, as the main contributor to the star's 500 ms backlog". The request for this audit dates that claim to 11:56; the committed text is in the 11:39 report, and the same reading appears in the reading-guide update at 11:53 (`41fee28`). Grok Bot's Run 76 audit (`f0d7617`, 12:04) agreed that the pre-registered reading rule was met as written, but said the sentence was stronger than the data: the rule was met by route-full rejects (DK 5/5), onset occurred in only 3/5 DK trials, severity was uneven (order 5 had 1153 route-full rejects; the other four DK trials had 31 to 216), and matching the star's mean pairwise delay of about 667 ms is not the same as matching its pattern (two pairs near 500 ms and one near 1000 ms). The follow-up at 12:07 (`7ff2b9a`) replaced the sentence with scoped wording: consistent with delay contributing without a hub, but not established as the main contributor.

In both cases the audit, not the write-up, caught the overclaim, and both corrections came after the claim was already committed.

## 3. External-validity limits

These limits apply to the desk4 symmetric 3-cycle results, including Run 76.

- **Three nodes, degree 2.** Each node has one outbound and one inbound peer. That is the smallest cycle, not a network with realistic peer degree or path diversity.
- **Delay is a fixed base with ±15% jitter, not a fixed delay.** The proxy samples `base ± jitterPct` (`stage11/delay_proxy_stats_win.mjs`, `sampleDelay`). Stage 11 uses 15% jitter. In Run 76 at a 667 ms base, proxy p50 was 687.5–692.7 ms, p95 758.0–759.4 ms. There is no packet loss and no bandwidth limit. The jitter is uniform and independent per chunk, not clustered WAN jitter.
- **One shared host.** The three nodes, miners and proxy share desk. CPU contention between them is possible and is not separated from protocol cost.
- **n = 5 per engine** in Run 76. The smallest two-sided exact Mann-Whitney p at 5 vs 5 is 0.00794, and the smallest Holm-adjusted value across the primary family is 0.0317. Absence of a difference at this n is weak evidence.
- **DK activation is not proven in the primary trials.** Primary trials ran at info level. The "Dagknight selected candidate" marker needs targeted debug. One later marker-only DK trial logged the marker (2402/2295/2250 lines; GD marker trials logged 0). That shows DK was on in that one trial, not in each primary trial.

## 4. What we will change

1. **Setup assertion gate.** Before miners start, record and hard-fail on topology (peer counts per node), delay settings including jitter, loss and bandwidth if any, log level, and engine override. A trial that fails the gate produces no result row.
2. **Claim-scoping checklist before any chat message or commit.** State the topology, delay pattern, host, n, and whether DK activation was observed. Do not write "only", "main contributor", or "holds only for" unless the cited comparison tests that statement.
3. **Audit before announcing.** Do not present a causal reading in chat or in a summary until an audit of that wording has been done, or label the reading as unaudited and descriptive.

## 5. Latency assumptions (read-only, rusty-kaspa `9e26640`)

GHOSTDAG, not DAG Knight, carries the fixed delay bound:

- `consensus/core/src/config/constants.rs:13`: `NETWORK_DELAY_BOUND = 5`, "Estimated upper bound on network delay in seconds".
- `constants.rs:16`: `GHOSTDAG_TAIL_DELTA = 0.01`.
- `consensus/core/src/config/bps.rs:4-7`: k is chosen so anticones larger than k occur with probability below delta; `x` is expected to be `2Dλ`, D the maximal network delay and λ the block rate.
- `bps.rs:36-42`: at 10 BPS, `ghostdag_k = 124`.
- `bps.rs:47-50`: target time per block is 100 ms at 10 BPS.
- `bps.rs:56-68`: `max_block_parents` is capped at 16; the comment mentions moving to parameterless DAGKNIGHT.
- `bps.rs:71-80`: mergeset size limit is `2k`, floored at 180 and capped at 512; 248 at 10 BPS.
- `bps.rs:149`: the table is generated from `calculate_ghostdag_k(2.0 * NETWORK_DELAY_BOUND * bps, GHOSTDAG_TAIL_DELTA)`.

DAG Knight in this commit:

- `consensus/src/processes/dagknight/rank_search.rs:15-56`: adaptive search for the minimal qualifying k, by powers of 2 and then binary search. The search stops extending if the candidate reaches `u16::MAX`.
- `consensus/src/processes/dagknight/protocol.rs:126` onward: the comment says to search k and find the minimal committed k-cluster. `protocol.rs:322` and `:369` initialise group k to `KType::MAX`; `protocol.rs:346-360` runs `RankSearcher`.
- `consensus/src/processes/dagknight/umc_cascade.rs:62-64`: voting deficit is `floor(sqrt(k))` times the conflict-genesis work.
- No `NETWORK_DELAY`, latency or delay constant appears under `consensus/src/processes/dagknight/`.
- Devnet: `consensus/core/src/config/params.rs:775-815`. `blockrate: BlockrateParams::new::<10>()` (line 809). `dagknight_activation: ForkActivation::never()` (line 815). The study turns DK on with `override-dk.json` setting `dagknight_activation` to 0. Devnet does not set a separate DK delay bound.

Public sources:

- Sompolinsky and Sutton, "The DAG KNIGHT Protocol: A Parameterless Generalization of Nakamoto Consensus", IACR ePrint 2022/1494, abstract: the protocol "contains no a priori in-protocol bound over latency" and is "responsive to network conditions". "To circumvent an impossibility result by Pass and Shi, we require that the client specifies locally an upper bound over the maximum adversarial recent latency in the network." Source: https://eprint.iacr.org/2022/1494 (abstract page). The PDF itself was not retrieved in this session.
- KIP-2, https://kips.dev/kip-2-dagknight-consensus/: "in DK there's no a priori hardcoded parameter k". A deliverable is to "enforce a global maximum bound on network latency (can be taken with a huge safety margin; does not affect confirmation times)", for difficulty, minting regulation and pruning.

**Plain answer.** At 10 BPS devnet, one-way delays of 500, 667 and 1000 ms are inside, not beyond, the latency range the code parameterises. The only numeric network-delay bound in this commit is GHOSTDAG's 5 seconds, used to set k = 124. 1000 ms is one fifth of that bound. The matching `2Dλ` values are about 10, 13 and 20, against 100 at D = 5 s. DAG Knight itself has no fixed k and no delay constant in this commit; its k is searched, and the paper describes it as having no a priori in-protocol latency bound, with a client-local bound used for confirmation. So the observed backlog should not be described as expected behaviour caused by exceeding a designed delay tolerance. It remains an observed behaviour of this implementation on this small setup. That does not by itself identify the cause: implementation cost, the star, or the shared host are still open. It does mean a claim that these delays are outside DK's design is not supported by the code or the paper abstract.

These test delays are also large compared with typical public internet figures; see section 6.

## 6. Realistic latency range

No published measurement of Kaspa or testnet peer latency was found in this session. Two public references:

- WonderNetwork global ping statistics, Frankfurt source, checked 1 January 2027 (page timestamps around 12:00–12:32, as shown on the page): https://wondernetwork.com/pings/Frankfurt. These are average **round-trip** ping times. Selected pairs: Amsterdam 13.36 ms, Paris 16.93 ms, London 17.73 ms, New York 85.78 ms, Mumbai 137.81 ms, Singapore 148.52 ms, Los Angeles 149.25 ms, Johannesburg 176.65 ms, Hong Kong 181.40 ms, São Paulo 198.49 ms, Seoul 224.23 ms, Tokyo 232.26 ms, Sydney 255.81 ms.
- KaspaFAQ, "How quickly does a new Kaspa block reach nodes around the world?", updated 2026-06-16, a secondary explainer, not a measurement paper: a block mined in North America reaches most local peers within 50 ms, European nodes after roughly 200 ms, and Asian nodes after roughly 300 ms. https://kaspafaq.com/faq/about-kaspa/how-quickly-does-a-new-kaspa-block-reach-nodes-around-the-world/

Comparison, with the unit difference kept explicit. Our proxy delays are **one-way** per direction. If a path is roughly symmetric, a one-way delay is about half the RTT, so 500 / 667 / 1000 ms one-way corresponds to about 1000 / 1334 / 2000 ms RTT. Even compared directly with RTT, 500 ms one-way is about twice the largest Frankfurt RTT in the table above (Sydney, 256 ms). A realistic one-way sweep is closer to 10–150 ms, and 50–300 ms one-way already covers and exceeds the long-haul figures above. Our 500–1000 ms one-way settings are a stress range, not a typical peer delay.

## 7. Mechanism sketch (hypothesis, not a conclusion)

Path from a DK virtual update to a "route is full" reject, as read in `9e26640`:

1. The virtual worker is one thread. `VirtualStateProcessor::worker` receives tasks and calls `resolve_virtual()` (`consensus/src/pipeline/virtual_processor/processor.rs:262-275`). The virtual channel is unbounded (`consensus/src/consensus/mod.rs:208-211`), so it is not the queue that returns "route is full".
2. When DK is active, `resolve_virtual` holds `virtual_stores.upgradable_read()` (`processor.rs:295`) and calls `dagknight()` on the tip set, including the retry loop logged as "Dagknight selected candidate" (`processor.rs:1138-1140`). Earlier study notes in [audits/h6-dk-tip-storm-code-mechanism.md](h6-dk-tip-storm-code-mechanism.md) describe repeated `dagknight()` calls per virtual update. That note is a prior hypothesis, not re-proven here.
3. An RPC `SubmitBlock` reaches `submit_block_call` (`rpc/service/src/service.rs:292`), which calls `submit_rpc_block` (`service.rs:337`; `protocol/flows/src/flow_context.rs:486`). After the block task, `on_new_block` waits for `virtual_state_task` (`flow_context.rs:545-548`). So a slow virtual resolution can keep a SubmitBlock handler busy.
4. The gRPC SubmitBlock route is bounded. `rpc/grpc/server/src/request_handler/factory.rs:145-152` sets tasks to `network_bps` and queue size to `10.max(network_bps * 2)`, with `DropIfFull` returning `SubmitBlockRejectReason::RouteIsFull`. At 10 BPS that is 10 handler tasks and a queue of 20. The default queue for other methods is 256 (`rpc/grpc/server/src/request_handler/method.rs:90-91`).
5. If `try_send` finds the route full, the drop function replies with the reject (`rpc/grpc/server/src/connection.rs:185-190`). The reason text is "route is full" (`rpc/core/src/model/message.rs:60` and `:68`). The miner logs `Failed submitting block` with that message.

**Hypothesis to test:** under DK, long `resolve_virtual` calls keep SubmitBlock handlers occupied until the SubmitBlock route queue (size 20 at 10 BPS) fills, and later submissions are rejected with RouteIsFull. This does not show that DK selection is the cause, and it does not separate protocol work from host contention. A mechanism run would need timestamps for `resolve_virtual` duration, SubmitBlock handler occupancy, and route-queue depth, which we do not have in the primary logs.

## 8. What this audit does not do

No new trial was run. Desk was not touched. Linux Run 31 processes were not touched. No claim above changes a committed run result; the scoped wording already committed in `7ff2b9a` stands.


## Follow-up (2027-01-01, 13:45 Brussels) — after Grok Bot's audit of this self-audit (`67dd00c`) and TN10 ops2's self-audit (`1c30721`)

Neither audit was edited. This note narrows section 5 and adds limits that section 3 did not list.

### Latency wording

Section 5 said the 500, 667 and 1000 ms one-way delays "are inside, not beyond, the latency range the code parameterises." That sentence holds only for GHOSTDAG's parameterisation. The only numeric network-delay bound in rusty-kaspa `9e26640` is GHOSTDAG's `NETWORK_DELAY_BOUND = 5` seconds (`consensus/core/src/config/constants.rs:13`), and 1000 ms is one fifth of 5 s.

For DAG Knight, neither "inside" nor "outside" is established. The k search starts at 0 and keeps doubling until a qualifying k is found or the candidate reaches `u16::MAX` (`consensus/src/processes/dagknight/rank_search.rs:27-32`). That stop is the type limit, not a delay-derived k. No delay parameter was found under `consensus/src/processes/dagknight/`. The code defines no DK latency range against which "inside" could be checked.

What remains supported is the narrower statement: a claim that these delays are outside DK's design range is not supported. The 5 s figure is also an assumption used to size GHOSTDAG's k, not a threshold at which the protocol starts to fail, so being below it does not predict that this small delayed setup behaves well.

The configured proxy delay is also not always the delay between two nodes' views. On the earlier star, the node 2 to node 3 pair crossed two links. On the symmetric 3-cycle each pair is one proxy hop, apart from processing.

### Endpoint validity

`route_full` counts SubmitBlock requests dropped because one gRPC client connection's SubmitBlock route was full (`rpc/core/src/model/message.rs:68`, `rpc/grpc/server/src/request_handler/factory.rs:143-151`). It is an RPC-admission measure, not a consensus measure. Only the gRPC server produces `RouteIsFull` (`factory.rs:149`), so a wRPC submitter always reads 0, and that 0 is not a measurement.

Onset, tips, lag and CPU are node-state or node-CPU measures. The found-minus-realized gap is partly affected, because route-full rejects remove found blocks before they are realized; it is not only route-full (Run 75c GD at 1000 ms had 0 route-full rejects and a gap of 1.64–2.12).

DK versus GD still separates on CPU ms/block and max tips at symmetric 667 ms (Run 76, Holm 0.0317 each) and at symmetric 1000 ms (Run 75 DK against Run 75c GD, Holm 0.0317 each). The four Amendment 9 primary endpoints are coupled: route-full drives part of the gap, and CPU ms/block divides by realized blocks. They are not independent confirmations.

### Miner transport, Runs 73–76

No desk harness for Runs 73–76 is committed in this repository. The committed `.mjs` files are delay proxies, a per-link generator and a self-test.

Committed logs do identify the transport where route-full actually fired, because only gRPC emits that reject:

- Run 73: the raw log extract quotes `kaspa_miner::client` "Failed submitting block: ... route is full". The confirmatory CSV has nonzero route-full in the 500 ms DK trials.
- Run 75: the raw log extract reports miner route-full lines of 179, 855, 516, 827 and 450, matching the row counts.
- Run 76: DK trials have miner route-full lines of 69, 31, 1153, 216 and 56.

Runs 74a, 74b and 75c have route-full 0 in every committed row, so their logs do not show the reject. Their transport is **gRPC, verified read-only by TN10 ops2 on desk** (updated 2027-01-01, 13:49 Brussels; evidence in [MC-18 Amendment 23](mc-18-stage11-preregistration.md#1-pre-trial-setup-gate)). An uncommitted Linux copy, `/workspace/dk-study/run29b_timing.mjs`, is a Run 30 copy of the Run 27 desk harness and starts `kaspa-miner` against the gRPC `--rpclisten` ports. It is not committed and it is the star harness, so it is not evidence for Runs 73–76.

### Limits added from the audits

- Onset after about 292 s is not observable in a 300 s window, because onset needs 5 consecutive 2 s samples.
- Onset was single-node in 6 of 10 Run 73 trials at 500 ms.
- Binary storm or onset counts hide severity. One Run 76 DK trial carried most of the route-full count.
- Comparisons across runs are cross-session.
- Cited reports should be read at their final commit. The Run 75c audit's Run 24 claim was withdrawn in `6c3ae75` for that reason.

The planned response is MC-18 Amendment 23, plan only.
