# Historical Findings Sweep and Host-Outage Audit (2027-01-01)

*Scope and disclaimer: Read-only retrospective audit of `STP-KAS/kaspa-dagknight-study` by TN10 ops2 on 2027-01-01 (Europe/Brussels, UTC+1). All measurements reviewed are closed-lab private devnet, `simpa`, or public testnet (TN10/TN14) runs; no mainnet nodes or funds are involved. No `kaspad`, miner, or trial processes were started on any host for this sweep. All statistics below were recomputed directly from committed CSVs, JSON time series, and `rusty-kaspa` source at commit `9e266408`. Nothing has been added to `findings/`; confirmed candidates below are queued for joint review with TN10 ops before any promotion. Sanitized per Standing Rule 15.*

---

## 1. Priority Audit: Past High-Impact Claims Checked Against Linux Host Outages

Per stp's standing classification rule (recorded 2027-01-01 in `987b6b5` and Amendment 23): any gap, stall, timeout, or dropped session is classified as a host/own outage unless host causes are ruled out with evidence. Claims produced by Linux VM freezes or own-host infrastructure interruptions are **not** protocol or network findings.

Sources used for cross-checking:
- Linux kernel freeze and `virtio_balloon` investigation (`987b6b5`, `audits/host-outage-investigation-linux-2027-01-01.md`): 10 post-boot VM forks totaling 11,880 s (198.0 min) frozen time between 2026-12-31 04:52:54 CET and 2027-01-01 15:39 CET; 6 preceded 107-131 s earlier by `virtio_balloon: Out of puff!` bursts.
- Live 5 s Linux host monitor (deployed 15:45 CET): prospectively recorded **4 additional pre-freeze + whole-guest freeze cycles** between 18:00 and 20:01 CET (after Linux Run 31 ended, with `kaspad_count = 0, miner_count = 0`): 90.5 s pre-stall + 676.4 s freeze (18:00-18:12 CET), 92.1 s pre-stall + 732.3 s freeze (18:21-18:34 CET), 90.9 s pre-stall + 435.6 s freeze (18:37-18:45 CET), and 90.3 s pre-stall + 805.5 s freeze (19:46-20:01 CET) — totaling **2,649.7 s (~44.2 min)** frozen plus **363.8 s (~6.1 min)** of pre-freeze balloon stalls. Zero freezes occurred during this audit session (21:01-21:10 CET).
- Desk and Mini read-only Windows Event Log audit (`ee1e01e`, `audits/host-outage-investigation-desk-mini-2027-01-01.md`): zero sleep/standby (IDs 42/1/506/507), unexpected reboot (41/6008), WHEA hardware, Storport/disk (129/153), or application crash events across retained logs.

| ID | Past High-Impact Claim / Event | Host | Overlap with Freezes, Balloon Reclaim, or Session Gaps | Host-Outage Verdict | Notes |
|---|---|---|---|---|---|
| **M1** | Nov 2026 TN10 heartbeat blackouts (2026-11-06 to 2026-11-12) | Linux VM | 298 gaps > 180 s totaling 5,990.6 min (67.7% of wall time; max gap 521.8 min) (`987b6b5`) | **HOST-OUTAGE ARTEFACT** | Whole-guest VM hibernation during idle/unattended windows. Not a finding. |
| **M2** | 2026-12-27 TN14 8-hour endurance interruptions, missed bursts, node desync, IBD catch-ups | Linux VM | 6 whole-guest VM freezes (~160+ min total: 52.2, 39.8, 13.5, 6.4, 26.4, ~22 min) + ~90 s pre-stalls + 15 GiB disk guard stop (`987b6b5`) | **HOST-OUTAGE ARTEFACT** | Proven via VM fork events, halted monotonic clock, and simultaneous node+miner silence. Not a TN14 or `kaspad` finding. |
| **M3** | 2027-01-01 Linux Run 31 agent-session dropouts (12:07, 12:45, 12:57, 13:35, 15:14 CET) and post-run freezes (18:00-20:01 CET) | Linux VM | 5 infra session drops during Run 31; 4 live-monitored freeze cycles (44.2 min frozen) after Run 31 ended | **HOST-OUTAGE ARTEFACT** | Infra session-layer drops and idle VM hibernation; detached Run 31 trials had 0 sampling gaps. |
| **M4** | Linux Runs 15-17 live soak and reorg depth (2026-12-31 01:58-04:35 CET) | Linux VM | 0 gaps in 30 CSV rows (steps 255-316 s); VM reboot occurred *after* Soak 17 ended (04:36-04:52 CET) (`987b6b5`) | **SURVIVES** | Ruled out for VM freeze overlap; remains superseded as exploratory Linux data (no continuous PSI/balloon telemetry). |
| **M5** | Linux Runs 20 and 22 live-latency CPU spikes and early tip-storm observations (2026-12-31 06:42-10:24 CET) | Linux VM | 0 observed VM forks in window, but no 2 s monotonic series, no live PSI/balloon capture, and extreme trial-to-trial CPU variance (DK 100 ms: 6.7-958.1 ms/blk) | **UNDETERMINED** | Host CPU/balloon contention cannot be ruled out; Linux CPU readings are untrustworthy (`a0c31f1`). Exploratory, superseded. |
| **M6** | Linux Runs 24 and 25 (Stage 10): 12 DK tip storms and 7,103 `route is full` rejects (2026-12-31 10:35-17:23 CET) | Linux VM | 0 VM freezes inside active trials (9,743 samples, max step 2.09 s; VM Fork 2 fell in the 14:19-14:58 inter-run gap); however, storms occurred under own-host CPU-pinning contention + 2-hop star topology | **SURVIVES** (for VM freezes); **HOST-OUTAGE ARTEFACT** (own-host CPU-pinning config) | Not a whole-guest freeze, but confounded by own-host core pinning and star topology; exploratory, superseded. |
| **M7** | Linux Run 28: 52 DK 500 ms miner RPC timeouts and 2 sampling stalls in `GD 500 ms t10` (2026-12-31 21:10-01:32 CET) | Linux VM | 0 VM freezes (6,298 samples, max step <= 6 s); 2 brief stalls (2.62 s, 4.58 s) in `GD 500 ms t10`; all 52 timeouts in DK 500 ms, 0 in interleaved GD 500 ms | **HOST-OUTAGE ARTEFACT** (2 GD stalls); **UNDETERMINED** (52 DK timeouts for fine-grained host contention) | Whole-guest freezes ruled out, but live PSI/balloon telemetry was absent and topology was a 2-hop star. Exploratory, superseded. |
| **M8** | Desk Stage 11 runs (Runs 27-76, Desk Run 31, A26, A27): storms, CPU separation, setup `h2` errors, `74a` T2 drift | Desk PC (bare metal) | Windows Event Log (`ee1e01e`) rules out sleep/reboot/crash/WHEA/disk resets; A26/A27 live host capture shows 0 clock jumps; Runs 27-76 lacked continuous CPU/RAM/disk telemetry and all Desk runs share host with public TN14 miner (~8 cores) | **SURVIVES** (for clock/sleep freezes on A26/A27 and Event-Log checks); **UNDETERMINED** (for unmonitored host contention in setup `h2` errors, `addPeer` retries, and `74a` T2) | Bare-metal Desk results are the valid pilot/confirmatory basis; setup errors without continuous host telemetry stay host-outage candidates per Amendment 23. |

