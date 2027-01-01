# MC-22 — Run 28 pre-registered plan: rate-matched split vs pinned test (2026-12-31, before any Run 28 data)

> **Experimental only. [Disclaimer](../DISCLAIMER.md).** Closed-lab devnet on the Linux host, pinned to `kaspanet/rusty-kaspa@9e266408ab010890f31fb47a17571628010686e4` (`dagknight` branch). Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Written and pushed before any Run 28 calibration or trial was run.

## Topology note (2027-01-01)

**Runs 26 and 28 actually ran a star centered on n1: n2 ↔ n1 ↔ n3.** There was no direct link between n2 and n3. Traffic between n2 and n3 had to be relayed through n1, so the nominal propagation delay between them was twice the configured one-way delay (600 ms at the 300 ms setting, 1000 ms at 500 ms), plus any relay processing. See also [the root-cause note](../stage11/asymmetric-star-root-cause.md) (`89ae96c`).

Evidence:
- In `rusty-kaspa@9e26640`, `kaspad/src/daemon.rs:566-568` sets `inbound_limit = 0` whenever `--connect` is non-empty. Such a node runs in client-only mode and does not listen for inbound P2P connections.
- Both harnesses (`run26_300ms.mjs` and `run28_ratematched.mjs`) started n1 with `--outpeers=0` and no `--connect`, n2 with `--connect` to n1, and n3 with two `--connect` flags, one to n1 and one to n2. All three nodes also received `--maxinpeers=6`, which did not override the zero inbound limit on n2 and n3.
- The delay proxy did configure a route from n3 to n2, in addition to the two routes to n1. That route could not establish a connection because n2 did not accept inbound peers.
- Across all logged trials (22 in Run 26, including its two unpinned trials, and 42 in Run 28, including excluded trials), only n1 logged `P2P Server starting`. n1 logged incoming connections from the other two nodes. n2 logged outgoing connections only to n1, and n3 logged outgoing connections only to n1, including after reconnects. Neither n2 nor n3 logged any incoming peer or any direct connection between them. No explicit inbound-limit rejection appears in the n2 or n3 logs, because those nodes never started a P2P server.
- Run 28 recorded `peers_at_start = [2,1,1]` (n1, n2, n3) in 40 of 42 trials. The other two started with fewer peers: 300 ms DK trial 1 at `[0,0,0]` and 500 ms GD trial 1 at `[1,0,1]`. A full triangle would have started at `[2,2,2]`. Run 26 did not record `peers_at_start`; its node logs show the same connections.

**Effect on conclusions:** Every arm and both engines within each run shared the same star, so within-run comparisons remain like-for-like with respect to topology. Comparisons with runs that had a different topology need a caveat, because topology is then an additional difference. Any wording describing these runs as a "3-node mesh", a triangle, or "meshed" should be read with the same caveat: the results describe this star topology. Runs 24, 25 and 26 used the same launch configuration, so comparisons among Runs 24, 25, 26 and 28 do not differ in topology. The original text below is left unchanged.

## Why

Run 26 showed `0 of 10` storms for `split` DK at 300 ms, versus `2 of 5` for Stage 9 `pinned` DK at 300 ms and `2 of 3` for Stage 10 `unpinned` DK at 300 ms. However, Run 26 triggered its pre-registered block-rate confound: putting three 1-thread miners on cores `6-7` saturated those two cores and dropped the median block rate from `7.23 blocks/s` (`pinned`) to `4.95 blocks/s` (`split`).

Run 28 separates **effective block rate** (roughly `2 * D * lambda`) from **CPU layout** (`split` vs `pinned`) by matching block rates across layouts.

## Hypothesis

- **Primary hypothesis:** DK tip storms track the effective block rate (`~ 2 * D * lambda`), not the CPU layout (`split` vs `pinned`).
- **Phase A prediction (`split` raised to `~7.2 blocks/s`):** Raising `split` to match the `pinned` block rate (`~7.2 blocks/s`) will restore DK tip storms at 300 ms and 500 ms (relative to Run 26 `0/10` at 300 ms and Run 25 `1/5` at 500 ms), while `split` GD stays storm-free. If core-sharing were the cause instead of block rate, `split` DK at `~7.2 blocks/s` would stay near `0/10`.
- **Phase B prediction (`pinned` lowered to `~5.0 blocks/s`, if time allows):** Lowering `pinned` to match the Run 26 `split` block rate (`~5.0 blocks/s`) will eliminate or sharply reduce DK tip storms at 300 ms and 500 ms (relative to Run 24 `2/5` at 300 ms and `5/5` at 500 ms).

