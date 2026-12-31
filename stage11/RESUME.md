# Stage 11 Resume Note

> Updated: 2026-12-31 23:00 Brussels. Sanitized per Standing Rule 15.

## Done
- Run 27b desk4 300 ms complete, 20/20. DK storms 0/10, GD 0/10. Study commit `51f9ac5`. tn-master index `e82f649`.
- MC-18 Amendments 5 and 6: H6 fits, not established; Run 29 timing pre-registered (`c952bf6`).

## Run 28
- First two launches failed before any scored trial. Cause: the Mini agent RAM-guard code was corrupted (the memory query line had been replaced by a literal `0`), so the agent crashed about 5 s after starting its private node, and the desk harness timed out on `rpc_dag_info`. No trial row was written.
- Guard fixed and probe-tested: agent stayed up, `rpc_dag_info` answered, probe node stopped.
- Run 28 relaunched detached at 22:59. Desk harness node PID 31996. Mini private node and its 1-thread miner are running and processing blocks. Mini available RAM about 4.9 GB, free commit about 14.0 GB.

## Run 29
- Not started. Linux `perf` is not installed, and the Linux host is running another operator's rate-matched devnet. An instrumented desk build has not been made.

## Next
1. Let Run 28 continue. Checkpoint JSONL every few trials.
2. After 20/20, write the two-host report.
3. Run 29 only after an instrumented build is practical.