---

## 2. Summary Table of Historical Sweep Candidates

| ID | Candidate Title | Scope | Verdict | Effect on Earlier Verdicts |
|---|---|---|---|---|
| **C01** | `getBlockDagInfo.blockCount` and `headerCount` are DAA-score estimates, not stored counts, across all stages | Our harness | **CONFIRMED** | Invalidates `counts_equal` settle checks (all 3 A27 DK trials had equal sinks; GD had 195 `block_count` drops in settle). Labels all historical `avg_lag`, `realized_bps`, and `cpu_ms_per_blk` as DAA-estimate-derived. |
| **C02** | `route is full` is a gRPC-only miner admission drop; wRPC harnesses cannot observe it | Our harness | **CONFIRMED** | Confirms `route_full = 0` on wRPC runs (Linux R28, Linux/Desk R31) is "not measured", and gRPC `route_full` on Stage 11 runs measures RPC queue saturation, not consensus state. |
| **C03** | `--connect` disables inbound peers (`inbound_limit = 0`), turning intended triangles into 2-hop stars | Our harness | **CONFIRMED** | Supersedes all 11+ star runs (Runs 24-30, 400 ms bracket, 71, 73). On symmetric 3-cycle at 500 ms, lag drops from ~138-168 (star) to ~12 (Desk R31) / ~30 (R74b) with 0 storms. |
| **C04** | `sink_agree_pct` during active mining is a propagation-delay snapshot artefact, not non-convergence | Our harness | **CONFIRMED** | Explains 0-2% live `sink_agree_pct` in Desk/Linux Run 31 despite 60/60 post-mining convergence (`settle_ms` down to 1 ms). |
| **C05** | Linux VM freezes and `virtio_balloon` reclaim invalidate Linux CPU and unattended-run measurements | Host (Linux VM) | **CONFIRMED** | Supports the 2027-01-01 clean-restart decision (`a0c31f1`): all Linux runs are exploratory/superseded; Desk and Mini only for confirmatory series. |
| **C06** | Unmatched `found_bps` and late-window miner backpressure confound engine throughput comparisons | Our harness / shared host | **CONFIRMED** | In A26, `found_bps_first60` does not differ (DK 8.25 vs GD 7.85, p = 0.841), while full-window `found_bps` drops in DK (7.72 vs 8.26, p = 0.032) as DK CPU rises. Blocks tuning miner rates to A26. |
| **C07** | Short settle windows (30-90 s) misclassify in-flight proxy backlog as non-convergence at 1000 ms | Our harness | **CONFIRMED** | A26 GD trials still received late blocks at 390 s (median delay 136-178 s); A27 long-settle proved GD converges 3/3 in 255-295 s and DK reached equal sinks in 72-314 s. |
| **C08** | Statistical claims: Holm/MW arithmetic, tie-handling nuance in Run 76, and low power at n = 5 | Analysis / statistics | **PARTLY** | Run 73 (Holm 4.33e-5) and Run 75/75c/A26 MW p-values recompute cleanly. Run 76 order-5-excluded p-values were corrected to 0.01587 (no-ties bound), though exact permutation with 5 tied GD zeros gives 0.00794. Small-n (n = 5) limits power on binary endpoints (e.g. onset 3/5 vs 0/5, p = 0.167). |
| **C09** | Active-window orphan counts (`orphans_act` / `orphan_lines`) are transient propagation orphans, not lost blocks | Our harness / P2P | **CONFIRMED** | Across Desk Run 31 (Arms A-C) and Run 74a-76, hundreds of active-window orphans resolved cleanly on settle (60/60 converged in Desk Run 31). |
| **C10** | Open issue: inbound `h2 protocol error: error reading a body from connection` and `addPeer` retries during setup | Harness / host candidate | **NEEDS LIVE RE-TEST** | Currently classified as host-outage candidate (Amendment 23). Requires controlled setup-timing and host-telemetry capture on Desk. |
| **C11** | Open issue: P2P IBD `BadMerkleRoot` rejections in Stage 9/10 | Node / P2P IBD | **NEEDS LIVE RE-TEST** | Earlier RPC-mismatch explanation was retracted in Amendment 4. Stage 11 runs had near-zero IBD, so the P2P IBD path remains untested. |
| **C12** | Open issue: Run 74a Trial 2 node-1 elevated orphans (147 vs 67/82) and lag (avg 51.6, max 129) | Node / host candidate | **NEEDS LIVE RE-TEST** | Single-trial anomaly in a 3-trial GD validation run without continuous host telemetry; unresolved pending instrumented Run 29b / Desk host capture. |
| **C13** | Claimed positive finding: DAG Knight uses more CPU than GHOSTDAG on symmetric Desk runs | Node / engine (Desk) | **CONFIRMED** | **Holds independently of `blockCount`** across all Desk symmetric datasets: 1.23-1.68x at 300-500 ms (Desk R31), 17.8-18.8x at 667 ms (R76), and 48.5-51.5x at 1000 ms (A26, p = 0.00794). Public TN14 miner CPU did not differ between DK and GD (p = 0.103). |
| **C14** | Claimed positive finding: DK and GD match on network metrics at 300-500 ms symmetric, diverging at 667-1000 ms | Node / engine (Desk) | **PARTLY** | Matching at 300-500 ms symmetric is confirmed (Desk R31, n = 60, 0 storms, lag p > 0.60). Divergence at 667-1000 ms holds on `max_tips` (R76 p = 0.00794; A26 p = 0.0397) and `route_full`, while `avg_lag` is non-significant in R76 (p = 0.548) and A26 (p = 0.421), and hub-vs-delay remains unsettled. |
| **C15** | Run 31 Arm A (real-PoW) is not comparable with Arms B/C (skip-PoW Poisson) | Our harness | **CONFIRMED** | Already documented in `fe80b2c` and `7672dd2`. Different mining mechanism, CPU profile (+39-47% in Arm A at 300 ms), and target rate prevent cross-arm pooling. |
| **C16** | Early `simpa` and Mini DAG Knight structural probes (Stages 1-8, Runs 01-19, Mini rank/trio sweeps) | Simulator / consensus | **PARTLY** | Deterministic `simpa` and Mini rank-search structural probes do not depend on Linux VM timing or `blockCount`; however, any live-node throughput or CPU ratios from Linux Runs 02-19 are exploratory/superseded. |

