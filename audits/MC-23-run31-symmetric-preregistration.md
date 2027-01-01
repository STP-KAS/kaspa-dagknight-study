# MC-23 — Run 31 pre-registered plan: symmetric 3-cycle topology repeat on Linux (2027-01-01, before any Run 31 trial data)

> **Experimental only. [Disclaimer](../DISCLAIMER.md).** Closed-lab private devnet on the Linux host, pinned to `kaspanet/rusty-kaspa@9e266408ab010890f31fb47a17571628010686e4` (`dagknight` branch). Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Sanitized per Standing Rule 15. Written and pushed before any Run 31 trial was run.

## Context & Why

Earlier Linux Runs 26 and 28 (`linux/2026-12-31-run26-300ms-split.md`, `linux/run28-rate-matched.md`) passed `--connect` to nodes n2 and n3. As documented in [`stage11/asymmetric-star-root-cause.md`](../stage11/asymmetric-star-root-cause.md) (`89ae96c`) and the topology notes (`5aebf8e`), `kaspad/src/daemon.rs:566-568` sets `inbound_limit = 0` whenever `--connect` is non-empty, so those runs actually executed a **2-hop star centered on n1** (`n2 <-> n1 <-> n3`) with 2x nominal delay between n2 and n3 rather than a symmetric 3-node triangle.

