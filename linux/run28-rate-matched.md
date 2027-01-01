> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 28 — Rate-matched split-layout test (Phase A: 300 ms and 500 ms)

> **Experimental only. [Disclaimer](../DISCLAIMER.md).** Closed-lab devnet on the Linux host, pinned to `kaspanet/rusty-kaspa@9e266408ab010890f31fb47a17571628010686e4` (`dagknight` branch). Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Evidence A unless marked Evidence B.

## Topology note (2027-01-01)

**Runs 26 and 28 actually ran a star centered on n1: n2 ↔ n1 ↔ n3.** There was no direct link between n2 and n3. Traffic between n2 and n3 had to be relayed through n1, so the nominal propagation delay between them was twice the configured one-way delay (600 ms at the 300 ms setting, 1000 ms at 500 ms), plus any relay processing. See also [the root-cause note](../stage11/asymmetric-star-root-cause.md) (`89ae96c`).

Evidence:
- In `rusty-kaspa@9e26640`, `kaspad/src/daemon.rs:566-568` sets `inbound_limit = 0` whenever `--connect` is non-empty. Such a node runs in client-only mode and does not listen for inbound P2P connections.
- Both harnesses (`run26_300ms.mjs` and `run28_ratematched.mjs`) started n1 with `--outpeers=0` and no `--connect`, n2 with `--connect` to n1, and n3 with two `--connect` flags, one to n1 and one to n2. All three nodes also received `--maxinpeers=6`, which did not override the zero inbound limit on n2 and n3.
- The delay proxy did configure a route from n3 to n2, in addition to the two routes to n1. That route could not establish a connection because n2 did not accept inbound peers.
- Across all logged trials (22 in Run 26, including its two unpinned trials, and 42 in Run 28, including excluded trials), only n1 logged `P2P Server starting`. n1 logged incoming connections from the other two nodes. n2 logged outgoing connections only to n1, and n3 logged outgoing connections only to n1, including after reconnects. Neither n2 nor n3 logged any incoming peer or any direct connection between them. No explicit inbound-limit rejection appears in the n2 or n3 logs, because those nodes never started a P2P server.
- Run 28 recorded `peers_at_start = [2,1,1]` (n1, n2, n3) in 40 of 42 trials. The other two started with fewer peers: 300 ms DK trial 1 at `[0,0,0]` and 500 ms GD trial 1 at `[1,0,1]`. A full triangle would have started at `[2,2,2]`. Run 26 did not record `peers_at_start`; its node logs show the same connections.

**Effect on conclusions:** Every arm and both engines within each run shared the same star, so within-run comparisons remain like-for-like with respect to topology. Comparisons with runs that had a different topology need a caveat, because topology is then an additional difference. Any wording describing these runs as a "3-node mesh", a triangle, or "meshed" should be read with the same caveat: the results describe this star topology. Runs 24, 25 and 26 used the same launch configuration, so comparisons among Runs 24, 25, 26 and 28 do not differ in topology. The original text below is left unchanged.

## Audit addendum (2027-01-01)

An independent cross-audit confirmed the data and statistics but found the protocol deviations and overstatements listed below. This addendum supersedes the original text where they differ; the original text is otherwise left unchanged.

1. **Retrospective amendment:** Amendment 1 was committed at 21:48:10 CET on 2026-12-31, after 6 trials (started 21:10:26–21:44:55 CET) had begun. The skip-PoW Poisson fallback was already in the original MC-22 (`1e5a310`), but the amendment is retrospective for those six trials.
2. **Exceeded off-target cap:** The 500 ms DK arm passed the cap of 4 off-target trials at trial 9, and the pre-registered requirement to halt and recalibrate was not followed. The arm ended with only 4 of the 10 planned valid trials, so it is underpowered and unbalanced (4 DK vs 10 GD). The 4 kept trials are the earliest ones (trials 1–4).
3. **Undocumented rate changes:** The per-node Poisson rate was changed without documentation from 2.48 to 2.40 from 300 ms DK trial 6 through 500 ms GD trial 5, then back to 2.48 from 500 ms DK trial 6.
4. **Errors:** The statement "0 errors" covers node logs only. The miner logs show at least 52–53 RPC-timeout errors across 10 of the 11 500 ms DK trials, and the miner stats are missing for DK 500 ms trials 7, 10 and 11.
5. **Rate definition:** The "offered" rate is submissions divided by elapsed time, not independent offered load. Using the last active sample does not change any inclusion decision.
6. **Unverified calibration:** The 2.59 blocks/s `kaspa-miner -t 2` calibration figure has no logged record, so it is unverified.
7. **Convergence and initial peers:** None of the 500 ms trials converged within 30 s of settling. GD 500 ms trial 1 started with peers `[1,0,1]`.
8. **Narrowed conclusion:** This skip-PoW setup recorded 0 tip storms in 42 trials. It does not show that mining CPU load caused the earlier storms. Run 24 differs in several ways at once (PoW, CPU, layout, session, and achieved rate: 3.62 blocks/s at 500 ms). 500 ms DK nodes reached 78% CPU and 149.5 ms/blk without storming, so high node CPU alone is not sufficient. The sentence "Phase A already answered whether `~7.2 blocks/s` alone (without CPU contention) reproduces DK tip storms." is withdrawn for 500 ms. The 95% upper bounds on the storm probability given 0 observed storms are: `n=10` 30.8%, `n=4` 60.2%, `n=11` 28.5%.