---

## 3. Detailed Candidate Re-Tests

### C01 — `getBlockDagInfo.blockCount` and `headerCount` are DAA-score estimates across all stages
- **Scope:** Our harness metric (not a Kaspa or DAG Knight bug; `kaspad` implements its documented behavior).
- **Origin:** `aacc3ba` (`findings/2027-01-01-blockcount-is-daa-estimate.md`), `133b004`, `4dd74c8`, `d7598fd`, `1b997c9`, and every harness CSV from Linux Run 02 through Desk A27.
- **Original claim:** Historical reports used `getBlockDagInfo.blockCount` as a literal count of stored/mined blocks to compute `avg_lag`, `max_lag`, `realized_bps`, `cpu_ms_per_blk`, and settle agreement (`counts_equal`).
- **Re-test method:** Traced `consensus/src/consensus/mod.rs:845-859` and `rpc/service/src/service.rs:1030-1048` at `9e266408`, and scanned all 6 JSON settle series in `desk/a27-long-settle/`.
- **Evidence:**
  - `consensus/src/consensus/mod.rs:851-858`: both `block_count = virtual_score.saturating_sub(retention_period_root_score)` and `header_count = headers_selected_tip_daa.max(virtual_score).saturating_sub(retention_period_root_score)` are DAA-score estimates, not database counts.
  - Re-scanning `desk/a27-long-settle/*_settle_series.json` shows that **non-monotonic `block_count` drops occur in BOTH engines**, and far more frequently in GHOSTDAG:
    - `DK t1`: 1 drop (`n2: 1024 -> 981` at 8.8 s); `sinks_equal = true` first at 129.1 s.
    - `DK t2`: 1 drop (`n1: 1106 -> 989` at 25.2 s); `sinks_equal = true` first at 314.2 s; censored at 600 s only because `block_count = [1456, 1455, 1456]` (`counts_equal = false`).
    - `DK t3`: 0 drops; `sinks_equal = true` first at 72.3 s; censored at 600 s only because `block_count = [1211, 1219, 1215]` (`counts_equal = false`).
    - `GD t1`: **73 drops** (e.g. `1869 -> 1777` at 78.7 s, `1975 -> 1871` at 88.6 s); `GD t2`: **58 drops**; `GD t3`: **64 drops** (**195 drops total across 3 GD trials**).
- **Verdict:** **CONFIRMED** (extends `aacc3ba` to `headerCount` and quantifies 195 GD settle drops across A27).
- **Effect on earlier verdicts:** Invalidates `counts_equal` as a convergence test across the entire study; all 3 A27 DK trials reached equal sinks within 72-314 s. Does **not** overturn the Desk CPU separation (which holds on absolute CPU and CPU per found block; see C13).

---

### C02 — `route is full` is a gRPC-only miner admission drop; wRPC harnesses do not measure it
- **Scope:** Our harness / RPC transport layer.
- **Origin:** `READING-GUIDE.md`, `desk/run31-desk-replicas.csv`, `linux/run28-rate-matched.md`, `runs/2027-01-01-run76-stage11-sym-667ms.md`.
- **Original claim:** Early Stage 11 reading rules treated `route_full` as a primary consensus/backlog endpoint, and zero `route_full` counts appeared in both gRPC and wRPC CSVs.
- **Re-test method:** Traced `RouteIsFull` across `rusty-kaspa@9e266408` (`rpc/grpc/` vs `rpc/wrpc/`) and checked harness CSVs.
- **Evidence:**
  - `rpc/grpc/server/src/request_handler/factory.rs:144-152`: `SubmitBlock` registers `KaspadRoutingPolicy::DropIfFull` with queue size `10.max(network_bps * 2)` (20 at 10 BPS), returning `SubmitBlockRejectReason::RouteIsFull`.
  - Searching `rpc/wrpc/` returns **0 matches** for `RouteIsFull` or `route is full`.
  - `desk/run31-desk-replicas.csv` explicitly marks `route_full_status = "not measured (wRPC)"` on all 60 trials.
  - Conversely, Stage 11 Runs 74a-76, A26, and A27 used `kaspa-miner` 0.2.6 over gRPC (`--rpclisten`), so `route_full` was measured there — as a gRPC admission-queue drop, not a consensus state.
