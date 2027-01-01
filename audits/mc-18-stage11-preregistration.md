# MC-18 — Stage 11 pre-registered plan (2026-12-31, before any Stage 11 data)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on desk and Mini, `rusty-kaspa@9e266408`. Not mainnet, not public TN14. Nothing posted upstream. Written and amended under Standing Rule 26 before any Stage 11 trial was run.

## Why

Stage 10 on the 8-core Linux host showed that moving the three miners off the node cores at 500 ms reduced DK tip storms from 5 of 5 pinned trials to 1 of 5 split trials, supporting H1 at the boundary. Each Linux node still had only two cores, and all three nodes shared one host. Stage 11 tests whether giving each node 4 dedicated logical CPUs on faster cores eliminates DK storms at 500 ms, whether storms still occur across two physically separate hosts over the LAN, and traces the storm mechanism into the `rusty-kaspa@9e266408` consensus/DAGKnight code.

## Target criteria (Standing Rule 26 — target-oriented, no time lock)

Stage 11 runs in stages without an artificial clock cutoff until all four target criteria are met:

- **(a) Code-level mechanism:** the cause of DK tip storms versus GD is traced into `rusty-kaspa@9e266408` code (`virtual_anchor` / UMC / coloring / template or tip-selection path), not only correlated with CPU layout.
- **(b) Statistical power:** decisive arms hold with at least **10 trials per engine** (N >= 10).
- **(c) Physical host separation:** confirmed on two physically separate hosts (desk + Mini over the private LAN).
- **(d) Cross-audit survival:** survives the independent cross-audit written under `audits/`.

## Definitions (reused from Stage 9 and Stage 10, unchanged)

- **Storm:** average tips over the 300 s active window above 10. Average tips is the mean, over 2 s samples, of the mean tip count across the three nodes.
- **Laggy:** average block-count lag above 100. Block-count lag is the spread between the highest and lowest node block count at a sample, averaged over the window.
- No new threshold will be introduced to decide a hypothesis. Any additional descriptive measure will be labelled descriptive.

## Hosts and concurrent load

- **Desk:** 16-core / 24-thread CPU (8 performance cores / 16 threads, logical CPUs 0–15; 8 efficiency cores / 8 threads, logical CPUs 16–23), 32 GB RAM. Public TN14 node and 8-thread miner run concurrently with full-CPU affinity and are not touched. Two earlier idle private devnet nodes remain untouched. Because the public miner is not pinned away, CPU affinity collision between Stage 11 processes and the public miner is possible and will be recorded. At most 4 Stage 11 private `kaspad` nodes run at once (3 in the mesh).
- **Mini:** 6-core / 12-thread CPU, 12 GB RAM (~1.5 GB free RAM at start). Public TN14 node and 4-thread miner, plus one idle private devnet node, remain untouched. Stage 11 nodes on Mini use `--ram-scale=0.25 --rocksdb-cache-size=64` to stay within RAM and pagefile limits.
- **Delay injection:** Windows has no `netem`. Stage 11 ports the Linux userspace bidirectional FIFO delaying TCP proxy (`delay_proxy_v2.mjs`, `±15%` jitter) to Node.js on desk and records measured `p50`, `p95`, and `max` delivery delay on every trial.
- **Safety:** fresh Stage 11 disk guards run continuously (no fixed end time) on desk (20 GB floor) and Mini (18 GB floor), stopping only Stage 11 private processes if triggered.

## Hypotheses and decision rules

### H4 — Desk 4-logical-CPU-per-node core-count test at 500 ms (Run 27)

