> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Post hoc re-analysis of Runs 27, 27b, 30 and 71 under MC-18 Amendment 9

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet. Not mainnet, not public TN14. Nothing posted upstream.

**Status: post hoc.** Amendment 9 ([mc-18-stage11-preregistration.md](../audits/mc-18-stage11-preregistration.md), commit 6f65e5c) was written after all four runs were complete. These results describe existing data under the new endpoints. They are not confirmatory.
**Data:** [per-trial table](2027-01-01-stage11-amendment9-posthoc-trials.csv). Series: Run 27 and Run 27b series CSVs in this folder; Run 30 and Run 71 series exported from desk.

## Method

- Primary endpoints per trial: route-full rejects, node CPU ms/block, found-minus-realized BPS, max tips. Secondary: storm count (average tips > 10).
- Mann-Whitney U, exact two-sided p by enumeration over rank assignments (midranks for ties), Holm across the four primary endpoints within each comparison. Hodges-Lehmann median difference and rank-biserial correlation reported.
- Time to onset: first sample where the mean tip count across the three nodes is at least 10 and stays at least 10 through the first sample at least 10 s later. Amendment 9 wrote this as "5 consecutive samples (about 10 s)". The desk series are sampled every 2 s, but the Run 71 two-host series every 5 s, so 5 samples would mean about 10 s on desk and about 25 s on two-host. The 10 s duration is used for both. Trials without onset are censored at the last sample. Log-rank test, two-sided, chi-square approximation.
- Run 27 found/submitted/route-full come from the miner covariate CSV. Run 27 realized BPS is the harness value.

## Group medians

| Run | Layout | Delay | Engine | n | Storms (secondary) | Onsets | Route-full | CPU ms/block | Found-minus-realized BPS | Max tips |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| 27 | desk4 | 500 | DK | 10 | 7 | 9 | 444.5 | 169.61 | 2.06 | 85.5 |
| 27 | desk4 | 500 | GD | 10 | 0 | 0 | 0 | 3.82 | 0.06 | 4 |
| 27b | desk4 | 300 | DK | 10 | 0 | 0 | 0 | 4.06 | 0 | 4 |
| 27b | desk4 | 300 | GD | 10 | 0 | 0 | 0 | 3.20 | 0 | 4 |
| 30 | desk4 | 500 | DK | 5 | 2 | 5 | 322 | 141.53 | 1.07 | 54 |
| 30 | desk4 | 300 | DK | 5 | 0 | 0 | 0 | 4.27 | 0 | 4 |
| 71 | two-host | 500 | DK | 10 | 2 | 5 | 281.5 | 50.27 | 0.95 | 36.5 |
| 71 | two-host | 500 | GD | 10 | 0 | 0 | 0 | 4.68 | 0 | 3 |

## Comparisons

**Delay contrast, desk4 DK, 500 ms (Run 27 + Run 30, n=15) vs 300 ms (Run 27b + Run 30, n=15), pooled across sessions:**

| Endpoint | Median 500 | Median 300 | HL difference | Rank-biserial | Exact p | Holm p |
|---|---:|---:|---:|---:|---:|---:|
| Route-full rejects | 339 | 0 | 339 | 1.00 | < 0.0001 | < 0.0001 |
| CPU ms/block | 143.56 | 4.10 | 139.35 | 1.00 | < 0.0001 | < 0.0001 |
| Found-minus-realized BPS | 1.25 | 0 | 1.25 | 1.00 | < 0.0001 | < 0.0001 |
| Max tips | 81 | 4 | 77 | 1.00 | < 0.0001 | < 0.0001 |

Onset: 14/15 at 500 ms (median 176 s) vs 0/15 at 300 ms; log-rank p < 0.0001.

**Delay contrast, Run 30 only (interleaved), 500 ms n=5 vs 300 ms n=5:** all four primary endpoints have rank-biserial 1.00, exact p = 0.0079, Holm p = 0.0317. That is the smallest two-sided p possible with 5 vs 5 and no overlap. Onset 5/5 vs 0/5, log-rank p = 0.0018. Secondary storm count 2/5 vs 0/5.

**Engine contrast, desk4 500 ms, Run 27, DK vs GD:** all four endpoints rank-biserial 1.00, Holm p < 0.0001. Onset 9/10 vs 0/10, log-rank p < 0.0001.

**Engine contrast, desk4 300 ms, Run 27b, DK vs GD:** route-full, found-minus-realized and max tips do not differ (p = 1.0). CPU ms/block is higher for DK (median 4.06 vs 3.20, rank-biserial 0.90, Holm p = 0.0008), a small absolute difference. No onsets.

**Engine contrast, two-host 500 ms, Run 71, DK vs GD:**

| Endpoint | Median DK | Median GD | HL difference | Rank-biserial | Exact p | Holm p |
|---|---:|---:|---:|---:|---:|---:|
| Route-full rejects | 281.5 | 0 | 281.5 | 0.90 | 0.0001 | 0.0002 |
| CPU ms/block | 50.27 | 4.68 | 45.38 | 1.00 | < 0.0001 | < 0.0001 |
| Found-minus-realized BPS | 0.95 | 0 | 0.58 | 0.51 | 0.0493 | 0.0493 |
| Max tips | 36.5 | 3 | 33 | 1.00 | < 0.0001 | < 0.0001 |

Onset 5/10 vs 0/10, log-rank p = 0.0115. Secondary storm count 2/10 vs 0/10.

**Session contrast, DK 500 ms, desk4 (Run 27 + Run 30, n=15) vs two-host (Run 71, n=10):** route-full Holm p = 0.16 and found-minus-realized Holm p = 0.12 do not differ clearly. CPU ms/block (143.56 vs 50.27, Holm p = 0.0009) and max tips (81 vs 36.5, Holm p = 0.0007) are lower on two hosts. Onset 14/15 vs 5/10, log-rank p = 0.024.

## Reading

- On desk4, the continuous endpoints separate 500 ms DK from 300 ms DK completely, including within the interleaved Run 30. The binary storm count is less stable across sessions (7/10, 2/5), while route-full, CPU ms/block, found-minus-realized and max tips are elevated in every desk4 500 ms DK trial.
- Onset is more sensitive than the storm count: 9/10 in Run 27 DK and 5/5 in Run 30 500 ms DK, including trials whose 300 s average stayed below 10 tips. It marks a sustained excursion above 10 tips, not a high average.
- On two hosts (Run 71), DK differs from GD on route-full, CPU ms/block and max tips, but the effect is smaller than on desk4, and found-minus-realized is borderline after Holm (0.049). Run 71 realized BPS has the known node-1 measurement caveat; found-minus-submitted medians are DK 0.97 and GD 0.
- Because this is post hoc, the separation supports using these endpoints in future pre-registered runs. It does not by itself establish the mechanism. H6 remains fits, not established.