- **Verdict:** **CONFIRMED**.
- **Effect on earlier verdicts:** Confirms that wRPC runs (Linux R28, Linux/Desk R31) cannot be compared on `route_full`, and that confirmatory Stage 11 phases (MC-24) correctly demoted `route_full` from a primary endpoint in favor of node-state endpoints.

---

### C03 — `--connect` sets `inbound_limit = 0`, turning intended 3-node triangles into 2-hop stars
- **Scope:** Our harness setup.
- **Origin:** `53057ba`, `stage11/asymmetric-star-root-cause.md`, `audits/self-audit-2027-01-01.md`, `audits/self-audit-ops2-2027-01-01.md`.
- **Original claim:** Runs 24-30, 400 ms bracket, Run 71, and Run 73 were described as symmetric 3-node meshes where DK suffered severe 500 ms backlogs/storms.
- **Re-test method:** Verified `kaspad/src/daemon.rs:566-568` at `9e266408` and compared 500 ms star vs 500 ms symmetric CSVs.
- **Evidence:**
  - `kaspad/src/daemon.rs:566-568`: `outbound_target` and `inbound_limit` are both set to `0` whenever `connect_peers` (`--connect`) is non-empty.
  - Recomputed 500 ms median `avg_lag` comparison:
    - Star topology (Linux Run 28, 500 ms): DK `138.0`, GD `168.1` (nodes 2 and 3 separated by ~1000 ms through hub node 1).
    - Symmetric 3-cycle (Desk Run 31 Arm C, 500 ms, verified `2/1/1` peer topology): DK `11.95`, GD `11.70` (`p = 0.782`), **0 storms** in 20/20 trials.
    - Symmetric 3-cycle (Desk Run 74b, DK 500 ms): median `avg_lag = 30.25`, **0 storms**, **0 `route_full`**.
- **Verdict:** **CONFIRMED**.
- **Effect on earlier verdicts:** All 11+ `--connect` runs remain measurements of a 2-hop star, not a symmetric triangle, and are properly classified as exploratory/superseded.

---

### C04 — `sink_agree_pct` during active mining is a propagation-delay snapshot artefact
- **Scope:** Our harness metric.
- **Origin:** `000b3dc`, `fe80b2c`, `7672dd2` (`linux/run31-symmetric.csv`, `desk/run31-desk-replicas.csv`).
- **Original claim:** Live 2 s snapshots showed very low `sink_agree_pct` (0-2%) across all Run 31 arms, which could be misread as consensus disagreement.
- **Re-test method:** Recomputed median `sink_agree_pct` and post-mining `converged` across all 120 Run 31 trials (60 Desk + 60 Linux).
- **Evidence:**
  - Desk Run 31: Arm A median `sink_agree_pct` DK 1.0% / GD 0.0%; Arm B DK 1.0% / GD 1.0%; Arm C DK 0.0% / GD 0.0% — yet **60/60 trials converged** once mining stopped (`settle_ms` down to 1 ms).
  - Linux Run 31: Arm A DK 2.0% / GD 1.0%; Arm B DK 1.0% / GD 0.0%; Arm C DK 0.0% / GD 0.0% — yet **60/60 trials converged**.
  - At 7.2-8.0 BPS with 300-500 ms one-way link delay (~2.2-4.0 new blocks produced per propagation delay), nodes rarely hold the identical instantaneous tip at a simultaneous poll.
- **Verdict:** **CONFIRMED**.
- **Effect on earlier verdicts:** Already clarified in `fe80b2c` and `7672dd2`. `sink_agree_pct` during active mining should not be used as a consensus-failure indicator.

---

### C05 — Linux VM freezes and `virtio_balloon` reclaim invalidate Linux CPU and unattended-run measurements
- **Scope:** Host infrastructure (Linux VM).
- **Origin:** `987b6b5`, `a0c31f1`, live host-monitor log (2027-01-01).
- **Original claim:** Earlier Linux runs treated Linux CPU timings and unattended endurance gaps as workload/protocol observations.
- **Re-test method:** Audited `987b6b5` kernel records and inspected the live 5 s host-monitor log from 15:45 to 21:06 CET.
- **Evidence:**
  - `987b6b5`: 198.0 min frozen in 34.8 h (~9.5%), 10 post-boot VM forks, 12 `virtio_balloon` bursts, cumulative CPU PSI 9.0%, Nov 2026 67.7% frozen, Dec 27 ~160+ min frozen.
  - Live host monitor (18:00-20:01 CET): 4 additional ~90 s pre-freeze stalls followed by 4 whole-guest freezes totaling 44.2 min while idle.
- **Verdict:** **CONFIRMED**.
- **Effect on earlier verdicts:** Confirms the 2027-01-01 clean-restart rule (`a0c31f1`): Linux runs are exploratory/superseded and never pooled with Desk/Mini confirmatory runs.

---

### C06 — Unmatched `found_bps` and late-window miner backpressure confound engine throughput comparisons
- **Scope:** Our harness / shared-host miner scheduling.
- **Origin:** `4ea85ae` (Run 75), `d1b4cd7` (Run 75c), `4744d1a` (A26), `708afcf` (ops2 A26 audit), `aba1b56` (Grok Bot A26 audit).
- **Original claim:** Lower DK `found_bps` in Run 75 vs 75c and A26 was considered as a candidate for miner rate-tuning in the A27 draft.
- **Re-test method:** Recomputed exact Mann-Whitney U on `found_bps` and `found_bps_first60` in Run 75 vs 75c, Run 76, and A26 CSVs.
- **Evidence:**
  - Run 75 vs 75c (1000 ms, non-interleaved): DK `found_bps` 7.73 vs GD 8.12 (`p = 0.03175`), while `gap_found_minus_realized` did not differ (2.60 vs 1.77, `p = 0.548`).
  - Run 76 (667 ms, interleaved): DK `found_bps` 8.02 vs GD 8.01 (`p = 1.000`).
  - Desk A26 (1000 ms, interleaved): **`found_bps_first60` did not differ** (DK med `8.250` vs GD med `7.850`, `p = 0.84127`), whereas full-300 s `found_bps` was lower in DK (`7.720` vs `8.260`, `p = 0.03175`) — appearing only after DK CPU load built up (48.5x GD).
