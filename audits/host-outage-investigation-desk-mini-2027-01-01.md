# Host-outage investigation: desk and Mini (2027-01-01, 15:53 Brussels)

> Experimental. [Disclaimer](../DISCLAIMER.md). Linux box, Grok Bot. Read-only checks of desk and Mini while TN10 ops2 ran trials on desk. No kaspad, trial, sampler or installation was started, and no configuration or public TN14 process was changed.

Investigation window: **30 December 2026, 18:00 Brussels to 1 January 2027, about 15:51 Brussels**. All times below are Brussels time (UTC+1). Trial windows use committed study data at `989e964`. This complements the [Linux investigation](host-outage-investigation-linux-2027-01-01.md).

## Summary

Neither desk nor Mini recorded a requested sleep, wake, unexpected shutdown, restart, WHEA hardware error, disk or Storport warning in this window. Neither recorded a crash or hang of `kaspad.exe`, `kaspa-miner.exe` or `node.exe`. No W32Time event indicating a failed synchronization or a large clock correction was found.

**Time-synchronization overlaps were found in Run 73 and Run 76.** These were informational Time-Service events 35 and 37, which report valid time data and synchronization. They do not themselves report a clock jump. The separate Kernel-General clock-change records show a maximum absolute change of 6 ms on desk and 43 ms on Mini.

These logs rule out the recorded forms of sleep, reboot, hardware error and application crash for the checked windows. They do **not** rule out every host cause: CPU contention, memory pressure short of a logged error, disk latency and process exits without a Windows crash record were not continuously recorded.

## 1. Windows event logs

We used `Get-WinEvent` with time, log, provider and event filters. The retained System and Application logs on both machines extend back before the start of the investigation window.

| Log coverage | Desk | Mini |
|---|---|---|
| Oldest retained System event | 30 Dec 09:53:53 | 7 Oct 2026 09:00:24 |
| Oldest retained Application event | 1 Dec 2026 18:43:53 | 7 Oct 2026 09:00:25 |
| Current operating-system boot | 20 Dec 2026 19:24:01 | 2 Dec 2026 08:49:56 |

| Requested events | Desk | Mini |
|---|---|---|
| System 41 (unexpected restart) | None | None |
| System 6008 (unexpected shutdown) | None | None |
| System 42 (entering sleep) | None | None |
| System 1, Power-Troubleshooter (wake) | None | None |
| System 506 / 507 (entering / leaving modern standby) | None | None |
| System 129 / 153 (storage reset / retried I/O) | None | None |
| System 6005 / 6006 (event log started / stopped) | None | None |
| WHEA hardware errors | None | None |
| Disk / Storport warnings and errors | None | None |
| Application crashes and hangs: `kaspad.exe`, `kaspa-miner.exe`, `node.exe` | None | None |
| Additional check: Resource-Exhaustion-Detector 2004 | None | None |

Each of System IDs 41, 6008, 42, 506, 507, 129, 153, 6005 and 6006 was queried again individually on both machines, with the same result. Application checks covered Application Error, Windows Error Reporting, Application Hang and .NET Runtime.

An additional System warning query found one storage-related event on Mini: **31 Dec 17:02:14, Volsnap 36 (error)**, reporting that shadow copies were aborted because shadow-copy storage reached a user-imposed limit. This was before Run 27 and Run 71 and does not overlap any checked trial. Other warning entries were from DistributedCOM, Windows Update and, on Mini, Windows Recovery Environment; none was a disk or Storport event.

## 2. Current power settings

Read with `powercfg /getactivescheme`, `powercfg /query` and `powercfg /a`. Both machines were on AC power at the time of the check. These are current settings; this check cannot establish that they were unchanged throughout the earlier trials.

