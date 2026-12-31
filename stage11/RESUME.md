# Stage 11 Resume Note

> Updated: 2026-12-31 22:06 Brussels. Sanitized per Standing Rule 15.

## State
- Run 27b (desk4, 300 ms, 10 DK + 10 GD, 90 s settle) is still running detached on desk. Harness node PID was alive at 22:05. 11/20 trials are in the JSONL. DK storms 0/6, GD storms 0/5.
- The ~21:55 agent interruption did **not** cut off the detached trial. GD t5 started 21:54:47 and finished cleanly (bps 8.05, tips 1.89, route_full 0, converged). No trial is marked interrupted.
- Mini: idle node-b already stopped. Public TN14 kaspad was restarted at 21:07 with the original command line plus `--ram-scale=0.5` (new PID recorded in the operational note). Miner restarted at 21:08. At 21:56 Mini had 5800 MB available RAM and 15.03 GB free commit.
- MC-18 Amendments 5 and 6 committed (`c952bf6`): H6 = fits, not established; Run 29 timing pre-registered.

## Next
1. Let Run 27b finish. Do not restart it. Commit checkpoints.
2. After 20/20: export series and log extracts, write report, mirror to tn-master.
3. Run 29 timing only if an instrumented build is feasible without disturbing Run 27b or the Linux host currently running another operator's devnet.
4. Then Run 28 two-host if Mini still meets >=1.5 GB available RAM AND >=3 GB free commit.
