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

### H5 — Two-host physical-CPU separation check (desk + Mini over LAN, Run 28)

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
5. Run H5 (Run 28): two-host desk + Mini LAN test at 500 ms (10 DK + 10 GD).
6. Run targeted diagnostic trial(s) if needed to verify the H6 code mechanism, self-audit, and sync docs.

---

## Amendment 2 — Folding in Grok Bot Cross-Audit (`8d5f51d`) (2026-12-31, 19:50 Brussels)

To satisfy Target Criterion (d) (survives independent cross-audit), every Stage 11 decisive arm (Run 27 `desk4`, Run 28 `twohost`, and any optional extension) adopts the following audit controls from [`audits/grok-bot-cross-audit-stage9-10.md`](grok-bot-cross-audit-stage9-10.md):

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
