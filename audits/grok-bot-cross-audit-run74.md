# Grok Bot cross-audit of Run 74 (symmetric 3-cycle GD validation & DK 500 vs 300 ms)

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of `STP-KAS/kaspa-dagknight-study` Run 74a (`2f75146`) and Run 74b (`bcb7ba2`), pre-registered in MC-18 Amendment 15 (`9853a7f`), with root-cause note (`53057ba`) and deviation record Amendment 17 (`5d883e4`). Closed-lab private devnet on desk only. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Sanitized per Standing Rule 15.

## 1. Scope and method

**Targets audited:**
- Star-topology root cause: [`stage11/asymmetric-star-root-cause.md`](../stage11/asymmetric-star-root-cause.md) (`53057ba`), verified directly against `rusty-kaspa` commit `9e266408` (`kaspad/src/daemon.rs` and `components/connectionmanager/src/lib.rs`).
- Pre-registration and deviation record: MC-18 Amendments 15 (`9853a7f`) and 17 (`5d883e4`) in [`audits/mc-18-stage11-preregistration.md`](mc-18-stage11-preregistration.md).
- Run 74a (symmetric GD 500 ms validation, `2f75146`): [`runs/2027-01-01-run74a-stage11-sym-gd-validation.md`](../runs/2027-01-01-run74a-stage11-sym-gd-validation.md) and [`.csv`](../runs/2027-01-01-run74a-stage11-sym-gd-validation.csv).
- Run 74b (symmetric DK 500 vs 300 ms confirmatory, `bcb7ba2`): [`runs/2027-01-01-run74b-stage11-sym-confirm.md`](../runs/2027-01-01-run74b-stage11-sym-confirm.md) and [`.csv`](../runs/2027-01-01-run74b-stage11-sym-confirm.csv), plus comparison against Run 73 (`bc59c1e`, `3cd9bfe`).

**Recomputation:** Plain Python 3 (standard library) verified git commit timestamps, trial ordering, exact two-sided Mann-Whitney U (full enumeration of all 184,756 splits), exact Hodges-Lehmann median differences and 95.67% CIs (order statistics 24 and 77), rank-biserial correlations, Holm-Bonferroni adjustment, covariate balance, retry-exclusion and TN14-spike sensitivity analyses, signed pairwise block-count symmetry, order/carryover checks, and exact binomial upper bounds and power.

---

## 2. Top findings, ranked by severity