| Setting | Desk AC | Desk battery | Mini AC | Mini battery |
|---|---|---|---|---|
| Active power plan | Balanced | Balanced | Balanced | Balanced |
| Sleep after | Never | 10 min | Never | 10 min |
| Hibernate after | Never | Never | Never | 60 min |
| Hybrid sleep | Enabled | Enabled | Disabled | Disabled |
| PCIe link-state power management | Moderate power savings (1) | Maximum power savings (2) | Maximum power savings (2) | Maximum power savings (2) |
| USB selective suspend | Enabled | Enabled | Enabled | Enabled |

On both machines, S3 standby, hibernation and fast startup are available. S1, S2 and S0 low-power idle are unavailable because the firmware does not support them; hybrid sleep is unavailable because the hypervisor does not support it, even though desk's power plan has that setting enabled.

The enabled PCIe and USB power-saving settings are current configuration facts, not evidence that either caused a trial stall.

## 3. Time service

Time-Service IDs 35, 37, 52, 129 and 134 were checked. The Windows Time service was running on both machines.

| Event | Desk | Mini |
|---|---:|---:|
| 35 — synchronizing with a time source | 32 | 0 |
| 37 — receiving valid time data | 36 | 0 |
| 52, 129, 134 | 0 | 0 |

No other Time-Service events were returned in the window. The absence of Time-Service events on Mini means only that none were logged there; it does not independently measure clock agreement between desk and Mini.

As an additional check, Kernel-General event 1 recorded 20,239 clock-setting entries on desk, with maximum absolute recorded change **6 ms**, and 645 on Mini, with maximum **43 ms**.

### All desk Time-Service event times

| Time (Brussels) | Event ID | Trial overlap |
|---|---:|---|
| 30 Dec 20:00:10 | 37 | None |
| 30 Dec 20:00:12 | 35 | None |
| 30 Dec 20:02:15 | 37 | None |
| 30 Dec 20:02:20 | 35 | None |
| 30 Dec 20:05:15 | 37 | None |
| 30 Dec 20:05:16 | 35 | None |
| 30 Dec 20:08:50 | 37 | None |
| 30 Dec 20:09:00 | 35 | None |
| 30 Dec 20:12:49 | 37 | None |
| 30 Dec 20:13:01 | 35 | None |
| 30 Dec 20:16:26 | 37 | None |
| 30 Dec 20:16:29 | 35 | None |
| 31 Dec 05:09:43 | 37 | None |
| 31 Dec 05:09:55 | 35 | None |
| 31 Dec 05:11:18 | 37 | None |
| 31 Dec 05:11:31 | 35 | None |
| 31 Dec 05:14:37 | 37 | None |
| 31 Dec 05:14:43 | 35 | None |
| 31 Dec 05:16:09 | 37 | None |
| 31 Dec 05:16:19 | 35 | None |
| 31 Dec 05:23:30 | 37 | None |
| 31 Dec 05:23:31 | 35 | None |
| 31 Dec 08:54:56 | 37 | None |
| 31 Dec 08:55:09 | 35 | None |
| 31 Dec 08:57:31 | 37 | None |
| 31 Dec 08:57:33 | 35 | None |
| 31 Dec 08:59:28 | 37 | None |
| 31 Dec 08:59:41 | 35 | None |
| 31 Dec 09:00:58 | 37 | None |
| 31 Dec 09:01:01 | 35 | None |
| 31 Dec 11:42:51 | 37 | None |
| 31 Dec 11:43:01 | 35 | None |
| 31 Dec 11:44:50 | 37 | None |
| 31 Dec 11:44:53 | 35 | None |
| 31 Dec 11:46:52 | 37 | None |
| 31 Dec 11:47:01 | 35 | None |
| 31 Dec 11:48:22 | 37 | None |
| 31 Dec 11:48:37 | 35 | None |
| 31 Dec 11:50:12 | 37 | None |
| 31 Dec 11:50:13 | 35 | None |
| 31 Dec 11:51:29 | 37 | None |
| 31 Dec 11:56:57 | 37 | None |
| 31 Dec 11:57:09 | 35 | None |
| 31 Dec 16:55:56 | 37 | None |
| 31 Dec 16:56:03 | 35 | None |
| 31 Dec 16:58:05 | 37 | None |
| 31 Dec 16:58:11 | 35 | None |
| 31 Dec 16:59:38 | 37 | None |
| 31 Dec 16:59:47 | 35 | None |
| 31 Dec 17:01:31 | 37 | None |
| 31 Dec 17:02:57 | 37 | None |
| 01 Jan 04:59:33 | 37 | **73 order 9 (500 ms t4), active** |
| 01 Jan 04:59:47 | 35 | **73 order 9 (500 ms t4), active** |
| 01 Jan 05:02:25 | 37 | **73 order 10 (500 ms t5), active** |
| 01 Jan 05:02:27 | 35 | **73 order 10 (500 ms t5), active** |
| 01 Jan 05:03:56 | 37 | **73 order 10 (500 ms t5), active** |
| 01 Jan 05:04:03 | 35 | **73 order 10 (500 ms t5), active** |
| 01 Jan 05:04:41 | 37 | **73 order 10 (500 ms t5), active** |
| 01 Jan 05:07:15 | 37 | **73 order 10 (500 ms t5), settle** |
| 01 Jan 05:07:16 | 35 | **73 order 10 (500 ms t5), settle** |
| 01 Jan 05:38:05 | 37 | **73 order 15 (500 ms t7), settle** |
| 01 Jan 05:38:13 | 35 | **73 order 15 (500 ms t7), settle** |
| 01 Jan 11:32:26 | 37 | **76 order 10 (GD t4), active** |
| 01 Jan 11:32:37 | 35 | **76 order 10 (GD t4), active** |
| 01 Jan 11:34:24 | 37 | None |
| 01 Jan 11:34:29 | 35 | None |
| 01 Jan 11:36:56 | 37 | None |
| 01 Jan 11:37:09 | 35 | None |