- **Claim:** giving each of the 3 nodes 4 dedicated logical CPUs on desk performance cores (double Linux's 2 cores per node in Stage 10 split) eliminates DK tip storms at 500 ms.
- **Layout:** 3 private nodes on desk pinned to logical CPUs 0–3, 4–7, and 8–11; three 1-thread miners and the delay proxy pinned to CPUs 12–15; efficiency cores 16–23 left free of Stage 11 load.
- **Test:** **10 trials DK and 10 trials GD** at 500 ms one-way delay (`±15%` jitter), 300 s active window each.
- **Supports H4:** DK storms in 0 of 10 trials at 500 ms (with GD 0 of 10).
- **Refutes H4 (consistent with storms persisting even with 4 logical CPUs per node):** DK storms in 2 or more of 10 trials at 500 ms.
- **Inconclusive:** DK storms in 1 of 10 trials.
- **Confound rule fixed in advance:** if median desk DK block rate is below 80% of the Linux Stage 10 split DK median (5.00 blocks/s, so below 4.00 blocks/s), the comparison is reported as confounded by block rate, whatever the storm count.

### H5 — Two-host physical-CPU separation check (desk + Mini over LAN, Run 28, now Run 71)

- **Claim:** placing one node and its miner on a physically separate host over the private LAN eliminates DK tip storms at 500 ms.
- **Layout:** 3-node mesh with 2 private nodes on desk (pinned to CPUs 0–3 and 4–7; their two 1-thread miners and the delay proxy on CPUs 12–15) and 1 private node on Mini (pinned to CPUs 0–3; its 1-thread miner on CPUs 4–5), all inter-node P2P links routed through the desk delay proxy at 500 ms (`±15%` jitter).
- **Test:** **10 trials DK and 10 trials GD** at 500 ms (checkpointed after 3+3, 5+5, and 10+10), 300 s active window each.
- **Supports H5:** DK storms in 0 of 10 trials (with GD 0 of 10).
- **Refutes H5 (storms persist across physically separate CPUs):** DK storms in 2 or more of 10 trials (or >= 1 of 3 at an early stop if a clear code-level trigger is confirmed).
- **Inconclusive:** DK storms in 1 of 10 trials.
- **Confound rule fixed in advance:** if median DK block rate is below 4.00 blocks/s, report as confounded by block rate.

### H6 — Code-level mechanism (target criterion a)

- **Claim:** DK tip storms arise from a specific feedback loop in `rusty-kaspa@9e266408`'s DAGKnight virtual-anchor / UMC / coloring or block-template path under high propagation delay, where rising tip/anticone width increases per-block DK processing time until node processing falls behind block arrival and tips compound — whereas GD's bounded-`K` path stays O(K) and does not enter that feedback loop.
- **Test:** inspect `rusty-kaspa@9e266408` consensus/DAGKnight code paths, instrument or capture debug/timing telemetry (e.g., `kaspa_consensus::processes::dagknight=debug` or targeted timing logs on a Stage 11 devnet trial without altering consensus), and verify whether the identified code path's latency/work scales nonlinearly with tip count / anticone size at storm onset.
- **Safety gate:** if code inspection reveals a genuine consensus or security vulnerability, stop immediately and report privately to the parent before publishing any details.

### Optional extensions

- Desk 300 ms arm or desk 6-logical-CPU-per-node arm at 500 ms (nodes on CPUs 0–5, 6–11, 12–17; miners and proxy on 18–23), or two-host 300 ms arm, if needed to isolate the mechanism.

## Order

1. Keep continuous Stage 11 disk guards running on desk (20 GB floor) and Mini (18 GB floor).
2. Port and verify the userspace delay proxy on desk.
3. Run H4 (Run 27): desk 4-logical-CPU-per-node test at 500 ms (10 DK + 10 GD), committing every few trials.
4. In parallel while trials run, trace H6 in `rusty-kaspa@9e266408` source on Linux (read-only code inspection, zero Linux CPU load).
5. Run H5 (Run 28, now Run 71): two-host desk + Mini LAN test at 500 ms (10 DK + 10 GD).
6. Run targeted diagnostic trial(s) if needed to verify the H6 code mechanism, self-audit, and sync docs.

---

## Amendment 2 — Folding in Grok Bot Cross-Audit (`8d5f51d`) (2026-12-31, 19:50 Brussels)

To satisfy Target Criterion (d) (survives independent cross-audit), every Stage 11 decisive arm (Run 27 `desk4`, Run 28 `twohost` (now Run 71), and any optional extension) adopts the following audit controls from [`audits/grok-bot-cross-audit-stage9-10.md`](grok-bot-cross-audit-stage9-10.md):

1. **Non-storm block-rate confound rule:** Each arm's block-rate check is anchored to the **same-arm GHOSTDAG non-storm control median** (not a storm-depressed DK median). Any arm whose GD control median BPS drops by more than 20% relative to the reference desk/baseline GD rate is flagged as rate-confounded, and realized `2Dλ` is reported alongside every arm.
2. **Primary cut + sensitivity grid:** Primary verdicts keep the unchanged cuts (`avg_tips > 10` for storm, `avg_lag > 100` for laggy). Every Stage 11 verdict table also reports a full sensitivity sweep across `avg_tips > {10, 15, 20}` and `avg_lag > {100, 150, 200}` so any threshold-sensitive call is explicitly visible.
3. **Formal inference with multiplicity correction:** Every 2×2 storm/laggy comparison reports two-sided Fisher exact `p`, Holm-Bonferroni corrected `p_adj` across the pre-registered decisive arms, Clopper-Pearson exact 95% CIs for proportions, and two-sided exact Mann-Whitney U for continuous outcomes (`cpu_ms_per_blk`, `avg_tips`, `bps`).
4. **Recomputable artifacts committed:** Sanitized 2-second time series and per-trial `Processed ...` log extracts (onset windows, `0 UTXO-validated` stall counts, max 10 s avg parents/mergeset, and `BadMerkleRoot` counts) are committed alongside the summary CSVs so any independent auditor can recompute every claim without access to the test hosts.
5. **`BadMerkleRoot` code-path inspection:** Inspected in `rusty-kaspa@9e266408`:
   - Raised only in `consensus/src/pipeline/body_processor/body_validation_in_isolation.rs:38–44` (`check_hash_merkle_root`, comparing `calc_hash_merkle_root(block.transactions.iter())` against `block.header.hash_merkle_root`).
   - Handled in `consensus/src/pipeline/body_processor/processor.rs:196–201` (explicitly does **not** mark the block `StatusInvalid` in `statuses_store`).
   - Logged on RPC submission in `rpc/service/src/service.rs:339–346` with the explicit upstream warning that it indicates an RPC conversion mismatch between node and miner (e.g., older `kaspa-miner` vs newer `kaspad` transaction fields), **not** a DAGKnight consensus fork. Per-trial `BadMerkleRoot` counts are still tracked in Stage 11 logs to confirm zero consensus impact.

---

## Amendment 3 — Run 27b: Desk 4-Logical-CPU-Per-Node at 300 ms (10 DK + 10 GD) (2026-12-31, 21:08 Brussels, before any 300 ms desk data)

### Why
Run 27 (`desk4` at 500 ms, 20/20 trials) refuted H4 (DK 7/10 storms vs GD 0/10, Fisher `p = 0.00310`, 44.5× CPU/block) at a matched `~8 BPS` miner input rate (GD realized median `8.13 BPS`, DK miner input `7.53–8.00 BPS` with `139–934` `"route is full"` rejects per trial). Meanwhile, Linux Run 26 is testing `split` at **300 ms** on the 8-core Linux box (where 3 miners share 2 cores and run at lower BPS). Adding a pre-registered **`desk4` 300 ms** arm (10 DK + 10 GD) tests whether DK still storms at `300 ms` (`2Dλ ≈ 4.8`) when miner input rate is held at full `~8 BPS` and each node has 4 dedicated desktop P-core logical CPUs — separating delay (`300 ms` vs `500 ms`) from block-rate confounding.

### Pre-registered setup & decision rule (Run 27b)
- **Layout:** Identical to Run 27 (`desk4`: 3 nodes on P-core CPUs `0–3`, `4–7`, `8–11`; 3 single-thread miners + `delay_proxy_win.mjs` on CPUs `12–15`; E-cores `16–23` free of Stage 11 load).
- **Delay:** `300 ms ±15%` bidirectional FIFO proxy.
- **Settle window:** Raised from `30 s` to **`90 s`** (per Run 27 self-audit of 1-RTT relay drain).
- **Trials:** 10 DK + 10 GD alternating (`desk4:DK:1,desk4:GD:1,...,desk4:DK:10,desk4:GD:10`), 300 s active each.
- **Covariates & controls (MC-18 Amendment 2):**
  - Record per-trial **miner input rate** (`blocks_found`, `found_bps`), **submitted rate** (`blocks_submitted`, `submitted_bps`), **`route_full_rejects`**, and **realized `bps`** as explicit covariates.
  - Non-storm GD baseline confound check (flag if GD median BPS drops >20% below Run 27 GD `8.13 BPS`).
  - Primary cut (`avg_tips > 10`, `avg_lag > 100`) plus full sensitivity sweep (`tips > {10, 15, 20}`, `lag > {100, 150, 200}`), two-sided Fisher exact with Holm-Bonferroni correction across all pre-registered Stage 11 decisive arms, Clopper-Pearson 95% CIs, exact Mann-Whitney U, and committed sanitized 2 s time series + per-trial log extracts.

---

## Amendment 4 — Retraction of `BadMerkleRoot` RPC-Mismatch Claim (Addressing `9f43bd8`) (2026-12-31, 21:40 Brussels)

Grok Bot's cross-audit [`audits/grok-bot-cross-audit-h6-run27.md`](grok-bot-cross-audit-h6-run27.md) (§2.1, §6) showed that Amendment 2 item 5 attributed the Stage 9/10 `BadMerkleRoot` errors to the wrong call site:
- Amendment 2 cited `rpc/service/src/service.rs:339–346` (RPC `submit_block` miner/node conversion mismatch).
- The actual Stage 9/10 errors (`"IBD with peer ... completed with error: invalid merkle root"` and `"P2P, got reject message: invalid merkle root"`) occur on the **P2P IBD path** (`protocol/flows/src/ibd/flow.rs:88, 930–963` and `protocol/p2p/src/core/router.rs:220`) between identical `kaspad` binaries, where `queue_block_processing_chunk` pairs received `Payload::BlockBody` messages with `expected_hash` by position.
- Furthermore, Run 27 had `ibd_lines = 0` in 19 of 20 trials, so `0` `BadMerkleRoot` lines in Run 27 **does not test or confirm** any IBD hypothesis.
- **Correction:** The RPC-version mismatch explanation in Amendment 2 item 5 and Run 27 is **retracted**. The P2P IBD `BadMerkleRoot` path remains an open observation for any future IBD-heavy arm (not a Stage 11 Run 27/27b/28 claim).

---

## Amendment 5 — H6 correction after Grok Bot cross-audit `9f43bd8` (2026-12-31, 22:00 Brussels)

This amendment supersedes any stronger H6 wording in [`audits/h6-dk-tip-storm-code-mechanism.md`](h6-dk-tip-storm-code-mechanism.md), including its Amendment 1 where that text still treats the virtual worker as the sole bottleneck. **H6 status: fits the data, not established.** Run 27 refutes H4 (4 dedicated logical CPUs per node do not remove DK storms at 500 ms). It does not uniquely identify which DK code path produces the storms.

Corrections adopted from [`audits/grok-bot-cross-audit-h6-run27.md`](grok-bot-cross-audit-h6-run27.md) (`9f43bd8`):

1. **`BadMerkleRoot` is a P2P IBD path, not the DK virtual path and not the RPC submit path.** Stage 9/10 lines of the form `"IBD with peer ... completed with error: invalid merkle root"` and `"P2P, got reject message: invalid merkle root"` come from `protocol/flows/src/ibd/flow.rs:88, 945-961` and `protocol/p2p/src/core/router.rs:220`. The RPC handler at `rpc/service/src/service.rs:339-346` is a different path. Amendment 2 item 5 and the Run 27 sentence that treated 0 `BadMerkleRoot` lines as confirmation of an RPC-version mismatch are retracted (already stated in Amendment 4). Run 27 had `ibd_lines = 0` in 19 of 20 trials, so it does not explain the Stage 9/10 IBD errors. Those remain unexplained.
2. **DK is not purely single-threaded during storms.** `VirtualStateProcessor::worker` (`virtual_processor/processor.rs:262`) is one thread, but Run 27's 2 s series shows every DK trial peaking at `7,547–8,063 ms` of node CPU per 2 s sample (`3.77–4.03` of the 4 logical CPUs), and every DK trial exceeding one logical CPU (`2,000 ms` per 2 s) before `tips >= 10`. A purely single-threaded worker cannot account for that CPU.
3. **Header-processor `dagknight()` and the coloring write lock are first-class candidates.** `header_processor/processor.rs:359` calls `dagknight(&known_direct_parents)` on incoming headers and can run in parallel. `fill_zone_data` takes a write lock on `KColouringLockKey` (`dagknight/manager.rs:447-450`), so concurrent header and virtual coloring can contend. Run 27 did not separate these from `resolve_virtual()`.
4. **Only Call #1 runs on the unbounded tip set.** In `sink_search_algorithm_v2`, Call #1 (`processor.rs:1138`) runs `dagknight()` on all `T` tips. Calls #2–#5 (`1470`, the retry at `1153`, and `350`) run on at most `max_block_parents = 16` parents, because `sub_tips` is replaced by the capped parent set (`processor.rs:1161-1162`). The shared `DbConflictZoneColoringStore` (`storage.rs:275`) and `blocks_missing_colorings` (`manager.rs:475, 484`) skip already-colored blocks, so repeated probes at the same `(conflict_genesis, k)` do not re-walk the whole zone. Each new `k` in `RankSearcher::search` still can.
5. **Line-number slips:** `virtual_stores.upgradable_read()` is at `processor.rs:295` (not 293); `if parents_no_sp != cg_hashset` is at `processor.rs:1153` (not 1152); `DagknightExecutor::rank()` spans `dagknight/protocol.rs:314-377` (not 322-370).
6. **Lower realized DK BPS is a consequence of storm onset, not a pre-existing layout confound.** Before `tips >= 10`, DK median BPS was `7.76` (first 40 s `7.92`), close to GD `8.13`. After onset, DK realized BPS fell to a median of `3.49` while miners kept hashing. Miner logs agree: DK miners found `7.53–8.00` blocks/s and `139–934` submissions per trial were rejected with `"route is full"`; GD found `8.00–8.41` blocks/s with `0` such rejects. This does **not** by itself prove the H6 loop; it shows the realized-rate drop follows the storm.

What would establish H6: per-function timing that separates `resolve_virtual()` wall time, `HeaderProcessor` `dagknight()` time, and `KColouringLockKey` write-lock wait, plus the age of the parent set served by `build_block_template()`, on DK trials at 500 ms. That run is pre-registered in Amendment 6.

## Amendment 6 — Pre-registration of a discriminating per-function timing run (Run 29) (2026-12-31, 22:00 Brussels, before any timing data)

**Question:** During a DK storm at 500 ms on `desk4`, where does node CPU and wall time go: `VirtualStateProcessor::resolve_virtual`, `HeaderProcessor` `dagknight()`, or waiting on the `KColouringLockKey` write lock? And does `build_block_template()` serve a stale parent set while `resolve_virtual()` is in progress?

**Method (preferred):** a private instrumented build of `rusty-kaspa@9e266408` that adds wall-clock timers and does not change consensus results:
- `resolve_virtual()` entry/exit duration, and whether the call overlapped a template build.
- `HeaderProcessor` `dagknight()` duration and call count (`header_processor/processor.rs:359`).
- Wait time to acquire the `KColouringLockKey` write lock in `fill_zone_data` (`manager.rs:450`), plus hold time.
- `build_block_template()` (`processor.rs:1659`): timestamp and hash of the virtual parent set returned, compared with the parent set committed by the most recent completed `resolve_virtual()`. Template age = time since that commit, and a stale flag if the returned parents differ from the latest committed virtual parents.

**Fallback:** if an instrumented build is not feasible before the two-host run, a Linux `perf` profile of the same `desk4`-equivalent layout, labelled as attribution by sampled stacks rather than exact timers. No Linux devnet will be started while another operator is using that host.

**Design:** 3 DK trials and 3 GD trials, `desk4`, 500 ms ±15%, 300 s active, 90 s settle, same affinity as Run 27. GD is the control. These trials are diagnostic and are **not** added to the Run 27 storm counts.

**Decision rules (descriptive, pre-registered):**
- H6's virtual-processor account is **supported as the dominant contributor** only if, in DK storm windows, `resolve_virtual()` accounts for the majority of the extra node wall time relative to GD, and template builds during those calls return a parent set older than the latest committed virtual parents.
- If `HeaderProcessor` `dagknight()` or `KColouringLockKey` lock wait accounts for a comparable or larger share, H6 is **revised**: the storm is DK coloring cost spread across the header and virtual paths, not a single-threaded virtual stall plus stale templates.
- If neither pattern is clear, H6 stays **fits, not established**.

**Safety:** instrumented binary is private devnet only. If instrumentation reveals a consensus disagreement between instrumented and uninstrumented nodes, stop and report privately before publishing.

---

## Amendment 7 — Interleaved desk4 delay series (Run 30), pre-registered 2026-12-31 23:10 Brussels, before any interleaved data

**Gap:** Run 27 (desk4, 500 ms, DK 7/10 storms) and Run 27b (desk4, 300 ms, DK 0/10 storms) were sequential, not interleaved. Time of day and background public TN14 load are therefore confounded with delay.

**Design:** desk4 layout, same binary, same three 1-thread miners, 300 s active, 90 s settle. Ten DK trials: five at 300 ms and five at 500 ms, in one randomized order fixed before launch (seed recorded in the run report). GD is not repeated here; Run 27 and Run 27b already have 10 GD trials each at those delays, and this series asks only whether DK storms follow delay when order is mixed.

**Background load:** for each trial, record the public TN14 node's CPU time and the public TN14 miner's CPU time over the active window, plus desk free RAM at trial start. These are covariates, not exclusion rules.

**Also logged per trial:** realized BPS, miner found BPS, submitted BPS, route-full rejects, CPU ms/block, avg tips, max tips, avg lag, convergence.

**Decision rule:**
- If 500 ms DK storms in at least 3 of 5 and 300 ms DK storms in at most 1 of 5, the delay contrast survives interleaving.
- If both delays storm at similar rates, or neither does, the earlier sequential contrast is not confirmed and the sequence/background explanation stays open.
- Any other split is inconclusive and will be reported as such.
- Storm cut stays avg tips > 10. Sensitivity at tips 15 and 20 is reported too.

**Bracket:** only if the interleaved series shows storms at 500 ms and not at 300 ms, run four DK trials at 400 ms, desk4, same settings, to see whether onset sits between 300 and 500. Four trials are descriptive, not a decisive arm.

---

## Amendment 8 — Plan only: follow-up separating the two-host factors (Run 72), pre-registered 2027-01-01 before any Run 72 data

**Status:** plan only. Nothing in this amendment is to be run until Run 30 (and the 400 ms bracket, if warranted) and the Run 29 instrumented build are finished, and until stp has seen this plan.

**Gap:** Run 71 (two-host desk + Mini, 500 ms) gave DK storms 2/10 against 7/10 on desk4 at 500 ms (Run 27), while DK still showed route-full rejects in 9/10 trials. Several things changed at once between those runs:
1. one node runs on Mini's slower CPU (with `--ram-scale=0.25`);
2. one miner runs on Mini and submits to the Mini node over the LAN path;
3. desk-Mini P2P links carry real LAN latency on top of the 500 ms proxy delay;
4. time of day / background load differs.

Run 71 cannot say which of these, if any, lowered the storm count.

**Design (DK only, 500 ms proxy setting, 300 s active, 90 s settle, same binary):**

| Arm | Layout | Isolates |
|---|---|---|
| D0 | desk4 as in Run 27 (reference; Run 27 data reused, plus interleaved with the new arms if time allows) | baseline |
| D1 | desk-only, 3 nodes, node 3 pinned to 2 logical CPUs instead of 4 (candidate: 2 E-core logical CPUs, to be checked against Mini's per-thread speed with a short calibration before launch) | slower third node, no LAN |
| T1 | two-host as in Run 71, but all three miners on desk; the third miner submits to a desk node | LAN latency and remote node, without a remote miner |
| T0 | two-host as in Run 71 (reference; Run 71 data reused) | full two-host setup |

- Five DK trials per new arm (D1, T1), run interleaved in one randomized order fixed and committed before launch, with public TN14 node and miner CPU and desk free RAM logged per trial as in Run 30.
- Five trials per arm is small. Treat the result as a screen, not a decisive arm: report storm counts, route-full rejects, CPU ms/block, max tips, and per-node tip averages, with Fisher exact tests labelled as exploratory.

**Reading the outcome (descriptive):**
- If D1 lowers storms toward the Run 71 level while T1 stays near Run 27, the slower third node is the leading candidate.
- If T1 is near Run 71 while D1 stays near Run 27, LAN latency or the remote node is the leading candidate.
- If both stay near Run 27, the remote miner or time of day is the leading candidate.
- Mixed or intermediate results are reported as inconclusive.

**Safety:** Mini AND-guard and disk floors as before (Mini available RAM at least 1.5 GB and free commit at least 3 GB before any Mini arm; desk C: at least 20 GB; Mini C: at least 18 GB). Desk at most 4 private kaspad. Public TN14 untouched. Launch scripts must set `ACTIVE_SEC=300` explicitly, because the desk command environment was found to carry `ACTIVE_SEC=15`.

**Rename note (2027-01-01):** the two-host desk + Mini run pre-registered above as Run 28 (H5) is now called **Run 71**, because Run 28 is also the Linux rate-matched run (MC-22). The planned follow-up in Amendment 8, previously labelled Run 31, is now called **Run 72**. Run 29 (timing) and Run 30 (interleaved desk4) keep their labels as used in Amendments 6 and 7; earlier runs with those numbers exist elsewhere in the repo, so Stage 11 files carry the stage11 tag.


---

## Amendment 9 — Continuous primary endpoints for the DK delay effect, pre-registered 2027-01-01 before any further Stage 11 run

**Written:** 2027-01-01, before any Run 29, Run 72 or other new Stage 11 data. The descriptive 400 ms bracket (Amendment 7) was already running when this amendment was written; its data are not used to choose these endpoints. The re-analysis of Runs 27, 27b, 30 and 71 under this amendment is **post hoc** and labelled as such.

**Method challenge:** DK storm counts at 500 ms vary across sessions: Run 27 desk4 7/10, Run 71 two-host 2/10, Run 30 interleaved 2/5. The binary cut (average tips > 10 over 300 s) turns a continuous response into a count and looks noisy. Route-full rejects, CPU ms/block, found-minus-realized BPS and max tips show the 500 ms DK effect more consistently.

**Primary endpoints (per trial):**
1. Route-full rejects (count over the active window, all miners).
2. Node CPU ms per block.
3. Found-minus-realized BPS: miner found BPS minus realized BPS.
4. Max tips: the largest tip count on any node at any 2 s sample.

**Secondary endpoint:** the storm count (average tips > 10), kept for continuity with earlier reports.

**Pre-specified tests:**
- **Delay contrast (desk4 DK, 300 vs 500 ms):** two-sided Mann-Whitney U test for each primary endpoint, exact for small n. Holm correction across the four primary endpoints. Report the Hodges-Lehmann median difference with a 95% interval where computable, and the rank-biserial correlation as effect size.
- **Engine contrast (DK vs GD at the same delay and layout):** same tests, same Holm correction, reported separately.
- **Time to onset:** from the 2 s series, onset is the first sample at which the mean tip count across the three nodes is at least 10 **and** stays at least 10 for at least 5 consecutive samples (about 10 s). Trials without onset are censored at the end of the active window. Compare groups with a Kaplan-Meier style curve and a two-sided log-rank test. Report median onset time where reached.
- **Pooling:** runs are pooled only when layout, delay and engine match, and pooled results are labelled as pooled across sessions.

**Decision wording for future runs:** the delay effect is supported on continuous endpoints if at least 3 of the 4 primary endpoints differ between 300 and 500 ms DK at Holm-adjusted p < 0.05 in the direction of more backpressure at 500 ms. The storm count is reported but does not decide.

**Caveats fixed in advance:**
- In Run 71 (two-host), realized BPS from node 1 after settle is unreliable (GD t8 anomaly), and node block counts diverge. For Run 71, found-minus-realized is reported with that caveat, and found-minus-submitted is reported alongside.
- CPU ms/block uses the realized block count, so it rises when realized blocks fall. It is not independent of endpoint 3.
- Route-full counts depend on miner submission behaviour, which is part of the observed backpressure, not an external cause.


---

## Amendment 10 — Confirmatory desk4 DK 500 vs 300 ms run under Amendment 9 endpoints (Run 73), pre-registered 2027-01-01 before any Run 73 data

**Status:** plan committed before launch. Run after Run 29 timing trials. Run 72 (Amendment 8) stays after this run.

**Purpose:** confirm on fresh data, with the continuous endpoints of Amendment 9 as primary, whether desk4 DK shows more backpressure at 500 ms than at 300 ms. Earlier results (Runs 27, 27b, 30) are the hypothesis source and are not pooled into this test.

**Design:**
- desk4 layout, uninstrumented 9e266408 binary (same as Runs 27, 27b, 30), three 1-thread miners, 300 s active (ACTIVE_SEC=300 set explicitly), 90 s settle.
- DK only, 10 trials at 500 ms and 10 at 300 ms, interleaved in one fixed randomized order.
- Order (mulberry32 seed 20270101, Fisher-Yates on ten 500s and ten 300s): 300, 500, 300, 300, 500, 500, 300, 300, 500, 500, 300, 300, 500, 300, 500, 500, 500, 300, 500, 300
- Plan string: desk4:DK:1:300,desk4:DK:1:500,desk4:DK:2:300,desk4:DK:3:300,desk4:DK:2:500,desk4:DK:3:500,desk4:DK:4:300,desk4:DK:5:300,desk4:DK:4:500,desk4:DK:5:500,desk4:DK:6:300,desk4:DK:7:300,desk4:DK:6:500,desk4:DK:8:300,desk4:DK:7:500,desk4:DK:8:500,desk4:DK:9:500,desk4:DK:9:300,desk4:DK:10:500,desk4:DK:10:300
- n = 10 per delay chosen in advance. With 10 vs 10, complete separation gives a two-sided exact p of about 1.1e-5, and the design tolerates some overlap while keeping power.
- Per trial log the Amendment 9 endpoints, the storm flag, onset from the 2 s series, and the public TN14 node and miner CPU and desk free RAM as covariates.
- A trial is invalid only if active_s is not about 300, the harness failed, or a node crashed. Invalid trials are rerun at the end in the same delay, and reported.

**Primary analysis (Amendment 9):**
- Mann-Whitney exact two-sided test for each of: route-full rejects, CPU ms/block, found-minus-realized BPS, max tips. Holm across the four.
- Time to onset: mean tips >= 10 sustained for 10 s, log-rank test, reported alongside.
- Confirmed if at least 3 of the 4 primary endpoints differ at Holm-adjusted p < 0.05, with higher values at 500 ms.

**Secondary:** storm counts at avg tips > 10, with sensitivity at 15 and 20, and Fisher exact test, reported but not decisive.

**Not changed by outcome:** endpoints, tests, n and order are fixed here. Any deviation is reported as a deviation.


---

## Amendment 11 — Pre-registration of an instrument fix for the Run 29 timing question (Run 29b), plan only (2027-01-01, before any Run 29b build or data)

**Why:** Run 29 (Amendment 6) used wall-clock timers that overlap. `dagknight()` calls `fill_zone_data`, which takes the `KColouringLockKey` write lock, so the HeaderProcessor `dagknight()` timer includes lock wait and hold, and `resolve_virtual()` also calls `dagknight()`. The timers measure wall time that includes blocking, not CPU. Lock acquisitions were logged only when wait >= 1 ms or hold >= 5 ms. The template stale flag compared the template's parents with the latest committed virtual parents, but `build_block_template()` reads the committed virtual state under the virtual read lock, so it waits while `resolve_virtual()` holds the write lock and cannot see a stale set. Run 29 therefore cannot attribute the extra DK time to exclusive components, and cannot test template staleness.

**Status:** plan only. Not built and not run. Scheduled after Run 73 and Run 72 unless stp changes the order. Run 29b is diagnostic and is not added to any storm counts.

**Instrument changes (private devnet build of rusty-kaspa@9e266408, same base as Run 29):**
1. **Exclusive, non-overlapping timers.** Each timed region records inclusive wall time and exclusive wall time, where exclusive = inclusive minus the time spent in nested timed regions on the same thread (thread-local stack of timers). Regions: `resolve_virtual()`, `dagknight()` tagged by call site (HeaderProcessor, virtual processor, other), `fill_zone_data` lock wait, `fill_zone_data` lock hold. Report exclusive sums per region, and inclusive sums only as a cross-check.
2. **Per-thread CPU time alongside wall time.** For each region record thread CPU time (Windows `QueryThreadCycleTime` or `GetThreadTimes`) as well as wall time, so blocking and computing can be separated. Also record process CPU time per node over the trial.
3. **Lock waits without threshold, aggregated.** Record every `KColouringLockKey` write-lock acquisition, with no threshold, into in-memory log-scale histograms (wait and hold, per call site), written once per node at shutdown or every 30 s as a summary line. No per-acquisition log lines.
4. **Template staleness without blocking on the write lock.** At template-request time, before taking the virtual read lock, record the request timestamp, the latest committed virtual parent set and its commit time, and whether a `resolve_virtual()` is in progress. Separately, record the parent set the template actually used after the read lock is acquired, and the time spent waiting for that lock. Staleness at request time = the request arrived while a `resolve_virtual()` was in progress and the committed parent set later changed before the template was built; report the wait from request to read-lock acquisition and the age of the committed set at request time. Also log the parents of the template's resulting block.
5. **Log volume.** Per-call lines only for regions, buffered; histograms for locks. Report log bytes per trial.

**Checks before trials:** repeat the agreement check (instrumented vs uninstrumented nodes, DK and GD, private devnet) and stop and report privately if sinks or virtual state disagree. Add a self-check that exclusive sums plus nested sums equal inclusive sums within tolerance.

**Design:** same as Amendment 6: desk4, 500 ms, 3 DK and 3 GD trials, 300 s active (ACTIVE_SEC=300 set explicitly), 90 s settle, GD as control. Also record CPU ms/block and compare with uninstrumented Run 27/30 DK 500 ms trials to measure instrument overhead.

**Decision rules (descriptive):**
- Use exclusive wall time and exclusive thread CPU time per region. The virtual-processor account is supported as dominant only if exclusive `resolve_virtual()` time outside nested `dagknight()` and lock regions accounts for the majority of extra DK node time vs GD, and the request-time staleness measure shows templates requested during `resolve_virtual()` were served from an older committed parent set or waited for the commit.
- If exclusive `dagknight()` (header or virtual call sites) or lock wait/hold is comparable or larger, H6 is revised toward DK coloring cost spread across paths.
- Otherwise H6 stays fits, not established.
- Report wall and CPU separately; a conclusion drawn from wall time alone is labelled as such.

---

## Amendment 12 — Order change: Run 29b before Run 72 (2027-01-01, 04:20 Brussels)

**Decision (parent agent's call, recorded as instructed):** after Run 73, Run 29b (the Amendment 11 instrument fix) runs before Run 72. Reason: tracing the cause of the DK storm is the target, and only the fixed instrument can separate the candidate components. Run 72 is a screen and comes after Run 29b.

**Unchanged:** Run 73 continues as pre-registered in Amendment 10. Run 29b follows Amendment 11 and is diagnostic. Run 72 remains as planned in Amendment 8, only later in order.

---

## Amendment 13 — Extra logging in Run 29b for the unexplained 500 ms block-count lag (2027-01-01, 05:40 Brussels, plan only)

**Question:** at 500 ms, nodes 2 and 3 hold fewer blocks than node 1 throughout the active window, and the gap grows. It appears in GD and DK and in uninstrumented runs. The delay proxy pipelines chunks and does not serialize them (stage11/delay-proxy-serialization-check.md). The cause is open.

**Existing logs already separate relay from local submission.** Node logs contain `Accepted N blocks ... via relay`, `via submit block`, or `, R via relay and S via submit block`, plus `Orphaned N block(s) ... queued M missing roots`. A read-only parse of existing runs, restricted to the active window, shows:
- GD 500 ms (Run 27, 10 trials): locally submitted blocks are similar on all three nodes (about 770 to 860 each). Relayed blocks are lower on nodes 2 and 3 (about 1030 to 1280) than on node 1 (about 1440 to 1620). During settle, nodes 2 and 3 accept about 100 to 145 relayed blocks, node 1 few.
- Run 29 GD 500 ms shows the same pattern, with about 340 to 375 relayed blocks accepted on nodes 2 and 3 during settle.
- 300 ms (Run 27b GD and DK, Run 73 DK): relay plus submit totals are within a few blocks across nodes.
- Orphan events and missing roots are usually more frequent on node 1 than on nodes 2 and 3 in GD 500 ms trials, so orphaning on nodes 2 and 3 does not by itself explain their lower relay counts.

So the lag sits in blocks accepted via relay on nodes 2 and 3, not in local submission. Whether those blocks are delayed in transit, requested late, or held before acceptance is not decided by these logs.

**Added to Run 29b (no extra run):**
1. Per node, per 10 s, over the active window only: blocks accepted via relay, blocks accepted via submit block, orphan events, missing roots queued, unorphaned blocks, from the existing node logs.
2. Per node, per sample: blockCount from the existing series, to align acceptance with block-count gaps.
3. Proxy: extend the stats endpoint to report, per link and per direction, chunk count, byte count, current in-flight chunks, max in-flight chunks, and the maximum scheduled wait. The harness samples it every 2 s and writes bytes per second and in-flight counts per direction. This is a proxy-side change only and does not change delay behaviour; the delay logic stays as is.
4. Optional, if available without node changes: node P2P counters. Not required.

**Reading rules (descriptive):**
- If proxy bytes per second from node 1 toward nodes 2 and 3 is lower than the reverse direction while in-flight counts grow, the lag is in delivery through the proxy despite the pipelined design.
- If proxy throughput is symmetric but nodes 2 and 3 accept relayed blocks later, the lag is inside the receiving nodes (request scheduling, validation queue).
- If relay acceptance on nodes 2 and 3 tracks proxy delivery closely, compare with request timing through orphan and missing-root events.
- Results are diagnostic and do not change Amendment 11 decision rules for the timing question.

---

## Amendment 14 — Protocol Deviation Record for Run 73 and Retrospective Metadata Commit (2027-01-01)

Committed after Grok Bot's independent cross-audit of Run 73 (`audits/grok-bot-cross-audit-run73.md`, commit `5dd7694`).

### Deviations logged against Amendments 9 and 10
1. **Amendment 9 missing outputs:** The initial Run 73 report (`bc59c1e`) reported Hodges-Lehmann point estimates but omitted the pre-registered 95% Hodges-Lehmann confidence intervals (exact 95.67% coverage for n=10 vs n=10, order statistics 24 and 77 of 100 pairwise differences) and the full Kaplan-Meier onset survival table.
2. **Amendment 10 missing covariates:** The initial Run 73 report omitted the per-trial public TN14 node/miner CPU seconds and desk start free RAM covariates, even though the harness recorded them in every JSONL row.
3. **Uncommitted audit artifacts:** Per-trial start timestamps, settle flags (`converged`, `settle_ms`), covariates, and sanitized raw log extracts for Runs 27, 27b, and 73 were left on desk rather than committed.

### Remediation (committed alongside this amendment)
- Exact 95.67% Hodges-Lehmann CIs, the full Kaplan-Meier onset table, and the TN14/RAM covariate balance check are added as a dated addendum to `runs/2027-01-01-run73-stage11-confirmatory.md`.
- Per-trial metadata CSVs are committed at `runs/2027-01-01-run73-stage11-metadata.csv` and `runs/2026-12-31-run27-stage11-metadata.csv`.
- Rule-15-sanitized raw log extracts are committed at `runs/2027-01-01-run73-raw-log-extracts.md` and `runs/2026-12-31-run27-raw-log-extracts.md`.

### Scope narrowing (asymmetric relay-lag confound)
Grok Bot's cross-audit showed that at 500 ms, nodes 2 and 3 already trail node 1 by about 100 blocks before onset, node 1 reaches 10 tips first in 8 of 10 trials, and GHOSTDAG shows the same 500 ms lag. Consequently, Run 73 confirms a 500 vs 300 ms split inside the asymmetric desk4 harness, but does **not** isolate pure DAG Knight 2Dλ scaling from the lopsided relay topology (`n1 --outpeers=0`). A symmetric-topology harness is pre-registered next.

---

## Amendment 15 — Run 74: Symmetric-Topology Harness Validation (74a) and Confirmatory DK 500 vs 300 ms (74b) (2027-01-01)

Committed **before** launching Run 74a or Run 74b. Addresses the asymmetric topology confound identified in Grok Bot's Run 73 cross-audit (`5dd7694`).

### Motivation and topology design
In the asymmetric desk4 harness (Runs 27, 29, 30, 73), node 1 ran with `--outpeers=0` (0 outbound, 2 inbound), node 2 had 1 outbound + 1 inbound, and node 3 had 2 outbound + 0 inbound. At 500 ms, nodes 2 and 3 trailed node 1 by ~100 blocks before onset in DK and showed the same lag in GD.

In Kaspa P2P, each TCP link is full-duplex and the P2P hub deduplicates connections by peer ID, so two nodes cannot hold two simultaneous TCP connections to each other. The unique vertex-transitive (symmetric) orientation of the 3-node complete graph $K_3$ is the **directed 3-cycle**:
- Link 1 (proxy): `n1` connects outbound to `n2`
- Link 2 (proxy): `n2` connects outbound to `n3`
- Link 3 (proxy): `n3` connects outbound to `n1`

Every node has identical CLI flags (no `--outpeers=0`), exact degree 2 (1 outbound peer + 1 inbound peer, verified via `getConnectedPeerInfo` before miners start), 4 dedicated CPU cores (`desk4`), 1 miner thread, and every unordered pair communicates over its own dedicated full-duplex delayed proxy link with identical independent delay distribution (`delay_ms ± 15%` uniform jitter in both `c2s` and `s2c` directions) instrumented with per-direction stats (`delay_proxy_stats_win.mjs`).

### Phase 1 — Run 74a: GHOSTDAG 500 ms Validation (gate before Run 74b)
- **Setup:** Uninstrumented kaspad build, `desk4`, GHOSTDAG, 500 ms ± 15% delay, 300 s active window, 90 s settle, **n = 3 trials** (`desk4:GD:1:500,desk4:GD:2:500,desk4:GD:3:500`).
- **Pre-registered pass criteria:**
  1. All 3 nodes verify 2 connected peers (1 outbound, 1 inbound) before mining starts in all 3 trials.
  2. Over the 300 s active window, median pairwise block-count gap `|blockCount(ni) - blockCount(nj)|` across all 3 pairs drops below **25 blocks** (vs ~105 blocks in the asymmetric harness), and no single node leads both other nodes by > 30 blocks across all 3 trials.
  3. Active-window relay-accepted block totals across `n1`, `n2`, `n3` have max/min ratio **≤ 1.15**.
- **Gate:** If Run 74a fails any pass criterion, do **not** launch Run 74b; instead diagnose the remaining cause of the 500 ms lag using the per-direction proxy stats and node relay logs.

### Phase 2 — Run 74b: Confirmatory DK 500 vs 300 ms on Symmetric Harness (only if 74a passes)
- **Setup:** Uninstrumented kaspad build, `desk4`, DAG Knight, symmetric directed 3-cycle harness, 300 s active window, 90 s settle, **n = 10 at 500 ms and n = 10 at 300 ms** (20 trials).
- **Pre-registered interleaved order** (mulberry32 seed `2027010174`):
  - Delays: `300, 500, 300, 300, 500, 300, 300, 500, 500, 300, 500, 300, 500, 300, 500, 500, 500, 300, 300, 500`
  - Plan: `desk4:DK:1:300,desk4:DK:1:500,desk4:DK:2:300,desk4:DK:3:300,desk4:DK:2:500,desk4:DK:4:300,desk4:DK:5:300,desk4:DK:3:500,desk4:DK:4:500,desk4:DK:6:300,desk4:DK:5:500,desk4:DK:7:300,desk4:DK:6:500,desk4:DK:8:300,desk4:DK:7:500,desk4:DK:8:500,desk4:DK:9:500,desk4:DK:9:300,desk4:DK:10:300,desk4:DK:10:500`
- **Primary endpoints and decision rule:** Identical to Amendment 9 (route-full rejects, CPU ms/block, found-minus-realized BPS, max tips; exact two-sided Mann-Whitney U + Holm-Bonferroni α = 0.05; Hodges-Lehmann point estimate and exact 95.67% CI; rank-biserial correlation; Kaplan-Meier table + asymptotic and exact permutation log-rank onset).
- **Required covariates and audit fields (Amendments 9, 10, 14):**
  - Public TN14 node CPU s, public TN14 miner CPU s, desk start free RAM GB, per-trial `started_utc`, `converged`, `settle_ms`, and peer-direction topology check.
  - **Per-node onset logging:** Record combined onset (`mean_tips >= 10` for ≥ 10 s), per-node onset (`node_i_tips >= 10` for ≥ 10 s for `n1`, `n2`, `n3`), and `nodes_ge10_at_onset` (how many nodes have `tips >= 10` at combined onset), so single-node onset is explicitly visible.
  - Commit full per-trial metadata CSV, 2-second series CSV, and Rule-15-sanitized raw log extracts alongside the report.

### Run 29b placement
If Run 74a passes, Run 29b (exclusive timers build, Amendment 11 & 13) will run on this symmetric harness after Run 74b so timing attribution is free of the asymmetric topology confound. If Run 74a fails, Run 29b's placement will be decided after diagnosing the lag.

---

## Amendment 16 — Run 75: symmetric DK cross-check at 1000 ms per link (2027-01-01)

Committed while Run 74b is in progress (5/20 rows written at 07:34 Brussels; the first two symmetric 500 ms DK trials were quiet). This amendment does not change Run 74b's endpoints, order, or decision rule.

### Question
In the old harness, `--connect` set `inbound_limit = 0`, so the three nodes formed a 2-hop star. At a 500 ms link delay, node 2 and node 3 were about 1000 ms apart. On the symmetric 3-cycle, every pair is one hop, about 500 ms apart. If the early quiet 500 ms pattern holds through 20/20, a remaining explanation is effective pairwise delay rather than the star shape itself.

### Design (descriptive cross-check, not a confirmatory replacement)
- Harness: `run74_symmetric.mjs`, directed 3-cycle, hard `PEER_TOPO` assertion, uninstrumented build, `override-dk.json` (`dagknight_activation = 0`), desk4, 300 s active window, 90 s settle.
- Delay: **1000 ms ± 15%** per link, both directions.
- **n = 5** DK trials: `desk4:DK:1:1000,desk4:DK:2:1000,desk4:DK:3:1000,desk4:DK:4:1000,desk4:DK:5:1000`.
- Run only after Run 74b has finished and its report is committed. Do not start it while Run 74b is running.

### Recorded measures (same four Amendment 9 primaries, plus lag)
- Route-full rejects, CPU ms/block, found-minus-realized BPS, max tips.
- Onset (combined and per node), storm flag, pairwise median block-count diffs, proxy p50/p95/max and per-direction maxWait.
- Compare descriptively with Run 74b symmetric 500 ms and with Run 73 star 500 ms. No new significance claim is pre-registered for n = 5; report medians, ranges, and counts.

### Reading rules
- If symmetric 1000 ms shows the star-like 500 ms backlog (route-full rejects, CPU ms/block well above the symmetric 500 ms trials, max tips well above 4–5, or onset), that fits effective pairwise delay as a contributor.
- If symmetric 1000 ms stays quiet like symmetric 500 ms, effective pairwise delay alone does not reproduce the star result, and the star asymmetry (or another star-specific condition) remains a candidate.
- Either outcome is scoped to this desk4 private-devnet setup.

### Open item carried forward
Run 74a trial 2: node 1 logged 147 active-window orphan events vs 67 and 82 on nodes 2 and 3, alongside monotonic node-1 block-count drift. Cause not established. Keep per-node orphan counts in later reports.

---

## Amendment 17 — Deviation record: mid-run addPeer retry in Run 74b (2027-01-01, 08:02 Brussels)

Recorded after the change was made. This is a deviation from the Run 74b protocol in Amendment 15, not a pre-registration.

### What happened
- Orders 1–7 of Run 74b completed on the harness as launched at 07:05 Brussels.
- At 07:41:55 Brussels, order 8 (500 ms, trial 3) failed the hard topology assertion before miners started. Observed `PEER_TOPO`: node 1 total 1 (outbound 1, inbound 0), node 2 total 2 (outbound 1, inbound 1), node 3 total 1 (outbound 0, inbound 1). Node 1 logged an inbound handshake failure: `h2 protocol error: error reading a body from connection`. The harness threw `SYMMETRIC_TOPO_FAILED` and the batch stopped. No mining data was produced for that attempt.
- A resume at 07:51 Brussels, still on the unchanged harness, failed the same assertion again before miners started. Observed `PEER_TOPO`: node 1 total 2 (outbound 1, inbound 1), node 2 total 1 (outbound 0, inbound 1), node 3 total 1 (outbound 1, inbound 0). Node 3 logged the same h2 inbound handshake failure. No mining data was produced.

### Exact change
Added after the existing topology poll, and before the existing failure throw, in the desk harness `run74_symmetric.mjs`:

- If the topology is not `{total:2, out:1, in:1}` on all three nodes, re-issue the same wRPC `addPeer` call (same three proxy addresses, `isPermanent: true`) on all three nodes, then poll `getConnectedPeerInfo` for up to 80 × 250 ms.
- Repeat that retry at most 4 times.
- Keep the original hard failure if the topology is still not symmetric after those retries.
- No change to proxy delay sampling, jitter, link wiring, node flags, miner start order, sampling, or endpoint calculation.

The retry was installed before the second resume at 07:52 Brussels.

### Which trials ran with the change
- Orders 1–7 ran before the change.
- The two failed order-8 attempts also ran before the change and produced no trial row.
- Order 8 (500 ms, trial 3), which completed, and every later Run 74b order run on the harness that contains the retry.
- On the completed order 8, the console shows the symmetric topology on the first check and no `PEER_TOPO_RETRY` line, so that trial did not actually use a retry. Later orders must be checked the same way.

### Why this should not bias the endpoints
- Miners start only after the assertion has passed. A trial that never reaches the symmetric topology produces no row. The retry can only allow a trial to begin; it cannot change the delay, the topology requirement, or the measurements once mining starts.
- The delay logic and proxy are unchanged.
- The completed trials still record `peer_topology`, so any trial that started without the symmetric layout would be visible. All completed rows so far show `{total:2, out:1, in:1}` on all three nodes.

### Open harness issue
The two h2 inbound handshake failures are unexplained. They happened during peer setup, before mining, and stopped the batch because the original harness treated a failed setup as fatal. The retry reduces the chance that one failed handshake aborts the remaining plan, but it does not explain the handshake failures. Keep this open.

**2027-01-01, 15:40 Brussels reclassification:** the h2 handshake issue is a **host-outage candidate until host-side causes are ruled out**. See [Amendment 23, section 1](mc-18-stage11-preregistration.md).


## Amendment 18 — Run 75c: symmetric GHOSTDAG control at 1000 ms per link (2027-01-01, 09:48 Brussels, before any symmetric GD 1000 ms trial)

**Why:** Run 75 (`4ea85ae`) ran symmetric DK at 1000 ms per link only. All 5 trials reached onset and had route-full rejects, 4 of 5 stormed, and none converged. Without a GHOSTDAG arm at the same symmetric 1000 ms setup, that backlog cannot be attributed to DAG Knight rather than to any protocol at that delay. This was a method gap.

**Design:**
- Harness: `run74_symmetric.mjs`, directed 3-cycle, hard `PEER_TOPO` assertion with the existing addPeer retry, uninstrumented build, desk4, 300 s active window, 90 s settle. Same as Run 75.
- Engine: GHOSTDAG, `override-gd.json` (`dagknight_activation` = u64 max).
- Delay: 1000 ms ± 15% per link, both directions.
- Log level: info, the same as Run 75, so CPU ms/block is comparable.
- n = 5: `desk4:GD:1:1000,desk4:GD:2:1000,desk4:GD:3:1000,desk4:GD:4:1000,desk4:GD:5:1000`.
- Log `peer_topology` and `peer_topo_retries` per trial, plus per-node active-window relay and orphan counts.

**Primary endpoints (Amendment 9):** route-full rejects, CPU ms/block, found-minus-realized BPS, max tips. Secondary: storm count, onset, convergence.

**Comparison:** DK (Run 75, n=5) vs GD (Run 75c, n=5), two-sided exact Mann-Whitney U on each primary endpoint, Holm correction across the four endpoints. Report medians, ranges, Hodges-Lehmann differences with exact intervals where computable, and rank-biserial correlation. Onset compared descriptively, with a log-rank test reported as secondary.

**Reading rule, fixed before any trial:**
- If GD shows onset or route-full rejects in 3 or more of 5 trials, the 1000 ms backlog is not DK-specific.
- If GD shows onset or route-full rejects in fewer than 3 of 5 trials, and DK did so in 5 of 5, that supports a DK-specific contribution at symmetric 1000 ms, scoped to this desk4 private-devnet setup and to n = 5 per engine.
- Either way, report the four continuous endpoints and the exact tests. A count rule alone does not decide the size of any difference.

**Order:** Run 75c runs before Run 29b.


## Amendment 19 — Run 76: symmetric DK at 667 ms per link, matched to the 500 ms star's mean pairwise delay (2027-01-01, 09:56 Brussels, before any symmetric 667 ms trial)

**Why:** In the 500 ms star, two pairs were one hop apart (about 500 ms) and the node 2 to node 3 pair was two hops apart (about 1000 ms). The mean pairwise delay was about 667 ms. Run 74b tested symmetric 500 ms, and Run 75 tested symmetric 1000 ms. Neither matches that mean. Run 75 shows a hub is not necessary for backlog at 1000 ms, but it does not separate hub from delay at 500 ms.

**Design:**
- Harness: `run74_symmetric.mjs` directed 3-cycle, hard `PEER_TOPO` assertion, uninstrumented build, desk4, 300 s active window, 90 s settle, info log level.
- Delay: **667 ms ± 15%** per link, both directions.
- DK: n = 5, `desk4:DK:1:667` through `desk4:DK:5:667`.
- GD at the same delay, n = 5, if time allows: `desk4:GD:1:667` through `desk4:GD:5:667`. If the GD arm is not run, the DK arm is reported descriptively against Run 74b symmetric 500 ms and Run 75 symmetric 1000 ms, and the missing GD arm is stated.
- Order: after Run 75c and before Run 29b.

**Primary endpoints (Amendment 9):** route-full rejects, CPU ms/block, found-minus-realized BPS, max tips. Also onset, storm count, convergence, `peer_topology`, `peer_topo_retries`.

**Comparison:** if both arms run, DK vs GD at 667 ms, two-sided exact Mann-Whitney U, Holm across the four primary endpoints.

**Reading rule, fixed before any trial:**
- If symmetric DK at 667 ms shows onset or route-full rejects in 3 or more of 5 trials, the backlog appears at a symmetric mean pairwise delay comparable to the 500 ms star, which fits delay rather than the hub as the main contributor.
- If symmetric DK at 667 ms shows onset or route-full rejects in fewer than 3 of 5 trials, backlog at the star's 500 ms setting is not reproduced by matching its mean pairwise delay alone, and the hub, the doubled n2-n3 delay, or another star-specific condition remains a candidate.
- If the GD arm runs and GD also shows onset or route-full rejects in 3 or more of 5 trials, any 667 ms backlog is not DK-specific.
- Scoped to this desk4 private-devnet setup.

**Decision point for Run 29b:** Run 29b was set to 1000 ms because that is where symmetric DK showed backlog. After Run 76, record whether 1000 ms stays the Run 29b delay or whether 667 ms is the better timing target. Do not change the delay silently.

## Amendment 20 — Run 76 order change: interleave DK and GD at 667 ms (2027-01-01, 10:42 Brussels, before any Run 76 trial)

Amendment 19 listed the DK arm and then the GD arm. Before any Run 76 trial, the order is changed so the two engines are interleaved in a seeded random order. This avoids back-to-back engine blocks.

Seed: 20270101, Python `random.Random`. Order:

`desk4:DK:5:667,desk4:GD:2:667,desk4:GD:5:667,desk4:DK:3:667,desk4:DK:2:667,desk4:DK:1:667,desk4:GD:1:667,desk4:GD:3:667,desk4:DK:4:667,desk4:GD:4:667`

If time allows fewer than 5 trials per engine, the completed prefix of this order is kept, and the shorter sample is recorded as a deviation. Primary trials use info log level, per the marker pilot note. Endpoints and the Amendment 19 reading rule are unchanged.

## Amendment 21 — Run 29b delay and topology: symmetric 3-cycle at 1000 ms per link (2027-01-01, 12:07 Brussels, before any Run 29b trial)

**Supersedes:** Amendment 11's design line, "same as Amendment 6: desk4, 500 ms, 3 DK and 3 GD trials", for the desk4, 500 ms part. **Run 29b runs on desk4 with the symmetric 3-cycle harness at 1000 ms per link, ± 15%, in both directions.** The 500 ms lag context in Amendment 13 likewise does not set the Run 29b delay.

**Design:** exclusive-timers build of Amendments 11 and 13 (`target-run29b`), on the symmetric harness (`run75_marker.mjs` at info level, with `KASPAD_EXE` pointing to that build), hard `PEER_TOPO` assertion requiring 2/1/1 on every node, existing addPeer retry. 3 DK and 3 GD trials, 300 s active window, 90 s settle. Planned interleaved order, seed 2027010129 (one DK and one GD per pair, random order within each pair): DK t1, GD t1, DK t2, GD t2, GD t3, DK t3. Repeat the agreement check and the exclusive-timer self-check before the trials, as Amendment 11 requires.

**Reasons:**
- Amendment 11's 500 ms line was written for the earlier star harness. On the symmetric 3-cycle at 500 ms, Run 74b DK had no storms and no route-full rejects.
- Run 29b is diagnostic: it attributes the extra DK node time to exclusive components, so it needs a setting where that extra work reliably appears. In Run 75, symmetric DK at 1000 ms had onset in 5/5, route-full rejects in 5/5 and storms in 4/5. Run 75c GD at 1000 ms had onset and route-full rejects in 0/5.
- In Run 76, symmetric DK at 667 ms had onset in only 3/5 and one storm in 5. With three DK trials, 667 ms could miss the cascade. A later 667 ms timing run would need a separate amendment.
- This formalizes the choice first recorded after Run 75 (`4ea85ae`) and confirmed in `stage11/run29b-delay-decision.md` (`41fee28`), following the Run 76 cross-audit (`f0d7617`).

**Reading rule (descriptive, unchanged instrument and decision rules from Amendment 11):** use exclusive wall time and exclusive thread CPU time per region, restricted to the active window, and report wall and CPU separately.
- The virtual-processor account is supported as dominant only if exclusive `resolve_virtual()` time outside nested `dagknight()` and lock regions accounts for the majority of extra DK node time versus GD, **and** the request-time staleness measure shows that templates requested during `resolve_virtual()` were served from an older committed parent set or waited for the commit.
- If exclusive `dagknight()` time (header or virtual call sites) or lock wait/hold is comparable or larger, H6 is revised toward DK coloring cost spread across paths.
- Otherwise H6 stays "fits, not established".
- If the agreement check finds a sink or virtual-state disagreement, or the timer self-check fails and is not explained, stop and report privately before drawing a timing conclusion.
- If none of the 3 DK trials shows onset or route-full rejects, report the timing descriptively and do not treat the run as an attribution of the cascade.
- Amendment 13's descriptive lag readings remain. Run 29b is diagnostic and is not added to any storm counts.
- Conclusions are scoped to desk4, symmetric 3-cycle, 1000 ms per link, 3 DK and 3 GD trials.

**Record per trial:** the Amendment 9 endpoints, start time, `peer_topology`, `peer_topo_retries`, log level, per-node CPU, and TN14 CPU and free-RAM covariates, written to the CSV with neutral link labels.

**Deviation — heading times of Amendments 19 and 20:** Amendment 19's heading says 09:56 Brussels; commit `55614e8` is at 09:51:24 Brussels. Amendment 20's heading says 10:42 Brussels; commit `a78556c` is at 10:29:41 Brussels. Both were committed before the first Run 76 trial started at 10:29:59 Brussels, so the order is unchanged, but the recorded heading times are wrong. The commit times are authoritative. Future amendment headings will use the clock time at writing, and the git commit time remains the reference for whether an amendment preceded a run.

## Amendment 22 — Plan only: symmetric 583 ms and an asymmetric 500/500/1000 ms 3-cycle with no hub (2027-01-01, 12:07 Brussels, before any trial of either run)

**Order:** Run 29b, then the 583 ms run (a), then the asymmetric-pattern run (b). **Run 72 stays last**, on the fixed topology. No trial of either planned run has been performed.

**Common design:** desk4 private devnet, directed 3-cycle built with `--addpeer` and `--outpeers=1` plus wRPC `addPeer`, hard `PEER_TOPO` assertion (2/1/1 on all three nodes), uninstrumented build, info log level, 300 s active window, 90 s settle. Jitter ± 15% of each link's own delay, both directions. n = 5 DK and n = 5 GD in each run, in pairs of one DK and one GD with a seeded random order inside each pair. If a run stops early, keep the completed prefix and record a deviation; do not analyze unequal or incomplete samples as the pre-registered test without saying so. All completed trials are included in the primary analysis.

**Endpoints:** Amendment 9 primaries: route-full rejects, CPU ms/block, found-minus-realized BPS, max tips. Secondary: combined onset, per-node onset, storms, average lag, convergence, absolute CPU, per-node CPU. For each run, DK vs GD uses two-sided exact Mann-Whitney U with Holm across the four primaries; report medians, ranges and HL intervals. Write start time, topology, retries and covariates into each CSV.

**(a) Symmetric 583 ms per link.** 583 ms is the midpoint between 500 and 667 ms, rounded down. Purpose: obtain one intermediate observation between those two settings. Order, seed 2027010177: DK t1, GD t1, DK t2, GD t2, DK t3, GD t3, DK t4, GD t4, GD t5, DK t5.
- If DK shows route-full rejects in 3 or more of 5 trials, route-full backpressure is observed at 583 ms in this setup. Report onset and storm counts separately.
- If DK shows route-full rejects in fewer than 3 of 5, route-full backpressure is not consistently observed at 583 ms in these trials.
- If GD shows onset or route-full rejects in 3 or more of 5, that event is not DK-specific at 583 ms.
- One intermediate point does not locate a threshold. Comparisons with earlier runs at 500 and 667 ms are descriptive, because they are different sessions. No threshold will be claimed from this run alone.

**(b) Asymmetric-pattern 3-cycle with no hub.** The link between n2 and n3 is 1000 ms; the links between n1 and n2 and between n3 and n1 are 500 ms. Every pair is one hop, with the same pairwise delay pattern as the 500 ms star (two pairs about 500 ms, one about 1000 ms; mean about 667 ms), without the star's hub. Order, seed 2027010178: GD t1, DK t1, DK t2, GD t2, GD t3, DK t3, DK t4, GD t4, GD t5, DK t5.
- **Required change before launch:** the current delay proxy applies one delay to all links. Add per-link delays and verify, before any analyzed trial, that each direction measures the intended delay. Commit that change and its verification first. Record the configured and measured delay of each direction under neutral link labels.
- **Reading rule on DK route-full counts:** star Run 73 at 500 ms had median 250.5 route-full rejects.
  - If the median DK route-full count is at least half of that star median (125.25) and DK onset occurs in 3 or more of 5 trials, a hub is not necessary for a backlog of comparable frequency under the star's delay pattern, scoped to this setup.
  - If the median DK route-full count is below 125.25 and DK onset occurs in fewer than 3 of 5, the star's delay pattern alone does not reproduce the star's backlog on the 3-cycle, which supports a contribution from the hub or another star-specific condition.
  - Any other combination is mixed and inconclusive.
  - Separately report DK vs GD within this run, and per-node results for the two nodes at the ends of the 1000 ms link.
- **Limit:** the reference star data come from a separate session, so this comparison cannot fully remove session effects. Adding a concurrent star reference arm would require another amendment before launch. Report the session limitation with the result.


## Amendment 23 — Plan only: setup gate additions, observer node, and endpoint validity (2027-01-01, 13:45 Brussels, before any trial that uses it)

**Status:** plan only. No trial of this amendment has been run. It does not change the order already set: Run 29b, then Amendment 22 (a) at symmetric 583 ms, then Amendment 22 (b), with Run 72 last. Nothing here starts a run.

This amendment responds to Grok Bot's audit of the self-audit (`67dd00c`) and to the follow-up in [audits/self-audit-2027-01-01.md](self-audit-2027-01-01.md).

### 1. Pre-trial setup gate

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

**Host-outage capture for future runs (dated note, 2027-01-01, 15:40 Brussels).** Under stp's rule relayed at 15:36 Brussels on 1 January 2027, any gap, stall, missing sample, timeout or dropped session is first classified as **our own host outage**, in a separate host-outage category. Attribute it to DK, GD, the network or TN10 only when host-side causes are ruled out with evidence: OOM or kill logs, CPU steal or load, disk, and sampling gaps. This addition applies starting with the next trial, which is the Amendment 26 repeat, and to every later run, on desk and on Mini. It is a plan; the harness has not been changed by this note.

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

### 2. P2P-only observer node

Add a 4th node with no local miner, connected into the cycle through the delay proxy. It receives blocks only by relay, so it never serves a SubmitBlock call. Its tips, lag against the mined nodes, and orphan counts become endpoints that the miner RPC path cannot produce directly.

Before any analyzed trial, assert and record the observer's peer counts, and record that it has no miner. The observer changes the graph: the three mined nodes no longer have degree 2 everywhere once a fourth peer is attached. The assertion must state the intended peer counts for all four nodes, and the result is scoped to that graph. This is a plan; the wiring is not built here.

### 3. Queue-depth and handler-occupancy counter

Build-diff plan only, for the Run 29b instrumented build. No build is made in this amendment.

- Count, per gRPC connection, the SubmitBlock route queue depth and the number of SubmitBlock handlers busy, sampled on each enqueue, drop and completion.
- Log a drop with the queue depth at that moment, so a route-full reject can be matched to a full queue.
- Keep the existing Run 29 timing fields. The new counters are additional.

The purpose is to test the hypothesis that slow virtual processing keeps SubmitBlock handlers busy until that connection's queue of 20 (at 10 BPS) fills. It is not a result.

### 4. Amendment 22 hub-versus-delay decision

Amendment 22 (b) decides hub versus delay mainly from the median DK route-full count against half the star median (125.25), together with onset. Because route-full is an RPC-admission measure, that rule is changed before any Amendment 22 trial:

- The decision uses node-state endpoints first: onset, max tips, and lag, plus the observer node's tips, lag and orphans.
- Route-full is reported beside them, labelled as RPC admission, and does not decide the question by itself.
- Onset and route-full are reported separately, not as one combined "onset or route-full" count.
- The numeric thresholds for the node-state decision are not set here. They must be written in a dated amendment before launch, using the same node-state definitions already recorded.

Amendment 22 (a) at 583 ms likewise reports route-full as RPC admission and reports onset, tips and the observer separately.

### 5. Storm severity

Report storm severity, not only binary storm counts. Severity is the area under the tips curve above the threshold: for each 2 s sample, `max(0, tips - 10) * 2` seconds, summed over the active window. Report it per node and for the mean across nodes, with the binary storm count beside it. A trial with one short excursion and a trial with a long high plateau can share a binary count and differ in this area.

### 6. Read cited reports at their final commit

Any claim that a cited report is missing a result, or that a result belongs to another run, is checked against that report at its final commit, not at an earlier revision. The Run 75c audit's statement about Run 24 was withdrawn in `6c3ae75` because the final Run 24 report contains the pinned repeats at 300 ms and 500 ms.

### 7. Optional local-only larger route queue

Optional, local only, and not for any published binary. In a separate instrumented build, raise the SubmitBlock handler count and queue size above 10 and 20. If route-full falls while tips, onset and CPU stay, route-full is an admission limit downstream of the slowdown. If the node-state backlog shrinks too, dropped submissions were feeding it. This build is not run unless a later dated note says so, and its result would be scoped to that build.


## Amendment 24 — Plan only: how DAG Knight adapts to a mid-run latency step (2027-01-01, 14:20 Brussels, before any trial of this amendment)

**Status:** plan only. No build, proxy change or trial of this amendment has been made. Closed private devnet only; not mainnet and not public TN14. [Disclaimer](../DISCLAIMER.md).

**Order:** after Run 29b and before the Amendment 22 runs. The resulting order is Run 29b, Amendment 24, Amendment 22 (a), Amendment 22 (b), and Run 72 last. This is an explicit change to the order stated in Amendments 22 and 23.

**Why this test is design-relevant.** DAG Knight is designed to adapt to network latency. Every earlier run in this study held the delay at a fixed value chosen before the trial, so those runs measure steady state. This amendment changes the delay during a trial and measures adaptation itself. The question framed here is how DK adapts, not whether it protects against delay.

### 1. Logging the chosen k

Source read at rusty-kaspa `9e26640`:

- `consensus/src/processes/dagknight/rank_search.rs:5-12` returns the minimum probed qualifying `k` in `RankResult.rank`. Lines 33, 35 and 49 log search probes at debug level under `kaspa_consensus::processes::dagknight::rank_search`.
- `consensus/src/processes/dagknight/protocol.rs:314-377` runs that search for each conflict. Lines 359–360 are the search itself. Line 373 can evaluate an additional `m+1` pass for tie-breaking, which is separate from the search.
- The winner can carry its own rank after tie-breaking (`protocol.rs:182-198`). Line 197 logs `Dagknight conflict {}: winning rank {}` under `kaspa_consensus::processes::dagknight::protocol`. The returned `DagknightData.winning_ranks` holds one rank per resolved conflict (`protocol.rs:110-115`). Calls with no ranked conflict return an empty list; that case must be recorded as "no conflict", not as k = 0.
- Header processing stores those ranks for the current block (`consensus/src/pipeline/header_processor/processor.rs:357-361` and :403).
- The targeted debug level used so far, `info,kaspa_consensus::pipeline::virtual_processor::processor=debug`, enables only the virtual processor module. It logs `Dagknight selected candidate` (`consensus/src/pipeline/virtual_processor/processor.rs:1140`), which does not include k. A check of one local Run 31 DK node log found 1527 selected-candidate lines and no `winning rank` or k-search lines. Therefore the chosen k is **not** logged at the targeted debug level used so far.

**Planned minimal change, local instrumented build only.** Extend the Run 29b `DKTIMING` build-diff plan with two info-level records:

1. In the header processor, after the DAG Knight call returns at `header_processor/processor.rs:358-360`, log the block identifier, number of parents, number of resolved conflicts, the list of winning ranks, their maximum, the total number of k-search evaluations, the number of separate `m+1` evaluations, thread CPU time and wall time. The existing header timer records wall time per call (`stage11/run29-instrumentation.diff`, `DKTIMING header_dagknight`).
2. In the virtual processor, record the same fields for each `resolve_virtual` call, including every retry, with a call sequence number. If several blocks share one virtual resolution, keep that as one record rather than splitting its cost arbitrarily.

Count search iterations by wrapping the closure passed to `RankSearcher::search` at `protocol.rs:359`. Prefer thread CPU time for the CPU correlation; if a platform cannot provide it, report wall time and label it as wall time. Published extracts will replace block identifiers with trial-local labels. Verify on a short calibration trial that the instrumented build selects the same parents as the uninstrumented build on the same data where comparable, and measure logging overhead.

**Hypothesis:** k rises with effective latency. Proxy one-way delays will be recorded per direction and per phase, and effective latency will also be estimated from the time between accepting a block on its source node and receiving it by relay on each peer. Report header-path and virtual-path ranks separately. GD uses fixed k = 124 at 10 BPS and is the control.

### 2. Latency-step run

**Setup:** closed private devnet, symmetric directed 3-cycle, without `--connect`, with the Amendment 23 setup gate, the same miner transport and the same offered rate in both engines. Pre-trial and post-trial topology assertions are required. n = 5 DK and n = 5 GD, interleaved in pairs, with a seeded random order inside each pair committed before trial 1. All completed trials are included.

**Schedule**, relative to the start of the active window:

| Phase | Time | Delay on every directed link |
| --- | --- | --- |
| 1 | 0–120 s | 100 ms |
| 2 | 120–240 s | 1000 ms |
| 3 | 240–360 s | 100 ms |

Jitter stays ±15% of the current delay. The longer window replaces the usual 300 s window for this run only.

**Proxy change needed:** the per-link proxy from `ef5fbfb` reads its delays once at startup (`stage11/delay_proxy_perlink_win.mjs:22`), and its control service exposes only stats and preflight (`stage11/delay_proxy_perlink_win.mjs:265-267`). Plan a separate change that updates all six directions atomically from a loopback-only control request, records the timestamp of each change, and keeps existing connections open. Chunks already queued keep their scheduled delivery time; new chunks use the new delay, and FIFO order is preserved. Measure and record the resulting drain time, because the proxy itself takes up to about 1 s to drain when delay drops. Run a loopback self-test of the step before any trial.

**Endpoints:**

- Time for k to adapt after each step: the time from the proxy change until the median of the maximum winning ranks in 10 s nonoverlapping windows first enters the target band and remains there. To avoid using future data, compute it retrospectively with the final 60 s of that phase as the target. If the phase has no ranked conflicts, report that separately.
- Time for tips and time for lag to recover after each step. The baseline is the same trial's 60–120 s period. A metric is back to baseline when its 2 s samples remain within the baseline band for 10 consecutive samples (20 s). Baseline band: at most `max(baseline median + 2, baseline p95)` for mean tips, and at most `max(baseline median + 10, baseline p95)` for lag in blocks. A metric that never left its band is recorded as "no excursion", not as a recovery time of zero.
- Whether DK and GD fully recover. Full recovery requires that the final 20 s of phase 3 are within both baseline bands on every node, that tips and lag are not still rising, and, for DK, that k is back within its phase 1 band. Report storm severity as the area of tips above 10 (Amendment 23), absolute CPU, realized BPS, and onset separately from route-full.
- Events not completed by the end of a phase are right-censored at 120 s. Do not code them as no event.

**Reading rule, fixed before launch:**

- **k rises:** in a DK trial, the median of the maximum header-path winning rank over 180–240 s is greater than the median over 60–120 s. If the two medians are equal because both are very small, compare the distributions and still classify that trial as not showing a rise.
- **k returns:** the median over 300–360 s is no greater than the initial median + 1.
- **DK adapts in this setup:** k rises and returns in at least 4 of 5 DK trials, and DK k adaptation completes within the 120 s phase.
- **DK recovers fully:** at least 4 of 5 DK trials meet full recovery. Apply the node-state part of the same rule to GD separately.
- **Rises but does not return:** k rises in at least 4 of 5 and returns in 2 or fewer of 5.
- **No adaptation detected:** k rises in 2 or fewer of 5 DK trials. This means no rise was detected under these conditions, not that DK never adapts.
- Anything else is mixed and inconclusive.
- Compare DK and GD recovery times with censored values retained, using two-sided exact Mann-Whitney on trials and a descriptive censoring table. With n = 5, treat the comparison as a check for large differences only.
- These readings are scoped to this topology, host, miner transport and engine build. The endpoints are coupled and are not independent confirmations.

### 3. Is high CPU the cost of the k search?

Use the latency-step run and, if the same logging can be added before Run 29b without delaying it, Run 29b. If it cannot, add after the step run a short static check at 667 ms only if needed; the step run covers 1000 ms directly. Do not delay Run 29b for this amendment.

Within each DK trial, compute Spearman correlations between per-block header-path CPU time and (a) maximum chosen k, (b) number of k-search evaluations, and (c) parent count. Do the same for virtual-path records. Report per-trial medians across trials, and repeat the correlations within each phase, because delay affects both k and other work. Also report total time spent inside `rank()` as a fraction of DK selection time, which can measure the share of k-search cost directly.

**Reading rule:** if the within-trial correlations with search evaluations and the direct share of time in `rank()` are both consistent, describe the k search as a measured contributor. If correlations appear only across phases and disappear within phases, report that delay is associated with both CPU and k without attributing the CPU cost to the search. Correlation alone does not establish cause. No additional fixed-k modification is planned here.


## Amendment 25 — Plan only: closed-devnet tests of DAG Knight adaptation claims (2027-01-01, 14:23 Brussels, before any trial of this amendment)

**Status:** plan only. No build, proxy change or trial of this amendment has been made. Closed private devnet only; never public TN14, never mainnet. No node in these tests connects to a public network. [Disclaimer](../DISCLAIMER.md).

**Order:** after the Amendment 22 runs and before Run 72, so that the order set by Amendment 24 stays unchanged. The resulting order is Run 29b, Amendment 24, Amendment 22 (a), Amendment 22 (b), Amendment 25, and Run 72 last. Amendment 25 reuses the Amendment 24 instrumentation.

These tests ask how DK **adapts** to changing network behaviour. Each run tests one claim from [docs/dagknight-claims-map.md](../docs/dagknight-claims-map.md). The full paper PDF could not be retrieved when this plan was written. If the PDF becomes available, check the predictions against it and record any change in a dated note before launch.

**Common setup.** Build from the Amendment 24 instrumented build. Use the per-link proxy from `ef5fbfb` with the runtime control planned in Amendment 24. Runs (a) and (d) use the symmetric directed 3-cycle, without `--connect`. Runs (b) and (c) use five or six nodes, which requires extending the proxy, because the current proxy accepts exactly three links (`stage11/delay_proxy_perlink_win.mjs:35`). The same miner transport and the same offered mining rates are used for DK and GD in each condition. n = 5 DK and n = 5 GD **per condition**, interleaved in pairs, with a seeded order committed before the first trial. Apply the Amendment 23 setup gate, including miner transport, and assert the intended topology before and after each trial. Verify DK activation with the marker in every trial.

**Definitions.**
- For each phase window, k is the median of the maximum header-path winning rank across records that resolved at least one conflict, as in Amendment 24. Report virtual-path ranks and the share of calls with no conflict separately. If a required window has no ranked conflicts, that trial is inconclusive for k; do not record k as zero.
- Sample every node every 2 s. Before launch, commit a definition of the compared history using a cutoff of blocks at least 20 s old at the time of sampling. Two snapshots agree when every participating node has the same selected-chain blocks and the same relative order for the blocks that all nodes had received at least 20 s earlier.
- **"Previously stable" blocks** are blocks received by every node at least 60 s before the disturbance starts. A snapshot of their relative order is saved immediately before the disturbance and compared with snapshots during and after it.
- Recovery time is measured from the healing or release event until the first of five consecutive 2 s samples in which all nodes agree. If agreement is not reached, the time is right-censored at the end of the window.
- Report DK and GD separately. All completed trials are included. Invalid trials are reported with the reason and are not silently replaced. Endpoints are coupled and are not independent confirmations. Route-full is reported only as RPC admission.

### (a) Heterogeneous per-link latency, jitter and packet loss

**Claim tested:** C3, k is chosen from observed DAG conditions.

- Phase 1, 0–120 s: all six directions at 100 ms, ±15% uniform jitter, no emulated loss.
- Phase 2, 120–240 s: link delays differ. The three forward directions are 50, 200 and 300 ms in cyclic order, and each reverse direction uses the same value as its forward direction. Jitter is ±30% uniform. From 180–200 s, one additional 500 ms delay applies to the 300 ms link in both directions.
- Phase 3, 240–360 s: the same base delays and jitter as phase 2 without the additional slow period, plus emulated loss of 1% of chunks. The TCP proxy represents this as an extra retransmission delay of 200 ms for the selected chunk; later chunks wait behind it to preserve FIFO order. Use a committed random seed. Record this as an emulation of retransmission delay, not as literal packet loss.
- Endpoints: per-node k, effective relay latency per direction, delayed-chunk counts, tips, lag, agreement.

**Reading rule:** C3 is supported in this setup if, in at least 4 of 5 DK trials, median k over 120–180 s of phase 2 is higher than over 60–120 s of phase 1, median k over 300–360 s of phase 3 is higher than over 60–120 s of phase 1, and all DK nodes agree at the end. If median k over 300–360 s is not higher than the initial value in at least 3 of 5 DK trials, and all DK nodes agree at the end, no adaptation to these conditions was detected. Any other result, including disagreement between DK nodes at the end, is mixed. Phase 3 changes loss only relative to phase 2 outside the short slow period; compare those two phases descriptively. GD is the fixed-k comparison.

### (b) Partition and heal

**Claim tested:** C4, responsiveness and self-stabilization after a temporary loss of communication.

- Six nodes in two groups of three. Each group is an internal directed 3-cycle, and one link in each direction connects the two groups. All links start at 100 ms. 0–120 s: all groups communicate. 120–150 s: the closed proxy stops forwarding between the two groups. 150–270 s: communication is restored and the nodes exchange missing blocks.
- **Primary condition:** weighted mining, with one group producing twice as many blocks as the other. **Exploratory condition:** equal mining rates in both groups. Both groups continue mining during the partition.
- Endpoints: time from healing until all six nodes agree; k on every node during the partition, immediately after healing, and in the final 60 s; changes to the ordering of previously stable blocks; which group's blocks form the selected chain in the partition interval.

**Reading rule:** support if, in at least 4 of 5 primary DK trials, all nodes agree within 120 s after healing, k in the final 60 s is no greater than the initial median k + 2, and no previously stable block is reordered relative to another such block. If at least 3 of 5 primary DK trials fail to agree before the window ends, or if any primary DK trial reorders previously stable blocks, report the observed disagreement or reordering as inconsistent with the prediction for this setup and preserve the logs. Otherwise mixed. Report how long DK k remained elevated and compare re-convergence time with GD descriptively. The equal split is reported separately and does not change the primary reading.

### (c) Private mining, then release

**Claim tested:** C2, ordering follows the majority when a minority withholds and then releases blocks.

- Five nodes in a closed devnet, four publishing promptly and one withholding its blocks for a 10 s interval. The withholding node produces 20% of the total offered blocks in the primary condition. A separate secondary condition uses 40%.
- Baseline 120 s, then one 10 s withholding interval, then release of the withheld blocks together, then 120 s of observation. Check in advance that this interval is within the node's validity and merge limits, and record any block rejected for a surrounding validity or depth limit separately.
- Prediction: with the publishing majority above 50%, DK retains the publishing majority's ordering. Blocks that were previously stable are not reordered, all nodes agree after the release, and transient changes in k subside. The withheld blocks may still be included in the DAG. This is our test prediction from the paper's abstract; the exact statement in the full paper has not been checked.
- Endpoints for DK and GD: which side supplies the selected-chain blocks mined during the withholding interval, number of previously stable blocks whose relative order changed, tips, lag, k before, immediately after and 60 s after release, and time to agreement.

**Reading rule:** support if at least 4 of 5 primary DK trials have a final selected chain in which most blocks mined during the withholding interval came from the prompt-publishing majority, all nodes agree within 120 s, and no previously stable block is reordered. If 2 or more of 5 primary DK trials finish with most of those selected-chain blocks coming from the withheld chain, or if any previously stable block is reordered on a DK node, report that as inconsistent with the prediction for this build and setup. Otherwise mixed. Report transient k separately as a description. Report whether GD differs in the same condition; do not pre-assume that it must, because GD's fixed k = 124 may also retain the majority ordering. The 40% condition is read with the same rule, separately. This small test does not establish the 50% security bound.

### (d) Mid-run latency changes

**Claim tested:** C5, confirmation waits follow network conditions.

- Reuse the Amendment 24 schedule on the symmetric 3-cycle: 100 ms for 0–120 s, 1000 ms for 120–240 s, 100 ms for 240–360 s. These are separate trials from Amendment 24, unless a note committed before Amendment 24 is launched adds the confirmation measurements below to that run.
- **Primary endpoint:** observed stabilization time for both engines. Sample one block every 2 s from those created during 60–100 s, 180–220 s and 300–340 s. Stabilization time is the time from the block's first receipt by any node until the last recorded change in its position relative to the blocks already received, on any node, followed by no further change until the end of the trial. A block must have arrived on every node before it can be considered stable.
- **Secondary endpoint:** an offline test rule, which is not a wallet policy from the paper. A sampled block is marked confirmed when it is followed on the selected chain by `max(10, 4 × (k + 1))` blocks. Freeze k at the latest DK rank available when the block was first received. If no earlier rank exists, record the sample as missing k. For GD, apply the same formula with the fixed k only as a descriptive reference. Count how many blocks marked confirmed by this rule later change position.

**Reading rule:** support if, in at least 4 of 5 DK trials, median observed stabilization time over the 1000 ms samples is higher than over the first 100 ms samples, and median observed stabilization time over the final 100 ms samples is lower than over the 1000 ms samples. If at least 3 of 5 DK trials show neither of these differences, no change in observed stabilization was detected. Otherwise mixed. A sampled block first received less than 20 s before the end of the trial, or not received by every node, is censored. Report GD with the same measurements. Report the secondary test rule separately: it depends directly on k, so it cannot independently show that ordering stabilized. Any position change after the test rule marked a block confirmed is a failure of this particular test rule, not automatically of the paper. This run measures observed ordering stability; it does not measure the client's local bound on adversarial latency.

### Reporting

Report each run against its own reading rule only. Record OS and whether Grok Bot or Grok Build ran the trial, realized block rates, node crashes, reorgs, red blocks and rejected blocks. A result supports or contradicts the named prediction for the tested build, topology and conditions. It does not generalize to public networks.

## Amendment 26 — Plan only: interleaved symmetric 1000 ms repeat and Amendment 23 node-state thresholds (2027-01-01, 14:33 Brussels, before any trial of this amendment)

**Status:** plan only. No trial of this amendment has been run, and no Run 29b or Amendment 22 trial has started. Closed private devnet only; not mainnet and not public TN14. [Disclaimer](../DISCLAIMER.md). This amendment responds to the [TN10 ops2 audit](https://github.com/STP-KAS/kaspa-dagknight-study/commit/6bcf362).

**Order:** Amendment 26 runs **before Run 29b**, because the Run 29b delay choice (1000 ms, Amendment 21) leans on Runs 75 and 75c. The resulting order is Amendment 26, Run 29b, Amendment 24, Amendment 22 (a), Amendment 22 (b), Amendment 25, and Run 72 last. This changes the order stated in Amendments 24 and 25.

### 1. Interleaved repeat at symmetric 1000 ms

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

### 2. Numeric node-state thresholds for Amendment 23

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
