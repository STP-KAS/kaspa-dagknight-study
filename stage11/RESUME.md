# Stage 11 Resume Note

> Updated: 2027-01-01 01:24 Brussels. Sanitized per Standing Rule 15.

## Done
- Run 27b desk4 300 ms complete, 20/20. DK storms 0/10, GD 0/10. Study commit `51f9ac5`. tn-master index `e82f649`.
- MC-18 Amendments 5 and 6: H6 fits, not established; Run 29 timing pre-registered (`c952bf6`).
- MC-18 Amendment 7 pre-registers the interleaved desk4 DK 300/500 ms series, Run 30 (`a0e1b72`). Seeded order fixed before launch in `runs/2026-12-31-run30-interleaved-order.md` (`70506f6`): 500, 300, 300, 500, 500, 500, 500, 300, 300, 300 (mulberry32 seed 20261231).

## Run 71 (two-host desk + Mini, 500 ms, 10 DK + 10 GD)
- Relaunched detached at 22:59. Desk harness node PID 31996, launcher PowerShell 39640. Survived the ~23:58 interruption; no trial was cut off.
- 19/20 rows written: DK t1-t10 and GD t1-t9. DK t10 is the second storm (avg tips 14.23). DK t6 is the first two-host storm (avg tips 15.04). Earlier rows all storm=false, all converged=false after the 90 s settle. GD t10 follows.
- Checkpoint CSV: `runs/2026-12-31-run71-stage11-twohost-500ms.csv` (through DK t10).
- Mini agent: cmd 13028 / node 12584, alive. Mini private node and miner are children of the agent during each trial.

## Run 30 harness (prepared, not launched)
- Desk `stage11/run30_interleaved.mjs`: copy of run27_desk.mjs; plan item `arm:mode:trial:delay`; logs public TN14 node CPU s, public TN14 miner CPU s over the active window, and desk free RAM at active start. Detection probe found the public TN14 node and miner correctly while Run 71 private processes were running.

## Run 29
- Not started. Instrumented build on desk in a separate target dir, only after Run 71 and Run 30 (and the 400 ms bracket if warranted).

## Next
1. Let Run 71 continue. After each finished trial, append it to the checkpoint CSV and push.
2. After 20/20: stop nothing public; confirm Mini private processes exited; write `runs/2027-01-01-run71-stage11-twohost-500ms.md` with self-critique (realized vs found BPS, route-full, lag, convergence, per-node block-count divergence, real LAN latency on top of the proxy). Mirror to tn-master.
3. Launch Run 30 detached with the fixed plan above, OUT_JSONL run30_interleaved.jsonl, LOGROOT run30-logs, SETTLE_MS 90000. Checkpoint each trial.
4. If storms at 500 ms only: four DK trials at 400 ms (descriptive).
5. Run 29 instrumented build on desk, C: > 20 GB, private devnet only.

## Measurement note (00:56)
- GD t8 row blocks=2288 (bps 7.60) but the last active-window series sample has node block counts 2483, 2250, 1826, and desk miners alone logged 2000 submitted. The row's realized count comes from node 1 blockCount after the 90 s settle; node 1's log stops at 00:52:30 while node 2 logs until 00:53:10. Cause not yet known. Report realized BPS for two-host trials alongside the last-sample per-node counts, and treat node-1-based realized BPS as suspect until explained.
- Per-node last-sample counts diverge in every two-host trial (Mini node consistently lowest), for DK and GD alike, which drives avg lag ~300-380.

## Update 01:24 Brussels, 1 Jan
- Run 71 finished 20/20 at about 01:22. Harness exited. No trial cut off. Desk private nodes 0 afterwards; Mini private node and miner exited; Mini agent left idle.
- Run 71: DK storms 2/10 (t6, t10), GD 0/10, Fisher p = 0.474. DK route-full in 9/10 trials, GD 0/10. Report `runs/2027-01-01-run71-stage11-twohost-500ms.md` (`7a6845c`). tn-master index `16fe9a0`.
- Run 30 launched detached at 01:23 with the fixed order. Launcher PowerShell 49264, harness node 50816. First trial desk4 DK 500 ms t1. Output `stage11/run30_interleaved.jsonl`, logs `stage11/run30-logs`.