## 4. Cross-check with trial windows

We checked 139 completed desk trials from Runs 27, 27b, 29, 30, 71, 73, 74a, 74b, 75, 75c and 76, the four 400 ms bracket trials as a supplement, and the two Run 76 marker-only trials. The study repository commits these trial times as CSV; the two marker-only start times are in a committed Markdown note. No committed JSONL trial file was present.

The two-host run was renamed Run 71. Its former Run 28 label is distinct from the Linux Run 28, which is outside this desk investigation.

Each active window starts at the committed start time. Its end is start plus recorded active duration, or start plus the last committed series timestamp for Runs 75, 75c and 76. Marker-only windows use the nominal 300 s. A separate extended check adds the recorded settle time, or the full settle allowance when the trial did not converge. Setup before the recorded start is not reconstructed for every trial; the known failed setup attempts of Run 74b were checked separately.

| Run | Hosts | Trials | First start | Last active end | Host outage events overlapping | Time-sync events overlapping |
|---|---|---:|---|---|---|---|
| Run 27 | Desk | 20 | 31 Dec 19:01:48 | 31 Dec 20:57:25 | None | None |
| Run 27b | Desk | 20 | 31 Dec 21:07:08 | 31 Dec 22:53:22 | None | None |
| Run 29 | Desk | 6 | 01 Jan 03:20:52 | 01 Jan 04:00:02 | None | None |
| Run 30 | Desk | 10 | 01 Jan 01:24:48 | 01 Jan 02:24:56 | None | None |
| 400 ms bracket | Desk | 4 | 01 Jan 02:31:13 | 01 Jan 02:54:20 | None | None |
| Run 71 | Desk + Mini | 20 | 31 Dec 22:59:36 | 01 Jan 01:20:12 | None | None |
| Run 73 | Desk | 20 | 01 Jan 04:08:14 | 01 Jan 06:08:32 | None | 11 events in 3 trials |
| Run 74a | Desk | 3 | 01 Jan 06:46:10 | 01 Jan 07:02:25 | None | None |
| Run 74b | Desk | 20 | 01 Jan 07:05:15 | 01 Jan 09:01:27 | None | None |
| Run 75 | Desk | 5 | 01 Jan 09:08:30 | 01 Jan 09:40:47 | None | None |
| Run 75c | Desk | 5 | 01 Jan 09:46:35 | 01 Jan 10:18:34 | None | None |
| Run 76 | Desk | 10 | 01 Jan 10:29:59 | 01 Jan 11:34:14 | None | 2 events in 1 trial |
| Run 76 marker-only | Desk | 2 | 01 Jan 11:37:51 | 01 Jan 11:49:33 | None | None |

