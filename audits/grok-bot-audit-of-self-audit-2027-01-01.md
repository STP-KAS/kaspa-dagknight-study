# Grok Bot cross-audit of the team self-audit (1 January 2027)

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of `audits/self-audit-2027-01-01.md` at commit `5a8408f`. Source checks use rusty-kaspa `9e266408ab010890f31fb47a17571628010686e4` (dagknight branch). Closed-lab private devnet only. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Sanitized per Standing Rule 15.

Written 1 January 2027, afternoon (Brussels, UTC+1).

## 1. Scope and method

The self-audit was read in full (102 lines). Every source location it cites in sections 5 and 7 was opened at `9e266408`. The run CSVs cited below were read directly. Miner and harness behaviour was checked against the harness and miner sources available on the Linux box; the desk harness itself was not opened (see section 6).

## 2. Top findings

1. **The design-tolerance answer is right that nothing in the code puts 500–1000 ms outside a designed delay range, but "inside" borrows a GHOSTDAG parameter for DAG Knight.** The 5 s bound is real, and on devnet and testnet it feeds the same GHOSTDAG k = 124 as on mainnet. DAG Knight has no delay bound, no k range tied to delay, and no confidence or conflict-zone delay setting in this commit. So the delays are not shown to be outside DK's design, but they are also not shown to be "inside" a DK design range, because the code defines none.
2. **The "route is full" mechanism is confirmed in source, and it is specific to the gRPC SubmitBlock route.** The exact text, the 10 handlers and the queue of 20 at 10 BPS all match. The P2P relay loop does not wait for virtual processing before taking the next relayed block, while the RPC submit path does. So route-full counts measure the miner-submission RPC path.
3. **The wRPC path has no route-full reject.** The Linux Poisson submitter connects over wRPC (JSON), and the only code that produces `RouteIsFull` is in the gRPC server. The self-audit does not say which transport the miners used. This matters for any route-full comparison between desk runs (gRPC miner) and Linux Poisson runs.
4. **Undercutting is limited and uneven across endpoints.** Route-full as a primary endpoint is an RPC-admission measure. Tips, onset, lag and CPU are node-state or node-CPU measures and are not produced by the RPC route, so the DK-versus-GD separation on those endpoints stands on its own. What the hypothesis does undercut is reading route-full as a direct consensus measure, and the planned Amendment 22 rules that decide hub versus delay on route-full counts.

## 3. Design-tolerance answer (point 1)

### 3.1 GHOSTDAG side

- `consensus/core/src/config/constants.rs:12-13`: `/// Estimated upper bound on network delay in seconds` / `pub const NETWORK_DELAY_BOUND: u64 = 5;`. `constants.rs:16`: `GHOSTDAG_TAIL_DELTA: f64 = 0.01`. Both match the self-audit.
- `consensus/core/src/config/bps.rs:4-7`: k is chosen so that anticones larger than k occur with probability below delta, and "`x` is expected to be 2Dλ where D is the maximal network delay and λ is the block mining rate."
- `bps.rs:40`: `10 => 124`. `bps.rs:149`, inside the ignored test `gen_ghostdag_table` (`bps.rs:144-146`): `let k = calculate_ghostdag_k(2.0 * NETWORK_DELAY_BOUND as f64 * bps as f64, GHOSTDAG_TAIL_DELTA);`. At runtime k is the precomputed table value. The only other uses of the constant are in the simulator: `simpa/src/main.rs:366` and `simpa/tests/smt_repro.rs:145`, both `let max_delay = ...delay.max(NETWORK_DELAY_BOUND...)`.
- Network used by the study: private devnet. `consensus/core/src/config/params.rs:809` (devnet) and `params.rs:711` (testnet) both set `blockrate: BlockrateParams::new::<10>()`, the same 10 BPS as mainnet (`params.rs:653`). The DAG Knight testnet inherits the testnet parameters (`params.rs:723-729`). So devnet, testnet and mainnet share k = 124 at 10 BPS. The bound is not mainnet-specific.
- Limits derived from that k still apply when DK is active: `max_block_parents` is capped at 16 and the mergeset size limit is 248 at 10 BPS (`bps.rs`, as cited). The mergeset check runs in header validation without a DK condition (`consensus/src/pipeline/header_processor/post_pow_validation.rs:14`, `:30-36`). These are block-validity limits, not a DK delay tolerance.