## Definitions & Sensitivity Cuts (unchanged primary thresholds)

- **Primary storm definition:** average tips over the `300 s` active window `> 10`.
- **Primary laggy definition:** average block-count lag over the `300 s` active window `> 100`.
- **Pre-registered sensitivity cuts (reported for every arm alongside primary):**
  - Tips (storm) thresholds: `> 10`, `> 15`, `> 20`.
  - Lag thresholds: `> 100`, `> 150`, `> 200`.
- All other metrics (means, standard deviations, medians, ranges, CPU ms/block, IBD/orphan counts) are descriptive.

## Host, Layouts & Rate-Matching Calibration

- Linux host, `nproc = 8`, isolated local loopback devnet, same `kaspad` release binary (`9e266408`), same userspace delay proxy (`300 ms` and `500 ms` one-way delay, `15 ms` jitter), 3 nodes, 3 miners, `300 s` active window, `2 s` sampling.
- **Phase A (`split` at `~7.20 blocks/s`):** node 1 on cores `0-1`, node 2 on `2-3`, node 3 on `4-5`; 3 miners and delay proxy on cores `6-7`.
  - Because Run 26 confirmed that 3 `kaspa-miner -t 1` processes already saturate 100% of cores `6-7` at `~5.0 blocks/s` under `DEVNET_GENESIS.bits`, a short logged calibration precedes Phase A: first testing miner thread tuning on `6-7`; if 2-core PoW saturation caps `kaspa-miner` below target, Phase A uses `override-params-file` with `"skip_proof_of_work": true` (keeping every `DEVNET_PARAMS` consensus constant — `ghostdag_k = 124`, `max_block_parents = 16`, `mergeset_size_limit = 248`, `DEVNET_GENESIS.bits`, and node HeavyHash computation — unchanged) plus 3 symmetric Poisson RPC block-submitters pinned to cores `6-7`, calibrated to `7.20 blocks/s` (`2.40 blocks/s` per node).
- **Phase B (`pinned` at `~5.00 blocks/s`, if time allows):** node `i` and miner `i` share cores `0-1`, `2-3`, `4-5`, proxy on core `6` (Run 24 layout). A short logged calibration precedes Phase B to tune the offered rate to `5.00 blocks/s` (via `kaspa-miner --throttle` or paced mining preserving per-node core contention, logged explicitly before any Phase B trial).
- Calibration runs are logged as calibration only and never included in trial counts.

## Rate-Matching Tolerance & Off-Target Handling

- **Target rates & per-trial tolerance (`±10%`):**
  - Phase A target: `7.20 blocks/s` -> acceptance band `[6.48, 7.92] blocks/s`.
  - Phase B target: `5.00 blocks/s` -> acceptance band `[4.50, 5.50] blocks/s`.
- **Avoiding post-treatment selection bias during storms:** During a DK tip storm, heavy node CPU slows block acceptance (e.g., Run 24 pinned DK 300 ms dropped from `~7.5` to `2.4 blocks/s` during storms). Therefore:
  - For **non-storm trials** (including all quiet GD trials), the observed trial `blocks/s` must fall inside the `±10%` band.
  - For **storm trials** (where node saturation depresses accepted `blocks/s`), rate compliance is verified using the **offered mining rate** (miner block-submission rate, or pre-storm block rate before tips reach 10). A storm trial with an on-target offered rate is kept; a trial whose offered rate (or non-storm accepted rate) falls outside `±10%` is **excluded and rerun**, with every excluded/rerun trial recorded in the CSV/log and counted in the report.
- **Arm-level check:** The median achieved rate of each GD control arm (and non-storm DK trials) must lie within `±10%` of the phase target.

## Arms, Trial Counts & Interleaving

| Phase | Arm | Engine | Delay | Target rate | Target valid `n` | Interleaving |
| --- | --- | --- | ---: | ---: | ---: | --- |
| A | `split-7.2` | DK | 300 ms | 7.20 bps | 10 | 1:1 with GD 300 ms |
| A | `split-7.2` | GD | 300 ms | 7.20 bps | 10 | 1:1 with DK 300 ms |
| A | `split-7.2` | DK | 500 ms | 7.20 bps | 10 | 1:1 with GD 500 ms |
| A | `split-7.2` | GD | 500 ms | 7.20 bps | 10 | 1:1 with DK 500 ms |
| B (if time allows) | `pinned-5.0` | DK | 300 ms | 5.00 bps | 10 | 1:1 with GD 300 ms |
| B (if time allows) | `pinned-5.0` | GD | 300 ms | 5.00 bps | 10 | 1:1 with DK 300 ms |
| B (if time allows) | `pinned-5.0` | DK | 500 ms | 5.00 bps | 10 | 1:1 with GD 500 ms |
| B (if time allows) | `pinned-5.0` | GD | 500 ms | 5.00 bps | 10 | 1:1 with DK 500 ms |

