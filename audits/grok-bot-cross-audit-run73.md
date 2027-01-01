# Grok Bot cross-audit of Run 73 (confirmatory desk4 DK 500 vs 300 ms)

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of `STP-KAS/kaspa-dagknight-study` Run 73 (commit `bc59c1e`), pre-registered in MC-18 Amendments 9 and 10 (`6f65e5c`, `90fab58`), plus MC-18 Amendment 13 (`e872bfe`). Closed-lab private devnet on desk only. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Sanitized per Standing Rule 15.

## 1. Scope and method

**Targets audited:**
- Pre-registration: MC-18 Amendments 9 and 10 in [`audits/mc-18-stage11-preregistration.md`](mc-18-stage11-preregistration.md) (commits `6f65e5c` and `90fab58`), plus Amendment 13 (`e872bfe`) and [`stage11/gd-node1-lag-recheck.md`](../stage11/gd-node1-lag-recheck.md).
- Run 73 report and committed data (commit `bc59c1e`): [`runs/2027-01-01-run73-stage11-confirmatory.md`](../runs/2027-01-01-run73-stage11-confirmatory.md), [`runs/2027-01-01-run73-stage11-confirmatory.csv`](../runs/2027-01-01-run73-stage11-confirmatory.csv), and [`runs/2027-01-01-run73-stage11-series.csv`](../runs/2027-01-01-run73-stage11-series.csv).
- Follow-up on earlier audit items: commits `2983743`, `c952bf6`, `daa5d95`, and [`runs/2027-01-01-run29-stage11-timing.md`](../runs/2027-01-01-run29-stage11-timing.md) (`421ab32`).

**Recomputation:** Plain Python 3 (standard library) scripts verified git timestamps, trial ordering, all four primary endpoints (exact two-sided Mann-Whitney U via full enumeration of all 184,756 splits, exact Hodges-Lehmann median differences and 95.7% CIs, rank-biserial correlations, Holm-Bonferroni adjustment), secondary storm counts and Fisher exact tests, Kaplan-Meier survival curves and log-rank tests (asymptotic and exact permutation), onset threshold/duration sensitivity, order/carryover effects, and per-node block-count lag and tip asymmetry across all 2,998 2-second samples.

---

## 2. Top findings, ranked by severity

1. **The unexplained 500 ms node-1 relay lag (Amendment 13) is massive in Run 73 and confounds a pure delay interpretation.** At 300 ms, all three nodes stay tightly synced: median `mean(b1 - b2) = +3.7` blocks and `mean(b1 - b3) = +3.7` blocks (median `max_lag = 21`). At 500 ms, nodes 2 and 3 lag node 1 by a median of `+106.2` and `+105.2` blocks (median `max_lag = 426`) — and that lag is already `+103.0` and `+91.4` blocks *before* onset, with node 1 leading `tips >= 10` in 8 of 10 trials. Because this same node-1 lag occurs in GHOSTDAG at 500 ms (`stage11/gd-node1-lag-recheck.md`), Run 73 cleanly confirms a 500 vs 300 ms difference *in this desk4 setup*, but cannot yet separate pure DAG Knight `2Dλ` scaling from an asymmetric 500 ms harness/relay regime.
2. **Pre-registration timing is verified, but three explicit Amendment 9/10 reporting requirements were omitted without being flagged as deviations.** Both Amendment 9 (`02:33:33 CET`) and Amendment 10 (`03:21:51 CET`) were committed before Run 73 launched (`04:07:59 CET`; first trial `04:08:14 CET`), and all 20 trials ran in the exact pre-registered order. However, Amendment 10's "Any deviation is reported as a deviation" was not applied to three omissions: (a) public TN14 node/miner CPU and desk free RAM covariates (required per trial by Amendment 10) are absent from the CSV and report; (b) 95% Hodges-Lehmann confidence intervals (required by Amendment 9) are omitted; and (c) the Kaplan-Meier curve/summary (required by Amendment 9) is omitted.
3. **Every reported Run 73 statistic is numerically accurate, and the confirmatory rule is unambiguously met.** All four primary endpoints separate completely (10/10 vs 0/10; exact MW `U = 100.0`, `p = 1.08e-5`, Holm `p = 4.33e-5`, rank-biserial `+1.000`), with zero mismatches between the 2 s series and the summary CSV across all 20 trials. One statistical nuance: the four primary endpoints are strongly coupled (e.g., `cpu` divides by `realized` blocks, and `route_full` drives `gap`), and the asymptotic log-rank `p = 2.97e-6` slightly overstates the tail relative to the exact permutation log-rank `p = 1.08e-5`; neither changes the confirmatory verdict.
4. **The "onset 10/10" definition is robust to threshold and duration changes, but it is mostly single-node-driven and late-window-heavy.** Across the grid `mean3_tips >= {5, 8, 10}` and `k = {1, 3, 5, 10, 15}` consecutive samples (2 s to 30 s sustained), onset stays 10/10 at 500 ms vs 0/10 at 300 ms, so it does not trigger trivially (at 300 ms, `max_tips` never exceeded 4). However, in 6 of 10 500 ms trials only **one** node has `>= 10` tips at onset (e.g. `(4, 2, 28)`, `(30, 3, 2)`), and 7 of 10 onsets occur after `200 s` (3 after `265 s`), which explains why the 300 s window-average storm count is only 3/10 (Fisher `p = 0.21`).
5. **Minor covariate/order signals warrant attention: `found` BPS is lower at 500 ms (`p = 0.014`), and 500 ms trials show mild order/carryover trends that do not explain the main split.** Median `found` BPS is `7.81` at 500 ms vs `8.32` at 300 ms (HL `-0.35`, exact MW `p = 0.0140`). Within 500 ms, trials immediately following another 500 ms trial (n = 4) had earlier median onset (`192.4 s` vs `249.8 s`, exact permutation `p = 0.086`) and `route_full` correlated with trial order at `r = +0.489`. Even restricted to 500 ms trials preceded by 300 ms (n = 6), separation from 300 ms remains complete (6/6 vs 0/10).

