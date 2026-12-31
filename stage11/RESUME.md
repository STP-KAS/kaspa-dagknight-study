# Stage 11 Resume Note

> Updated: 2026-12-31 22:56 Brussels. Sanitized per Standing Rule 15.

## Done
- Run 27b desk4 300 ms: 20/20 complete. DK storms 0/10, GD storms 0/10. Route-full rejects 0 in all trials. Report and artifacts written.
- MC-18 Amendment 5: H6 fits, not established. Amendment 6: Run 29 timing pre-registered (`c952bf6`).
- Mini public TN14 already restarted with `--ram-scale=0.5` earlier. At 22:46 Mini had 5155 MB available RAM and 14.38 GB free commit.

## Next
1. Commit Run 27b artifacts and mirror to tn-master.
2. Run 29 per-function timing only if an instrumented build is feasible without disturbing other operators. Linux perf is not installed, and the Linux host has been running another operator's devnet.
3. Run 28 two-host 500 ms 10+10 if Mini still has >= 1.5 GB available RAM and >= 3 GB free commit.
