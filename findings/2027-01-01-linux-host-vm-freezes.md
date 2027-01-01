# Linux host VM freezes invalidate Linux CPU and unattended-run measurements

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01)
Scope: this finding concerns our host, the Linux virtual machine used for earlier study runs and TN10/TN14 tests. It is not a finding about Kaspa, GHOSTDAG, DAG Knight or the network.

## Finding

The Linux virtual machine repeatedly froze as a whole guest. Since the boot at 2026-12-31 04:52:54 CET, the kernel logged 10 post-boot resume events (`random: crng reseeded due to virtual machine fork`), and the shift between boot wall-clock time and kernel boot time shows 11,880 s (198.0 min) of frozen time over about 34.8 h (about 9.5%). Six of the 10 resumes were preceded, 107-131 s earlier, by a burst of `virtio_balloon` memory-reclaim warnings (`Out of puff!`), 12 bursts in total. All 10 occurred in inter-run or overnight idle windows.

A live 5 s host monitor started at 15:45 CET on 2027-01-01 recorded 4 further cycles while the host was idle (`kaspad_count = 0`, `miner_count = 0`), each a pre-freeze stall of about 90 s followed by a whole-guest freeze:

| Cycle (CET) | Pre-freeze stall | Freeze |
| --- | --- | --- |
| 18:00-18:12 | 90.5 s | 676.4 s |
| 18:21-18:34 | 92.1 s | 732.3 s |
| 18:37-18:45 | 90.9 s | 435.6 s |
| 19:46-20:01 | 90.3 s | 805.5 s |

The 4 freezes total 2,649.7 s (about 44.2 min), plus about 363.8 s (about 6.1 min) of pre-freeze stalls.

## Evidence

- 987b6b5 (`audits/host-outage-investigation-linux-2027-01-01.md`): 10 post-boot VM forks, 198.0 min frozen, balloon bursts, November and 27 December history.
- Live host-monitor log, 2027-01-01: the 4 cycles above, as summarised in the sweep (a02cc0b).
- November 2026 TN10 heartbeat log (2026-11-06 to 2026-11-12): 298 gaps over 180 s totalling 5,990.6 min, 67.7% of wall time.
- 2026-12-27 TN14 8-hour endurance run: 6 whole-guest freezes (about 160+ min in total), with missed bursts, node desync and IBD catch-ups.

## Effect on earlier verdicts

- The November 2026 TN10 heartbeat blackouts and the 27 December 2026 TN14 endurance-run interruptions are host-outage artefacts, not protocol, node or network findings.
- The 5 agent-session dropouts during Linux Run 31 were host/infra session-layer interruptions; the detached trials had no sampling gaps.
- Linux CPU readings are not trustworthy on this host, including outside the freezes, because of balloon reclaim.
- Per the 2027-01-01 clean-restart decision (a0c31f1), all Linux-box runs are labelled exploratory, superseded, and are never pooled with desk or Mini runs. Confirmatory runs go on desk and Mini only.

## Still open

- Linux Runs 20 and 22 CPU spikes: undetermined, because no live balloon or pressure telemetry exists for that window.
- Linux Run 28: the 52 DK 500 ms miner RPC timeouts are undetermined for fine-grained host contention; the 2 sampling stalls in GD 500 ms trial 10 are host artefacts.

## Sources

- Linux host-outage investigation: 987b6b5
- Clean-restart decision: a0c31f1
- TN10 ops2 historical sweep: a02cc0b (`audits/ops2-historical-findings-sweep-2027-01-01.md`, section 1 and C05)
- TN10 ops check of the sweep (2027-01-01): agreed, citing 987b6b5 and the 4 further freezes