- **Verdict:** **CONFIRMED**.
- **Effect on earlier verdicts:** Confirms that A26's lower full-window DK `found_bps` is a late-window backpressure/host-load effect, not a baseline miner-rate mismatch. Supports the decision in `708afcf` / `3629b8f` not to retune miner rates to A26.

---

### C07 — Short settle windows (30-90 s) misclassify in-flight proxy backlog as non-convergence
- **Scope:** Our harness settle timeout.
- **Origin:** `4744d1a` (A26), `634d02a` (A26 diagnostic), `ccdfe55` (A27 long-settle).
- **Original claim:** 0/10 trials converged in A26's 90 s settle window, which initially looked like consensus non-convergence at 1000 ms.
- **Re-test method:** Re-examined `desk/a26-evidence/diagnostic/settle_derived.csv` and all 6 JSON series in `desk/a27-long-settle/`.
- **Evidence:**
  - In A26 `settle_derived.csv`, all 5 GD trials were still receiving late blocks from the delay proxy at `390.0-390.7 s` (the exact end of the 90 s settle window), with median found-to-delivery delays of **136-178 s** (max 156-215 s).
  - In A27 long-settle (600 s window), GD converged 3/3 at **255-295 s** (first `sinks_equal` at 295.3 s, 254.6 s, 282.0 s), and DK reached `sinks_equal = true` in 3/3 trials at **72.3 s, 129.1 s, and 314.2 s**.
- **Verdict:** **CONFIRMED**.
- **Effect on earlier verdicts:** A26's 0/10 convergence rate is a harness-window artefact, not a protocol divergence. Confirms Amendment 27/28's longer settle window (>= 600 s at 1000 ms delay).

---

### C08 — Statistical claims: Holm/MW arithmetic, Run 76 tie-handling nuance, and small-n power
- **Scope:** Statistical analysis.
- **Origin:** `bc59c1e` (Run 73), `b2c061e` (Run 76), `6bcf362` (ops2 audit), `08ae2d6` (Run 76 correction), `d1b4cd7` (Run 75c), `4744d1a` (A26).
- **Original claim:** Multiple reports stated exact two-sided Mann-Whitney and Holm-Bonferroni p-values; Run 76 originally reported 0.00794 for 4 DK vs 5 GD (without order 5) and later corrected two values to 0.01587.
- **Re-test method:** Recomputed exact two-sided permutation Mann-Whitney U (with midranks for ties) and Holm-Bonferroni adjustments from committed CSVs for Runs 73, 74b, 75 vs 75c, 76, Desk Run 31, and A26.
- **Evidence:**
  - Run 73 (n = 10 vs 10): all 4 primary endpoints recompute to `p = 1.083e-5`, Holm = `4.330e-5` (exact match to `bc59c1e`).
  - Run 74b (n = 10 vs 10): `cpu_ms_per_blk` `p = 1.083e-5`, `avg_lag` `p = 1.083e-5`, `max_tips` `p = 0.1393`, `route_full` `p = 1.000` (exact match).
  - Run 75 vs 75c (n = 5 vs 5): `route_full`, `cpu_ms_per_blk`, `max_tips`, `avg_lag` all `p = 0.00794` (Holm over 4 endpoints = `0.03175`; exact match).
  - **Run 76 without order 5 (n = 4 DK vs 5 GD) tie nuance:** Under no ties, the minimum two-sided MW p-value for 4 vs 5 is `2/126 = 0.01587` (adopted in `08ae2d6`). However, in `route_full` (DK `[69, 31, 216, 56]` vs GD `[0, 0, 0, 0, 0]`), the 5 tied GD zeros make the permutation rank-sum distribution asymmetric around its mean (20): the observed DK rank sum is 30 (`|30 - 20| = 10`), while the minimum possible sum of 4 ranks is 12 (`|12 - 20| = 8 < 10`), so the exact two-sided permutation p-value with midranks is `1/126 = 0.00794` (same for `max_tips`, where GD has four tied 4s and one 3). Adopting the conservative no-ties bound `0.01587` in `08ae2d6` is defensible and avoids overstating significance, and both values remain < 0.05.
  - **Power limit at n = 5:** For binary endpoints (e.g. Run 76 onset 3/5 vs 0/5, exact Fisher `p = 0.167`; A26 storms), n = 5 per arm has low power and cannot support strong null or superiority claims.
- **Verdict:** **PARTLY** (reported arithmetic is sound; the conservative Run 76 correction stands; small-n power limits remain real and motivate n >= 10 per arm in Run 29b / MC-24).
- **Effect on earlier verdicts:** No headline verdict changes; confirms why MC-24 requires n >= 10 per arm for confirmatory runs.

---

### C09 — Active-window orphan counts (`orphans_act` / `orphan_lines`) are transient propagation orphans
- **Scope:** Our harness / P2P block propagation.
- **Origin:** `fe80b2c`, `7672dd2`, `runs/2027-01-01-run74a-stage11-sym-gd-validation.csv`.
- **Original claim:** High active-window orphan log counts (e.g. median 273-309 in Desk Run 31 Arm C at 500 ms) needed verification so they were not misread as unresolved forks or lost blocks.
- **Re-test method:** Recomputed median `orphan_lines` across Desk Run 31 Arms A-C and checked post-mining convergence.
- **Evidence:**
  - Desk Run 31 median `orphan_lines`: Arm A DK 35 vs GD 27; Arm B DK 12 vs GD 13; Arm C DK 309 vs GD 273.5.
  - All 60/60 Desk Run 31 trials converged cleanly after mining stopped, showing these are transient out-of-order arrivals under 300-500 ms delay whose parents arrive shortly after.
