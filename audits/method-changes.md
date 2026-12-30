# Method Changes Log (Linux Box)

> Experimental. [Disclaimer](../DISCLAIMER.md). Honest record of where we challenged and revised our own test design and assumptions during the study.

## MC-01 (2026-12-30 22:35 CET): Switched live network choice from `--testnet --netsuffix=13` to `--devnet` + `override-dk.json`
- **Initial method:** First reading of `params.rs` spotted `TESTNET13_PARAMS` has `dagknight_activation: ForkActivation::always()`, so we initially planned to run closed loopback nodes on `--testnet --netsuffix=13`.
- **Why we changed it:** Cross-auditing desk's `NODE-RECIPE.md` and re-checking `params.rs:716-728` showed `TESTNET13_PARAMS` inherits `crescendo_activation: ForkActivation::new(88_657_000)` (pre-Crescendo 1 BPS at genesis) and uses a reserved testnet suffix. `--devnet` + `override-dk.json` (`{"dagknight_activation": 0}`) tests DAGKnight at 10 BPS cleanly and keeps Linux directly comparable with desk and Mini.

## MC-02 (2026-12-30 22:47 CET): Revised narrow-vs-wide divergence hypothesis after UMC math check
- **Initial method:** In our first divergence attempt (`Exp A`), we partitioned Side A (36 narrow `k = 0` blocks) against Side B (73 wide `B1 + B2` blocks), naively assuming "narrow always beats wide under DAGKnight."
- **Why we changed it:** Side B won on L2 (which held all 126 blocks). Checking the UMC math revealed our flaw: Side A's deficit at the conflict root was `73 - 36 = 37`, larger than Side B's internal width `k ≈ 33`, so even under DAGKnight Side B had a lower rank. We derived the true divergence region (`N_A < N_B < N_A + k_B`) and replaced fixed `sleep 6` waits with explicit block-count sync barriers after observing the ~100-block orphan-pool cap during deep partition heals.

## MC-03 (2026-12-30 22:57 CET): Removed `--throttle 5` from `kaspa-miner` and enabled `dagknight=debug` logging
- **Initial method:** Tried `--throttle 5` (5 ms/hash) to get exact block counts, and ran nodes at `loglevel=info`.
- **Why we changed it:** At devnet difficulty `248,663`, 5 ms/hash stalled mining; and `loglevel=info` emits zero DAGKnight diagnostics. Removing `--throttle` and enabling `--loglevel="info,kaspa_consensus::processes::dagknight=debug"` immediately exposed live `RankSearcher`, `voting_deficit`, and `dk::tiebreak` traces.

## MC-04 (2026-12-30 23:15 CET): Added `simpa` latency sweeps & Criterion `dagknight_benches` alongside live loopback nodes
- **Initial method:** Focused mainly on 2–3 node loopback `kaspad` runs.
- **Why we changed it:** Loopback latency is sub-millisecond, producing near-linear DAGs (`parents ≈ 1.0–1.5`) that hide DAGKnight's real-world WAN-latency CPU cost. Discovering that `simpa` enables `dagknight_activation = always()` and prints `[UMC cascade]` / `[UMC checkpoint]` counters let us map the exact `D = 0.2 s -> 2.0 s` latency cliff (`1,733 b/s -> < 1.5 b/s`) and correlate it with `dagknight_benches` (`k = 4 -> k = 36`).
## MC-05 (2026-12-30 23:35 CET): Added mandatory GHOSTDAG control runs for every `simpa` anomaly
- **Initial method:** First saw `simpa --test-pruning -b 10 -d 0.5` panic with `InsufficientDaaWindowSize(20)` while `-b 1` passed, and initially treated it as a potential 10-BPS DAGKnight pruning edge case.
- **Why we changed it:** Built a temporary `simpa-gd` control (`dagknight_activation = ForkActivation::never()`, immediately restoring the clean git tree) and ran the exact same command. GHOSTDAG hit the identical panic, proving it is a `simpa --test-pruning` parameter-clamping artifact (`simpa/src/main.rs:391-403`), not a DAGKnight bug. Verified further in Linux Run 05 with live 10-BPS `kaspad` short-depth pruning (2 movements, 0 panics, pruned IBD succeeded).
## MC-06 (2026-12-31 00:11 CET): Switched `simpa` ablations to multi-trial paired runs + zero-noise Criterion fixtures
- **Initial method:** First ran single-shot `simpa-dyadic` vs single-shot `simpa-dk` at `D = 0.2 s` and `D = 0.5 s` and saw noisy single-trial swings (`2.17–4.02 s` at `D = 0.5 s`). Also tested `simpa-dk -i` on a `simpa-gd -o` DB, which fails UTXO commitment validation because DK and GD diverge in consensus state.
- **Why we changed it:** Because `simpa` draws a fresh random DAG per run, single-trial comparisons can be swamped by ~25% per-DAG Monte Carlo variance. Run 08 paired 3-trial `simpa` means (`-t 0`) with zero-noise deterministic Criterion benchmarks (`tie_breaking/k=4,9,16,25`), cleanly isolating both the `1.49x–1.77x` dyadic speedup and the larger ~38x remaining gap from missing weak-conflict early stop.