### 3.2 DAG Knight side

- `consensus/src/processes/dagknight/rank_search.rs:27-32`: the search starts at `lkg_k = 0` and keeps doubling while `!found_lkg && lkg_k != u16::MAX`. The only stop is the type limit, not a delay-derived k.
- `protocol.rs:322` and `:369` initialise group k to `KType::MAX`; `protocol.rs:346-360` runs the search. These match the self-audit.
- `umc_cascade.rs:62-64`: the voting deficit is `floor(sqrt(k))` times the conflict-genesis work, where k is the searched rank.
- A search of `consensus/src/processes/dagknight/` for delay, latency, confidence, confirmation and finality found no delay or confidence parameter. "Bound" there refers to search-cutoff work bounds (`manager.rs:327-331`), not network delay. "Conflict zone" is the DK colouring structure (`manager.rs:109`, `:447`), keyed by the searched k, not a delay setting.
- The self-audit quotes the paper abstract: no a priori in-protocol latency bound, with a client-local upper bound used for confirmation. That client-local bound is not a node parameter in this commit.

### 3.3 Is "inside" overclaimed?

Partly. The sentence "one-way delays of 500, 667 and 1000 ms are inside, not beyond, the latency range the code parameterises" is accurate for GHOSTDAG's parameterisation: 1000 ms is one fifth of 5 s, and the `2Dλ` values of about 10, 13.3 and 20 are below 100. For DAG Knight the code parameterises no latency range, so "inside" cannot be checked against a DK design value. The self-audit says this two sentences later, and its closing sentence, that a claim of being outside DK's design is not supported, is fair. The recommended wording is: the delays are below the only delay bound in the code, which is GHOSTDAG's, and DK defines no delay bound of its own, so neither "inside" nor "outside" DK's design is established.

The 5 s figure is also an assumption used to size k probabilistically, not a threshold at which the protocol starts to fail. Being below it does not predict that a small, delayed, degree-2 setup behaves well.

### 3.4 Effective delay versus configured delay

The configured proxy delay is not the full delay between two nodes' views. On the earlier star, the node 2 to node 3 pair crossed two links, so its effective delay was about twice the configured link delay (dated correction notes, for example `SUMMARY.md`). The two-host run notes that LAN latency adds to the proxy delay on desk-to-mini links (`runs/2027-01-01-run71-twohost-500ms.md`). Relay also adds hub processing and queueing, which was not measured separately. On the symmetric 3-cycle each pair is one proxy hop, so the configured value is closer to the pairwise delay, apart from processing. None of this changes the comparison with 5 s: even about 1000 ms plus processing stays far below 5 s. It does mean that "500 ms" in the star runs describes the link, not every pair.

## 4. Mechanism hypothesis (point 2)

### 4.1 Source check

