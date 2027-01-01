# Linux Box Host-Outage Investigation (2027-01-01)

*Scope & Disclaimer: Research and operational audit on private local devnets and public Kaspa testnet (TN10/TN14) runs only. No mainnet nodes or funds are involved. All findings below are scoped to the Linux virtual machine used for DAG Knight study runs and earlier TN10/TN14 tests. No live trials were stopped, restarted, or modified during this investigation. Where host telemetry was not recorded live at the time of an earlier run, this report explicitly separates verified evidence from inference.*

---

## 1. Executive Summary

Following stp's directive (2027-01-01, 15:36–15:38 CET) to classify host-side stalls, gaps, timeouts, and dropped sessions as **own/host outages** rather than attributing them to DAG Knight or the network without evidence, we conducted a read-only investigation across the Linux VM's kernel telemetry, cgroup/PSI counters, all DAG Knight study runs on this box (Runs 15–17, 21–22, 24–26, 28, and 31 through trial 53), and historical TN10/TN14 Linux logs (Nov–Dec 2026).

### Key Findings (Verified)
1. **Whole-guest VM freezes are real, mechanical, and recurring on this Linux host.**
   - Since the current VM boot at **2026-12-31 04:52:54 CET** (following a VM reboot/replacement between 04:36 and 04:52:54 CET after Soak 17), the kernel logged **10 post-boot VM fork/resume events** (`random: crng reseeded due to virtual machine fork`), plus 1 at boot.
   - Comparing the true boot wall-clock timestamp (`2026-12-31 04:52:54 CET`) against the shifted kernel `btime` (`2026-12-31 08:10:54 CET`) proves **11,880 seconds (198.0 minutes / 3 h 18 m)** of cumulative whole-guest frozen time over ~34.8 hours of wall time (~9.5%).
   - **Pre-freeze signature:** 6 of the 10 post-boot VM fork resumes were preceded **107–131 seconds earlier** by a burst of `virtio_balloon` memory-reclaim warnings (`Out of puff! Can't get 1 pages`, 56 lines across 12 bursts total). This matches the ~91 s pre-freeze stall pattern previously observed on 2026-12-27.
2. **All 188 DAG Knight study time-series trials on this Linux box (Runs 24, 25, 26, 28, 31-calib, and 31 through trial 53) had ZERO whole-guest VM freezes inside active trials.**
   - Across **27,428 samples** at a nominal 2.0 s interval, **0 trials** had a wall-clock sampling gap > 6.0 s (3× nominal step) and **0 trials** had a monotonic-vs-wall divergence > 2.0 s.
   - All 10 post-boot VM forks occurred in **inter-run or overnight idle windows** (the last fork, Fork 10, occurred at **2027-01-01 10:22:13 CET**, 24 minutes before Run 31 calibration began at 10:46:25 CET).
   - **2 brief sub-5 s scheduling stalls** (> 2.5 s) occurred in Run 28 `GD 500 ms t10` (2.62 s and 4.58 s at 01:21:40 and 01:21:53 CET on Jan 1) — classified as **likely host** (brief CPU/scheduler jitter).
   - **1 single-line `virtio_balloon` warning** occurred during Run 31 Arm B `DK 300 ms t8` at 14:14:09 CET with no observable trial degradation (`rate_ok=true`, `max_tips=3`, `max_lag=11`, max step ≤ 2.05 s).
3. **Today's 5 agent-session dropouts (12:07, 12:45, 12:57, 13:35, 15:14 CET) were host/infra session-layer interruptions, not trial outages.**
   - Underlying detached Linux trials continued uninterrupted with zero sampling gaps.
4. **Historical TN10/TN14 Linux runs suffered severe whole-guest VM freezes during live operation.**
   - **2026-11-06 to 2026-11-12 heartbeat log (60 s nominal):** 298 gaps > 180 s totaling **5,990.6 minutes (~99.8 h out of 147.4 h = 67.7% of wall time)**, up to 521.8 min per gap.
   - **2026-12-24 02:18 CET:** Unplanned VM reboot.
   - **2026-12-27 TN14 8-hour endurance run:** **6 major whole-guest VM freezes** during active public-testnet operation (52.2 m, 39.8 m, 13.5 m, 6.4 m, 26.4 m, and ~22 m in wave 3; **~160+ frozen minutes total**), causing monotonic-clock timer drift, missed burst windows, node desync, and multi-minute IBD catch-up. These are **100% host/own outages**.