## Next (revised)
1. Checkpoint each Run 30 trial into `runs/2027-01-01-stage11-run30-interleaved.csv` (include tn14_node_cpu_s, tn14_miner_cpu_s, desk_free_ram_gb_start).
2. After 10/10 write the Run 30 report against the Amendment 7 decision rule.
3. 400 ms bracket only if storms appear at 500 ms and not at 300 ms.
4. Run 29 instrumented build on desk, separate target dir, C: > 20 GB, private devnet only.

## Update 01:26 Brussels, 1 Jan — Run 30 first launch invalid
- The 01:23 launch inherited ACTIVE_SEC=15 from the desk command session environment. Its first trial (500 ms DK t1) ran only 17 s active and wrote a row; the second trial (300 ms DK t1) was stopped by me at about 01:24 before it wrote a row. Both are invalid and excluded. Files kept on desk as `run30_invalid_shortwindow.jsonl`, `run30-logs-invalid-shortwindow`.
- `launch_run30.ps1` now sets ACTIVE_SEC=300 explicitly. Relaunched detached at 01:24:32, launcher 37312, harness node 39912. At 01:26 the first trial (500 ms DK t1) was still mining with 3 nodes and 3 miners, so the 300 s window is in effect.
- Run 30 trial 1 should finish around 01:31. Checkpoint it, and check active_s is about 300 on every row.

## Update 01:32 Brussels, 1 Jan
- Run 30 relaunch healthy: order 1 (500 ms DK t1) active_s 302, avg tips 9.02 (no storm, close to cut), max 53, route-full 339, CPU 144.98 ms/block, realized 6.58, found 7.83. Checkpoint `runs/2027-01-01-stage11-run30-interleaved.csv`.
- Amendment 8 (plan only, Run 72 two-host factor separation) committed `98ffa18`.
- 01:39: order 2 (300 ms DK t1) active_s 302, avg tips 1.91, route-full 0, CPU 4.69, realized 8.41. Checkpointed.
- 01:46: order 3 (300 ms DK t2) active_s 302, avg tips 1.83, route-full 0, CPU 5.23, realized 8.10. Checkpointed. Desk C: 32.88 GB free.
- 01:54: order 4 (500 ms DK t2) active_s 302, avg tips 5.30, max 54, route-full 101, CPU 88.92, realized 6.64, found 7.70, not converged. Checkpointed.
- 02:01: order 5 (500 ms DK t3) active_s 302, avg tips 10.97, STORM, max 74, route-full 322, CPU 141.53, realized 6.88, found 7.95. Checkpointed.
- Run 30 so far: 5/10. 500 ms: 1 storm of 3 (plus order 1 at avg tips 9.02, just under the cut). 300 ms: 0 storms of 2. Order 6 (500 ms DK t4) running. Next: checkpoint orders 6-10, then report. All rows so far active_s 302.

## Rename note (02:05 Brussels, 1 Jan)
- The Stage 11 two-host desk + Mini run, previously called Run 28, is renamed Run 71 because Run 28 is also the Linux rate-matched run (MC-22). Files: runs/2027-01-01-run71-stage11-twohost-500ms.md, runs/2026-12-31-run71-stage11-twohost-500ms.csv, runs/2027-01-01-run71-stage11-twohost-500ms-pernode.csv.
- 02:08: order 6 (500 ms DK t4) active_s 302, avg tips 30.18, STORM, max 96, route-full 885, CPU 282, realized 4.47, found 7.87. Checkpointed. 500 ms: 2 storms of 4; 300 ms: 0 of 2.
- 02:15: order 7 (500 ms DK t5) active_s 302, avg tips 5.65, no storm, route-full 71, CPU 119.17. Order 8 (300 ms DK t3) active_s 302, avg tips 1.97, no storm, route-full 0. Checkpointed. 500 ms: 2 storms of 5; 300 ms: 0 of 3.
- 02:23: order 9 (300 ms DK t4) active_s 302, avg tips 1.88, no storm, route-full 0. Checkpointed. 300 ms: 0 of 4.