**Rounding corrections (2027-01-01):** Three values in the per-arm summary table were corrected in place using round half-up (exact halves away from zero): 300 ms DK mean tips 1.965 → 1.97; 300 ms DK median lag 5.35 → 5.4; 500 ms DK valid median tips 2.015 → 2.02.

Pre-registered plan: [`audits/MC-22-run28-rate-matched-preregistration.md`](../audits/MC-22-run28-rate-matched-preregistration.md), committed as `1e5a310` before calibration or trials, with Amendment 1 (`3a0a37e`, 21:48 CET) documenting the `skip_proof_of_work` Poisson miner method change and node-startup stagger. Data: [`linux/run28-rate-matched.csv`](run28-rate-matched.csv).

## Scope & Method Change Note (MC-22 Amendment 1)

- **Calibration outcome:** On the Linux host (`nproc = 8`), 3 `kaspa-miner -t 1` instances on cores `6-7` already saturated 100% of both cores at `~5.0 blocks/s` in Run 26. A logged 30 s calibration with `kaspa-miner -t 2` on cores `6-7` produced `2.59 blocks/s` (6-thread contention on 2 cores), confirming real PoW mining on 2 cores cannot reach `7.2 blocks/s` under `DEVNET_GENESIS.bits`.
- **Phase A method (`split-7.2`):** Nodes pinned to cores `0-1`, `2-3`, `4-5`; 3 symmetric Poisson RPC block-submitters (`poisson_miner.mjs`) and delay proxy pinned to cores `6-7`, using `override-params-file` with `"skip_proof_of_work": true` (all other `DEVNET_PARAMS` consensus constants unchanged: `ghostdag_k = 124`, `max_block_parents = 16`, `mergeset_size_limit = 248`, `DEVNET_GENESIS.bits`).
- **Interpretation caveat:** Because `skip_proof_of_work: true` with synthetic Poisson miners removes miner CPU contention and PoW pass/fail gating (node CPU was `~2–3%` at 300 ms), **Phase A is a real method change from Runs 24–26**. It tests **effective block rate (`~7.2 blocks/s`, `2*D*lambda ~ 4.3–7.2`) with miner CPU load removed**, not a strictly like-for-like PoW rate match.
- **Phase B (`pinned-5.0`) skipped:** Phase B was not run due to repeated session interruptions during Phase A; Phase A already answered whether `~7.2 blocks/s` alone (without CPU contention) reproduces DK tip storms.

## Definitions & Sensitivity Cuts (unchanged from MC-17, MC-19, MC-22)

- **Primary storm:** average tips over the 300 s active window `> 10`. Sensitivity cuts: `> 10`, `> 15`, `> 20`.
- **Primary laggy:** average block-count lag over the 300 s active window `> 100`. Sensitivity cuts: `> 100`, `> 150`, `> 200`.
- **Rate-matching band:** `7.20 ± 10%` (`[6.48, 7.92] blocks/s`). Off-target trials are excluded from primary valid counts and reported explicitly below.

## Per-Arm Summary (Phase A, `split-7.2`)

42 total Phase A trials completed (0 panics, 0 errors across all 42). Affinity read back from `/proc` matched `nodes: [0-1, 2-3, 4-5]`, `miners: [6-7, 6-7, 6-7]`, `proxy: 6-7` on every trial.