5. **Live 5-second host monitoring is now active** on the Linux box, recording `boot_id`, `CLOCK_REALTIME - CLOCK_MONOTONIC` deltas (direct freeze detector), CPU steal, PSI, memory, disk, and process counts.

---

## 2. Linux Host Baseline & Virtualization Profile

Measured read-only on 2027-01-01 at 15:37–15:39 CET:

| Parameter | Observed Value | Operational Relevance |
|---|---|---|
| Virtualization | KVM full virtualization (Intel Xeon, 8 vCPU, 1 thread/core) | Subject to hypervisor scheduling, ballooning, and VM pause/hibernate |
| Kernel | Linux 6.12.115+ (`PREEMPT_DYNAMIC`), tainted `CPU_OUT_OF_SPEC` | Boot params include `clocksource=kvm-clock`, `tsc=unstable`, `nosoftlockup`, `SWAP_SIZE_MB=0` |
| RAM & Cgroup cap | 15 GiB total; workload cgroup `memory.max` = 14.13 GiB (15,169,069,056 B); `memory.oom.group=1` | **0 B swap**; if the workload cgroup hits 14.13 GiB, the entire cgroup is OOM-killed together (0 OOM events so far in this boot) |
| CPU & PID limits | `cpu.max = max`, `nr_throttled = 0`; `pids.max = 16384` (current: 124) | No cgroup CPU quota throttling; contention comes from vCPU saturation or hypervisor steal |
| Disk | Workspace volume: 125 GiB total, 73 GiB used, 47 GiB free (62%); Root volume: 128 GiB total, 9.3 GiB used, 119 GiB free (8%) | Healthy headroom during Run 31; earlier Dec 27 TN14 endurance hit the 15 GiB disk guard |
| True boot wall time | **2026-12-31 04:52:54 CET** (from boot-created runtime sockets/markers) | VM rebooted/replaced between Soak 17 end (04:36 CET) and 04:52:54 CET |
| Kernel `btime` | **2026-12-31 08:10:54 CET** | Shifted forward by **+11,880 s (198.0 min)** = exact cumulative frozen time since boot |
| Monotonic uptime | 113,318.9 s (~31.48 h) | `CLOCK_BOOTTIME - CLOCK_MONOTONIC = 0.000 s` (hypervisor freeze halts both) |
| Cumulative PSI (since boot) | CPU `some` = **10,146.9 s (~2.82 h, 9.0% of uptime)**; Mem `some` = **44.9 s**, `full` = **42.2 s**; IO `some` = **453.6 s**, `full` = **398.0 s** | Non-trivial cumulative CPU and IO stall time over the 31.5 h boot cycle |
| Cumulative KVM steal | ~99.54 s (9,954 jiffies across 8 vCPUs = ~0.011% average) | Low lifetime average, but can spike during hypervisor contention |

---

## 3. Mechanism of Linux Box Blackouts

Cross-correlating the 2026-12-27 incident logs with the 2026-12-31/2027-01-01 kernel ring buffer establishes a clear four-stage host mechanism:

1. **Pre-hibernate memory reclaim (`virtio_balloon`):** ~107–131 s before a freeze, the hypervisor inflates the virtio memory balloon, logging `virtio_balloon: Out of puff! Can't get 1 pages` (and producing ~90–116 s pre-freeze stalls in active Dec 27 logs).
2. **Whole-guest VM pause/hibernate:** The hypervisor suspends all vCPUs (matching the presence of a guest hibernate hook). Every process (kaspad, miners, proxies, supervisors) halts simultaneously while keeping its PID. Both `CLOCK_MONOTONIC` and `CLOCK_BOOTTIME` stop advancing.
3. **Resume & clock jump:** On resume, the kernel logs `random: crng reseeded due to virtual machine fork` (occasionally accompanied by `hrtimer: interrupt took 31.6 ms`). `kvm-clock` updates `CLOCK_REALTIME` to host wall time, shifting `btime` forward by the freeze duration.
4. **Application fallout:**
   - **Timers:** Node.js `setTimeout`/`sleep` uses `CLOCK_MONOTONIC`, so scheduled cycle boundaries drift late by the exact freeze duration (verified in Dec 27 `LINUX_PAUSE_DIAGNOSTIC`).
   - **Consensus/P2P:** Public-network nodes (TN14) fall behind wall-clock chain progress during the freeze, lose peers, drop `isSynced`, and trigger multi-minute IBD catch-up on resume.
   - **Timestamp illusion:** `dmesg -T` computes timestamps as `btime + monotonic_s`, which shifts *earlier* kernel messages forward by all *later* freezes. Raw monotonic timestamps must be anchored against wall-clock logs or a live `CLOCK_REALTIME - CLOCK_MONOTONIC` delta monitor.