---

## 3. Pre-registration timeline and adherence check

### 3.1 Git timeline (all times converted to Europe/Brussels CET, UTC+1)

| Milestone | Commit | Timestamp (CET) | Verified |
|---|---|---|---|
| MC-18 Amendment 9 (continuous endpoints & tests) | `6f65e5c` | 2027-01-01 02:33:33 CET | Before launch |
| MC-18 Amendment 10 (Run 73 design, order, n=10+10) | `90fab58` | 2027-01-01 03:21:51 CET | Before launch |
| Run 73 launched (report) / first trial start | — | 04:07:59 / 04:08:14 CET | 46 min after Amendment 10 |
| RESUME note logging launch | `44bdda1` | 2027-01-01 04:11:06 CET | Consistent |
| Run 73 checkpoints (7/20, 11/20) | `aa4d532`, `9000670` | 04:53:29, 05:18:28 CET | Consistent |
| MC-18 Amendment 13 (relay lag logging for Run 29b) | `e872bfe` | 2027-01-01 05:36:37 CET | During Run 73 (diagnostic only) |
| Run 73 report, CSV, and 2 s series committed | `bc59c1e` | 2027-01-01 06:16:20 CET | After completion (~06:10 CET) |

The 20-trial delay sequence in `runs/2027-01-01-run73-stage11-confirmatory.csv` matches Amendment 10's pre-registered order (`300, 500, 300, 300, 500, 500, 300, 300, 500, 500, 300, 300, 500, 300, 500, 500, 500, 300, 500, 300`) in 20 of 20 slots, and all 20 trials have `active_s` in `{300, 302}` with 0 panics or errors.

### 3.2 Deviations from Amendments 9 and 10

| Pre-registered requirement | Actual in `bc59c1e` | Flagged as deviation? |
|---|---|---|
| Per trial log public TN14 node & miner CPU and desk free RAM covariates (Amendment 10) | Absent from committed CSV and report (per-trial `started` timestamps and `converged` settle flags are also absent from the CSV) | No |
| Report Hodges-Lehmann median difference with a **95% interval** where computable (Amendment 9) | Point estimates reported; 95% CIs omitted | No |
| Compare onset groups with a **Kaplan-Meier style curve** and two-sided log-rank test (Amendment 9) | Log-rank `chi2`, `p`, and median onset reported; KM curve/table omitted | No |

---

## 4. Recomputed statistics and agreement with the report