## Update 02:32 Brussels, 1 Jan
- Run 30 finished 10/10 at about 02:28. All rows active_s 302. 500 ms DK storms 2/5 (orders 5, 6), 300 ms DK storms 0/5. Fisher p = 0.444. Under Amendment 7 this split is inconclusive. All 5 trials at 500 ms had route-full rejects; 0 of 5 at 300 ms. Report runs/2027-01-01-run30-stage11-interleaved-desk4.md (56b22d7).
- Two-host run renamed Run 71 (1d39440). Amendment 8 follow-up renamed Run 72.
- 400 ms bracket (descriptive) launched detached at 02:30:58 with ACTIVE_SEC=300. Launcher 6188, harness node 47760. Output stage11/run30b_400ms.jsonl, logs stage11/run30b-logs. Four DK trials.
- Next: checkpoint bracket trials, write bracket note, mirror to tn-master, then Run 29 instrumented build on desk (separate target dir, C: > 20 GB, private devnet only).
- 02:39: bracket t1 (400 ms DK) active_s 302, avg tips 1.92, max 4, route-full 0, CPU 5.84, realized=found 7.91. Checkpointed.
- 02:46: bracket t2 (400 ms DK) active_s 302, avg tips 1.81, max 4, route-full 0, CPU 6.36, realized=found 8.33. Checkpointed.
- 02:53: bracket t3 (400 ms DK) active_s 302, avg tips 1.34, max 16, route-full 0, CPU 15.55, avg lag 255.1, ibd_lines 83, not converged. No storm. Checkpointed.

## Update 03:15 Brussels, 1 Jan
- Amendment 9 (continuous primary endpoints) committed 6f65e5c. Post hoc re-analysis 062e6fb.
- 400 ms bracket complete: 0/4 storms, no route-full; t3 IBD/lag anomaly. Note f45b7b2. tn-master 5130994.
- Run 29 instrumented build succeeded at 03:13 in a separate source copy and target dir. Binary SHA-256 9E44CEF2...F564. Not run. Note stage11/run29-instrumented-build-note.md.
- Next: commit the instrumentation diff as a patch file in the study repo; agreement check instrumented vs uninstrumented on private devnet; then Run 29 timing trials (3 DK + 3 GD, desk4, 500 ms) per Amendment 6. Run 72 stays unrun until after Run 29.

## Checkpoint 03:30 Brussels 1 Jan
- Agreement check committed 970dbd8 (DK and GD agree).
- Amendment 10 pre-registration (Run 73 confirmatory) committed 90fab58. Not launched.
- Run 29 launched 03:20:35, harness 28076. DK t1: active 302, bps 3.77, cpu_ms_per_blk 464.05, avg tips 48.38, storm true, route_full 889, converged false. CPU far above Run 30 DK 500 t1 (144.98): suspect timer/log overhead, to analyse.
- DKTIMING present in n1/n2/n3 logs of DK t1. Late resolve_virtual calls up to ~3.9 s.

## Checkpoint 03:45 Brussels 1 Jan
- Pulled Rule 15 fix b8f9e23 (local path removed from build note); do not restore it.
- Run 29 rows: DK t1 storm (bps 3.77, cpu 464.05, tips 48.38, rf 889); GD t1 (bps 8.24, cpu 3.91, tips 1.85); DK t2 no storm (bps 7.24, cpu 88.38, tips 5.44, rf 216). GD t2 running.
- Interim DKTIMING (3 nodes, whole log incl. settle), summed seconds: DK t1 rv 669, header dagknight 2077, kcolour wait 511 (logged only if wait>=1ms or hold>=5ms), hold 747. DK t2 rv 341, hd 658, wait 174, hold 317. GD t1 rv 76, GD t2 partial rv 2.9.
- header dagknight() calls fill_zone_data, which takes the KColouringLockKey write lock, so header time includes lock wait/hold; resolve_virtual also calls dagknight(). Buckets overlap.
- Template same_as_last_commit=false only once per node, at startup (age_ms=-1). Template reads committed virtual state under the read lock, so it cannot observe a stale parent set while resolve_virtual holds the write lock. Instrument limitation.
- Analyser on desk: stage11/dktiming_analyse.js.