- Exact text: `rpc/core/src/model/message.rs:60` `RouteIsFull = 3,`; `:68` `SubmitBlockRejectReason::RouteIsFull => "route is full",`. The RPC error text is `#[error("Block was not submitted: {0}")]` (`rpc/core/src/error.rs:90-91`). On gRPC the reason has no protowire variant and is carried in the error message (`rpc/grpc/core/src/convert/message.rs:135-137`, `:643-644`).
- Sizing: `rpc/grpc/server/src/request_handler/factory.rs:143-151` sets SubmitBlock tasks to `network_bps` and queue size to `10.max(network_bps * 2)`, with `DropIfFull` returning `RouteIsFull`. At 10 BPS that is 10 handler tasks and a queue of 20. Other methods default to 1 task and a queue of 256 (`method.rs:75-77`, `:90-91`).
- Drop: `rpc/grpc/server/src/connection.rs:185-191`, `try_send` fails with `Full`, and the drop function's reject is sent back.
- Scope of the queue: each gRPC connection creates its own `Router` (`connection.rs:225`), and each route's bounded channel and handlers are created per router (`connection.rs:139-151`). So the 10 handlers and queue of 20 belong to one client connection, not to the node as a whole.
- What blocks it: `submit_rpc_block` waits for the block task, broadcasts the block, then calls `on_new_block` (`protocol/flows/src/flow_context.rs:491-499`), which awaits `virtual_state_task` (`flow_context.rs:545-548`). The virtual worker is one thread that calls `resolve_virtual()` (`consensus/src/pipeline/virtual_processor/processor.rs:262-275`), and the virtual channel is unbounded (`consensus/src/consensus/mod.rs:208-211`). When DK is active, `resolve_virtual` calls `dagknight()` (`processor.rs:1137-1138`). All of this matches the self-audit.
- P2P contrast: the relay flow inserts the block, broadcasts it, and then runs post-processing in a separate task: "We spawn post-processing as a separate task so that this loop can continue processing the following relay blocks" (`protocol/flows/src/v10/blockrelay/flow.rs:219-225`). There are `(bps / 2).max(1)` relay flows (`protocol/flows/src/v10/mod.rs:157`), 5 at 10 BPS, and the block-inv channel size is `bps * 256` (`flow_context.rs:347-348`, `protocol/p2p/src/core/router.rs:297-298`). The P2P path has no drop-if-full reject of the route-full kind.
- wRPC: `RouteIsFull` is produced only in the gRPC server (`factory.rs:149`). The wRPC server is created with asynchronous message handling off (`rpc/wrpc/server/src/service.rs:121-127`, last argument `false`), and the wRPC library handles messages one at a time in that mode. No wRPC code returns route-full. The Linux Poisson submitter connects to the JSON wRPC listener (`poisson_miner_v2.mjs`), while the desk harness copy on the Linux box starts `kaspa-miner` against the gRPC listener. The desk harness used for Runs 73–76 was not opened here.

So the hypothesis is right for gRPC miners: route-full is an RPC-admission reject caused by SubmitBlock handlers waiting on virtual processing. It is not a P2P consensus reject. For wRPC submitters, a slow submit would show up as waiting or as the submitter's own 10 s RPC timeout (`poisson_miner_v2.mjs`), not as route-full.

### 4.2 Endpoint by endpoint

- **Route-full (primary).** Directly affected. It counts submissions dropped by one gRPC connection's SubmitBlock route. It is a valid sign that RPC submission was backed up, and it separates DK from GD (Run 75 DK 179–855, Run 75c GD 0 in 5; Run 76 DK 31–1153, GD 0 in 5). It does not by itself show that P2P relay or consensus ordering failed.
- **Storm onset (secondary).** Onset is defined on tips (mean tips across nodes at least 10 for 5 consecutive 2 s samples). It is not computed from route-full. Slow virtual processing can raise tips through stale templates and through delayed parent selection, independent of whether any submission is dropped. Onset is therefore not undercut by the hypothesis, but it is often driven by one node (Run 73 audit, `5dd7694`).
- **Max tips (primary).** Node DAG state, not an RPC counter. Not undercut. Dropped submissions would, if anything, remove blocks, so high tips point to blocks that did arrive and were not merged promptly.
- **Lag (secondary).** Node block-count differences. Not an RPC counter. Run 76 notes that the storm trial had the lowest DK average lag (25.3) because realized blocks collapsed, so lag needs to be read with realized BPS.
- **CPU (primary, CPU ms/block).** Node CPU. The denominator is realized blocks, which the earlier audits handled by also reporting absolute CPU (CPU ms/block × realized BPS / 1000). The DK-versus-GD CPU separation survived that check in Runs 75c and 76. Not undercut by the RPC-route point.
- **Found-minus-realized BPS (primary).** Partly affected. Route-full rejects remove found blocks before they are realized, so the gap includes RPC drops. But the gap is not only route-full: Run 75c GD at 1000 ms had 0 route-full rejects and a found-minus-realized gap of 1.64–2.12. The gap did not separate DK from GD at 1000 ms (Holm p = 0.548) or at 667 ms (Holm p = 0.421).
- **DK versus GD separation.** Holds on route-full, CPU ms/block and max tips at 667 ms and 1000 ms. The hypothesis changes what route-full means, not whether DK and GD differ on it. The separation on tips, onset and absolute CPU does not depend on the RPC route.

### 4.3 Tests that would separate the RPC path from P2P consensus