### 4.1 Primary and auxiliary endpoints (500 ms vs 300 ms, n = 10 + 10)

| Endpoint | Med 500 ms | Med 300 ms | HL diff (exact 95.7% CI) | Exact MW `U` | Rank-biserial | Exact MW `p` | Holm `p` (4 primary) | Report agrees |
|---|---:|---:|---|---:|---:|---:|---:|---|
| Route-full rejects (primary 1) | 250.5 | 0.0 | `250.5 [110.0, 418.0]` | 100.0 | `+1.000` | `1.08e-5` | `4.33e-5` | yes (CI omitted) |
| CPU ms/block (primary 2) | 95.87 | 4.055 | `91.83 [50.95, 147.10]` | 100.0 | `+1.000` | `1.08e-5` | `4.33e-5` | yes (4.06 rounded; CI omitted) |
| Found-minus-realized BPS (primary 3) | 1.06 | 0.00 | `1.06 [0.89, 1.45]` | 100.0 | `+1.000` | `1.08e-5` | `4.33e-5` | yes (CI omitted) |
| Max tips (primary 4) | 56.0 | 4.0 | `52.5 [35.0, 78.0]` | 100.0 | `+1.000` | `1.08e-5` | `4.33e-5` | yes (CI omitted) |
| Avg tips (auxiliary) | 6.65 | 1.91 | `4.74 [3.28, 11.74]` | 100.0 | `+1.000` | `1.08e-5` | — | not in primary table |
| Found BPS (covariate check) | 7.815 | 8.315 | `-0.35 [-0.62, -0.10]` | 18.0 | `-0.640` | `0.0140` | — | not tested in report |
| Realized BPS (auxiliary) | 6.845 | 8.315 | `-1.48 [-2.00, -0.99]` | 1.0 | `-0.980` | `2.17e-5` | — | not in primary table |

- **Series-vs-CSV consistency:** Recomputing `avg_tips`, `max_tips`, and `onset_s` from `runs/2027-01-01-run73-stage11-series.csv` produced **0 mismatches** across all 20 trials.
- **Secondary storm counts:** `avg_tips > 10`: 3/10 at 500 ms vs 0/10 at 300 ms, two-sided Fisher `p = 0.2105` (matches `0.21`). Sensitivity: `> 15` is 1/10 vs 0/10 (`p = 1.0`), `> 20` is 1/10 vs 0/10 (`p = 1.0`), `> 8` is 4/10 vs 0/10 (`p = 0.0867`), `> 5` is 8/10 vs 0/10 (`p = 0.00071`).
- **Decision-rule outcome:** **Confirmed** (4 of 4 primary endpoints at Holm `p = 4.33e-5 < 0.05` in the pre-specified direction; rule required `>= 3 of 4`).

### 4.2 Kaplan-Meier onset summary and log-rank test

At 300 ms, survival remains `1.00` through censoring at `300–302 s` (0/10 events). At 500 ms, all 10 trials reach onset (median `223.6 s`, mean `214.3 s`, IQR `169.3–265.8 s`):

| Event time (s) | At risk (500 / 300) | Events (500 / 300) | KM survival (500 ms) |
|---:|---:|---:|---:|
| 107.0 | 10 / 10 | 1 / 0 | 0.90 |
| 165.3 | 9 / 10 | 1 / 0 | 0.80 |
| 169.3 | 8 / 10 | 1 / 0 | 0.70 |
| 215.5 | 7 / 10 | 1 / 0 | 0.60 |
| 219.5 | 6 / 10 | 1 / 0 | 0.50 |
| 227.7 | 5 / 10 | 1 / 0 | 0.40 |
| 233.7 | 4 / 10 | 1 / 0 | 0.30 |
| 265.8 | 3 / 10 | 1 / 0 | 0.20 |
| 267.8 | 2 / 10 | 1 / 0 | 0.10 |
| 271.8 | 1 / 10 | 1 / 0 | 0.00 |