## Checkpoint 04:10 Brussels 1 Jan
- Run 29 finished 6/6 (harness exited). DK storms 2/3 (t1, t3), GD 0/3. Report runs/2027-01-01-run29-stage11-timing.md.
- Amendment 11 (Run 29b instrument fix, plan only) committed daa5d95.
- Run 73 launcher prepared on desk (stage11/launch_run73.ps1, copy of run30 harness, uninstrumented binary). Not launched yet.
- 04:11 Brussels: Run 73 launched 04:07:59, launcher 17904, harness 29132, three private kaspad from the uninstrumented build, first trial desk4_dk_300ms_t1 (matches Amendment 10 order), DKTIMING lines 0. tn-master index updated.

## Checkpoint 04:40 Brussels 1 Jan
- Amendment 12 (a1598b7): order change, Run 29b before Run 72 after Run 73.
- Run 73 running; trials so far all active_s 300-302.
- Run 29b instrument built (separate source and target folders), BUILD_EXIT=0, SHA-256 4CC3CD18...45E9. Agreement check not yet done.
- GD node-1 anomaly: settle-period catch-up on lagging nodes 2 and 3; active-window sums similar. Note stage11/run29b-build-and-gd-node1-note.md.

## Checkpoint 04:53 Brussels 1 Jan
- Run 73: 7/20 rows, all active_s 300-302. Order so far 300,500,300,300,500,500,300 matches Amendment 10. 500 ms trials so far no storm (tips 3.47, 4.55, 9.73) but route-full 79, 110, 253.
- Lag recheck committed 3e1c45c: block-count lag of nodes 2/3 vs node 1 exists during active window, at 500 ms, in uninstrumented runs too; cause not established.
- Run 29b agreement script prepared on desk (agree_run29b.mjs, output agree29b-dk/gd). Not launched: Run 73 uses the 3 private node slots.
- Run 29b timer sums: restrict to active window.

## Checkpoint 05:18 Brussels 1 Jan
- Delay proxy serialization hypothesis checked (0e70f05): proxy pipelines per chunk with timers, no serial throughput bound; max wait equals delay+15%. Not supported. No fixed-proxy rerun pre-registered.
- Run 73: 11/20 rows, all active_s 300-302. 500 ms storms so far 1/5 (t4).

## Checkpoint 06:22 Brussels 1 Jan
- Run 73 finished 20/20. Report bc59c1e: confirmatory rule met, all four endpoints Holm 4.33e-5. tn-master 3f5575a.
- Amendment 13 e872bfe: Run 29b extra logging for lag; existing logs show lag is in relayed blocks on nodes 2/3.
- Run 29b agreement check passed for DK and GD. Run 29b trials not launched yet. Proxy per-direction stats extension (Amendment 13) not implemented yet.

## Checkpoint 06:47 Brussels 1 Jan
- Stopped orphaned Run 29b processes from the prior interrupted session (public TN14 node and miner untouched).
- Committed Priority (a) deliverables (`3cd9bfe`): MC-18 Amendment 14 (Run 73 deviation record), Run 73 addendum (exact 95.67% Hodges-Lehmann CIs, Kaplan-Meier onset table, TN14/RAM covariate balance checks all p >= 0.54, confound acknowledgment), Run 27/73 metadata CSVs, and Rule-15-sanitized raw log extracts.
- Pre-registered MC-18 Amendment 15 (`9853a7f`) for the symmetric directed 3-cycle harness (Run 74a GD 500 ms validation gate, then Run 74b DK 500 vs 300 ms confirmatory run with per-node onset logging).
- **Root cause found for the 500 ms node-1 lag** (`stage11/asymmetric-star-root-cause.md`): `--connect` in rusty-kaspa disables the P2P listener, so all previous 3-node harnesses ran a 2-hop star centered on node 1 (`n2 <-> n1 <-> n3`) rather than a triangle.
- Fixed in `run74_symmetric.mjs` using `--outpeers=1 --unsaferpc` + wRPC `addPeer` after startup, with a hard `PEER_TOPO` assertion (`[{total:2, out:1, in:1} x 3]`).
- Run 74a (3 GD trials at 500 ms) launched detached at 06:46 Brussels (launcher PowerShell 13752, node 45540), verified 3/3 symmetric `PEER_TOPO`. Waiting for Trial 1 result.