---

## 4. Outage Inventory at Scale & Classification

Classification taxonomy used below:
- **`host/own`**: Directly proven host-side event (VM freeze/fork, VM reboot, disk guard, cgroup/OOM, or agent-session infra drop).
- **`likely host`**: Anomaly consistent with host scheduling/balloon/CPU pressure without a protocol-level cause.
- **`inconclusive`**: Host telemetry missing during the window and both host and workload causes remain plausible.
- **`non-host`**: Evidence rules out a whole-guest freeze/host outage (e.g., interleaved control trials clean, zero sampling gaps, effect specific to one consensus engine or transport).

### 4.1 Current Boot Cycle Kernel Events (2026-12-31 04:52:54 CET – 2027-01-01 15:39 CET)

| Event | Monotonic `k_s` | Wall-Clock Bounds (CET) | Precursor / Coincident Signal | Overlap with Active Study Trials | Classification |
|---|---:|---|---|---|---|
| VM Reboot / Replacement | 0.0 s | 2026-12-31 04:36–04:52:54 | Clean boot after Soak 17 ended (04:35) | None (post-Soak 17) | **host/own** |
| VM Fork 1 | 513.2 s | 05:01–08:19 (Dec 31) | Boot-window pause | None (pre-Run 21) | **host/own** |
| VM Fork 2 | 34,397.2 s | 14:26–17:44 (Dec 31) | Balloon burst 1 (+128 s prior, n=10) | None (between Run 24 end 14:19 & Run 25 start 14:58) | **host/own** |
| VM Fork 3 | 43,985.5 s | 17:06–20:24 (Dec 31) | Idle gap | None (between Run 25 end 17:23 & Run 26 start 18:56) | **host/own** |
| `node: MainThread` SIGABRT (sig 6) | 71,595.3 s | 00:46–04:04 (Jan 1) | Kernel fatal signal 6 dump | None in Run 28 logs (0 panics/crashes in Run 28) | **inconclusive** (non-trial Node process) |
| VM Fork 4 | 74,361.6 s | 01:32–04:50 (Jan 1) | Balloon burst 3 (+112 s prior, n=4) | None (post-Run 28 end 01:32) | **host/own** |
| VM Forks 5–8 | 86,932.9–90,532.1 s | 05:01–09:19 (Jan 1) | Balloon bursts 5, 6, 8 (107–127 s prior) | None (overnight/morning idle) | **host/own** |
| VM Fork 9 | 93,720.4 s | 06:55–10:12:55 (Jan 1) | Balloon burst 11 (+131 s prior) + `hrtimer` 31.6 ms | None (pre-Run 31) | **host/own** |
| VM Fork 10 | 94,278.7 s | **2027-01-01 10:22:13** (exact) | Last freeze before Run 31 | None (24 min before Run 31 calib at 10:46:25) | **host/own** |
| Balloon burst 12 (n=1) | 108,194.9 s | **2027-01-01 14:14:09** (exact) | Single `Out of puff!` line; no subsequent fork | Run 31 Arm B `DK 300 ms t8` (clean, no gap) | **host/own** (signal only; 0 trial impact) |

### 4.2 Run-by-Run Outage & Anomaly Summary (All Linux Datasets Scanned)

