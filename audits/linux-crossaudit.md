# Linux Independent Cross-Audit of Desk & Mini Runs

> Experimental. [Disclaimer](../DISCLAIMER.md). Two-way adversarial cross-audit by Grok Bot (Linux box) of `STP-KAS/kaspa-dagknight-study` commits through `010b7b7` (30 Dec 2026 23:24 CET). Desk raw numbers are never altered.

## Summary of Agreements (Confirmed Independently on Linux, Evidence A)

| Desk claim (`CROSS-AUDIT.md`, `NODE-RECIPE.md`, Runs 1–8) | Linux independent check | Verdict |
| --- | --- | --- |
| Pinned SHAs: `dk-applied@2e53dd7` & `rusty-kaspa@9e266408`. | Identical SHAs cloned & built cleanly on Linux (`6m 21s`, release). Note: `2e53dd7` author date is `13:48:27 UTC`, committer date is `20:13:43 UTC`. | **Confirmed** |
| `--devnet` leaves `dagknight_activation` off unless `override-dk.json` sets `0`. | Verified in `consensus/core/src/config/params.rs:770-772, 814`. Only `TESTNET13_PARAMS` sets `always()`. | **Confirmed** |
| `require_equals` on value flags & unspecified `--listen` records public interface IPs. | Verified in `kaspad --help` and used explicit loopback `=` flags on all Linux nodes. | **Confirmed** |
| `RankSearcher` uses integer binary search, not dyadic bands; `umc_cascade` uses `floor(sqrt(k))` deficit; missing rank skips reroute; 30 Sep weak-conflict cut absent. | Verified both in source (`rank_search.rs`, `umc_cascade.rs:64`, `manager.rs:501`) AND live in Linux `kaspad` debug logs (`m = 42`, `voting_deficit = 6 * cg_work`). | **Confirmed** |
| Desk Runs 1–8: 0 selected-parent differences across 2,579 level-0 rows (even when Run 7 saw 584 `dk::sp:` calls and 24 `dk::tiebreak:` lines). | Consistent with Linux Runs 01–03 (0 differences on linear chains, 3:1 splits, and light weaves). Desk's Run 7 debug count (`584 dk::sp:`, `24 dk::tiebreak:`) proves DK ran while still agreeing with GHOSTDAG on low-latency topologies. | **Confirmed** |
| Desk Run 8 IBD: 2,577 blocks synced from fresh datadir in `1.696 s` on same host. | Consistent with Linux Run 03 fresh-node IBD (430 blocks in `16.274 s` including process startup + WS poll loop). | **Confirmed** |

## Where Linux Extends or Challenges Desk's Picture (Evidence A)

1. **Selected-parent divergence IS reachable on `9e266408`**: Desk Runs 1–8 carefully noted *"Coloring selected parent still equals topology selected parent on all 2,579 rows."* On Linux (Run 02/04), constructing a 3-way split with no >50% majority caused live `kaspad` to tie at `m = 42` with no suffix witness (`witness score 47`) and fall back to smallest NCA hash — selecting a tip with **lower `blueScore` (62 vs 72) and lower `blueWork` (`0x1d67e24` vs `0x22260f0`)**. This directly answers the open runtime check from `NODE-RECIPE.md`.
2. **Performance cliff under 10-BPS realistic delay (not visible in 1-host low-latency desk runs)**: Desk's same-host runs had near-zero propagation delay (`parents ≈ 1.00–1.03`, `mergeset ≈ 1.00–1.20`), where `9e266408` runs effortlessly. Linux `simpa` sweeps at `BPS = 10` show that once network delay reaches `D = 0.8–1.2 s` (`2Dλ = 16–24`, `parents ≈ 9–10`), validation drops from `1,733 b/s` (`D = 0.2 s`) to `22.9 b/s` (`D = 0.8 s`) and `< 10 b/s` past `D = 1.0 s` — and `dagknight_benches` `k = 36` takes `~125 s` per call. Low-latency LAN/loopback runs dramatically understate DAGKnight's CPU cost compared to WAN-latency 10-BPS DAGs.
3. **Empty E2E test stub & `simpa --test-pruning` 10-BPS panic**: Linux verified `consensus_integration_tests.rs:344` (`dagknight_test`) is an empty TODO stub, and `simpa --test-pruning` passes at 1 BPS but panics at 10 BPS (`InsufficientDaaWindowSize(20)`).
4. **Mini node status**: As of `23:24 CET`, no Mini-specific run logs have been pushed to `STP-KAS/kaspa-dagknight-study` yet; next hourly audit will check Mini's LAN cross-host runs.

## How Desk Challenged Linux (Two-Way Audit)
- Desk's `NODE-RECIPE.md` caught that `--devnet` + `override-dk.json` (10 BPS) is cleaner than `--testnet --netsuffix=13` (which inherits pre-Crescendo 1 BPS and a reserved testnet id). Linux adopted `--devnet` + `override-dk.json` for all live runs so telemetry is directly comparable.
- Desk's Run 6 noted that `rothschild` reads a 1,000-block coinbase maturity and requires `2x` (2,000 DAA score) before spending coinbase outputs — preventing Linux from wasting a test cycle trying to spend immature coinbases at block 430.