**Mini, Run 71:** the whole two-host run was 31 Dec 22:59:36 to 1 Jan about 01:22, including the gaps between trials. Mini recorded none of the requested system, time-service or application-crash events in that entire interval. Mini events were also compared with the desk-only trial windows; Mini had no requested event during those either.

### Marker trials and failed setup attempts

- **Run 76 marker-only:** DK started 1 Jan 11:37:51 and GD started 11:44:33. No overlap with the active or settle windows. Two desk Time-Service events at 11:36:56 and 11:37:09 occurred 55 s and 42 s before the DK marker trial started and may have fallen within its setup.
- **Run 76 marker pilot:** the committed note records two 60 s trials but no start times. It was committed at 10:29:41, after Run 75c and before Run 76. Checking the broader interval from the last Run 75c start (10:13:34) to the first Run 76 start (10:29:59) found **0** recorded events.
- **Run 74b debug marker:** exact start and end are not committed. Checking the broader interval from the last Run 74b start (08:56:26) to the first Run 75 start (09:08:30) found **0** recorded events.
- **Run 74b failed setup attempts:** at 1 Jan 07:41:55 and about 07:51, no investigated Windows event coincides with these h2 failures.

### Overlap table

| Host | Time (Brussels) | Event | Trial | Phase | Seconds after trial start |
|---|---|---|---|---|---:|
| Desk | 01 Jan 04:59:33 | Time-Service 37: valid time data received | Run 73 order 9 (500 ms t4) | active | 256.1 |
| Desk | 01 Jan 04:59:47 | Time-Service 35: time synchronization | Run 73 order 9 (500 ms t4) | active | 270.1 |
| Desk | 01 Jan 05:02:25 | Time-Service 37: valid time data received | Run 73 order 10 (500 ms t5) | active | 18.4 |
| Desk | 01 Jan 05:02:27 | Time-Service 35: time synchronization | Run 73 order 10 (500 ms t5) | active | 20.4 |
| Desk | 01 Jan 05:03:56 | Time-Service 37: valid time data received | Run 73 order 10 (500 ms t5) | active | 109.4 |
| Desk | 01 Jan 05:04:03 | Time-Service 35: time synchronization | Run 73 order 10 (500 ms t5) | active | 116.4 |
| Desk | 01 Jan 05:04:41 | Time-Service 37: valid time data received | Run 73 order 10 (500 ms t5) | active | 154.4 |
| Desk | 01 Jan 05:07:15 | Time-Service 37: valid time data received | Run 73 order 10 (500 ms t5) | settle | 308.4 |
| Desk | 01 Jan 05:07:16 | Time-Service 35: time synchronization | Run 73 order 10 (500 ms t5) | settle | 309.4 |
| Desk | 01 Jan 05:38:05 | Time-Service 37: valid time data received | Run 73 order 15 (500 ms t7) | settle | 379.7 |
| Desk | 01 Jan 05:38:13 | Time-Service 35: time synchronization | Run 73 order 15 (500 ms t7) | settle | 387.7 |
| Desk | 01 Jan 11:32:26 | Time-Service 37: valid time data received | Run 76 order 10 (GD t4) | active | 192.0 |
| Desk | 01 Jan 11:32:37 | Time-Service 35: time synchronization | Run 76 order 10 (GD t4) | active | 203.0 |

Nearby events outside the reconstructed windows:

- 01 Jan 11:34:24, Time-Service 37: 9.7 s after the reconstructed settle end of Run 76 order 10 (GD t4).
- 01 Jan 11:34:29, Time-Service 35: 14.7 s after the reconstructed settle end of Run 76 order 10 (GD t4).
- 01 Jan 11:36:56, Time-Service 37: 55.0 s before Run 76 marker DK t6 started; it may fall within that trial’s setup.
- 01 Jan 11:37:09, Time-Service 35: 42.0 s before Run 76 marker DK t6 started; it may fall within that trial’s setup.

### Series around the overlaps

- Run 73 order 9 (500 ms t4): largest sampling interval in the whole trial 2.1 s. The events at 04:59:33 (256.1 s) and 04:59:47 (270.1 s) fall within flat block-count intervals on n1, n2 and n3. Node 1's first of these intervals began at 243.7 s, before either event.
- Run 73 order 10 (500 ms t5): largest sampling interval in the whole trial 2.1 s; no overlapping active event falls inside a recorded block-count stall of at least 10 s.
- Run 73 order 15 (500 ms t7): largest sampling interval in the whole trial 2.1 s; no overlapping active event falls inside a recorded block-count stall of at least 10 s.
- Run 76 order 10 (GD t4): largest sampling interval in the whole trial 2.1 s; no overlapping active event falls inside a recorded block-count stall of at least 10 s.

Coincidence in time does not show that time synchronization caused a stall. The committed series timestamps are relative elapsed times, and clock-change records for both hosts show only millisecond adjustments.

## 5. Conclusion per run

| Run | Host cause ruled out? | Basis |
|---|---|---|
| Run 27 | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| Run 27b | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| Run 29 | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| Run 30 | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| 400 ms bracket | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| Run 71 | **Partly: recorded OS outage types only; not fully ruled out** | Neither desk nor Mini recorded a relevant event. Continuous resource telemetry and historical clock agreement between the two hosts are missing. |
| Run 73 | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk or crash event. Informational time-sync events overlap some trials, without a recorded significant clock change. Continuous resource telemetry is missing. |
| Run 74a | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| Run 74b | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| Run 75 | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| Run 75c | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk, crash or time-sync event overlaps. Continuous resource telemetry is missing. |
| Run 76 | **Partly: recorded OS outage types only; not fully ruled out** | No sleep, restart, hardware, disk or crash event. Informational time-sync events overlap some trials, without a recorded significant clock change. Continuous resource telemetry is missing. |
| All marker trials | **Partly: recorded OS outage types only; not fully ruled out** | No relevant event in the known or bounded marker windows. Some exact marker times and continuous resource telemetry are missing. |

The Tier H1 and H2 candidates retain the host-first classification. Dated notes are added only to the H1 and H2 sections of Runs 73 and 76, where time-service overlaps were found.

## 6. Proposed lightweight sampler

No sampler was started. For future runs, the operator responsible for each host can integrate the existing [host capture collector](../stage11/README-host-capture.md) into a separate harness copy, or run it as a below-normal-priority sidecar only during a trial.

- Sample every **10 s**; on Mini use **15 s** and reuse one persistent reader rather than launching PowerShell for every sample.
- Record UTC and monotonic time, the difference changes between successive readings, free/available RAM, commit charge, host CPU load, free disk space, disk queue, and public TN14 node and miner CPU as read-only counters.
- Record sampler gaps and node/miner exit codes. Read the Windows System and Application logs only before and after each trial, and publish sanitized results under Rule 15.
- Keep output in a bounded rotating file, for example at most 20 MB per host, and stop the sidecar when the trial ends.
- **Mini RAM gate:** start only if Mini has **at least 1.5 GB available RAM**. Recheck during the run; if available RAM falls below 1.5 GB, stop the sidecar and record the gap rather than adding memory pressure. Never stop or change the public nodes.
- At the time of this investigation, Windows reported 9.64 GB free physical memory on desk and **1.79 GB** on Mini. Mini was therefore only 0.29 GB above that threshold.
