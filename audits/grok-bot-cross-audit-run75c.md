# Grok Bot cross-audit of Run 75c (symmetric GD 1000 ms) and READING-GUIDE.md

> **Dated correction, 2027-01-01 11:20 CET: finding 4 is withdrawn.** It was wrong. The Run 24 report also contains the sections "Pinned repeat at 300 ms" and "Pinned repeat at 500 ms" (added in `d0c27ca` and `5636581`, after the 150 ms commit `c86037e` this audit read), and the 40-trial Run 24 CSV records pinned DK storms in 2 of 5 trials at 300 ms and 5 of 5 at 500 ms (pinned GD 0 of 5 at both). Run 25's own CSV holds only split and unpinned trials and reuses those counts as the Stage 9 pinned comparison. The auditor read only the 150 ms part of the Run 24 report. READING-GUIDE.md Row 3 as corrected in `a78556c` is accurate. Finding 4 in section 2 and the Row 3/4 item in section 6 are kept below unchanged for provenance.

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of `STP-KAS/kaspa-dagknight-study` Run 75c (`d1b4cd7`, pre-registered in Amendment 18 `6faf875`), the Run 75 follow-up commits (`55614e8`, `tn-master` `488ccfb`, `kaspa-master-file` `fd822d7`), and [`READING-GUIDE.md`](../READING-GUIDE.md) (`e658299`). Closed-lab private devnet on desk only. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Every other repo was inspected read-only. Sanitized per Standing Rule 15.

## 1. Scope and method

**Targets audited:**
- Run 75 follow-up fixes: `55614e8` (dated follow-up wording, Run 75 proxy/covariate CSV and log extracts, Amendment 19 for Run 76 symmetric 667 ms), `STP-KAS/tn-master` `488ccfb`, and `STP-KAS/kaspa-master-file` `fd822d7` (both read-only).
- Run 75c pre-registration and report: Amendment 18 (`6faf875`), [`runs/2027-01-01-run75c-stage11-sym-gd-1000ms.md`](../runs/2027-01-01-run75c-stage11-sym-gd-1000ms.md), [`.csv`](../runs/2027-01-01-run75c-stage11-sym-gd-1000ms.csv), and [`runs/2027-01-01-run75c-stage11-series.csv`](../runs/2027-01-01-run75c-stage11-series.csv) (`d1b4cd7`), compared against Run 75 (`4ea85ae`).
- [`READING-GUIDE.md`](../READING-GUIDE.md) (`e658299`): all 14 internal links, all 17 commit SHAs, and every claim/count checked against the underlying run reports.

**Recomputation:** Plain Python 3 (standard library) verified all 745 Run 75c 2 s series rows against the summary CSV, recomputed exact two-sided Mann-Whitney U (full enumeration of all 252 splits), Holm-Bonferroni adjustment, Hodges-Lehmann differences and exact 96.83% CIs (order statistics 3 and 23), rank-biserial correlations, denominator-free absolute CPU per second (`cpu_ms_per_blk * realized_bps / 1000`), log-rank onset (asymptotic and exact permutation), and covariate balance between Runs 75 and 75c.

---

## 2. Top findings, ranked by severity