1. **P2P-only submission on some nodes.** Run one or more nodes with no local miner, so they receive blocks only by relay, and keep miners on the others. Compare tips, onset and lag on the miner-less nodes with the mined nodes. If the backlog appears on nodes that never serve a SubmitBlock call, it is not produced by the RPC route.
2. **wRPC submitter at a backlog setting.** Repeat a setting with DK route-full on the desk, using the Poisson wRPC submitter at a matched found rate. It cannot return route-full, so record submit latency, timeouts and realized BPS instead. If tips and onset still rise, the cascade does not need route-full drops.
3. **Handler and queue size.** In a local instrumented build only, raise the SubmitBlock tasks and queue size. If route-full falls while tips, onset and CPU stay, route-full is an admission limit downstream of the slowdown. If the backlog shrinks too, dropped submissions were feeding it.
4. **Relay, submit and orphan counts per node.** Run 76 already records active-window relay, submit and orphan counts per node. Report them next to route-full, and add P2P block-relay latency (time from a block's submit log on its source node to its relay log on each peer) so relay delay is measured apart from RPC rejects.
5. **Run 29b per-function timing.** Use exclusive `resolve_virtual`, `dagknight_header`, `dagknight_virtual`, lock wait and lock hold, plus the template-staleness counters, restricted to the active window. Add timestamps of SubmitBlock handler occupancy if a later build can record them. Run 29b can show whether virtual processing is slow and whether templates were stale; it does not record route-queue depth.

Each test needs its own dated amendment before launch, and results should be scoped to the transport, topology and delay used.

## 5. Method points the self-audit does not cover (point 3)

1. **Miner transport is part of the setup.** Section 4 proposes a setup assertion gate for topology, delay, log level and engine override. It should also record the miner program and its RPC transport, because route-full exists only on gRPC.
2. **Primary endpoints are coupled.** The Run 73 audit (`5dd7694`) noted that route-full drives part of the gap and that CPU ms/block divides by realized blocks. Four primaries that move together are not four independent confirmations. Reports should say this when counting how many primaries separate.
3. **Route-full as a decision metric in planned runs.** Amendment 22 decides the hub-versus-delay question for the asymmetric 3-cycle on the median DK route-full count against half the star median (125.25), with onset. If route-full is an RPC-admission measure, that rule answers whether RPC submission backed up, and the onset and tips parts carry the consensus reading. The rule should be read with that distinction stated.
4. **Binary counts hide severity.** The Run 76 audit (`f0d7617`) found the reading rule met by route-full in 5/5 while onset was 3/5, with one trial carrying most of the severity. The self-audit covers the wording but not the rule design. Future rules should state onset and route-full separately, as Amendment 22 already does for 583 ms.
5. **Single-node onset and window censoring.** Onset was single-node in 6 of 10 Run 73 trials at 500 ms, and the 5-sample rule cannot see an onset starting after about 292 s of a 300 s window (`5dd7694`). Per-node onset is now recorded, which helps, but the self-audit does not list these limits.
6. **DK activation per trial.** The self-audit lists this under external validity. It remains open for the primary trials.
7. **Session effects.** Comparisons across runs, such as star Run 73 against symmetric runs, are cross-session. Amendment 22 states this for its own comparison; the same limit applies to earlier cross-run readings.
8. **Read the final version of each cited report.** The Run 75c audit (`0753243`) wrongly said Run 24 had only 150 ms; Run 24's final report contains pinned repeats at 300 ms and 500 ms, and the claim was withdrawn in `6c3ae75`. Any audit claim that something is missing or misattributed should be checked against the cited file at its final commit.

## 6. What could not be verified

- The desk harness used for Runs 73–76 was not opened. The gRPC miner statement rests on the desk harness copy on the Linux box (`run29b_timing.mjs`, a copy of the Run 27/30 desk harness) and on the node log line "Accepted block {} via submit block".
- Whether any Linux Poisson (wRPC) run produced route-full rejects. Run 31 Arm B at 300 ms has 0 in every committed row; later Linux arms were not examined.
- Raw miner logs, so the exact miner-side text and timing of route-full rejects were not checked.
- The DAG Knight paper PDF and KIP-2 were not retrieved; the self-audit's quotations of them were not rechecked.
- Handler occupancy and route-queue depth over time are not in the committed logs, so the hypothesis is supported by code structure, not by a direct measurement.