On the desk host with the corrected symmetric 3-cycle topology:
- **Run 74b** (`runs/2027-01-01-run74b-stage11-sym-confirm.md`): symmetric DK at 500 ms had **0 of 10** storms (exact 95% upper bound 30.8%), 0 route-full rejects, and 0 found-minus-realized BPS gap, though 500 ms DK still showed 2.2x CPU ms/block and ~10x steady-state lag vs 300 ms.
- **Runs 75 and 75c** (`runs/2027-01-01-run75-stage11-sym-1000ms.md`, `runs/2027-01-01-run75c-stage11-sym-gd-1000ms.md`): at symmetric 1000 ms per link, DK backed up in **5 of 5** trials (all 5 reached onset and had route-full rejects) while GHOSTDAG backed up in **0 of 5** trials (0 route-full rejects, max tips 4).
- **Run 76** (symmetric 667 ms, matching the 500 ms star's mean pairwise delay) is in progress on desk.

Run 31 repeats the key Linux split-layout tests on the **corrected symmetric directed 3-cycle** topology (`n1 -> n2 -> n3 -> n1`) so Linux results can be compared cleanly both between DK and GD on a true 1-hop triangle and against the earlier Linux star-topology Runs 26 and 28.

## Corrected Topology & Hard Pre-Trial Assertion

- **Identical node launch (no `--connect`):** All three nodes (`n1`, `n2`, `n3`) launch with identical P2P flags: `--devnet --nodnsseed --disable-upnp --enable-unsynced-mining --outpeers=1 --maxinpeers=6 --unsaferpc`. No node receives `--connect`, so every node starts a P2P server (`inbound_limit = 6`).
- **Directed 3-cycle via wRPC `addPeer`:** After all three nodes are listening and wRPC is connected, the harness wires three dedicated full-duplex delayed proxy links (`delay_ms ± 15%` uniform jitter, FIFO per direction) using wRPC `addPeer` with `isPermanent: true`:
  - `n1 -> n2` (link `n1_to_n2`)
  - `n2 -> n3` (link `n2_to_n3`)
  - `n3 -> n1` (link `n3_to_n1`)
- **Hard `PEER_TOPO` assertion before any mining:** Before starting miners, the harness queries `getConnectedPeerInfo` on all three nodes and asserts:
  1. Every node has exactly `2/1/1` (`total=2 / outbound=1 / inbound=1`), recorded as `peer_topology = "2/1/1;2/1/1;2/1/1"`.
  2. Each node's single outbound peer matches its directed-cycle proxy link, specifically confirming `n2 -> n3` is directly linked (`n2_n3_direct = true`).
  - If not yet `2/1/1` on all three, the harness retries `addPeer` up to 3 times and records the count in `peer_topo_retries`.
  - If the assertion still fails after retries, the harness aborts the trial, logs a `topo_failed` row, and retries the trial **once**.
  - Topology fields (`peer_topology`, `peer_topo_ok`, `n2_n3_direct`, `peer_topo_retries`) are recorded in the CSV for every trial.

## Pre-Trial Calibration & Targeted DK Log Filter Overhead (Not Trial Data)

Five 45 s calibration/smoke trials were run on the Linux host before any Run 31 data (logged separately, excluded from trial counts):

1. **Topology & per-link delay verification:** All 5 calibration trials passed `2/1/1;2/1/1;2/1/1` with `n2_n3_direct = true` (4 with `0` retries, 1 with `1` retry). All three nodes logged `P2P Server starting`, `inbound: 1`, and `outbound: 1`. Per-link median delays matched targets across all three links:
   - 300 ms: `n1_to_n2` 301.8–304.6 ms, `n2_to_n3` 303.0–306.0 ms, `n3_to_n1` 303.8–306.3 ms (~665–993 chunks per link).
   - 500 ms: `n1_to_n2` 515.3 ms (1060 chunks), `n2_to_n3` 514.3 ms (1148 chunks), `n3_to_n1` 517.2 ms (1143 chunks).
2. **Targeted Dagknight activation log filter:** Verified in source at `9e26640`: `consensus/src/pipeline/virtual_processor/processor.rs:1140` logs `Dagknight selected candidate` under module `kaspa_consensus::pipeline::virtual_processor::processor`. Using `--loglevel=info,kaspa_consensus::pipeline::virtual_processor::processor=debug` (not global debug):
   - 300 ms DK with targeted filter: `3.75 ms/blk` (`0.079 CPU-s/wall-s`, 2.6% node CPU), `dk_marker = 339 / 340 / 340` (1019 total).
   - 300 ms DK with `info` only: `3.58 ms/blk` (`0.072 CPU-s/wall-s`, 2.4% node CPU), `dk_marker = 0 / 0 / 0`.
   - Measured filter overhead is `+0.17 ms/blk` (`+0.007 CPU-s/wall-s`, ~0.2% of one CPU core).
   - 300 ms GD with targeted filter: `0 / 0 / 0` marker lines.
   - 500 ms DK with targeted filter: `7.28 ms/blk`, `avg_lag = 6.7`, converged in `4.52 s`, `dk_marker = 338 / 341 / 336` (1015 total).
   - Arm A real-PoW 300 ms DK with targeted filter: `5.69 bps`, `4.07 ms/blk`, `dk_marker = 262 / 263 / 262` (787 total).
   - **Pre-registered choice:** Keep `--loglevel=info,kaspa_consensus::pipeline::virtual_processor::processor=debug` on every primary trial to verify DK activation (`> 0` on every DK node, `0` on every GD node) in every trial, and record `node_loglevel` and `dk_marker_n1/n2/n3` in the CSV.
3. **Fixed Poisson per-node rate:** With `MINER_RATE_NODE = 2.45` blocks/s per node, 45 s calibration yielded `found_bps = 7.23–7.32` blocks/s. `MINER_RATE_NODE` is fixed at `2.45` for all Arm B and Arm C trials; any change requires halting the arm first and recording a pre-trial note before running further trials.

## Arms & Trial Design

- **Host & pinning (Stage 10 split layout):** Linux host (`nproc = 8`); nodes `n1, n2, n3` pinned to cores `0-1`, `2-3`, `4-5`; all 3 miners and the delay proxy pinned to cores `6-7`. Affinity read back from `/proc` on every trial.
- **Window:** `300 s` active window (2 s sampling) + up to `30 s` settle window.
- **Engines:** DAGKnight (`dagknight_activation = 0`, `rusty-kaspa@9e266408`) vs GHOSTDAG (`dagknight_activation = 18446744073709551615`).
- **Planned arms (10 trials per engine each = 60 planned primary trials):**

| Arm | Name | Miner / PoW | Per-link delay | Target rate | Planned `n` | Star-topology reference |
| --- | --- | --- | ---: | --- | --- | --- |
| A | `split-pow-300` | 3x `kaspa-miner -t 1` (real PoW) | 300 ms ± 15% | Uncapped (real PoW) | 10 DK + 10 GD | Run 26 (`split` 300 ms) |
| B | `split-skip-300` | 3x `poisson_miner_v2` (`skip_proof_of_work: true`) | 300 ms ± 15% | `7.20 ± 10%` (`[6.48, 7.92]` bps, fixed `2.45`/node) | 10 DK + 10 GD | Run 28 Phase A 300 ms |
| C | `split-skip-500` | 3x `poisson_miner_v2` (`skip_proof_of_work: true`) | 500 ms ± 15% | `7.20 ± 10%` (`[6.48, 7.92]` bps, fixed `2.45`/node) | 10 DK + 10 GD | Run 28 Phase A 500 ms |

### Randomized Interleaved Trial Orders

Generated before Trial 1 with Mulberry32 PRNG (seeds `3101`, `3102`, `3103`):

- **Arm A (seed `3101`):** `A:DK:1, A:DK:2, A:GD:1, A:DK:3, A:GD:2, A:DK:4, A:GD:3, A:GD:4, A:GD:5, A:DK:5, A:DK:6, A:DK:7, A:GD:6, A:DK:8, A:GD:7, A:GD:8, A:DK:9, A:DK:10, A:GD:9, A:GD:10`
- **Arm B (seed `3102`):** `B:GD:1, B:DK:1, B:GD:2, B:DK:2, B:GD:3, B:GD:4, B:DK:3, B:GD:5, B:DK:4, B:GD:6, B:DK:5, B:GD:7, B:DK:6, B:GD:8, B:DK:7, B:GD:9, B:GD:10, B:DK:8, B:DK:9, B:DK:10`
- **Arm C (seed `3103`):** `C:DK:1, C:DK:2, C:GD:1, C:GD:2, C:DK:3, C:GD:3, C:GD:4, C:DK:4, C:DK:5, C:DK:6, C:DK:7, C:GD:5, C:DK:8, C:GD:6, C:GD:7, C:DK:9, C:DK:10, C:GD:8, C:GD:9, C:GD:10`

## Endpoints, Reading Rule & Statistical Plan

### Primary Endpoints (4, within-arm DK vs GD)

1. **`route_full_rejects`:** total `RouteIsFull` / "route is full" block-submission rejects across all 3 miners during the active window.
2. **`cpu_ms_per_blk`:** mean per-node CPU milliseconds per realized block.
3. **`bps_gap`:** `found_bps - realized_bps` (where `found_bps` is `Found a block` lines / active s for Arm A and submitted blocks / miner elapsed s for Arms B–C; `realized_bps` is `max(blockCount) / active_s`).
4. **`max_tips`:** maximum tip count across all 3 nodes during the active window.

**Absolute CPU (reported alongside primary endpoints):** `cpu_s_per_wall_s` (total node CPU seconds across all 3 nodes divided by active wall seconds) and `cpu_pct_node`, because `cpu_ms_per_blk` is distorted if realized BPS collapses.

### Reading Rule

- Within each arm (A, B, C), DK vs GD (`n = 10` vs `n = 10`) is tested using **two-sided exact Mann-Whitney U** across the 4 primary endpoints with **Holm-Bonferroni** correction (`m = 4`, family-wise `alpha = 0.05`), reporting medians, Hodges-Lehmann shift, and rank-biserial correlation.
- DK and GD are declared separated on the primary family in an arm if at least one of the 4 primary endpoints has Holm-adjusted `p < 0.05`.
- "Rule not met" means no statistically significant separation was observed at `n = 10`, not proof of zero effect. For binary count endpoints with 0 observed events, exact 95% Clopper-Pearson upper bounds are reported (e.g., `0/10` -> `30.8%`).

### Secondary Endpoints & Sensitivity Cuts

- **Storm:** average tips over the 300 s active window `> 10`. Sensitivity cuts: `> 10`, `> 15`, `> 20`.
- **Laggy:** average block-count lag over the 300 s active window `> 100`. Sensitivity cuts: `> 100`, `> 150`, `> 200`.
- **Onset:** `onset_s` = first active sample where any node reaches `>= 10` tips (`null` if none).
- **Binary tests:** Two-sided **Fisher's exact test** with **Holm-Bonferroni** correction across the 3 arms (`m = 3`) for DK vs GD, and separately for cross-run comparisons against Linux star-topology Runs 26 and 28 (explicitly noting that Runs 26 and 28 used a 2-hop star while Run 31 uses a symmetric 1-hop 3-cycle).

## Rate Tolerance, Off-Target Cap & Strict Halt Rule

- **Rate tolerance (Arms B and C):** `realized_bps` within `7.20 ± 10%` (`[6.48, 7.92]` blocks/s).
- **Off-target cap & strict halt rule:** At most **4** off-target trials per engine within an arm. This cap is enforced directly in the driver (`HALT_CAP = 4`): as soon as an engine reaches 4 off-target trials in an arm, the driver immediately halts that arm (`HALT_OFF_TARGET_CAP`) and runs no further trials in that arm. No retrospective amendments will be made.

## Operational, Logging & Sanitization Rules

- **Error accounting:** Count and report `node_panics`, `node_errors`, `miner_rpc_errors`, `miner_timeout_errors`, and `miner_stats_missing` separately for every trial (never conflate node-log errors with miner RPC errors).
- **Rule 15 (public-repo sanitization):** No local paths, IPs, hostnames, usernames, proxy ports (including in CSV column headers — links are named `link_n1_to_n2_*`, `link_n2_to_n3_*`, `link_n3_to_n1_*`), wallet addresses, or 64-hex hashes.
- **Disk floor:** Keep free space on the working volume above `15 GB`; prune node datadirs after every trial.
- **Isolation & cleanup:** Local loopback devnet on the Linux host only; one detached driver at a time; maintain a local RESUME note; stop all Run 31 processes on completion and verify with `ps`.


---

## Amendment 1 (2027-01-01 — cross-audit refinements before Arm B/C)

> **Timing note:** Written and pushed on 2027-01-01 after Arm A Batch 1 had started (4 of 20 Arm A trials completed; no analysis performed) and **before any Arm B or Arm C trial began**. The original MC-23 text above is left unchanged; this amendment supersedes it where they differ.

1. **Halt rule (harness faults only, not engine-induced backpressure):** Because DK consensus backpressure can itself push `realized_bps` below `6.48` blocks/s, off-target realized rates must **not** halt an arm when the engine itself caused the shortfall. An arm halts only on **harness faults**: persistent topology assertion failure after the single trial retry, sustained miner RPC/timeout errors, a node panic, or a rate shortfall on the **GD** control arm (where `found_bps` or `realized_bps` falls outside `7.20 ± 10%`). Every completed trial is kept and analysed: the **primary analysis includes all completed trials**, and a **sensitivity analysis excludes off-target trials** (`rate_ok = false`). Any halted arm is still reported in full.
2. **Primary reading rule (3-of-4 + study-wide Holm):** Within an arm, DK and GD are declared separated on the primary family only if **at least 3 of the 4 primary endpoints** (`route_full_rejects`, `cpu_ms_per_blk`, `bps_gap`, `max_tips`) have Holm-adjusted `p < 0.05` (matching MC-18 Amendment 9). Holm–Bonferroni correction runs across **all arms analysed** (`m = 4 × number of arms analysed`, so `m = 12` when Arms A, B, and C are all analysed). The original MC-23 "any 1 of 4" threshold is downgraded to **exploratory only**.
3. **Absolute CPU as key secondary endpoint:** `cpu_s_per_wall_s` (total node CPU seconds across all 3 nodes per active wall second) is promoted to a **key secondary endpoint**, tested in its own Holm–Bonferroni family (`m = number of arms analysed`, i.e., `m = 3`). A per-node CPU breakdown (`cpu_s_n1`, `cpu_s_n2`, `cpu_s_n3`) is added to the harness and CSV starting from Arm A Batch 2 and all Arm B and Arm C trials (Arm A Batch 1 trials 1–10 logged total `cpu_s_per_wall_s` and mean `cpu_pct_node` only; this is noted explicitly in the report).
4. **Onset definition (5 consecutive samples):** Primary onset (`onset_5c_s`) requires **5 consecutive active samples** (10 s at 2 s sampling) with at least one node at `>= 10` tips, and records `nodes_ge10_at_onset` (count of nodes at `>= 10` tips at the first sample of that 5-sample run, computed from `series.json` for all trials including Arm A Batch 1). The original single-sample `onset_s` is retained as a sensitivity endpoint.
5. **Carried-over thresholds & 30 s settle limitation:** The thresholds `storm > 10`, `laggy > 100`, `7.20 ± 10%` rate band, cap of `4`, and `30 s` settle window are carried over from earlier Linux runs (MC-17, MC-19, MC-22), with `laggy > 100` originally chosen post hoc in Stage 9. The `30 s` settle window (compared with `90 s` on desk) is flagged as a limitation: it keeps the 60-trial Linux matrix tractable and is ample for 300 ms trials (`< 1 s`) and healthy symmetric 500 ms trials (`~4.5 s` in calibration), but any slow-draining backlog requiring `30–90 s` to converge will be coded `converged = false` here where desk's 90 s window would observe convergence.
6. **Arm A scope (within-arm only):** Arm A (uncapped real PoW, `~5.0–5.7` blocks/s) is analysed **within-arm only (DK vs GD)**. There is no A-vs-B or A-vs-C cross-arm comparison, and Arm A's realized blocks/s is reported explicitly.
7. **Post-trial topology re-check, late-window drift, and power/precision:**
   - **Post-trial peer-topology re-check:** Starting from Arm A Batch 2 and all Arm B and Arm C trials, the harness re-queries `getConnectedPeerInfo` at the end of the active window (before stopping nodes) and logs `peer_topology_end`, `peer_topo_end_ok`, and `n2_n3_direct_end` per trial (Arm A Batch 1 has the pre-trial assertion only).
   - **Late-window drift check:** Computed from `series.json` for all trials (comparing the last 60 s of the 300 s active window against the first 240 s: `tips_first240`, `tips_last60`, `lag_first240`, `lag_last60`).
   - **Power / precision statement:** Exact 95% Clopper–Pearson upper bounds for `0` observed binary events are: `n = 10` -> `30.8%`; `n = 20` -> `16.8%`; `n = 30` -> `11.6%`; `n = 60` -> `6.0%`. For two-sided Fisher's exact test at `n = 10` vs `n = 10` (`alpha = 0.05`, unadjusted), `0/10` vs `5/10` yields `p = 0.0325` and `0/10` vs `4/10` yields `p = 0.0867`.
8. **Shuffle procedure:** Mulberry32 PRNG + Fisher–Yates shuffle over an initial 20-element array of `10` `"DK"` followed by `10` `"GD"`, using seeds `3101` (Arm A), `3102` (Arm B), and `3103` (Arm C).

## Amendment 2 (2027-01-01 — desk replicas pre-registration, before any desk trial)

> **Timing note:** Written and pushed on 2027-01-01 before any Run 31 desk replica trial or smoke test is run. Applies all methodological rules of MC-23 Amendment 1 to independent replicas on the desk host (`host=desk`). Sanitized per Standing Rule 15.

1. **Scope, arms, and priority order:** Same arms, endpoints, and 300 s active windows as MC-23 Amendment 1, run on the desk host pinned to the same `dagknight` commit (`kaspanet/rusty-kaspa@9e266408ab010890f31fb47a17571628010686e4`, `kaspad 2.0.1`, existing desk release build):
   - **Priority 1 — Arm B (`split-skip-300`):** skip-PoW Poisson miner targeting `7.20` blocks/s (`2.45` blocks/s per node, `7.20 ± 10%` rate band), symmetric `300 ms ± 15%` per link, 10 DK + 10 GD trials.
   - **Priority 2 — Arm C (`split-skip-500`):** skip-PoW Poisson miner targeting `7.20` blocks/s (`2.45` blocks/s per node, `7.20 ± 10%` rate band), symmetric `500 ms ± 15%` per link, 10 DK + 10 GD trials.
   - **Optional — Arm A (`split-pow-300`):** uncapped real PoW (`kaspa-miner -t 1` per node), symmetric `300 ms ± 15%` per link, 10 DK + 10 GD trials, run only if time allows after Arms B and C finish.
   - **Settle window:** up to `90 s` (matching desk Runs 74b–76; healthy trials converge in a few seconds while avoiding the Linux `30 s` settle truncation).
2. **Symmetric directed 3-cycle & pre/post topology assertions:** Identical node flags (no `--connect`, `--outpeers=1 --maxinpeers=6 --unsaferpc`), directed 3-cycle (`n1 -> n2 -> n3 -> n1`) wired via wRPC `addPeer` (`isPermanent: true`) through a FIFO delaying TCP proxy (`delay_ms ± 15%`). The `2/1/1;2/1/1;2/1/1` peer topology and direct `n2 -> n3` link are asserted **before** mining starts (with up to 4 `addPeer` retries, logged in `peer_topo_retries`) and re-checked **after** the active window ends (`peer_topology_end`, `peer_topo_end_ok`, `n2_n3_direct_end`).
3. **Randomized interleaved trial orders:** Generated before Trial 1 with Mulberry32 PRNG + Fisher–Yates shuffle over 10 `"DK"` followed by 10 `"GD"`, using new seeds `3201` (Arm B), `3202` (Arm C), and `3203` (Arm A):
   - **Arm B (seed `3201`):** `B:GD:1, B:DK:1, B:GD:2, B:DK:2, B:DK:3, B:GD:3, B:DK:4, B:DK:5, B:DK:6, B:GD:4, B:GD:5, B:DK:7, B:GD:6, B:GD:7, B:DK:8, B:DK:9, B:DK:10, B:GD:8, B:GD:9, B:GD:10`
   - **Arm C (seed `3202`):** `C:GD:1, C:GD:2, C:DK:1, C:GD:3, C:DK:2, C:DK:3, C:GD:4, C:GD:5, C:GD:6, C:GD:7, C:DK:4, C:DK:5, C:DK:6, C:GD:8, C:DK:7, C:DK:8, C:DK:9, C:GD:9, C:DK:10, C:GD:10`
   - **Arm A (seed `3203`, optional):** `A:DK:1, A:DK:2, A:DK:3, A:GD:1, A:GD:2, A:GD:3, A:GD:4, A:DK:4, A:GD:5, A:DK:5, A:DK:6, A:DK:7, A:DK:8, A:GD:6, A:GD:7, A:GD:8, A:DK:9, A:GD:9, A:DK:10, A:GD:10`
4. **CPU pinning, shared-host confound, and targeted DK marker:**
   - **Disjoint core pinning (`desk4` layout):** Each private `kaspad` is pinned to 4 disjoint logical P-cores (nodes `n1`/`n2`/`n3` on masks `0x00000F`, `0x0000F0`, `0x000F00`); miners and the delay proxy share `0x00F000`, matching desk Runs 74b–76.
   - **Shared-host confound:** A public TN14 `kaspad` and CPU miner run continuously on the desk host and are never modified or stopped. Their read-only background CPU seconds during each trial's active window (`tn14_node_cpu_s`, `tn14_miner_cpu_s`) and starting free RAM are logged per trial and reported as a stated confound.
   - **Targeted DK marker:** Nodes run with `--loglevel=info,kaspa_consensus::pipeline::virtual_processor::processor=debug` to count per-node `Dagknight selected candidate` markers (`dk_marker_n1`, `dk_marker_n2`, `dk_marker_n3`, `dk_marker_total`), verified in short smoke tests before Trial 1 to appear only on DK nodes and never on GD nodes.
5. **Within-host analysis & cross-host comparison rule:** Every desk row is labeled `host=desk`. Statistical tests are strictly **within-host** (desk DK vs desk GD within each arm). Desk vs Linux comparisons are **descriptive only** — no cross-host hypothesis test is performed.
6. **Halt rule, reading rule, onset, and absolute CPU (unchanged from Amendment 1):**
   - **Halt rule:** Harness faults only (persistent topology assertion failure after the single retry, any node panic, sustained miner RPC/timeout errors, or GD control arm rate shortfall cap of 4 outside `7.20 ± 10%`). Engine-induced DK backpressure does not halt an arm. Primary analysis includes all completed trials; sensitivity analysis excludes off-target trials (`rate_ok = false`).
   - **Primary reading rule:** Within an arm, DK and GD are declared separated only if **at least 3 of the 4 primary endpoints** (`route_full_rejects`, `cpu_ms_per_blk`, `bps_gap`, `max_tips`) reach Holm-adjusted `p < 0.05`, with Holm–Bonferroni applied across all desk arms analysed (`m = 4 × number of desk arms analysed`, so `m = 8` for Arms B and C, or `m = 12` if Arm A also runs).
   - **Key secondary endpoint:** Absolute node CPU (`cpu_s_per_wall_s`) is tested in its own Holm–Bonferroni family (`m = number of desk arms analysed`), with per-node CPU (`cpu_s_n1`, `cpu_s_n2`, `cpu_s_n3`) logged on every trial.
   - **Onset & drift:** Primary onset (`onset_5c_s`) requires 5 consecutive 2 s samples with at least one node at `>= 10` tips, with `nodes_ge10_at_onset` and late-window drift (`tips_first240`, `tips_last60`, `lag_first240`, `lag_last60`) logged on every trial.
   - **Precision caveat:** Exact 95% Clopper–Pearson upper bound for `0/10` binary events is `30.8%` (`0/10` is not proof of zero).

---

## Amendment 3 (2027-01-01 — wRPC route-full is not a measurement; replacement primary family for Arms B and C)

> **Timing note:** Written and pushed on 2027-01-01 after Arm A and most Arm B trials had run, and before any Run 31 analysis or report. Some per-trial rows had already been displayed during progress checks earlier in the session; no summary statistics or comparisons had been computed. Applies to the Linux arms and to the desk replicas in Amendment 2. Earlier text is left unchanged; this amendment supersedes it where they differ.

**Source check (read-only, `rusty-kaspa@9e266408`):**
- The `RouteIsFull` submit-block reject is produced only by the gRPC server's bounded SubmitBlock route: `rpc/grpc/server/src/request_handler/factory.rs:145-152` sets `KaspadRoutingPolicy::DropIfFull` and returns `SubmitBlockReport::Reject(SubmitBlockRejectReason::RouteIsFull)`.
- The shared submit handler `rpc/service/src/service.rs:292-370` (`submit_block_call`) never returns `RouteIsFull`. Its rejects are `IsInIBD` and `BlockInvalid`.
- The wRPC server registers `SubmitBlock` directly (`rpc/wrpc/server/src/router.rs`) and has no `DropIfFull` policy. A search of the source finds `DropIfFull` only under `rpc/grpc/server`.
- Therefore a wRPC `submitBlock` cannot return the route-full reject. The Poisson submitter used in Arms B and C sends `submitBlock` over wRPC JSON, and the harness counts a reject only if the response contains `RouteIsFull` or `route is full`. That counter cannot fire in Arms B and C. A recorded 0 there is not evidence of no route-full rejects. No separate overload test was run, so as not to disturb the live trials; the conclusion is from source.

**Arm A:** Arm A uses `kaspa-miner -t 1` connected to each node's gRPC port. On gRPC, `RouteIsFull` is carried as the error message `Block was not submitted: route is full` (`rpc/core/src/error.rs:91`, `rpc/grpc/core/src/convert/message.rs`), and `kaspa-miner` logs a failed submission as `Failed submitting block: ...`. The harness counts `route is full` / `RouteIsFull` in the Arm A miner logs. Arm A `route_full_rejects` is therefore a real measurement and stays in Arm A's primary family.

**Replacement primary family for Arms B and C (Linux and desk replicas):**
1. `max_tips`
2. `avg_lag` (average block-count lag over the active window); `max_lag` is reported alongside
3. `onset_5c_s` (5 consecutive samples with at least one node at >= 10 tips), compared as a binary onset / no-onset count with Fisher's exact test, and as time-to-onset only descriptively, with trials that never reach onset treated as censored
4. `cpu_ms_per_blk`

`route_full_rejects` remains descriptive only for Arms B and C and is labelled "not measured (wRPC)".

**Reading rule unchanged:** DK and GD are separated in an arm only if at least 3 of that arm's 4 primary endpoints have Holm-adjusted `p < 0.05`. Holm runs across all arms analysed. For Arms B and C the four endpoints are the replacement set above. For Arm A the four endpoints remain `route_full_rejects`, `cpu_ms_per_blk`, `bps_gap`, and `max_tips`. Because Arm A's family differs from the B/C family, the Holm family is computed within each family definition and the difference is stated. Absolute CPU `cpu_s_per_wall_s` stays a key secondary endpoint in its own Holm family. Storm and laggy counts stay secondary.
