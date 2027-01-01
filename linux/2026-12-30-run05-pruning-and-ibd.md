> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 05 — Live 10-BPS Short-Depth Pruning & Pruned-Node IBD under Active DAGKnight

> Experimental. [Disclaimer](../DISCLAIMER.md). Evidence A. Closed loopback only. Ports and addresses omitted per Rule 15.

## Parameter Override (Consistent 10-BPS Short-Depth Pruning)
To exercise real pruning point movement and pruned-node IBD without triggering `simpa --test-pruning`'s inconsistent sample-rate clamping, both nodes shared an explicit `--override-params-file` with `dagknight_activation = 0`, `difficulty_window_size = 32`, `min_difficulty_window_size = 16`, `past_median_time_window_size = 11`, `pruning_proof_m = 16`, `target_time_per_block = 100`, `ghostdag_k = 20`, `difficulty_sample_rate = 2`, `past_median_time_sample_rate = 2`, `merge_depth = 120`, `finality_depth = 200`, `pruning_depth = 450`, `coinbase_maturity = 50`.

## Phase 1 — Live Pruning Point Movement on L1 (2026-12-30 23:42:23 – 23:44:25 CET)
- Mined `1,212` blocks (`virtualDaaScore = 1,212`, `blueScore = 1,212`) with 4 CPU threads.
- Pruning point advanced **twice** off genesis (`pruning points in history: 3`), pruning `192` headers/blocks on the second movement (`traversed: 420, pruned 192`, `proof size: 868`, `unique headers in proof and windows: 229`).
- Retained blocks above pruning point: `blockCount = 613`, `headerCount = 613`.
- SMT pruning completed cleanly (`cutoff_blue_score = 399`, `196` lane version deletes, `196` branch version deletes).
- All built-in sanity checks passed: UTXO commitment verified, pruning proof rebuilt, trusted data rebuilt, SMT root rebuilt. **Zero panics or errors.**

## Phase 2 — Fresh-Node Pruned IBD on L2 (23:44:40 – 23:45:02 CET)
- Started empty L2 with the identical override file, connected to pruned L1.
- L2 downloaded the pruning point chain segment (`135` headers), locally rebuilt and verified the `868`-header proof (`103` unique), committed staging consensus, imported SMT state (`1` lane), downloaded & imported `598` UTXOs at the pruning point, and processed all `612` post-pruning blocks.
- Pure IBD window (`23:44:40.692` to `23:44:41.055 CET`): **`0.363 s`** (`16.203 s` total including process startup and poll loop).
- **Exact post-IBD agreement (L1 vs L2):** `blockCount = 613`, `headerCount = 613`, `virtualDaaScore = 1,212`, `blueScore = 1,212`, identical `pruningPointHash`, `sink`, and `selectedParent`.