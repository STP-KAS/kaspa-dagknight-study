# Stage 11 Resume Note

> Updated: 2026-12-31 21:52 Brussels. Sanitized per Standing Rule 15.

## Completed in Stage 11
- **MC-18 + Amendments 1–4** (Rule 26, Grok Bot cross-audit controls, Run 27b 300 ms pre-reg, `BadMerkleRoot` RPC-mismatch retraction): committed (`aaac752`, `e66ca05`, `9e272a3`, `58650ef`, `2983743`).
- **H6 code-level mechanism + Amendment 1 addressing `9f43bd8`:** committed (`b24ebc1`, `2983743`).
- **Run 27 (H4: desk4 500 ms, 10 DK + 10 GD):** COMPLETE (`354000c`, miner covariate `7441c71`). H4 REFUTED (7/10 DK storms vs 0/10 GD, 44.5× CPU/blk, 139–934 `route is full` rejects in DK vs 0 in GD).
- **Mini controlled TN14 `--ram-scale=0.5` restart:** COMPLETE (`743e6b4`). Mini at rest: ~6.1–6.6 GB Available RAM, ~15.4–15.9 GB free commit, public TN14 synced (5 peers, 4-thread miner hashing), `mini_agent.mjs` patched with RAM guard (<500 MB avail or <1 GB free commit) and ping-verified.

## Currently Running (Detached on Desk)
- **Run 27b (desk4 300 ms, 10 DK + 10 GD, 90 s settle):** 8/20 trials complete (0/4 DK storms, 0/4 GD). Output: `runs/2026-12-31-stage11-desk4-300ms.csv`.

## Exact Next Steps
1. Finish Run 27b (20/20), export sanitized 2 s series + log extracts, push full Run 27b report, and report milestone to parent.
2. Immediately launch **Run 28 (H5: two-host desk + Mini LAN, 500 ms, 10 DK + 10 GD, 90 s settle)** using `run28_twohost.mjs` + `mini_agent.mjs` (already deployed, patched with RAM guard & miner input-rate covariate, and ping-verified).