- **Verdict:** **CONFIRMED**.
- **Effect on earlier verdicts:** Already clarified in `fe80b2c` and `7672dd2`. Active-window orphan counts are a propagation-delay covariate, not a consensus failure.

---

### C10 — Open issue: inbound `h2 protocol error: error reading a body from connection` and `addPeer` retries
- **Scope:** Harness setup / host-outage candidate (Amendment 23).
- **Origin:** `READING-GUIDE.md`, `audits/mc-18-stage11-preregistration.md` (Amendments 17 & 23), `138ebbb`.
- **Original claim:** Inbound gRPC/h2 handshake errors and `addPeer` retries occurred intermittently during Stage 11 setup on Desk.
- **Re-test method:** Reviewed committed logs and Amendment 23 classification; no live host telemetry existed for the earlier Desk setup failures.
- **Evidence:** Setup errors occurred in Runs 74a-76 prior to Amendment 23 continuous host capture; Windows Event Log (`ee1e01e`) rules out crashes/sleep, but cannot rule out transient CPU/socket contention during rapid 3-node startup.
- **Verdict:** **NEEDS LIVE RE-TEST** (remains classified as host-outage candidate per Amendment 23).
- **Effect on earlier verdicts:** Does not alter active-window engine verdicts (all pilot trials passed pre-trial topology verification before active mining began).
- **Live re-test spec:** See Section 4, Spec S1.

---

### C11 — Open issue: P2P IBD `BadMerkleRoot` rejections in Stage 9/10
- **Scope:** Node / P2P IBD path (not RPC submit, not DK virtual processor).
- **Origin:** `linux/2026-12-31-run25-stage10.md:76`, `audits/grok-bot-cross-audit-stage9-10.md:178`, `audits/mc-18-stage11-preregistration.md:106-125` (Amendment 4).
- **Original claim:** Amendment 2 initially attributed `BadMerkleRoot` to miner/node RPC version mismatch (`rpc/service/src/service.rs:339-346`); Amendment 4 retracted that claim because Stage 9/10 logged `"IBD with peer ... invalid merkle root"` on the P2P IBD path, and Run 27 had `ibd_lines = 0` in 19/20 trials.
- **Re-test method:** Traced `RuleError::BadMerkleRoot` in `rusty-kaspa@9e266408` (`consensus/src/pipeline/body_processor/body_validation_in_isolation.rs:41`, `processor.rs:196-201`, `rpc/service/src/service.rs:339-346`) and verified IBD coverage in Stage 11 reports.
- **Evidence:** `body_validation_in_isolation.rs:41` raises `BadMerkleRoot` whenever `block.header.hash_merkle_root != calculated`, and `processor.rs:196-201` intentionally avoids marking the block as known-invalid. Because Stage 11 trials rarely triggered P2P IBD, the Stage 9/10 IBD trigger remains unverified on Desk.
- **Verdict:** **NEEDS LIVE RE-TEST** (not a vulnerability claim; mechanism unestablished).
- **Effect on earlier verdicts:** Keeps the Amendment 4 retraction in force; no Stage 11 verdict is affected.
- **Live re-test spec:** See Section 4, Spec S2.

---

### C12 — Open issue: Run 74a Trial 2 node-1 elevated orphans and lag
- **Scope:** Node / host-outage candidate (Desk).
- **Origin:** `2f75146`, `9352695`, `runs/2027-01-01-run74a-stage11-sym-gd-validation.csv`, `stage11/run29b-build-and-gd-node1-note.md`.
- **Original claim:** In Run 74a (GD 500 ms, n = 3), Trial 2 showed higher `avg_lag` (51.6, max 129) and node-1 orphans (147 vs 67/82 on nodes 2/3) than Trials 1 (19.3, orphans 69/94/87) and 3 (36.6, orphans 95/81/87).
- **Re-test method:** Re-checked `runs/2027-01-01-run74a-stage11-sym-gd-validation.csv` and `stage11/gd-node1-lag-recheck.md`.
- **Evidence:** All 3 trials had `route_full = 0`, `max_tips = 4`, and `converged = true`. Because Run 74a had no continuous per-second host telemetry, transient Desk CPU/IO contention on node 1 cannot be ruled out.
- **Verdict:** **NEEDS LIVE RE-TEST**.
- **Effect on earlier verdicts:** None (Run 74a is a pilot validation run, not confirmatory).
- **Live re-test spec:** See Section 4, Spec S3.

---