## Checkpoint 06:59 Brussels 1 Jan (session handoff)
- **Run 74a (GD 500 ms symmetric 3-cycle validation, 3 trials)** is at **2/3 done**, Trial 3 running detached on desk (harness node PID 45540, launcher PowerShell 13752; Trial 3 started ~06:57 and finishes ~07:03 Brussels).
  - **Trial 1:** `peer_topology` 3/3 `{total:2,out:1,in:1}`, `median_blk_diffs` `{n1_n2: -1, n1_n3: +5, n2_n3: +5}`, `avg_lag` 19.3, `max_lag` 55, `bps` 8.16, `cpu_ms_per_blk` 4.04, `route_full` 0, `converged` true (22.6 s).
  - **Trial 2:** `peer_topology` 3/3 `{total:2,out:1,in:1}`, `median_blk_diffs` `{n1_n2: -45, n1_n3: -39, n2_n3: +6}`, `avg_lag` 51.6, `max_lag` 129, `bps` 8.18, `cpu_ms_per_blk` 3.59, `route_full` 0, `converged` true (30.7 s).
  - Note: Compared with the asymmetric star baseline (~+105 block systematic node-1 lead, max_lag ~426), the systematic node-1 lead is gone (Trial 1 near zero; Trial 2 flipped to node 1 trailing by ~42 blocks). Check Trial 3 and evaluate all three Amendment 15 pass criteria (especially criterion 2: median `|blockCount(ni) - blockCount(nj)| < 25` across all 3 pairs, and criterion 3: active-window relay max/min ratio <= 1.15, parsing `Accepted ... via relay` without matching hex hash digits).
- **Host state (06:58 Brussels):** Desk C: 23.98 GB free (> 20 GB), RAM 10.46 GB free; public TN14 node (21676) and miner (45072) alive and untouched.
- **Next steps:**
  1. Collect Run 74a Trial 3 (~07:03 Brussels), compute exact active-window relay/submit counts and pairwise median block-count gaps across all 3 trials, and write the Run 74a validation report (linking `DISCLAIMER.md`, mirroring to `tn-master`).
  2. If Run 74a passes all 3 Amendment 15 pass criteria, launch **Run 74b** (20-trial pre-registered symmetric DK 500 vs 300 ms confirmatory run, exact plan in Amendment 15 `9853a7f`) detached on desk using `run74_symmetric.mjs`. If Trial 2's -45/-39 block dip causes criterion 2 to fail, inspect Trial 2's `series.json` and `proxy_series.json` to diagnose why a single symmetric node briefly trailed by ~40 blocks at 500 ms before deciding whether to amend or proceed.
  3. After Run 74b, run **Run 29b** (exclusive timers, `KASPAD_EXE=...target-run29b\release\kaspad.exe`) on the symmetric harness (Priority c), then **Run 72** (Priority d).

## Checkpoint 07:33 Brussels 1 Jan (session handoff)
- **Root-cause note corrected** (`53057ba`): `stage11/asymmetric-star-root-cause.md` now cites `kaspad/src/daemon.rs:566-568` (`9e26640`), where `connect_peers` non-empty sets `inbound_limit = 0` and `outbound_target = 0`, and lists all touched runs (Stage 9/10 Runs 24–25, Stage 11 Runs 27/27b/30/30b/71/73/29, and TN10 ops2 Runs 26/28 on Linux).
- **Run 74a (GD 500 ms symmetric 3-cycle validation, 3 trials) PASSED** (`2f75146`, mirrored to `tn-master` `0c472b5`):
  - Criterion 1: 3/3 symmetric `PEER_TOPO` (`{total:2,out:1,in:1}`).
  - Criterion 2: 3-trial median pairwise `|blockCount|` gaps 22 / 22 / 12 (< 25); no systematic single-node lead.
  - Criterion 3: active-window relay max/min ratios 1.039 / 1.137 / 1.085 (<= 1.15); all converged 19.8–30.7 s, 0 route-full, max tips 4.
  - Honest note in report: Trial 2 showed monotonic drift on n1 (`-25` to `-129`, 147 active orphans vs 67/82) and Trial 3 late drift (`-78`), even though proxy bytes toward n1 were highest (944–955 KB) and CPU was not starved.