| Dataset / Run | Window (CET) | Trials / Samples | Sampling Gaps > 3× Step | Freezes Inside Run | Timeouts / Rejects / Errors | Classification & Notes |
|---|---|---:|---:|---:|---|---|
| **Nov 2026 Heartbeat** | 2026-11-06 – 11-12 | 2,721 ticks (60 s) | **298** (>180 s) | **298** (5,990.6 min total) | — | **host/own** — 67.7% of wall time frozen (overnight/idle hibernations up to 521.8 m) |
| **Dec 24 Reboot** | 2026-12-24 02:18 | — | — | 1 reboot | — | **host/own** — unplanned VM reboot |
| **Dec 27 TN14 8h Endurance** | 2026-12-27 12:16 – 22:55 | 10+ cycles | **6 major** + 5 short pre-stalls | **6** (~160+ min total) | Missed bursts (c3, c4, c6, c10), IBD catch-ups, 15 GiB disk guard stop | **host/own** — proven via `vm fork`, `CLOCK_MONOTONIC` halt, simultaneous kaspad+miner silence |
| **DK Soak 15 & 17 + Reorg 16** | 2026-12-31 01:58 – 04:35 | 30 CSV rows (300 s step) + 12 reorgs | **0** (all steps 255–316 s) | **0** | 0 panics, 0 errors | Clean; VM rebooted *after* Soak 17 finished |
| **DK Runs 21 / 21b / 22** | 2026-12-31 06:42 – 10:24 | 55 JSONL rows | N/A (no 2 s series) | 0 observed | 0 panics, 0 errors | Clean; no host freeze evidence |
| **DK Run 24 (Tipstorm)** | 2026-12-31 10:35 – 14:19 | 40 trials / 5,995 samples | **0** (max step 2.052 s) | **0** | 7 storms (all pinned DK), 4,686 gRPC `route is full`, 11 disconnects | **Mixed:** 0 VM freezes (**non-host** for freeze); CPU-pinning contention is an **own-host configuration factor** |
| **DK Run 25 (Stage 10)** | 2026-12-31 14:58 – 17:23 | 25 trials / 3,748 samples | **0** (max step 2.090 s) | **0** | 5 storms (all DK), 2,417 gRPC `route is full`, 4 disconnects | **Mixed:** 0 VM freezes (**non-host** for freeze); star topology + CPU contention noted in self-audit |
| **DK Run 26 (300 ms Split)** | 2026-12-31 18:56 – 20:55 | 22 trials / 3,300 samples | **0** (max step 2.028 s) | **0** | 0 storms, 46 gRPC `route is full`, 0 panics/errors | **Non-host** for VM freezes; star topology caveat stands |
| **DK Run 28 (Rate-Matched)** | 2026-12-31 21:10 – 01:32 | 42 trials / 6,298 samples | **0** (>6 s); **2** >2.5 s (2.62 s, 4.58 s in `GD 500 ms t10`) | **0** | **52** miner RPC timeouts (52 DK 500 ms / 0 GD 500 ms / 0 at 300 ms), 5 P2P broken pipes, 0 panics | **2 stalls (>2.5 s):** **likely host** (scheduler jitter). **52 DK 500 ms timeouts:** **non-host** (DK-specific backpressure; 0 in interleaved GD 500 ms; 0 VM freezes), though live PSI was not recorded |
| **DK Run 31 (Symmetric, in progress)** | 2027-01-01 10:46 – 15:35+ | 59 trials (6 calib + 53 main) / 8,087 samples | **0** (max step ≤ 2.1 s) | **0** | 0 timeouts, 0 panics, 0 storms; 1 balloon line at 14:14:09 (no impact); **5 agent-session dropouts** (12:07, 12:45, 12:57, 13:35, 15:14 CET) | **Agent dropouts:** **host/own (infra session layer)** — 0 impact on detached Linux trials. **Trials:** clean |

---

## 5. Re-Examination of Past Conclusions

| Prior Conclusion / Event | Affected by Linux Host Outages? | Updated Assessment |
|---|---|---|
| **2026-12-27 TN14 8h Endurance interruptions, missed bursts, node desync/IBD** | **YES — 100% host/own outage** | Already diagnosed on Dec 27 as whole-guest VM freezes (~160+ min) plus 15 GiB disk guard. Must never be cited as TN14 network or kaspad instability. |
| **Run 24 & Run 25 storms (12 DK storms) & 7,103 `route is full` lines** | **NO VM freeze; YES own-host CPU-pinning config** | Zero VM freezes occurred during Runs 24–25 (max sampling step 2.09 s). However, Run 24/25 already demonstrated that host CPU-pinning contention (plus star topology) amplified storms. Keep the narrowed interpretation. |
| **Run 26 (300 ms split, 0 storms, 46 `route is full`)** | **NO VM freeze** | Zero VM freezes (max step 2.03 s). Star-topology caveat from the 2027-01-01 self-audit remains the primary limitation, not host blackouts. |
| **Run 28 (52 miner RPC timeouts & 7/11 off-target DK 500 ms trials)** | **NO VM freeze; brief host jitter seen in 1 GD trial** | All 52 `MINER_ERR: rpc timeout` events occurred in **DK 500 ms** (10/10 trials) with **0** in interleaved **GD 500 ms** and **0** sampling gaps > 6 s. This strongly rules out whole-guest VM freezes as the cause of the 52 timeouts. However, `GD 500 ms t10` did experience two brief 2.62 s and 4.58 s sampling stalls (likely host scheduler jitter), and cumulative CPU PSI on this VM is ~9% of uptime — confirming that fine-grained host contention can perturb individual trials unless monitored live. |
| **Run 31 (symmetric triangle, Linux Arms A/B/C)** | **NO VM freeze; 5 infra session dropouts** | Zero VM freezes and zero sampling gaps across all 53 completed trials so far. The 5 agent-session dropouts interrupted only the watcher shell, not the detached trials. Still, the Run 31 report will include a dedicated host-outages section and sensitivity check. |