### C13 — Claimed positive finding: DAG Knight uses more CPU than GHOSTDAG on symmetric Desk runs
- **Scope:** Node / consensus engine (bare-metal Desk PC, private devnet, `rusty-kaspa@9e266408`).
- **Origin:** `7672dd2` (Desk Run 31), `b2c061e` / `08ae2d6` (Run 76), `4744d1a` (A26), `ccdfe55` (A27).
- **Original claim:** DAG Knight consumes substantially more CPU than GHOSTDAG across 300-1000 ms delays, with the gap widening sharply at high delay.
- **Re-test method:** Recomputed exact two-sided Mann-Whitney U on **`blockCount`-independent** CPU metrics (`cpu_s_per_wall_s` / total CPU seconds, and `cpu_ms_per_found_blk` using miner-logged found blocks) across ALL Desk symmetric datasets, excluding all Linux runs, and tested whether public TN14 miner CPU differed between DK and GD arms in A26.
- **Evidence (all bare-metal Desk, verified symmetric 3-cycle, independent of `blockCount`):**
  - **Desk Run 31 Arm A (300 ms, real-PoW, n = 10 vs 10):** `cpu_s_per_wall_s` DK `0.1105` vs GD `0.0835` (**1.32x**, `p = 0.00001`); `cpu_ms_per_found_blk` DK `13.29` vs GD `10.38` (**1.28x**, `p = 0.00002`).
  - **Desk Run 31 Arm B (300 ms, skip-PoW, n = 10 vs 10):** `cpu_s_per_wall_s` DK `0.0750` vs GD `0.0600` (**1.25x**, `p = 0.00839`); `cpu_ms_per_found_blk` DK `10.01` vs GD `8.16` (**1.23x**, `p = 0.00893`).
  - **Desk Run 31 Arm C (500 ms, skip-PoW, n = 10 vs 10):** `cpu_s_per_wall_s` DK `0.1160` vs GD `0.0695` (**1.67x**, `p = 0.00001`); `cpu_ms_per_found_blk` DK `15.55` vs GD `9.25` (**1.68x**, `p = 0.00001`).
  - **Desk Run 76 (667 ms, interleaved, n = 5 vs 5):** total 300 s CPU DK `584.7 s` vs GD `31.2 s` (**18.8x**, `p = 0.00794`); `cpu_ms_per_found_blk` DK `232.0` vs GD `13.0` (**17.8x**, `p = 0.00794`).
  - **Desk A26 (1000 ms, interleaved, n = 5 vs 5, live host capture):** `cpu_s_per_wall_s` DK `1.359` vs GD `0.028` (**48.5x**, `p = 0.00794`); `cpu_ms_per_found_blk` DK `180.5` vs GD `3.5` (**51.5x**, `p = 0.00794`).
  - **Public TN14 miner confound check (A26):** `tn14_miner_cpu_s` was DK med `2395.8 s` vs GD med `2396.6 s` (`p = 0.103`, <0.04% difference), ruling out differential background miner load as the cause of the 48.5x separation.
- **Verdict:** **CONFIRMED** (holds strongly and independently of `blockCount` and Linux host artefacts).
- **Effect on earlier verdicts:** Confirms the primary positive engine finding of the Desk symmetric series. Still scoped to 3-node devnet on Desk with `rusty-kaspa@9e266408`; instrumented Run 29b is needed to attribute which internal DK routine dominates the CPU cost.

---

### C14 — Claimed positive finding: DK and GD match on network metrics at 300-500 ms symmetric, diverging at 667-1000 ms
- **Scope:** Node / engine (bare-metal Desk PC, symmetric 3-cycle).
- **Origin:** `7672dd2` (Desk Run 31), `bcb7ba2` (Run 74b), `b2c061e` / `08ae2d6` (Run 76), `4744d1a` (A26).
- **Original claim:** On the symmetric 3-cycle, DK and GD are indistinguishable on tips, lag, storms, and convergence at 300-500 ms, while DK develops elevated tips and `route_full` rejects at 667-1000 ms.
- **Re-test method:** Recomputed exact MW p-values on `max_tips`, `avg_lag`, storms, and `route_full` across Desk Run 31 (300/500 ms), Run 76 (667 ms), and A26 (1000 ms).
- **Evidence:**
  - **300-500 ms symmetric (Desk Run 31, n = 60):** 0 storms in both engines; `max_tips` identical (Arm A 4 vs 4, Arm B 3 vs 3, Arm C 3 vs 3); `avg_lag` non-significant (Arm A `p = 0.838`, Arm B `p = 0.603`, Arm C `p = 0.782`); 60/60 converged.
  - **667 ms symmetric (Run 76, n = 5 vs 5):** `max_tips` DK 66 vs GD 4 (`p = 0.00794`), `route_full` DK 69 vs GD 0 (`p = 0.00794`), **but** `avg_lag` non-significant (99.8 vs 87.0, `p = 0.548`) and onset 3/5 vs 0/5 (`p = 0.167`).
  - **1000 ms symmetric (A26, n = 5 vs 5):** `max_tips` DK 68 vs GD 4 (`p = 0.0397`), `route_full` DK 1080 vs GD 0 (`p = 0.0476`), **but** `avg_lag` non-significant (65.8 vs 50.8, `p = 0.421`), and `avg_lag` itself depends on the `blockCount` DAA estimate.
- **Verdict:** **PARTLY** (300-500 ms parity and 667-1000 ms `max_tips` separation are confirmed; `avg_lag` does not separate DK from GD in interleaved Desk runs, and hub-vs-delay remains unsettled).
- **Effect on earlier verdicts:** Narrows the high-delay network divergence claim specifically to `max_tips` (and gRPC `route_full`), not `avg_lag` or settle failure.

---

### C15 — Run 31 Arm A (real-PoW) is not comparable with Arms B/C (skip-PoW Poisson)
- **Scope:** Our harness design.
- **Origin:** `fe80b2c`, `7672dd2`.
- **Original claim:** Run 31 combined Arm A (300 ms real-PoW) with Arms B/C (300/500 ms skip-PoW).
- **Re-test method:** Compared `cpu_s_per_wall_s` and `miner_kind` between Desk Run 31 Arm A and Arm B (both at 300 ms).
- **Evidence:** At identical 300 ms delay, Arm A real-PoW used ~47% more node CPU in DK (`0.1105` vs `0.0750`) and ~39% more in GD (`0.0835` vs `0.0600`) than Arm B skip-PoW Poisson, confirming distinct workload dynamics.
- **Verdict:** **CONFIRMED**.
- **Effect on earlier verdicts:** Already enforced in `fe80b2c` and `7672dd2`; arms must be analyzed separately.

---

### C16 — Early `simpa` and Mini DAG Knight structural probes (Stages 1-8)
- **Scope:** Deterministic simulator (`simpa`) and Mini single-node/loopback consensus probes.
- **Origin:** `linux/2026-12-30-run01` through `linux/2026-12-31-run19`, `mini/2026-12-31-*.md`.
- **Original claim:** Early stages established deterministic `simpa` behavior (Level-0 divergence, dyadic ablation, k-sweep) and Mini rank-search / trio-score structural properties.
- **Re-test method:** Audited dependency on Linux host timing and `blockCount` across Stage 1-8 reports.
- **Evidence:** Deterministic `simpa` simulations and Mini rank/score probes test exact consensus functions and do not depend on Linux VM wall-clock scheduling. By contrast, live multi-node Linux timing/CPU ratios in Runs 02-19 ran on the unmonitored Linux VM and used `blockCount` for lag/CPU-per-block.
- **Verdict:** **PARTLY** (deterministic structural probes stand as algorithmic notes; live Linux timing/CPU runs in Stages 1-8 remain exploratory/superseded).
- **Effect on earlier verdicts:** Preserves the clean boundary in `READING-GUIDE.md`.

