# Stage 11 Resume Note

> Updated: 2027-01-01 01:17 Brussels. Sanitized per Standing Rule 15.

## Done
- Run 27b desk4 300 ms complete, 20/20. DK storms 0/10, GD 0/10. Study commit `51f9ac5`. tn-master index `e82f649`.
- MC-18 Amendments 5 and 6: H6 fits, not established; Run 29 timing pre-registered (`c952bf6`).
- MC-18 Amendment 7 pre-registers the interleaved desk4 DK 300/500 ms series, Run 30 (`a0e1b72`). Seeded order fixed before launch in `runs/2026-12-31-run30-interleaved-order.md` (`70506f6`): 500, 300, 300, 500, 500, 500, 500, 300, 300, 300 (mulberry32 seed 20261231).

## Run 28 (two-host desk + Mini, 500 ms, 10 DK + 10 GD)
- Relaunched detached at 22:59. Desk harness node PID 31996, launcher PowerShell 39640. Survived the ~23:58 interruption; no trial was cut off.
- 19/20 rows written: DK t1-t10 and GD t1-t9. DK t10 is the second storm (avg tips 14.23). DK t6 is the first two-host storm (avg tips 15.04). Earlier rows all storm=false, all converged=false after the 90 s settle. GD t10 follows.
- Checkpoint CSV: `runs/2026-12-31-stage11-twohost-500ms.csv` (through DK t10).
- Mini agent: cmd 13028 / node 12584, alive. Mini private node and miner are children of the agent during each trial.

## Run 30 harness (prepared, not launched)
- Desk `stage11/run30_interleaved.mjs`: copy of run27_desk.mjs; plan item `arm:mode:trial:delay`; logs public TN14 node CPU s, public TN14 miner CPU s over the active window, and desk free RAM at active start. Detection probe found the public TN14 node and miner correctly while Run 28 private processes were running.

## Run 29
- Not started. Instrumented build on desk in a separate target dir, only after Run 28 and Run 30 (and the 400 ms bracket if warranted).

## Next
1. Let Run 28 continue. After each finished trial, append it to the checkpoint CSV and push.
2. After 20/20: stop nothing public; confirm Mini private processes exited; write `runs/2026-12-31-run28-stage11-twohost-500ms.md` with self-critique (realized vs found BPS, route-full, lag, convergence, per-node block-count divergence, real LAN latency on top of the proxy). Mirror to tn-master.
3. Launch Run 30 detached with the fixed plan above, OUT_JSONL run30_interleaved.jsonl, LOGROOT run30-logs, SETTLE_MS 90000. Checkpoint each trial.
4. If storms at 500 ms only: four DK trials at 400 ms (descriptive).
5. Run 29 instrumented build on desk, C: > 20 GB, private devnet only.

## Measurement note (00:56)
- GD t8 row blocks=2288 (bps 7.60) but the last active-window series sample has node block counts 2483, 2250, 1826, and desk miners alone logged 2000 submitted. The row's realized count comes from node 1 blockCount after the 90 s settle; node 1's log stops at 00:52:30 while node 2 logs until 00:53:10. Cause not yet known. Report realized BPS for two-host trials alongside the last-sample per-node counts, and treat node-1-based realized BPS as suspect until explained.
- Per-node last-sample counts diverge in every two-host trial (Mini node consistently lowest), for DK and GD alike, which drives avg lag ~300-380.