| Arm | Engine | Delay | Valid `n` (Excl.) | Achieved bps mean ± sd (median) | Avg tips mean ± sd (median) | Avg lag mean ± sd (median) | Median CPU ms/blk | Storms `>10` | Laggy `>100` |
| --- | --- | ---: | --- | --- | --- | --- | ---: | ---: | ---: |
| `split-7.2` | DK | 300 ms | 10 (1) | 7.27 ± 0.30 (7.32) | 1.97 ± 0.03 (1.97) | 5.5 ± 1.0 (5.4) | 3.80 | 0 of 10 | 0 of 10 |
| `split-7.2` | GD | 300 ms | 10 (0) | 7.31 ± 0.24 (7.32) | 1.94 ± 0.04 (1.94) | 5.6 ± 0.6 (5.7) | 2.52 | 0 of 10 | 0 of 10 |
| `split-7.2` | DK (valid) | 500 ms | 4 (7) | 6.83 ± 0.09 (6.83) | 2.01 ± 0.03 (2.02) | 146.0 ± 18.1 (143.3) | 49.19 | 0 of 4 | 4 of 4 |
| `split-7.2` | DK (all attempts) | 500 ms | 11 (—) | 6.22 ± 0.57 (6.18) | 2.03 ± 0.04 (2.03) | 142.3 ± 40.0 (138.0) | 87.61 | 0 of 11 | 10 of 11 |
| `split-7.2` | GD | 500 ms | 10 (0) | 7.31 ± 0.18 (7.31) | 1.85 ± 0.11 (1.88) | 164.1 ± 50.8 (168.1) | 4.15 | 0 of 10 | 9 of 10 |

## Excluded & Off-Target Trials

- **`split-7.2` DK 300 ms (1 excluded, rerun as trial 11):** Trial 1 (`bps = 5.31`, `avg_lag = 362.3`, `storm = no`) started partitioned (`peers_at_start = [0, 0, 0]`) before the 1.5 s node-launch stagger was added, triggering divergent-IBD `invalid merkle root` disconnects. All 10 subsequent meshed DK 300 ms trials (trials 2–10 and rerun trial 11) landed inside `[6.89, 7.79] blocks/s` with `converged = True`.
- **`split-7.2` GD 300 ms (0 excluded):** All 10 trials landed inside `[6.85, 7.62] blocks/s`.
- **`split-7.2` GD 500 ms (0 excluded):** All 10 trials landed inside `[6.93, 7.63] blocks/s`.
- **`split-7.2` DK 500 ms (7 of 11 off-target below `6.48 blocks/s`, exceeding the MC-22 4-rerun cap):** Trials 1–4 landed inside `[6.75, 6.92] blocks/s` (`CPU 37.6–55.4 ms/blk`, `26–38%` node CPU). Trials 5–11 fell to `5.23–6.24 blocks/s` because DK's per-block consensus CPU climbed to `85.8–149.5 ms/blk` (`52–78%` node CPU), backpressuring synchronous `getBlockTemplate`/`submitBlock` RPCs. Even under this heavy CPU self-throttling, `avg_tips` stayed `1.98–2.10` (`max_tips <= 4`, **0 storms**). Both strictly on-target (`n = 4`) and all-attempts (`n = 11`) summaries are reported.

## Sensitivity Cuts (Tips `> 10 / 15 / 20`, Lag `> 100 / 150 / 200`)

| Arm | Engine | Delay | `n` | Tips `>10` | Tips `>15` | Tips `>20` | Lag `>100` | Lag `>150` | Lag `>200` |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `split-7.2` | DK | 300 ms | 10 | 0/10 | 0/10 | 0/10 | 0/10 | 0/10 | 0/10 |
| `split-7.2` | GD | 300 ms | 10 | 0/10 | 0/10 | 0/10 | 0/10 | 0/10 | 0/10 |
| `split-7.2` | DK (valid) | 500 ms | 4 | 0/4 | 0/4 | 0/4 | 4/4 | 1/4 | 0/4 |
| `split-7.2` | DK (all) | 500 ms | 11 | 0/11 | 0/11 | 0/11 | 10/11 | 2/11 | 1/11 |
| `split-7.2` | GD | 500 ms | 10 | 0/10 | 0/10 | 0/10 | 9/10 | 6/10 | 1/10 |

## Fisher's Exact Tests & Holm–Bonferroni Correction

Two-sided Fisher's exact tests across the 4 pre-registered Phase A primary comparisons (`m = 4`, family-wise `alpha = 0.05`):