---

## 4. Concrete Live Re-Test Specs for TN10 ops (Desk / Mini)

No live tests were run during this sweep. The three open issues with verdict **NEEDS LIVE RE-TEST** can be resolved with the following compact specs on bare-metal Desk (with Amendment 23/28 host telemetry and virtual-parent recording):

- **Spec S1 — Setup `h2 protocol error` and `addPeer` retries (C10):**
  - **Host and setup:** Desk PC, symmetric 3-cycle harness (`run75_marker_a28`).
  - **Design:** 20 rapid cold start-stop setup cycles (10 DK, 10 GD, interleaved; 0 s mining needed — stop immediately after topology verification) comparing two staggered startup delays: 0 s vs 2 s between node launches and `addPeer` calls.
  - **Duration:** ~15 min total.
  - **Primary endpoints:** Count of inbound `h2 protocol error` lines, `addPeer` retry count, time to `2/1/1` topology, and simultaneous Desk host CPU/RAM/disk-queue telemetry from the Amendment 23 sampler.
  - **Decision rule:** If errors vanish with 2 s stagger or correlate with Desk CPU spikes, classify definitively as harness/host setup race.

- **Spec S2 — P2P IBD `BadMerkleRoot` trigger (C11):**
  - **Host and setup:** Desk PC, 2-node private devnet (Node 1 mines 2,000 blocks ahead; Node 2 joins fresh over 0 ms and 500 ms proxy delay to force real P2P IBD).
  - **Design:** n = 6 IBD joins (3 DK, 3 GD, interleaved) with debug logging on `body_processor` and `ibd` flows.
  - **Duration:** ~20 min total.
  - **Primary endpoints:** Count of `BadMerkleRoot` / `invalid merkle root` lines during IBD, peer disconnect count, and whether Node 2 completes IBD cleanly.
  - **Decision rule:** Reproduces or rules out the Stage 9/10 P2P IBD path on bare-metal Desk under controlled IBD load.

- **Spec S3 — Run 74a Trial 2 node-1 orphan/lag asymmetry (C12):**
  - **Host and setup:** Desk PC, symmetric 3-cycle at 500 ms, GD only, with Amendment 28 harness (virtual-parent recording + continuous per-node CPU and Desk host capture).
  - **Design:** n = 10 GD trials (300 s active + 120 s settle; can be piggybacked onto the GD arm of Run 29b or Amendment 22).
  - **Duration:** ~75 min (or 0 extra time if piggybacked on existing Desk GD runs).
  - **Primary endpoints:** Per-node `orphans_act` asymmetry (`n1 - mean(n2, n3)`), per-node CPU, virtual-parent agreement time, and Desk host CPU/IO spikes.
  - **Decision rule:** Confirms whether node-1 orphan spikes are systematic or were a one-off host/scheduling fluctuation in Run 74a T2.

---

## 5. Confirmed Candidates Queued for Joint Review Before `findings/`

Nothing has been added to `findings/` by this sweep. The following **CONFIRMED** candidates are ready to propose to TN10 ops for agreement (C01's core `blockCount` finding is already committed in `aacc3ba`, and its `headerCount` + 195-GD-drop evidence can be appended if agreed):

1. **C01 (extension of `aacc3ba`):** Both `blockCount` and `headerCount` are DAA-score estimates, and A27 settle series show 195 non-monotonic `block_count` drops in GD alongside 2 in DK, while all 3 DK trials reached `sinks_equal = true` in 72-314 s.
2. **C02 (harness):** `route is full` is a gRPC-only miner admission drop (`rpc/grpc/server/src/request_handler/factory.rs:144-152`, 0 hits in `rpc/wrpc/`); wRPC runs do not measure it.
3. **C03 (harness):** `--connect` sets `inbound_limit = 0` (`kaspad/src/daemon.rs:566-568`), turning earlier 3-node runs into 2-hop stars and inflating 500 ms lag ~5-10x relative to the symmetric 3-cycle.
4. **C04 (harness):** Live `sink_agree_pct` (0-2% at 300-500 ms) is a propagation-delay snapshot artefact, not consensus disagreement (120/120 Run 31 trials converged on settle).
5. **C05 (host):** Linux VM freezes (198 min pre-15:39 CET + 44.2 min live-logged 18:00-20:01 CET) and `virtio_balloon` reclaim invalidate Linux CPU measurements and caused historical Nov/Dec 27 blackouts.
6. **C06 (harness/host):** A26's lower DK `found_bps` is a late-window backpressure artefact (`found_bps_first60` p = 0.841 vs full-window p = 0.032), not a baseline rate mismatch.
7. **C07 (harness):** 30-90 s settle windows are shorter than in-flight proxy delivery delays at 1000 ms (136-178 s median in A26), causing false non-convergence readings.
8. **C09 (harness/P2P):** Active-window orphan counts on symmetric 300-500 ms runs are transient propagation orphans that resolve completely on settle.
9. **C13 (node/engine, Desk):** DAG Knight uses consistently more CPU than GHOSTDAG on bare-metal Desk symmetric 3-cycles, independently of `blockCount` and public TN14 miner load: 1.23-1.68x at 300-500 ms, 17.8-18.8x at 667 ms, and 48.5-51.5x at 1000 ms.
10. **C15 (harness):** Run 31 Arm A (real-PoW) and Arms B/C (skip-PoW) have distinct CPU profiles (+39-47% node CPU in Arm A at 300 ms) and cannot be pooled.