1. **The `--connect` -> `inbound_limit = 0` root cause is verified directly in `rusty-kaspa` source.** At commit `9e266408`, `kaspad/src/daemon.rs:566-568` sets `outbound_target = 0` and `inbound_limit = 0` whenever `connect_peers` (`--connect`) is non-empty, and `components/connectionmanager/src/lib.rs:248-253` disconnects any inbound peers above `inbound_limit`. Passing `--connect` on nodes 2 and 3 in earlier 3-node harnesses genuinely prevented `n3 -> n2` from connecting, collapsing the intended triangle into a 2-hop star centered on node 1.
2. **Run 74b's statistics are numerically exact and the Amendment 9 rule is cleanly not met, but Run 74b does not rule out all symmetric 500 ms DK effects.** Every reported primary endpoint, HL difference, exact 95.67% CI, MW `p`, Holm `p`, and covariate `p` matches recomputation (0 mismatches). Only `cpu_ms_per_blk` separates 500 vs 300 ms (`9.485` vs `4.320`, HL `5.11 [3.12, 5.65]`, Holm `p = 4.33e-5`; `route_full = 0`, `gap = 0`, `max_tips` Holm `p = 0.418`; onset `0/10` vs `0/10`). While `n = 10` had >99.8% power to catch a Run-73-scale (90–100%) storm rate, `0/10` still leaves an exact 95% two-sided Clopper-Pearson upper bound of **30.8%** (one-sided **25.9%**), and symmetric 500 ms DK still produced a **2.2x** CPU rise, **10x** higher steady-state lag (`30.25` vs `3.00` blocks), and **18x** longer settle time (`12.1 s` vs `0.65 s`).
3. **Direct per-trial topology evidence, 2 s series, and raw log extracts required by Amendment 15 are not committed yet.** Signed pairwise block-count medians in the CSV are consistent with symmetry (500 ms medians `+8.5`, `0.0`, `-8.5` vs Run 73's `+106.2`, `+105.2`), **but** `runs/2027-01-01-run74b-stage11-sym-confirm.csv` omits `peer_topology`, `peer_topo_retries`, and per-node relay/orphan counts despite Amendment 15 requiring peer-direction topology logging and Amendment 17 stating that completed rows record `peer_topology`. Without the 2 s series and logs, neither pre-mining `{total:2, out:1, in:1}` nor absence of mid-trial `h2` peer drops can be independently verified.
4. **The mid-run `addPeer` retry (Amendment 17) and the orders 7–12 TN14 CPU spike do not bias the Run 74b verdict.** Excluding the three retry-fired trials (orders 15, 17, 18), restricting to pre-retry (orders 1–7) or post-retry (orders 8–20), or excluding the TN14-spike trials (orders 7–12) leaves `route_full = 0`, `gap = 0`, `max_tips` non-significant, and `cpu_ms_per_blk` cleanly separated in every slice. However, the underlying `h2 protocol error: error reading a body from connection` during setup remains unexplained.
5. **The single post-run debug-marker trial is circumstantial rather than direct proof that DK was active in all 20 Run 74b trials, and Run 74b changed two confounders at once.** At 500 ms, DK CPU (`6.62–10.72 ms/blk`) is well above Run 74a GD 500 ms (`3.53–4.04 ms/blk`), giving strong behavioral evidence that DK ran in every 500 ms trial; at 300 ms, however, Run 74b CPU (`3.92–5.20 ms/blk`) overlaps the GD ballpark, so per-trial DK activation cannot be proven without committed startup logs. Separately, moving from the star to the symmetric 3-cycle simultaneously removed the node-1 degree-2 relay hub **and** halved max pairwise delay from ~1000 ms to ~500 ms, so Run 74b cannot distinguish star-bottleneck effects from ~1000 ms effective pairwise delay (pending Run 75).

---

## 3. Source verification of the `--connect` star-topology claim

Inspected `rusty-kaspa` at commit `9e266408`:
- `kaspad/src/daemon.rs:566-569`:
  ```rust
  // connect_peers means no DNS seeding and no outbound/inbound peers
  let outbound_target = if connect_peers.is_empty() { args.outbound_target } else { 0 };
  let inbound_limit = if connect_peers.is_empty() { args.inbound_limit } else { 0 };
  let dns_seeders = if connect_peers.is_empty() && !args.disable_dns_seeding { config.dns_seeders } else { &[] };
  ```
- `components/connectionmanager/src/lib.rs:248-253`: `ConnectionManager` checks `if self.inbound_limit >= active_inbound_len` and disconnects `active_inbound_len - self.inbound_limit` inbound peers whenever the count exceeds `inbound_limit`.

**Verdict:** Claim verified in source. Any node launched with `--connect` has `inbound_limit = 0` and cannot keep inbound peers. In earlier 3-node harnesses where node 1 omitted `--connect` and nodes 2 and 3 passed `--connect`, node 2 could not accept node 3's inbound link, producing a 2-hop star `n2 <-> n1 <-> n3`.

---

## 4. Pre-registration timing and recomputed statistics

### 4.1 Git timeline (Europe/Brussels CET, UTC+1, 2027-01-01)

| Milestone | Commit | Timestamp (CET) | Check |
|---|---|---|---|
| MC-18 Amendment 15 (Run 74a & 74b pre-reg) | `9853a7f` | 06:34:09 CET | 12 min before 74a; 31 min before 74b |
| Run 74a first / last trial start | — | 06:46:10 / 06:57:24 CET | After Amendment 15 |
| Star root-cause source citation | `53057ba` | 07:00:55 CET | After 74a active window |
| Run 74a validation report & CSV | `2f75146` | 07:05:04 CET | 11 s before 74b trial 1 |
| Run 74b trial 1 start (orders 1–7 pre-retry) | — | 07:05:15 CET | Gate passed before launch |
| Order 8 failed attempts & retry installed | — | 07:41:55–07:52 CET | Mid-run pause (~15 min gap) |
| Run 74b order 8 completed start | — | 07:52:21 CET | First row on retry-enabled harness |
| MC-18 Amendment 17 (deviation record) | `5d883e4` | 07:59:48 CET | Explicitly logged as post-hoc deviation |
| Run 74b trial 20 start / report & CSV commit | `bcb7ba2` | 08:56:26 / 09:06:13 CET | After completion |

### 4.2 Run 74a validation gate (`2f75146`)

- **Pass criteria verified from CSV:** Pairwise 3-trial medians of `|n1-n2| = 22`, `|n1-n3| = 22`, `|n2-n3| = 12` (all `< 25`; no node systematically led both others); relay `max/min` ratios `1.0387`, `1.1366`, `1.0852` (all `<= 1.15`).
- **Minor report-vs-CSV discrepancies (Trial 3):** Markdown table lists `started = 05:57:17Z` and `avg_tips = 1.98`, while CSV records `05:57:24.593Z` and `1.95`.
- **Open anomaly:** Trial 2 still showed monotonic node-1 drift (`med_signed_n1_n2 = -45`, `max_lag = 129`) and `147` active orphans on node 1 vs `67` and `82` on nodes 2 and 3. Cause remains unestablished.

### 4.3 Run 74b recomputed statistics (`bcb7ba2`, n = 10 + 10)

All 20 trials ran in the exact Amendment 15 order (20/20).

| Endpoint | Med 500 ms | Med 300 ms | HL diff (exact 95.67% CI) | Exact MW `U` | Rank-biserial | Exact MW `p` | Holm `p` (4 primary) | Report agrees |
|---|---:|---:|---|---:|---:|---:|---:|---|
| Route-full rejects (primary 1) | 0 | 0 | `0.00 [0.00, 0.00]` | 50.0 | `0.000` | `1` | `1` | yes |
| CPU ms/block (primary 2) | 9.485 | 4.320 | `5.11 [3.12, 5.65]` | 100.0 | `+1.000` | `1.08e-5` | `4.33e-5` | yes |
| Found-minus-realized BPS (primary 3) | 0 | 0 | `0.00 [0.00, 0.00]` | 50.0 | `0.000` | `1` | `1` | yes |
| Max tips (primary 4) | 4 | 4 | `0.00 [0.00, 1.00]` | 68.0 | `+0.360` | `0.139` | `0.418` | yes |
| Avg tips (auxiliary) | 2.000 | 1.970 | `0.02` | 63.5 | `+0.270` | `0.323` | — | — |
| Found / realized BPS (auxiliary) | 8.165 | 8.105 | `0.04` | 57.0 | `+0.140` | `0.617` | — | — |
| Avg lag, blocks (auxiliary) | 30.25 | 3.00 | `27.30` | 100.0 | `+1.000` | `1.08e-5` | — | — |
| Max lag, blocks (auxiliary) | 65.5 | 9.5 | `56.0` | 100.0 | `+1.000` | `1.08e-5` | — | — |
| Settle time, ms (auxiliary) | 12,069 | 653 | `11,254` | 100.0 | `+1.000` | `1.08e-5` | — | — |
| TN14 node CPU s (covariate) | 42.325 | 45.235 | `-1.60` | 42.0 | `-0.160` | `0.579` | — | yes |
| TN14 miner CPU s (covariate) | 2396.365 | 2396.085 | `-0.13` | 46.0 | `-0.080` | `0.779` | — | yes |
| Desk free RAM GB (covariate) | 10.795 | 10.705 | `+0.07` | 64.5 | `+0.290` | `0.288` | — | yes |

- **Decision rule:** **Not met** (1/4 primary endpoints at Holm `p < 0.05`; required `>= 3/4`). Onset: 0/10 vs 0/10; storms: 0/10 vs 0/10.

---

## 5. Symmetry, Amendment 17 retry, and DK-on checks

### 5.1 Was the topology symmetric in every trial?
- **Indirect CSV evidence fits symmetry:** Across the 10 Run 74b 500 ms trials, signed pairwise block-count medians are balanced around zero: `med_n1_n2` median `+8.5` (5 positive, 4 negative, 1 zero; median `|diff| = 15.0`), `med_n1_n3` median `0.0` (4+/4-/2 zero; median `|diff| = 13.0`), `med_n2_n3` median `-8.5` (3+/7-/0 zero; median `|diff| = 13.5`). At 300 ms, all pairwise medians are `0` (except two `+1`s).
- **Direct per-trial peer evidence is missing:** Neither `peer_topology` nor `peer_topo_retries` is present in `runs/2027-01-01-run74b-stage11-sym-confirm.csv`, despite Amendment 15 requiring peer-direction topology logging and Amendment 17 stating that completed rows record `peer_topology`. Moreover, the topology assertion runs only *before* miners start; without the uncommitted 2 s series and raw logs, mid-trial peer drops/reconnects during the 300 s active window cannot be ruled out.

### 5.2 Sensitivity to Amendment 17 `addPeer` retry and orders 7–12 TN14 CPU spike

The retry fired once each on orders 15 (500 ms t7), 17 (500 ms t9), and 18 (300 ms t9).

| Subset | n (500 + 300) | CPU med 500 vs 300 | Exact MW `p` (CPU) | Exact MW `p` (`max_tips`) | `route_full` / `gap` |
|---|---:|---:|---:|---:|---|
| Full Run 74b | 10 + 10 | 9.485 vs 4.320 | `1.08e-5` | `0.139` | all 0 |
| Exclude retry-fired (15, 17, 18) | 8 + 9 | 9.485 vs 4.320 | `8.23e-5` | `0.529` | all 0 |
| Pre-retry only (orders 1–7) | 2 + 5 | 8.570 vs 4.320 | `0.0476` | `0.286` | all 0 |
| Post-retry only (orders 8–20) | 8 + 5 | 9.485 vs 4.190 | `0.00155` | `0.0932` | all 0 |
| Exclude TN14 spike (orders 7–12) | 7 + 7 | 9.570 vs 4.320 | `5.83e-4` | `0.147` | all 0 |

Within 500 ms, retry-fired orders 15 and 17 (`cpu = 10.27, 7.28`; `avg_lag = 29.5, 31.0`; `settle_ms = 15634, 13451`) fall cleanly inside the other eight 500 ms trials (`cpu = 6.62–10.72`, `avg_lag = 24.8–43.3`, `settle_ms = 5896–25604`). Order correlations for `cpu_ms_per_blk` are modest and similar in both arms (`r = +0.376` at 500 ms, `r = +0.396` at 300 ms), and 500 ms carryover (`after_500` n=3 median `9.03` vs `after_300` n=7 median `9.57`, `p = 0.667`) is absent. **Conclusion:** Neither the retry nor the TN14 spike altered the Run 74b outcome.

### 5.3 Is the single debug-marker trial enough to prove DK was active in every 74b trial?
- **No, not as direct proof.** The post-run 60 s debug trial (`145/145/126` `Dagknight selected candidate` lines) confirms that the binary and `override-dk.json` *can* activate DK in this harness, not that each of the 20 earlier trials loaded that config.
- **Circumstantial evidence is strong at 500 ms, weak at 300 ms:** Every 500 ms Run 74b trial (`6.62–10.72 ms/blk`) used 1.6x–3.0x the CPU of Run 74a symmetric GD 500 ms (`3.53–4.04 ms/blk`), with zero overlap. At 300 ms, however, Run 74b CPU (`3.92–5.20 ms/blk`) sits near GD levels, so per-trial DK activation requires committed startup logs or a per-trial consensus-params RPC check.

---

## 6. Challenging the star-vs-DK conclusion and statistical power

### 6.1 What else differs between star Run 73 and symmetric Run 74b

| Dimension | Star Run 73 (`bc59c1e`) | Symmetric Run 74b (`bcb7ba2`) | Could it affect backlog? |
|---|---|---|---|
| Topology & max pairwise delay | 2-hop star (`n2<->n1<->n3`); max pair = **~1000 ms** + degree-2 relay hub on n1 | 1-hop 3-cycle; max pair = **~500 ms**, uniform degree 2 | **Yes — two factors changed together** (star hub AND effective 1000 ms vs 500 ms diameter). Run 75 is needed to separate them. |
| Peer wiring & flags | `--connect` on n2/n3; `--outpeers=0` on n1 | `--outpeers=1 --maxinpeers=6 --unsaferpc` + wRPC `addPeer` (with `h2` setup errors) | Possible if `addPeer` / `h2` affects connection state; unverified without logs. |
| Delay proxy script | Prior proxy; `p50 = 514.15 / 305.15 ms` | `delay_proxy_stats_win.mjs`; `p50 = 516.25 / 304.65 ms` | Unlikely; latency quantiles match within ~2 ms. |
| Mined load (`found_bps`) at 500 ms | Median `7.815` BPS | Median `8.165` BPS (MW `p = 0.00485`) | **Rules out under-loading in 74b:** 74b handled *higher* mined BPS at 500 ms with zero backlog. |
| Session, seed, background load | Seed `20270101`; ~04:08–06:10 CET; free RAM `10.30 GB`; TN14 miner `2409 s` | Seed `2027010174`; ~07:05–09:02 CET; free RAM `10.76 GB`; TN14 miner `2396 s`; TN14 node spike on orders 7–12 | Minor; excluding spike leaves results unchanged. |
| Unchanged | Uninstrumented `9e26640`, `desk4` (4 P-cores/node, 1 miner/node), 300 s active, 90 s settle | Same | Held constant. |

### 6.2 Statistical power: what a failed rule does and does not show

- **High power against a Run-73-scale effect:** With `n = 10` per arm and `0%` event rate at 300 ms, a true 500 ms onset/backlog rate of `90%` has `>99.8%` power even at Holm `alpha = 0.0125` (and `P(0/10) < 10^-10`); even a `70%` rate has `85.0%` power at Holm `0.0125` (`P(0/10) = 6e-6`). Run 74b decisively rules out a near-deterministic Run-73-scale storm rate on the symmetric 3-cycle at 500 ms in a 300 s window.
- **Low power against moderate/rare event rates:** Observing `0/10` at 500 ms still has an exact 95% two-sided Clopper-Pearson upper bound of **30.8%** (one-sided 95% upper bound **25.9%**). For true rates of `20%` or `30%`, `n = 10` has only **3.3%** and **15.0%** power at `alpha = 0.05` (**0.6%** and **4.7%** at Holm `0.0125`).
- **Real 500 ms DK cost remains visible:** Even without route-full or tip storms, 500 ms symmetric DK more than doubled CPU/block (`9.485` vs `4.320 ms/blk`), increased `avg_lag` 10x (`30.25` vs `3.00` blocks), and increased `settle_ms` 18x (`12.1 s` vs `0.65 s`). Longer active windows, higher BPS, fewer cores per node, or larger clusters remain untested.

---

## 7. What remains unverifiable from committed artifacts

- **Uncommitted 2-second series CSV for Run 74b:** Prevents verifying `avg_tips`, `max_tips`, `avg_lag`, `max_lag`, pairwise medians, and onset from raw samples, and prevents checking whether any trial showed late-window upward tip/lag drift toward 300 s (like Run 74a Trial 2).
- **Uncommitted sanitized raw log extracts & missing CSV fields (`peer_topology`, `peer_topo_retries`, per-node relay/orphan counts):** Prevents independent verification of per-trial `{total:2, out:1, in:1}`, absence of mid-trial `h2` peer disconnects, which orders triggered retries, and per-trial `override-dk.json` activation.
- **Root causes of two open harness/node anomalies:** (a) `h2 protocol error: error reading a body from connection` during setup in Run 74b, and (b) Run 74a Trial 2's monotonic node-1 drift and elevated node-1 orphans (`147` vs `67/82`).