## Statistical Tests & Multiplicity Correction

- **Test:** Two-sided Fisher's exact test on primary storm counts (`avg_tips > 10`), with laggy counts (`avg_lag > 100`) reported as secondary.
- **Multiplicity correction:** **Holm–Bonferroni** step-down adjustment across the planned primary family (family-wise `alpha = 0.05`).
  - **Phase A primary family (4 comparisons):**
    1. Phase A `split-7.2` 300 ms: DK vs GD (`10` vs `10`).
    2. Phase A `split-7.2` 500 ms: DK vs GD (`10` vs `10`).
    3. `split` DK 300 ms: Run 28 `split-7.2` (`10`) vs Run 26 `split` uncalibrated (`0/10`).
    4. `split` DK 500 ms: Run 28 `split-7.2` (`10`) vs Run 25 `split` uncalibrated (`1/5`).
  - **Phase B primary family (4 analogous comparisons, if Phase B runs):**
    5. Phase B `pinned-5.0` 300 ms: DK vs GD (`10` vs `10`).
    6. Phase B `pinned-5.0` 500 ms: DK vs GD (`10` vs `10`).
    7. `pinned` DK 300 ms: Run 28 `pinned-5.0` (`10`) vs Run 24 `pinned` (`2/5`).
    8. `pinned` DK 500 ms: Run 28 `pinned-5.0` (`10`) vs Run 24 `pinned` (`5/5`).
  - Both raw and Holm-corrected p-values are reported (within-phase `m = 4`, and pooled `m = 8` if Phase B runs).

## Stop Rules & Operational Constraints

- Complete Phase A (40 valid trials), then proceed to Phase B if time/session allows.
- **Off-target rerun cap:** at most 4 reruns per arm; if an arm exceeds 4 off-target trials, halt and re-calibrate before continuing.
- **Disk floor:** keep free space on the working volume above `15 GB`; prune node datadirs after each trial.
  - Note (2027-01-01): Rule 15 tidy-up; the local host path in the disk-floor line was replaced with "the working volume". The 15 GB requirement is unchanged.
- **Early stop:** if stopped before completing a phase, keep DK and GD counts balanced within each delay and report any shortfall honestly.
- **Isolation & cleanup:** local loopback devnet on the Linux host only; stop every Run 28 process (nodes, miners, proxy, driver) upon completion and verify with `ps`.

---

## Amendment 1 (2026-12-31 21:48 CET — method note on skip-PoW Poisson miner and startup stagger)

- **Calibration outcome & method change (Phase A):** Pre-trial calibration on cores `6-7` confirmed that `kaspa-miner -t 2` saturated at `2.59 blocks/s` (worse than `-t 1`'s `~5.0 blocks/s` due to 6-thread contention on 2 cores). Phase A therefore uses `override-params-file` with `"skip_proof_of_work": true` and 3 symmetric Poisson RPC block-submitters (`poisson_miner.mjs`, `2.48 blocks/s` nominal per node -> `~7.2–7.6 blocks/s` achieved) pinned to cores `6-7`.
- **Interpretation caveat:** Using `skip_proof_of_work: true` with synthetic Poisson miners is a **real method change from Runs 24–26** (where nodes validated real PoW and CPU miners saturated their cores). Phase A therefore tests **effective block rate (`~7.2 blocks/s`) with miner CPU load removed**, not a strictly like-for-like PoW rate match. Results will be framed accordingly in the Run 28 report.
- **Phase B comparability:** When Phase B runs, the `pinned` layout (`0-1`, `2-3`, `4-5`, proxy on `6`) will be throttled to `~5.0 blocks/s` in a documented, comparable manner (preserving or explicitly characterizing per-node CPU load during calibration before trials).
- **Startup stagger fix:** Trial 1 (`split-7.2:DK:1`) started partitioned (`peers_at_start = [0,0,0]`) because simultaneous node launch triggered `kaspad`'s 30 s reconnect timer and subsequent divergent-IBD `invalid merkle root` disconnects, causing `bps = 5.31` (`rate_ok = false`). Per MC-22, trial 1 is recorded as excluded and scheduled for rerun (`trial 11`), and a 1.5 s stagger between launching `n1`, `n2`, `n3` was added so all subsequent trials start meshed.
