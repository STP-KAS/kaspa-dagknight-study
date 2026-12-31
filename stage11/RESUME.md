# Stage 11 Resume Note

> Updated: 2026-12-31 21:08 Brussels. Sanitized per Standing Rule 15.

## Completed in Stage 11
- **MC-18 pre-registration + Rule 26 amendment + Amendment 2 (Grok Bot cross-audit controls & `BadMerkleRoot` trace):** committed (`aaac752`, `e66ca05`, `9e272a3`).
- **H6 code-level mechanism traced in `rusty-kaspa@9e266408`:** committed in `audits/h6-dk-tip-storm-code-mechanism.md` (`b24ebc1`), corroborated across all 20 Run 27 trials.
- **Run 27 (H4: desk4 500 ms, 10 DK + 10 GD):** **COMPLETE (20/20 trials)** (`354000c`). H4 **REFUTED** (DK 7/10 storms vs GD 0/10, Fisher `p = 0.00310`, Holm `p_adj = 0.00619`; DK median `169.61 ms/blk` vs GD `3.81 ms/blk`, `44.5×`; GD median `8.13 BPS`; 0 panics, 0 errors, 0 `BadMerkleRoot`).
- **Run 27 miner input-rate covariate (`runs/2026-12-31-stage11-desk4-500ms-miners.csv`):** confirms DK miners generated ~7.6–8.1 blocks/s input (matching GD ~8.0–8.3 blocks/s), while DK's stalled `resolve_virtual()` rejected hundreds of mined blocks per trial with `"Block was not submitted: route is full"` (vs 0 rejects in GD).

## Blocker Before Run 28 (H5: Two-Host Desk + Mini LAN)
- **Mini RAM is critically tight right now** (public TN14 node untouched, 11.89 GB total physical RAM):
  - Available physical RAM: **424 MB (0.41 GB)** (already below the 1 GB free RAM guard before starting any Stage 11 node).
  - Virtual commit: **24.25 / 26.19 GB (92.6% in use; only 1.80 GB free commit)**.
  - Main consumers: public TN14 `kaspad` (5.90 GB WS / 15.0 GB private commit, untouched) and the older idle private devnet node `node-b` (158 MB WS / 1.04 GB private commit).
- **Run 28 has NOT been started on Mini** to avoid breaching the ~1 GB RAM guard or risking an OOM on public TN14.
- **Ready as soon as approved:** `run28_twohost.mjs` on desk and `mini_agent.mjs` on Mini are deployed and LAN ping-verified; both disk guards remain alive. Waiting on parent/operator decision on how to handle Mini RAM (e.g., whether to stop idle `node-b` and use a commit-headroom guard with `--ram-scale=0.10`, or free RAM on Mini / adjust public TN14 RAM scale, or run an alternative desk arm).