- **Run 74b (20-trial symmetric DK 500 vs 300 ms confirmatory run, Amendment 15 order) launched detached at 07:05 Brussels** (launcher PowerShell 39132, harness node 8568). Currently **5/20 done** (checkpoint CSV `runs/2027-01-01-run74b-stage11-sym-confirm.csv`), Order 6 (`300 ms`) running, estimated finish ~08:50 Brussels:
  - Order 1 (300 ms, t1): route_full 0, cpu 4.32 ms/blk, bps 8.29 (gap 0), max_tips 4, onset null, converged 0.3 s, med_diffs {0,0,0}.
  - Order 2 (500 ms, t1): route_full 0, cpu 7.44 ms/blk, bps 8.09 (gap 0), max_tips 5, onset null, converged 12.6 s, med_diffs {+22,0,-9}.
  - Order 3 (300 ms, t2): route_full 0, cpu 4.32 ms/blk, bps 8.31 (gap 0), max_tips 4, onset null, converged 0.7 s, med_diffs {0,0,0}.
  - Order 4 (300 ms, t3): route_full 0, cpu 4.38 ms/blk, bps 8.08 (gap 0), max_tips 4, onset null, converged 0.3 s, med_diffs {0,0,0}.
  - Order 5 (500 ms, t2): route_full 0, cpu 9.70 ms/blk, bps 8.23 (gap 0), max_tips 4, onset null, converged 25.6 s, med_diffs {-7,-24,-4}.
  - Interim only (5/20); no verdict until 20/20 complete.
- **Host state (07:32 Brussels):** Desk C: 23.70 GB free (> 20 GB), RAM 10.43 GB free; public TN14 node (21676) and miner (45072) alive and untouched.
- **Next steps:**
  1. Let Run 74b finish 20/20 (~08:50 Brussels), checkpointing rows into `runs/2027-01-01-run74b-stage11-sym-confirm.csv`.
  2. When 20/20 complete, write the full Run 74b confirmatory report (all Amendment 9/10/14/15 outputs: exact MW + Holm, HL point + 95.67% CI, rank-biserial, KM table + asymptotic & exact permutation log-rank, per-node onset, covariates, metadata CSV, series CSV, sanitized raw log extracts, `DISCLAIMER.md` link) and mirror to `tn-master`.
  3. After Run 74b, run **Run 29b** (exclusive timers build, `KASPAD_EXE=...target-run29b\release\kaspad.exe`) on the symmetric 3-cycle harness (`run74_symmetric.mjs`), then **Run 72** (two-host, updated to remove `--connect` and use the same symmetric `--outpeers=1 --unsaferpc` + wRPC `addPeer` fix).

## Checkpoint 08:00 Brussels 1 Jan
- Desk was reachable. Run 74b launcher 39132 / harness 8568 from 07:05 stayed the same through 07:41. No trial among the first 7 was cut off.
- At 07:41:55 order 8 (500 ms t3) failed the hard topology assertion before mining: PEER_TOPO n1 total 1 outbound 1 inbound 0; n3 inbound handshake failed (h2 protocol error). Harness exited. Failed logs saved as run74b-logs/desk4_dk_500ms_t3_topo_fail_0742.
- Resume at 07:51 skipped the 7 completed rows and failed topology again before mining (n2 outbound missing; n3 inbound handshake failed). Saved as desk4_dk_500ms_t3_topo_fail_0751.
- Harness change before the second resume: if the topology assertion fails, re-issue addPeer up to 4 times and recheck, still requiring 1 outbound + 1 inbound on every node before miners start. Delay logic unchanged. Second resume at 07:52, harness node 31684. Order 8 then passed topology on the first check and completed.
- 8/20 rows. All completed trials quiet: route-full 0, no onset, max tips 4 or 5. 500 ms DK CPU ms/block 7.44, 9.70, 6.62 vs 300 ms about 3.9-4.4. Not a verdict.
- DK check: running private nodes use override-dk.json with dagknight_activation 0 (SHA-256 925B50B8FCEDCD7622EDD4935D37FC953EA2170DEC15A2C0AD7F6389F150EC5C). Devnet default is never. DK debug lines exist only at debug log level; trials use info, so logs do not show dagknight() calls.
- Proxy: 500 ms trials p50 about 516, p95 about 569, max 575. Per-direction maxWait 574.9-575 on all 6 directions. 300 ms maxWait 345.
- Amendment 16 (Run 75 symmetric DK 1000 ms, n=5) committed a883b35, after 5/20 and before later rows.
- Next: let Run 74b finish, write full report, then Run 75, then Run 29b at the delay where DK shows backlog, then Run 72 with fixed topology.