- **Mantel-Haenszel log-rank:** `O1 = 10.0`, `E1 = 3.3123`, `V1 = 2.0482`, `chi2 = 21.8369`, asymptotic two-sided `p = 2.97e-6` (exact match to report's `21.84`, `2.97e-6`).
- **Exact permutation log-rank:** With `n = 10 + 10` and complete separation, the exact two-sided permutation `p` is `2 / C(20, 10) = 1.08e-5` (asymptotic chi-square slightly overstates significance at small `n`, without changing the conclusion).

---

## 5. Method challenges tested on the Run 73 data

1. **Node-1 topology and Amendment 13 relay lag (largest confound):**
   - At **300 ms**, nodes 1, 2 and 3 stay nearly level: median `mean(b1 - b2) = +3.7` blocks (`+2.8` to `+4.9`), `mean(b1 - b3) = +3.7` (`+2.7` to `+5.9`), `mean(b2 - b3) = -0.2`, median `max_lag = 21` blocks (`12–29`). Per-node median mean tips are `n1 = 2.02`, `n2 = 1.85`, `n3 = 1.87`.
   - At **500 ms**, node 1 pulls far ahead of nodes 2 and 3: median `mean(b1 - b2) = +106.2` blocks (`+19.2` to `+166.8`), `mean(b1 - b3) = +105.2` (`+40.1` to `+249.9`), `mean(b2 - b3) = +15.2`, median `max_lag = 426` blocks (`175–557`).
   - Crucially, **before onset** at 500 ms, median `mean(b1 - b2)` is already `+103.0` blocks and `mean(b1 - b3)` is `+91.4` blocks. Node 1 is the first node to hit `>= 10` tips in **8 of 10** trials (just as in 9 of 10 DK trials in Run 27), and has the highest median mean tips (`n1 = 9.44`, `n3 = 7.08`, `n2 = 4.03`).
   - Because `stage11/gd-node1-lag-recheck.md` and Amendment 13 show this same node-1 relay lag in GHOSTDAG at 500 ms (not at 300 ms), the 500 vs 300 ms contrast in Run 73 bundles together (i) higher `2Dλ` and (ii) whatever asymmetric relay/proxy/node-1 backlog turns on between 300 and 500 ms. Until Amendment 13's diagnostics identify and neutralize that lag, Run 73 confirms the delay effect *for this desk4 harness*, not pure symmetric WAN delay.
2. **Lower `found` BPS at 500 ms:** Miners found fewer blocks at 500 ms than at 300 ms (median `7.81` vs `8.32`, exact MW `p = 0.0140`). Whether this comes from `route_full` / submit-block stalls inside the miner loop or concurrent public TN14 CPU load cannot be separated because the TN14 CPU covariate was not committed.
3. **Trial order, drift, and carryover:**
   - Within 300 ms, there is zero backpressure throughout (`route_full = 0`, `gap = 0`, `max_tips = 3–4`), with a mild upward drift in `found` BPS (`r = +0.477`).
   - Within 500 ms, `order` correlates mildly with `route_full` (`r = +0.489`), `cpu` (`r = +0.340`), `gap` (`r = +0.347`), and `avg_tips` (`r = +0.345`), and negligibly with `onset_s` (`r = -0.088`).
   - **Carryover check:** The 4 500 ms trials immediately preceded by a 500 ms trial had earlier median onset (`192.4 s` vs `249.8 s`, exact permutation `p = 0.0857`) and higher median `cpu` (`127.7` vs `74.1`) and `max_tips` (`68.5` vs `47.0`) than the 6 preceded by 300 ms. This is not statistically significant at `p < 0.05`, and all 6 `after_300` 500 ms trials still separate completely from every 300 ms trial. Thus order/carryover cannot explain the 500 vs 300 ms result.
4. **Active and settle windows:** Seven of ten 500 ms onsets occur after `200 s` (and 3 after `265 s`), so a 300 s active window catches onset in 10/10 trials but leaves little post-onset time for the window-average `avg_tips` to exceed 10 (hence only 3/10 binary storms). The report notes that settle convergence at 500 ms was "mixed", but does not commit per-trial `converged` or `settle_ms` values in the CSV, so incomplete settle carryover cannot be checked directly.

---

## 6. Audit of the "onset 10/10" definition

**Threshold and duration sensitivity (500 ms count / 300 ms count):**

| Metric & threshold | `k = 1` (2 s) | `k = 3` (6 s) | `k = 5` (10 s, pre-reg) | `k = 10` (20 s) | `k = 15` (30 s) |
|---|---:|---:|---:|---:|---:|
| `mean3_tips >= 5` | 10 / 0 | 10 / 0 | 10 / 0 | 10 / 0 | 10 / 0 |
| `mean3_tips >= 8` | 10 / 0 | 10 / 0 | 10 / 0 | 10 / 0 | 10 / 0 |
| `mean3_tips >= 10` | 10 / 0 | 10 / 0 | **10 / 0** | 10 / 0 | 10 / 0 |
| `mean3_tips >= 12` | 10 / 0 | 10 / 0 | 9 / 0 | 9 / 0 | 9 / 0 |
| `mean3_tips >= 15` | 10 / 0 | 9 / 0 | 9 / 0 | 9 / 0 | 7 / 0 |
| `mean3_tips >= 20` | 9 / 0 | 7 / 0 | 7 / 0 | 7 / 0 | 5 / 0 |
| `max3_tips >= 20` | 10 / 0 | 10 / 0 | 10 / 0 | 10 / 0 | 10 / 0 |

- **Does not trigger trivially:** At 300 ms, `max_tips` stays at `3–4` in every trial, so 300 ms is `0/10` across the entire sensitivity table. At 500 ms, 10/10 holds even if the sustained duration is tripled to 30 s (`k = 15`).
- **Single-node trigger:** Because `mean3_tips >= 10` requires only `tips1 + tips2 + tips3 >= 30`, **6 of 10** 500 ms onsets occur when only **one** node has `>= 10` tips (orders 2, 10, 15, 16, 17, 19; e.g., `(4, 2, 28)` at `271.8 s`, `(30, 3, 2)` at `219.5 s`, `(26, 7, 1)` at `267.8 s`). In the other 4 trials, 2 nodes are `>= 10`; in 0 of 10 trials are all 3 nodes `>= 10` at onset. The definition therefore measures "first sustained large tip pile-up on at least one node" rather than cluster-wide tip elevation.
- **Effective censoring boundary:** Requiring 5 consecutive 2 s samples means an onset starting after `~292 s` cannot be observed within a 300 s window. With 3 of 10 onsets already between `265.8 s` and `271.8 s`, any arm with slightly slower onset would experience heavy right-censoring in a 300 s window.

---

## 7. Follow-up on earlier cross-audit items

| Item from `8d5f51d` / `9f43bd8` | Status as of `373673f` |
|---|---|
| H6 line numbers, Calls #2-#5 `<= 16` scope, shared `coloring_store` | **Addressed** in `2983743` (H6 Amendment 1) and `c952bf6` (MC-18 Amendment 5: H6 explicitly marked "fits, not established"). |
| `BadMerkleRoot` RPC-mismatch misattribution | **Retracted** cleanly in `2983743` (MC-18 Amendment 4). |
| Per-function timing (`resolve_virtual` vs `HeaderProcessor` vs lock wait) | **Partially followed up:** Run 29 (`421ab32`) ran wall-clock `DKTIMING` timers and found inclusive `HeaderProcessor::dagknight()` wall time `1.9x–3.3x` larger than `resolve_virtual()` in all 3 DK trials (with `510.8 s` logged `KColouringLockKey` wait in DK t1), corroborating our 2 s series finding from `9f43bd8`. Because timers overlapped and the stale-template flag could not fire, H6 remained "fits, not established", and Run 29b (exclusive timers + thread CPU, Amendment 11) has passed its agreement check (`373673f`) and is next. |
| Raw node logs and Run 73 covariates | Raw node logs remain uncommitted for Runs 27 and 73, and Run 73 omitted the pre-registered TN14 CPU / free RAM covariates from its committed CSV. |

---

## 8. Limitations of this audit

- Only committed markdown reports, CSVs, and git history were inspected; no live devnet trials were rerun.
- Public TN14 CPU, desk free RAM, per-trial `started` timestamps, per-trial `converged` / `settle_ms` values, and raw node/miner logs for Run 73 were not committed, so background-load confounding and incomplete-settle carryover could not be directly tested.
- The 500 ms node-1 relay lag mechanism is still under active investigation (Amendment 13 / Run 29b), so this audit can document its magnitude in Run 73 (`+106` blocks) but cannot yet determine whether its root cause is proxy delivery, receiving-node scheduling, or topology.
