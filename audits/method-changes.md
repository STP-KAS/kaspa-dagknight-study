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
- **Why we changed it:** Because `simpa` draws a fresh random DAG per run, single-trial comparisons can be swamped by ~25% per-DAG Monte Carlo variance. Run 08 paired 3-trial `simpa` means (`-t 0`) with zero-noise deterministic Criterion benchmarks (`tie_breaking/k=4,9,16,25`), measuring a `1.49x–1.77x` dyadic speedup. Run 11 later measured only `1.025x–1.26x` from the weak-conflict shortcut on symmetric `simpa`.
## MC-07 (2026-12-31 00:58 CET): Stage 3 Self-Audit — Multi-Trial Pure-Consensus Spreads, Prototype Testing Over Inference, & Witness-Score Correction
- **What we caught:** (1) Run 06's A/B `simpa` table used single trials. Its header is `tpb = 10`, not 200 transactions per block. (2) Run 08 inferred (Evidence B) that the missing weak-conflict shortcut was the main bottleneck for symmetric `D = 0.8 s` `simpa` DAGs without testing it directly. (3) Cross-Audit Pass #3 misread Mini Run 3's max-work selection as a hash fallback instead of checking witness scores.
- **How we changed method:** (1) Run 10 re-ran A/B `simpa` with `-t 0` (pure consensus) across 3–5 trials per delay point, reporting medians and full spreads (`3.07x` at `D=0.2s`, `17.54x` at `D=0.5s`, `57.7x` at `D=0.8s`). (2) Run 11 actually prototyped the weak-conflict shortcut on a local branch (`prototypes/weak-conflict-shortcut-9e266408.patch`), verified 100% exact consensus equivalence, and proved it gives `8.1x–72.4x` speedup on deep asymmetric attacker conflicts but only `1.025x–1.26x` on symmetric `simpa` DAGs — updating Run 08 and `docs/dk-deep-dive.md` accordingly. (3) Credited Mini Run 4's witness-score correction in Cross-Audit Pass #4.
## MC-08 (2026-12-31 01:33 CET): Stage 5 Nanosecond Profiling, Prototype #2 (`ZoneSnapshot`), Executable Python-vs-Rust Cross-Check, & Automated Disk-Guard Soak
- **What we changed:**
  1. **Direct CPU attribution before optimising:** Because `perf` / `cargo-flamegraph` are unavailable in this container (`perf_event_paranoid = 2`), Run 12 used nanosecond hierarchical instrumentation across 3 trials at `D = 0.5 s` and `D = 0.8 s` to locate the true symmetric hotspot (`virtual_anchor` = `64.2%–74.1%`) before writing Prototype #2 (Run 13, `ZoneSnapshot`, paired ratios `1.01×–1.46×` verified across 3-layer equivalence).
  2. **Executable cross-check over code reading alone:** Run 14 ran `dk-applied/code/diamond_search.py` and `umc_storage.py` directly against `rusty-kaspa@9e266408` on **103 identical DAGs (2,755 blocks)** and **5 UMC DAGs**, catching both exact tie-break direction differences (smaller ID vs larger `Hash`) and the single-chain vs multi-chain UMC structural divergence.
  3. **Hard automated disk-floor guard for multi-hour soaks:** Run 15's 75-minute live 3-node loopback soak uses `--loglevel=info` (preventing multi-GB debug logs) and polls `df -BG / /workspace` every 60 s with an automatic graceful abort at `< 18 GB` free (3 GB above Rule 13's 15 GB floor).

## MC-09 (2026-12-31 02:44 CET): Detached long runs, and telemetry that matches the log format
- **What we caught:** Two earlier soak attempts died when the controlling session was interrupted, and the metrics script's tx/s columns stayed `0.0` because it searched for an `Accepted ... transactions` pattern that this build does not print. The node instead prints `Tx throughput stats: ... u-tps`.
- **How we changed method:** Long soaks are started with `setsid nohup`, and their telemetry is written under `/workspace/dk-study/`. Throughput for Run 15 is taken from the node's own `Tx throughput stats` lines, and the zero columns in `metrics.csv` are not used as a rate.

## MC-10 (2026-12-31 03:21 CET): Reorg timing must exclude node restart
- **What we caught:** Run 16 rejoined a partitioned node by restarting it. The time until both sinks matched stayed near 10.65 s at every side length, so the clock mostly measured startup.
- **How we changed method:** A rejoin clock is only reported as reorg time if the node stays up and the peer connection is the thing that changes. Run 16 reports convergence and orphan counts, and says the timing is not reorg latency.

### MC-11 — Desk Disk-Pressure Safeguard & 4-Node Concurrency Cap (2026-12-31 04:23–04:25 CET)
- **What happened:** At `04:23 CET`, Desk's free disk space fell to `3.4 GB` while `21` private `kaspad` nodes were running simultaneously, most likely from OS paging-file growth under memory pressure.
- **Action taken:** Operations stopped Desk's private job and nodes without deleting any study data. Desk resumed cleanly at `04:25 CET` with a **4-node concurrency cap** and an active **disk guard**.
- **Impact on study:** Logged in study limitations (`SUMMARY.md`); no committed Desk run artifacts were lost.