## Checkpoint 08:29 Brussels 1 Jan
- **[2027-01-01, 15:40 Brussels: h2 handshake is a host-outage candidate until host-side causes are ruled out]** Amendment 17 (`5d883e4`) records the mid-run addPeer retry as a deviation, and logs the two h2 handshake failures as an open harness issue.
- Run 74b is 13/20. Harness node 31684 still running. No `PEER_TOPO_RETRY` line in the console since the retry was installed. Every completed trial so far: route-full 0, storm false, onset none, max tips 4 or 5.
- 500 ms CPU ms/block so far: 7.44, 9.70, 6.62, 9.93, 9.40, 9.57. 300 ms: 4.32, 4.32, 4.38, 3.92, 4.38, 4.19, 4.46.
- Public TN14 node CPU seconds rose during orders 7–12 (154 to 263) and fell back to 41.77 on order 13. Miner CPU stayed about 2396. Note in the final report; not yet a verdict.
- Next: finish 20/20, DK debug runtime marker after 74b, full report, Run 75, Run 29b, Run 72.

## Checkpoint 09:08 Brussels 1 Jan
- Run 74b finished 20/20. Amendment 9 rule not met: only CPU ms/block differs (median 9.485 vs 4.32, Holm 4.33e-5). Route-full and gap are 0 in all trials. Max tips Holm 0.418. Onset 0/10 and 0/10.
- TN14 node CPU spike orders 7-12: 300 ms orders 7, 10, 12 and 500 ms orders 8, 9, 11. Covariate MW p: node 0.579, miner 0.779, RAM 0.288.
- Retry fired on orders 15 (500 t7), 17 (500 t9), 18 (300 t9), each reaching symmetric topology before mining.
- Debug marker trial: Dagknight selected candidate lines 145/145/126.
- Report: runs/2027-01-01-run74b-stage11-sym-confirm.md.
- Next: mirror tn-master, Run 75, Run 29b, Run 72.


## Checkpoint 09:46 Brussels 1 Jan
- Debug marker trial had exited: its JSONL row is complete, and only the public TN14 kaspad and miner remained afterwards.
- Run 74b 2 s series and sanitized log extracts: `7ab27e6`. Per-trial peer_topology, peer_topo_retries, and per-node relay and orphan counts backfilled in `9352695`.
- Star-topology correction notes added to the earlier reports, tn-master, and the kaspa-master-file DK reference. Later wording states that "rule not met" is not no effect.
- Run 74a trial 3 markdown corrected to the CSV: started 2027-01-01T05:57:24.593Z, avg tips 1.95.
- Run 75 finished 5/5 at symmetric 1000 ms. Onset 5/5, route-full 5/5, storms 4/5, converged 0/5. Median route-full 516, CPU ms/block 129, max tips 69. No matched arm, because Amendment 16 does not add one.
- Run 29b delay choice: 1000 ms per link, because that is where the symmetric harness shows the backlog. Run 29b and Run 72 not started in this session.
- Per-trial DK debug marker was not enabled for Run 75, which had already started at info.

## Checkpoint 11:55 Brussels 1 Jan
- Run 76 finished 10/10. Order 10 committed 5ad385a. Full report, series and log extracts b2c061e.
- Marker-only trials: DK marker 2402/2295/2250, GD 0/0/0. DK marker trial had 0 route-full; not pooled.
- Run 29b delay decision: keep symmetric 1000 ms. Run 29b not started.

## Checkpoint 12:07 Brussels 1 Jan (docs only)
- Applied the Run 76 cross-audit follow-up: narrowed interpretation, single-node onsets, CSV backfill, Amendments 21 and 22 (A21 Run 29b at symmetric 1000 ms; A22 plans for 583 ms and the asymmetric 3-cycle). No trial started.