1. **The ~26x DK vs GD CPU surge at symmetric 1000 ms is real and survives removing the `realized_bps` denominator.** Multiplying `cpu_ms_per_blk * realized_bps / 1000` recovers denominator-free absolute CPU-seconds per wall-second: DK median **`0.682`** (range `0.491–1.288`) vs GD median **`0.027`** (range `0.026–0.030`) — a **`25.7x`** absolute CPU ratio (vs `29.5x` per block), with complete separation (`U = 25.0`, exact MW `p = 0.00794`, HL `0.656`, exact 96.83% CI `[0.465, 1.261]`). The collapsed BPS denominator only inflated the ratio modestly; the underlying CPU surge is denominator-independent.
2. **1000 ms degrades GHOSTDAG too, so the overall 1000 ms backlog is "DK-amplified" rather than wholly "DK-specific."** In Run 75c, GD showed rising block lag in all 5 trials (first-60 s mean `14.7–35.6` blocks climbing to last-60 s mean `71.4–137.6`, overall `avg_lag = 59.8–91.5`), lost `1.64–2.12` BPS (`gap` indistinguishable from DK's `2.60`, Holm `p = 0.548`), and converged in **0 of 5** trials. What is DK-specific at 1000 ms is the **tip-pile-up / route-full / CPU cascade** (`max_tips 69 vs 4`, `route_full 516 vs 0`, `onset 5/5 vs 0/5`, `25.7x` absolute CPU), which further more than doubles lag (`189.8 vs 74.0`) and lowers `found_bps` (`7.73 vs 8.12`, `p = 0.0317`) and `realized_bps` (`5.29 vs 6.35`, `p = 0.0317`).
3. **All reported Run 75c numbers are exact (0 series-vs-CSV mismatches), but the comparison is a non-randomized sequential `n = 5 vs 5` comparison and omitted three Amendment 18 outputs.** Amendment 18 (`09:46:12 CET`, 23 s before Trial 1 at `09:46:35 CET`) required reporting **ranges**, **exact Hodges-Lehmann CIs**, and a **secondary log-rank test** — all three were omitted from `d1b4cd7` without being flagged as deviations. With `n = 5 vs 5`, the smallest attainable exact two-sided `p` is `2/252 = 0.00794`, so Holm `p = 0.0317` requires complete 5-vs-5 separation (even one overlapping trial pushes Holm `p` to `0.0635 > 0.05`), and Run 75 (09:08–09:35 CET) vs Run 75c (09:46–10:13 CET) ran sequentially rather than interleaved (though covariates were balanced).
4. **`READING-GUIDE.md` (`e658299`) has a major factual mix-up in Rows 3 and 4 that attributes Stage 10 / Run 25's 300 ms and 500 ms storms to Stage 9 / Run 24.** Run 24 (`c86037e`) ran only at 150 ms and had **0 of 10** DK storms; the "2 of 5 at 300 ms and 5 of 5 at 500 ms" storms belong to Run 25 (`b6849bd`). All 14 links and 17 commit SHAs in `READING-GUIDE.md` are valid.
5. **Run 75 follow-up fixes (`55614e8`, `tn-master` `488ccfb`, `kaspa-master-file` `fd822d7`) addressed the earlier wording and artifact gaps cleanly, with one minor Rule 15 hygiene note.** The dated 09:55 follow-up notes narrowed the overreaching star-topology wording across all three repos, Amendment 19 pre-registered Run 76 (symmetric 667 ms), and Run 75's proxy/covariate CSV and log extracts were committed. Minor hygiene note: the column headers in `runs/2027-01-01-run75-stage11-proxy-covariates.csv` contain local proxy port numbers (omitted here per Rule 15).

---

## 3. Verification of Run 75 follow-up commits

- **`55614e8` (`kaspa-dagknight-study`), `488ccfb` (`tn-master`), `fd822d7` (`kaspa-master-file`):** Verified. All three append dated follow-up corrections clarifying that earlier backlog results were *obtained on* the star (not "hold only for" it), that Run 75 shows a hub is not necessary at 1000 ms without separating hub vs delay at 500 ms, and that Run 74b's "only CPU differed" applies to the four primary endpoints.
- **Run 75 artifacts & Amendment 19:** `runs/2027-01-01-run75-raw-log-extracts.md` and `runs/2027-01-01-run75-stage11-proxy-covariates.csv` are committed (note: CSV headers include local proxy port numbers, which should be renamed to link labels such as `n1_to_n2` to align with Rule 15), and Amendment 19 pre-registers Run 76 (symmetric 667 ms, matching the 500 ms star's mean pairwise delay).

---

## 4. Run 75c pre-registration, recomputed statistics, and denominator check

### 4.1 Pre-registration timing and adherence (CET, UTC+1, 2027-01-01)
- **Amendment 18 (`6faf875`):** `09:46:12 CET` — committed 23 s before Run 75c Trial 1 started (`08:46:35Z = 09:46:35 CET`). Run 75c committed at `10:22:39 CET` (`d1b4cd7`).
- **Unflagged Amendment 18 omissions in `d1b4cd7`:** (a) ranges omitted from the DK-vs-GD comparison table, (b) exact 96.83% Hodges-Lehmann CIs omitted despite being directly computable for `n = 5 vs 5`, and (c) the pre-registered secondary log-rank test on onset omitted.
- **Series-vs-CSV check:** **0 mismatches** across all 5 trials / 745 2 s samples.

### 4.2 Recomputed DK (Run 75, n = 5) vs GD (Run 75c, n = 5) statistics

| Endpoint | DK med [range] | GD med [range] | HL diff (exact 96.83% CI) | Exact MW `U` | Rank-biserial | Exact MW `p` | Holm `p` (4 primary) | Report agrees |
|---|---:|---:|---|---:|---:|---:|---:|---|
| Route-full rejects (P1) | 516 [179, 855] | 0 [0, 0] | `516.0 [179.0, 855.0]` | 25.0 | `+1.00` | `0.00794` | `0.03175` | yes (range/CI omitted) |
| CPU ms/block (P2) | 129.0 [78.1, 357.7] | 4.38 [4.10, 4.72] | `124.62 [73.73, 353.33]` | 25.0 | `+1.00` | `0.00794` | `0.03175` | yes (range/CI omitted) |
| Gap `found - realized` (P3) | 2.60 [1.61, 4.28] | 1.77 [1.64, 2.12] | `0.83 [-0.30, 2.51]` | 16.0 | `+0.28` | `0.5476` | `0.5476` | yes (range/CI omitted) |
| Max tips (P4) | 69 [57, 71] | 4 [4, 4] | `65.0 [53.0, 67.0]` | 25.0 | `+1.00` | `0.00794` | `0.03175` | yes (range/CI omitted) |
| **Abs CPU (s/wall-s)** (no BPS denom) | **0.682** [0.491, 1.288] | **0.027** [0.026, 0.030] | `0.656 [0.465, 1.261]` | 25.0 | `+1.00` | `0.00794` | — | not in report |
| Found BPS (auxiliary) | 7.73 [7.53, 7.90] | 8.12 [7.81, 8.18] | `-0.29` | 2.0 | `-0.84` | `0.03175` | — | — |
| Realized BPS (auxiliary) | 5.29 [3.45, 6.29] | 6.35 [5.90, 6.46] | `-1.06` | 2.0 | `-0.84` | `0.03175` | — | — |
| Avg tips (auxiliary) | 12.59 [9.26, 18.86] | 1.67 [1.64, 1.74] | `+10.92` | 25.0 | `+1.00` | `0.00794` | — | — |
| Avg lag, blocks (auxiliary) | 189.8 [141.7, 251.9] | 74.0 [59.8, 91.5] | `+115.8` | 25.0 | `+1.00` | `0.00794` | — | — |
| Max lag, blocks (auxiliary) | 585 [310, 789] | 147 [93, 160] | `+438.0` | 25.0 | `+1.00` | `0.00794` | — | — |

- **How Holm `0.0317` arises:** For `n = 5 vs 5`, `C(10, 5) = 252`, so the smallest attainable exact two-sided `p` is `2/252 = 0.0079365`. Three endpoints tie at `0.0079365`; Holm multiplies rank 1 by `4` (`0.03175`), and step-down monotonicity (`max(prev, (m - rank) * p)`) sets ranks 2 and 3 to `0.03175` as well.
- **Secondary log-rank on onset (5/5 DK vs 0/5 GD):** `O1 = 5.0`, `E1 = 1.7718`, `V1 = 1.0743`, `chi2 = 9.7007`, asymptotic two-sided `p = 0.00184`, exact permutation `p = 2/252 = 0.00794`.

---

## 5. Methodological challenges: design, covariates, and markers

1. **Sequential (historical) rather than randomized comparison:** Run 75 (DK, `09:08–09:35 CET`) and Run 75c (GD, `09:46–10:13 CET`) ran in two non-interleaved blocks ~11 min apart. Logged covariates were balanced: `tn14_node_cpu_s` (`42.31` vs `43.55`, `p = 0.690`), `tn14_miner_cpu_s` (`2394.89` vs `2395.34`, `p = 0.952`), `desk_free_ram_gb_start` (`10.34` vs `10.41`, `p = 0.214`), and `proxy_p50_ms` (`1036.5` vs `1038.5`, `p = 0.103`), reducing—but not eliminating—time-order confounding.
2. **Strength of `n = 5` wording:** Complete 5-vs-5 separation gives `p = 0.00794` (Holm `0.0317`), which is fragile (a single overlapping trial loses Holm significance at `0.0635`), and `0/5` GD events still carries an exact two-sided 95% Clopper-Pearson upper bound of **52.2%** (one-sided **45.1%**). The report's scope caveat ("scoped to this desk4 private-devnet setup and n = 5 per engine") is appropriate, though "DK-amplified backlog with a DK-specific tip-storm/route-full/CPU cascade" is more accurate than "DK-specific backlog" because GD also lagged (`59.8–91.5`), lost ~1.8 BPS, and never converged.
3. **DK-on / GD-off verification:** Both runs used `info` log level, so there is no direct log marker confirming DK was on in Run 75 or off in Run 75c. However, the `25.7x` denominator-free absolute CPU separation (`0.682` vs `0.027` CPU-s/wall-s, zero overlap) provides strong behavioral consistency with DK active in Run 75 and GD active in Run 75c.

---

## 6. Line-by-line audit of `READING-GUIDE.md` (`e658299`)

All **14** internal links resolve to existing files and all **17** commit SHAs exist in git. Three issues require correction:

| Location in `READING-GUIDE.md` | Exact quote | Issue | Suggested corrected wording |
|---|---|---|---|
| Table Row 3 (Stage 9, Linux Run 24, `c86037e`) | *"With dedicated cores, DK tip storms still occurred: 2 of 5 at 300 ms and 5 of 5 at 500 ms."* | **Factual error (wrong run).** Run 24 (`c86037e`) ran only at **150 ms** (pinned vs unpinned) and had **0 of 10** DK storms. The `2 of 5 at 300 ms` and `5 of 5 at 500 ms` counts are from **Stage 10 / Run 25** (`b6849bd`). | *"Pinned vs unpinned cores at 150 ms: 0 of 10 DK storms; the single Run 22 150 ms storm did not recur."* |
| Table Row 4 (Stage 10, Linux Run 25, `b6849bd`) | *"Split layout at 500 ms: DK storms 1 of 5. H2 refuted at 500 ms. BadMerkleRoot observed, cause not established."* | **Incomplete** because Run 25's core-cap arms (`2 of 5` at 300 ms, `5 of 5` at 500 ms) were misfiled into Row 3. | *"Pinned core-cap DK storms: 2 of 5 at 300 ms, 5 of 5 at 500 ms; split layout at 500 ms: 1 of 5 (H2 refuted). BadMerkleRoot observed, cause not established."* |
| Table Row 15 & Open questions (Run 75c, `d1b4cd7`) | *"Audit commit: not yet audited"* / *"Run 75c (`d1b4cd7`) is committed and not yet independently audited."* | Will be out of date once this audit lands; also omits that Run 75 vs 75c is a sequential (non-interleaved) `n = 5 vs 5` comparison and that GD had 60–91 blocks of lag and ~1.8 BPS gap. | Link `audits/grok-bot-cross-audit-run75c.md` and note sequential `n = 5 vs 5` comparison. |

Minor omission: ops2's Linux Runs 26 and 28 (listed in `stage11/asymmetric-star-root-cause.md` as touched by the `--connect` star) are not in the table.

---

## 7. What could not be verified

- **Per-node CPU breakdown:** Committed CSVs provide only aggregate `cpu_ms_per_blk`, not per-node CPU seconds, so we verified cluster-level denominator-free absolute CPU (`25.7x`) but not individual node CPU shares.
- **Direct per-trial DK-on / GD-off log markers:** Both Run 75 and Run 75c ran at `info` log level, and Run 75c raw log extracts were not committed.