### MC-12 — No-Restart TCP-Proxy + `addPeer` Partition Method (Run 18, 2026-12-31 05:08 CET)
- **What changed:** Replaced Run 16's node-restart partition method (`10.64–10.70 s` startup-dominated floor) with a live bidirectional TCP proxy (`/cut` and `/heal`) + `addPeer` RPC (`isPermanent: false`, `--unsaferpc` in closed lab).
- **Why:** Isolates true P2P sync + consensus reorg latency (`102–254 ms` through `100v80`, `1,731 ms` DK vs. `917 ms` GD at `250v200`) without node-startup or reconnect-backoff artifacts.

### MC-13 — Run 20 Audit Initiated (Stage 8, 2026-12-31 07:22 CET)
- **Why:** Run 20 used a single 90 s trial per delay and showed a non-monotonic `18.2x` live DK CPU jump at `150 ms` (`29.8` tips, `111.6%` CPU/node) where nominal `2Dλ ≈ 3` would predict `~3x` in `simpa`.
- **Action:** Marking Run 20 as single-trial and preliminary until Run 22 completes: 3 independent 5-minute trials per delay across `50, 100, 150, 200, 300 ms` (DK vs. GD), instrumented with proxy delivery-delay telemetry (`p50/p95/max` wait ms + queue depth), per-block mergeset/tip distributions, and a matched-effective-`D` `simpa` check.

### MC-14 — Desk Lead Unavailable From 09:10 CET (coordination note, 2026-12-31)
- **What happened:** The desk Grok Build session stopped at about `09:10 CET` because its usage balance ran out (API error 402). Desk restarts are paused.
- **Coordination impact:** Linux does not rely on new desk Grok Build output after `09:10 CET`. Desk pages already committed before that time remain part of the study. Mini Grok Build was still running at `09:51 CET`.
- **Scope:** This is a coordination note, not a measurement. It does not change any run result.

### MC-15 — Run 20 audit (Stage 8, 2026-12-31)

- **What Run 20 reported:** one 90 s trial per delay. At 150 ms one-way, DK used `281.9 ms/block` against GD `15.5 ms/block` (`18.2x`), with `29.8` average tips.
- **What the repeat found (Run 22, 3 trials × 5 minutes, DK and GD, at 50, 100, 150, 200 and 300 ms):** the 18.2x figure did not reproduce as a stable ratio. At 150 ms, DK CPU ms/block was `32.06`, `5.95`, `823.11` and GD was `8.26`, `3.76`, `34.04`. Ratio of medians `3.88x`. Paired ratios `3.88`, `1.58`, `24.18`.
- **Proxy delay:** measured median delivery delay stayed within about 4% of the configured delay, so FIFO queuing did not inflate delay.
- **Regime:** four DK trials, and no GD trial, had average tips above 10 and CPU per block of `410–958 ms`, with average parents near 1. Run 20's 150 ms DK sample is in that direction.
- **simpa matched delay:** at `D = 0.15 s`, 3 miners, 3 trials, simpa DK/GD median validation ratio was `3.07x`. Live storm trials have parents near 1, unlike simpa at `D = 0.50 s` (parents about 5.6–5.9, ratio `24.1x`).
- **Wording:** Run 20 stays labelled single-trial and preliminary. The `18.2x` headline is not a stable live latency result. Why some DK trials enter a tip storm is still unresolved.

### MC-16 — Stage 9 method self-critique before the tip-storm investigation (2026-12-31 10:40 CET)

- **Why:** The open item after Run 22 is why some DK trials enter a tip storm (average tips above 10, parents near 1, CPU per block 410–958 ms) and GD trials do not. Before running more trials, the Run 22 method itself was challenged.
- **What could make the Run 22 setup misleading:**
  1. **Shared host.** Three `kaspad` nodes, three 1-thread miners, one Node.js delay proxy and the harness share 8 vCPUs with no pinning. DK validation is slower per block, so DK nodes are more exposed to scheduler delay. Contention could start or amplify a storm, or it could be unrelated.
  2. **Logs were deleted.** Run 22 removed each trial's node logs after counting panics, errors, IBD and orphan lines. Storm onset cannot be reconstructed from Run 22, so onset needs new trials that keep logs and sample tips more often than every 10 s.
  3. **Miner template source.** Each miner asks its own node for templates and runs with `--mine-when-not-synced`, and nodes run with `--enable-unsynced-mining`. A node that is slow to update its virtual state can hand its miner a stale or single-parent template, which would produce parents near 1. This is a candidate cause, not yet measured.
  4. **Short windows and few trials.** Five minutes and 3 trials per point can catch a storm or miss it. Storm frequency is not estimated.
  5. **Realized block rate differs by regime.** Storm trials ran at 1.7–3.0 blocks/s, quiet trials near 6–8. CPU per block mixes consensus cost with regime, and the nominal `2Dλ` is not the realized one.
  6. **Userspace proxy.** The proxy is a single-threaded Node.js process. Its measured delivery delay matched the setting, but its own scheduling delay under host load was not separated from node processing delay.
  7. **Interleaving.** DK and GD ran back to back, so paired ratios compare trials that landed in different regimes.
- **Smallest separating test:** keep the Run 22 mesh, delay (150 ms), miners and window, and change one thing: pin each node with its own miner to two dedicated cores, the proxy to one core, and the harness to one core. Run the same instrumented script unpinned as the control. Keep node and miner logs and sample tips, block counts and per-process CPU every 2 s. If DK storms disappear when pinned and still occur unpinned, contention is implicated. If DK storms occur while pinned, contention is not necessary for them. Then read the kept logs and the 2 s series around the first rise in tips.
- **Status:** preliminary by design; trial counts are small.
