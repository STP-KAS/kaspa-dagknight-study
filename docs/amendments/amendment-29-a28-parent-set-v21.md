# Amendment 29 — A28 Parent-Set Three-Arm Run (GD, DK Baseline, DK v2.1)

> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.
>
> Pre-registered and committed before Trial 1 starts.

## Purpose

Test the proposed DAG Knight v2.1 sink-determinism patch (`fixes/2027-01-02-dk-sink-determinism/0003-dk-deterministic-sink-search-v2.1.patch`, commit `15aba96`, applied to `rusty-kaspa` `9e266408ab010890f31fb47a17571628010686e4`) on the same three-node symmetric 1000 ms desk setup as Run 29b, with `vp-quiescence`-gated settle and full parent-set / virtual-chain diagnostics.

## Binaries and Harness

- **GD & DK baseline binary:** uninstrumented `kaspad` at `9e26640`, SHA-256 `4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05` (identical to Run 29b).
- **DK v2.1 binary:** release `kaspad` built from `9e26640` + patch `0003` (`15aba96`), SHA-256 `648F33FCD7A5A5915A557120CD307CB533E3E24E852D392F27DF49E2AFC6C62C`.
- **Harness:** `run76_a28_v21.mjs`, SHA-256 `00B22DC8131A7A360DE3EC9A192F7644FA571823F15F234209854B0DB4533819` (derived from `run75_marker_a28.mjs`, preserving `desk4` CPU affinity pinning, symmetric 3-cycle 1000 ms relay proxy, 1-thread gRPC miners with `--mine-when-not-synced`, host capture, and disk-guard stop-file checks).
- **Log levels:**
  - `GD` and `DK` baseline: `info,kaspa_consensus::pipeline::virtual_processor::processor=debug` (matching Run 29b).
  - `DK21` (v2.1): `--loglevel=debug`, with `"DK post-sink pick:"` lines extracted for attempts and fallback rate (and logs > 25 MB gzipped post-trial to protect disk headroom).

## Design and Trial Schedule

- **Arms (3):** `GD`, `DK` (baseline), `DK21` (v2.1).
- **Active window:** 300 s per trial, symmetric 1000 ms delay per link, `desk4` pinning.
- **Settle gate (`vp-quiescence`):**
  - Poll `getBlockDagInfo` and per-node `kaspad` process CPU time every 1 s up to a 900 s hard cap.
  - A node is `vp-quiescent` on a 1 s interval when its `kaspad` CPU delta is `< 50 ms` (< 5% of one logical processor).
  - Settle ends once all three nodes are continuously `vp-quiescent` with equal tip sets for 15 s (or 30 s continuous `vp-quiescence` fallback if tip sets differ).
- **Stage 1 schedule (5 + 5 + 5 = 15 trials):** balanced per trial index `t = 1..5`, shuffled with Python `random.Random(2027010229)`:
  `DK t1, GD t1, DK21 t1, GD t2, DK21 t2, DK t2, DK21 t3, GD t3, DK t3, GD t4, DK21 t4, DK t4, DK t5, GD t5, DK21 t5`.
- **Optional Stage 2 extension (to 10 + 10 + 10, trials 6..10):** same RNG stream (`GD t6, DK21 t6, DK t6, GD t7, DK21 t7, DK t7, DK t8, DK21 t8, GD t8, DK21 t9, DK t9, GD t9, GD t10, DK21 t10, DK t10`), triggered only if Stage 1 results are statistically informative to extend (e.g., primary Holm-adjusted `p` in `[0.02, 0.25]`, or any non-zero `DK21` disagreement or unexpected CPU shift warranting tighter intervals) and host/disk stay well within safety limits.

## Pre-Registered Primary Endpoints and Holm-Bonferroni Correction

Two-sided tests at familywise `alpha = 0.05`, **Holm-Bonferroni** adjusted across the **3 primary endpoints** comparing **`DK21` vs `DK` baseline**:

1. **`E1` — Sink agreement at `vp-quiescence` (`settle_end_sinks_equal`):** two-sided Fisher's exact test (`DK21` vs `DK` baseline). Descriptive benchmark against `GD` (expected near 100%, matching Run 29b's 10/10).
2. **`E2` — Active CPU ms per block (`cpu_ms_per_blk`):** two-sided exact Mann-Whitney U test (`DK21` vs `DK` baseline), testing the offline expectation that DK's own `resolve_virtual` cost dominates rather than retries.
3. **`E3` — Maximum tip count (`max_tips`):** two-sided exact Mann-Whitney U test (`DK21` vs `DK` baseline).

## Secondary and Diagnostic Measures (Descriptive)

- `DK21` vs `GD` on `settle_end_sinks_equal`, `cpu_ms_per_blk`, `max_tips`, and `avg_lag`.
- Per-node `virtualParentHashes` counts, 3-way equality, 3-way intersection, and 3-way union at `vp-quiescence`.
- Per-node sink verification via `getBlock(sink)` (sanitized `daa_score`, `blue_score`, `mergeset_blues/reds`, `is_chain_block`).
- Virtual-chain divergence index (`vchain_div_index`, `vchain_common_prefix`, `vchain_equal`) via `getVirtualChainFromBlock` from `pruningPointHash`.
- Pruning-point equality (`pruning_points_equal`).
- Retry counts (`dk_retries`), cycle-guard hits (`dk_cycle_guards`), and `DK21` `"DK post-sink pick:"` attempts distribution and fallback rate.
- Per-node `kaspad` CPU during active and settle phases, `vp_quiescent` status, and time to `vp-quiescence`.

## Desk Safety Rules

- Public TN14 `kaspad` and `kaspa-miner` PIDs (`21676`, `45072`) and disk-guard PID (`36444`) untouched.
- At most 3 private `kaspad` processes (below the 4-process cap).
- `C:` free space above 20 GB at all times; disk-guard stop file respected before every trial.
- Any gap or interruption is classified as a host outage first.