---

## 6. Live Host Monitor (Deployed 2027-01-01)

A single lightweight, detached Python 3 monitor is now running at `nice 19` and `ionice -c 3` (measured overhead: **0.1% CPU**, **11.9 MB RSS**, 0 subprocess forks per tick).

- **Cadence:** Appends one compact JSONL record every 5.0 s, rotated daily by CET date, capped at 50 MB/day with 14-day retention.
- **Direct freeze & reboot detection:** Records `boot_id`, `wall_step_s`, `rt_minus_mono_s` (`CLOCK_REALTIME - CLOCK_MONOTONIC`), `rt_minus_mono_delta_s`, and a boolean `freeze_detected` (`|rt_minus_mono_delta_s| > 1.0` or `wall_step_s > 15.0`).
- **Host contention signals:** Records 1m/5m/15m load averages, 5 s CPU deltas (`user`, `sys`, `iowait`, `steal`, `idle`), PSI `avg10` (`cpu`, `mem`, `io`), available RAM, swap used, workspace free disk GiB, active `kaspad`/`miner` process counts, and top 3 CPU process names (`comm` only, no paths or arguments).

---

## 7. Proposed Standing Rule: Host Outage Classification

All future Linux, Desk PC, and Mini PC run reports in this study should apply the following standing rule before drawing protocol or network conclusions:

1. **Default-to-host triage:** Every gap (> 3× nominal sampling step), stall, RPC/miner timeout burst, P2P disconnect wave, IBD restart, process death, or dropped session is first logged in a dedicated **Host Outages** section as a candidate **own/host outage**. It may only be reclassified as `non-host` when host-side causes are explicitly ruled out with concurrent evidence.
2. **Per-trial outage-overlap fields:** Every trial row in run JSONL/CSV summaries must carry:
   - `host_outage_overlap`: `true | false` (true if any freeze, reboot, `|rt_minus_mono_delta_s| > 1.0`, `wall_step_s > 3× nominal`, balloon burst, OOM/cgroup event, CPU steal > 5%, PSI `cpu_some > 20` or `io_full > 10`, or disk-guard trigger overlaps `[trial_start - 30 s, trial_end + 30 s]`).
   - `host_outage_category`: `none | host_own | likely_host | inconclusive | non_host`.
3. **Dual reporting:** Whenever `host_outage_overlap` is `true` for ≥ 1 trial, reports must present **both**:
   - the full-sample result (all trials), and
   - the outage-excluded sensitivity result (dropping overlapping trials).
   Headline claims may not rely on a difference that disappears when host-outage-overlapping trials are excluded.
4. **No long unattended always-on public nodes on hibernating VMs:** Because this Linux VM hibernates during idle windows (~9.5% of wall time in the current boot; ~67.7% in Nov 2026), always-on public-testnet nodes and multi-hour endurance runs belong on bare-metal hosts (Desk/Mini) rather than this VM. Short, active, continuously driven devnet trials (such as Run 31) remain viable on Linux **only** when paired with the live 5 s freeze/PSI monitor.

---

## 8. Recommended Read-Only Checks for Desk PC and Mini PC

Per task scope, the Desk PC and Mini PC were not touched. To bring both bare-metal hosts under the same host-outage classification standard, TN10 ops / stp should check:

1. **Windows Event Log (System & Application):** Filter for unexpected reboots (Event ID 41/6008), sleep/hibernate/modern-standby transitions (Event ID 42/1/506/507), disk/NVMe timeouts (Event ID 129/153), and Windows Defender / Windows Update CPU/IO spikes during Runs 27–30 and 71–76.
2. **Clock & power state:** Confirm sleep/hibernate and PCIe link-state power management are disabled, and check W32Time NTP jump events during test windows.
3. **Memory & disk headroom:** Check whether any Run 71–76 trial overlapped a Windows RAM-guard pause, pagefile thrash, or the 20 GB C: disk floor (Desk) / SSD wear or thermal throttling (Mini Ryzen 5 5500U).
4. **Lightweight host sampler:** Add an equivalent 5 s host monitor (wall vs monotonic delta, CPU %, disk queue/free GB, available RAM, active kaspad/miner count) on Desk and Mini so every future trial on all three hosts has identical `host_outage_overlap` provenance.