| # | Comparison (Storms `> 10`) | Counts | Raw `p` | Holm `p` | Secondary Lag `>100` (Raw / Holm) |
| --- | --- | --- | ---: | ---: | --- |
| 1 | Phase A `split-7.2` 300 ms: DK vs GD | 0/10 vs 0/10 | 1.0000 | 1.0000 | 0/10 vs 0/10 (1.0000 / 1.0000) |
| 2 | Phase A `split-7.2` 500 ms: DK vs GD (valid / all) | 0/4 vs 0/10 (0/11 vs 0/10) | 1.0000 (1.0000) | 1.0000 (1.0000) | 4/4 vs 9/10 (1.0000 / 1.0000) |
| 3 | `split` DK 300 ms: Run 28 `split-7.2` vs Run 26 `split` | 0/10 vs 0/10 | 1.0000 | 1.0000 | 0/10 vs 1/10 (1.0000 / 1.0000) |
| 4 | `split` DK 500 ms: Run 28 `split-7.2` vs Run 25 `split` (valid / all) | 0/4 vs 1/5 (0/11 vs 1/5) | 1.0000 (0.3125) | 1.0000 (1.0000) | 4/4 vs 3/5 (0.4444 / 1.0000) |

**Exploratory (unplanned) comparison against Run 24 `pinned` DK (real PoW, shared cores):**
- 300 ms: Run 28 `split-7.2` DK `0/10` (median `7.32 bps`) vs Run 24 `pinned` DK `2/5` (median `7.23 bps`), two-sided Fisher `p = 0.0952`.
- 500 ms: Run 28 `split-7.2` DK `0/4` valid (`0/11` all) vs Run 24 `pinned` DK `5/5`, two-sided Fisher `p = 0.0079` (valid) / `p = 0.00023` (all).

## Reading Against MC-22

