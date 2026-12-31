# Stage 11 Resume Note

> Updated: 2026-12-31 21:05 Brussels. Sanitized per Standing Rule 15.

## Completed in Stage 11
- **MC-18 pre-registration + Rule 26 amendment + Amendment 2 (Grok Bot cross-audit controls & `BadMerkleRoot` trace):** committed (`aaac752`, `e66ca05`, `9e272a3`).
- **H6 code-level mechanism traced in `rusty-kaspa@9e266408`:** committed in `audits/h6-dk-tip-storm-code-mechanism.md` (`b24ebc1`), corroborated across all 20 Run 27 trials.
- **Run 27 (H4: desk4 500 ms, 10 DK + 10 GD):** **COMPLETE (20/20 trials)**. H4 **REFUTED** (DK 7/10 storms vs GD 0/10, Fisher `p = 0.00310`, Holm `p_adj = 0.00619`; DK median `169.61 ms/blk` vs GD `3.81 ms/blk`, `44.5×`, exact MW `p = 1.08e-5`; GD median `8.13 BPS`, non-storm confound check passed; 0 panics, 0 errors, 0 `BadMerkleRoot`). Summary CSV, log extracts CSV, sanitized 2 s time series CSV, and full report committed.

## Exact Next Step (Run 28 — H5: Two-Host Desk + Mini LAN, 500 ms, 10 DK + 10 GD)
1. Verify desk and Mini continuous disk guards are alive (desk 20 GB floor, Mini 18 GB floor), desk has 0 Stage 11 private `kaspad` running, and Mini `mini_agent.mjs` responds to `{"op":"ping"}` with `free_ram_gb >= 0.35`.
2. Bump the settle timeout in `run28_twohost.mjs` on desk from `30000 ms` to `90000 ms` (per Run 27 self-audit).
3. Launch Run 28 detached on desk in `<=40-minute` chunks (e.g., 3+3 trials per chunk, or 10+10 detached with 15-minute CSV checkpoint commits): `twohost:DK:1,twohost:GD:1,...,twohost:DK:10,twohost:GD:10`.
4. Commit `runs/2026-12-31-stage11-twohost-500ms.csv`, log extracts, sanitized 2 s series, and Run 28 report; update `SUMMARY.md` and `tn-master`; stop Stage 11 `mini_agent.mjs` cleanly after Run 28 finishes.