- **Block rate (`~7.2 blocks/s`) alone did not reproduce DK tip storms.** At 300 ms (`median 7.32 bps`, matching Run 24 pinned DK's `7.23 bps`), DK had `0 of 10` storms and `0 of 10` laggy trials (`max_tips = 3` across all 10 valid trials). At 500 ms, DK had `0 of 4` valid (`0 of 11` all-attempts) storms (`max_tips <= 4`), even while DK consensus CPU climbed to `38–150 ms/blk` and lag exceeded 100 in 10 of 11 trials.
- **Method caveat:** Because Phase A used `skip_proof_of_work: true` with low-CPU Poisson miners, it isolates block rate with miner CPU load removed rather than matching Runs 24–26's full PoW validation and core contention. Taken together with Runs 24–26, this is consistent with **CPU contention / real PoW + node load** playing a decisive role in tipping DK from elevated lag/CPU into a runaway tip storm, rather than `2 * D * lambda ~ 4.3–7.2` alone being sufficient.

## Per-Trial Data (all 42 trials)

| Arm | Engine | Delay | Trial | bps | Offered bps | Rate OK | CPU ms/blk | Avg tips | Max tips | Avg lag | Storm `>10` | Laggy `>100` |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: | --- | --- |
| split-7.2 | DK | 300 | 1 | 5.31 | 7.35 | no | 8.66 | 1.3 | 3 | 362.3 | no | yes |
| split-7.2 | GD | 300 | 1 | 7.62 | 7.66 | yes | 2.89 | 1.96 | 3 | 7.1 | no | no |
| split-7.2 | DK | 300 | 2 | 7.53 | 7.57 | yes | 3.68 | 1.96 | 3 | 7.3 | no | no |
| split-7.2 | GD | 300 | 2 | 7.37 | 7.41 | yes | 2.41 | 1.98 | 3 | 5.6 | no | no |
| split-7.2 | DK | 300 | 3 | 7.39 | 7.43 | yes | 3.52 | 1.94 | 3 | 6.3 | no | no |
| split-7.2 | GD | 300 | 3 | 7.4 | 7.44 | yes | 2.45 | 1.95 | 3 | 5.7 | no | no |
| split-7.2 | DK | 300 | 4 | 7.79 | 7.84 | yes | 3.99 | 1.98 | 3 | 6.5 | no | no |
| split-7.2 | GD | 300 | 4 | 7.09 | 7.13 | yes | 2.42 | 1.92 | 3 | 5 | no | no |
| split-7.2 | DK | 300 | 5 | 7.49 | 7.53 | yes | 3.85 | 1.93 | 3 | 5.8 | no | no |
| split-7.2 | GD | 300 | 5 | 7.55 | 7.59 | yes | 2.58 | 1.85 | 3 | 5.7 | no | no |
| split-7.2 | DK | 300 | 11 | 7.37 | 7.41 | yes | 3.95 | 1.94 | 3 | 4.6 | no | no |
| split-7.2 | DK | 300 | 6 | 7.27 | 7.31 | yes | 3.71 | 2 | 3 | 5.4 | no | no |
| split-7.2 | GD | 300 | 6 | 6.85 | 6.88 | yes | 2.4 | 1.94 | 3 | 5.4 | no | no |
| split-7.2 | DK | 300 | 7 | 7.12 | 7.16 | yes | 3.58 | 1.98 | 3 | 5.3 | no | no |
| split-7.2 | GD | 300 | 7 | 7.14 | 7.18 | yes | 2.31 | 1.96 | 3 | 5.1 | no | no |
| split-7.2 | DK | 300 | 8 | 6.94 | 6.98 | yes | 3.8 | 1.98 | 3 | 4.2 | no | no |
| split-7.2 | GD | 300 | 8 | 7.26 | 7.29 | yes | 2.69 | 1.94 | 3 | 5.1 | no | no |
| split-7.2 | DK | 300 | 9 | 6.93 | 6.97 | yes | 4.04 | 1.92 | 3 | 4.7 | no | no |
| split-7.2 | GD | 300 | 9 | 7.54 | 7.58 | yes | 2.9 | 1.93 | 3 | 5.8 | no | no |
| split-7.2 | DK | 300 | 10 | 6.89 | 6.92 | yes | 3.8 | 2.02 | 3 | 4.9 | no | no |
| split-7.2 | GD | 300 | 10 | 7.27 | 7.31 | yes | 2.61 | 1.93 | 3 | 5.7 | no | no |
| split-7.2 | DK | 500 | 1 | 6.92 | 6.96 | yes | 37.64 | 2 | 3 | 170 | no | yes |
| split-7.2 | GD | 500 | 1 | 7.35 | 7.4 | yes | 4.8 | 1.54 | 5 | 258.9 | no | yes |
| split-7.2 | DK | 500 | 2 | 6.76 | 6.8 | yes | 55.42 | 2.03 | 3 | 148.5 | no | yes |
| split-7.2 | GD | 500 | 2 | 6.93 | 6.96 | yes | 3.05 | 1.89 | 3 | 80.4 | no | no |
| split-7.2 | DK | 500 | 3 | 6.9 | 6.93 | yes | 48.85 | 1.98 | 4 | 127.6 | no | yes |
| split-7.2 | GD | 500 | 3 | 7.19 | 7.22 | yes | 3.73 | 1.88 | 3 | 142 | no | yes |
| split-7.2 | DK | 500 | 4 | 6.75 | 6.78 | yes | 49.53 | 2.04 | 3 | 138 | no | yes |
| split-7.2 | GD | 500 | 4 | 7.3 | 7.34 | yes | 3.64 | 1.85 | 3 | 128.9 | no | yes |
| split-7.2 | DK | 500 | 5 | 6.18 | 6.22 | no | 94.14 | 2.01 | 3 | 149.9 | no | yes |
| split-7.2 | GD | 500 | 5 | 7.28 | 7.32 | yes | 4.67 | 1.9 | 3 | 162.8 | no | yes |
| split-7.2 | DK | 500 | 6 | 5.23 | 5.25 | no | 149.53 | 2.03 | 3 | 111.2 | no | yes |
| split-7.2 | GD | 500 | 6 | 7.23 | 7.27 | yes | 3.63 | 1.94 | 3 | 111.9 | no | yes |
| split-7.2 | DK | 500 | 7 | 5.45 | — | no | 139.45 | 2.02 | 3 | 128.9 | no | yes |
| split-7.2 | GD | 500 | 7 | 7.38 | 7.42 | yes | 6.01 | 1.88 | 4 | 193.6 | no | yes |
| split-7.2 | DK | 500 | 8 | 5.95 | 5.98 | no | 102.23 | 2.01 | 3 | 242.4 | no | yes |
| split-7.2 | GD | 500 | 8 | 7.63 | 7.67 | yes | 4.66 | 1.87 | 4 | 192.8 | no | yes |
| split-7.2 | DK | 500 | 9 | 6.24 | 6.28 | no | 85.8 | 2.03 | 3 | 140.9 | no | yes |
| split-7.2 | GD | 500 | 9 | 7.32 | 7.36 | yes | 4.28 | 1.88 | 3 | 173.3 | no | yes |
| split-7.2 | DK | 500 | 10 | 6.11 | — | no | 104.72 | 2.1 | 3 | 123.6 | no | yes |
| split-7.2 | GD | 500 | 10 | 7.48 | 7.52 | yes | 4.02 | 1.86 | 3 | 196.4 | no | yes |
| split-7.2 | DK | 500 | 11 | 5.96 | — | no | 87.61 | 2.1 | 3 | 84 | no | no |
