# Run 73 — confirmatory desk4 DK 500 vs 300 ms under Amendment 9 endpoints (Amendment 10)

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet on desk only. Not mainnet, not public TN14.

## Summary

- 20 of 20 trials completed in the pre-registered order, all with active_s 300 or 302, no panics or errors, uninstrumented binary.
- **Confirmatory rule met.** All four Amendment 9 primary endpoints are higher at 500 ms than at 300 ms, with no overlap between the two groups. Exact two-sided Mann-Whitney p = 1.08e-5 for each, Holm-adjusted p = 4.33e-5 for each. The rule required at least 3 of 4 at Holm p < 0.05 in that direction.
- Onset (mean tips across three nodes >= 10 sustained 10 s): 10 of 10 trials at 500 ms, 0 of 10 at 300 ms, log-rank chi-square 21.84, p = 3.0e-6.
- Secondary storm count (average tips over the active window > 10): 3 of 10 at 500 ms, 0 of 10 at 300 ms, Fisher exact p = 0.21. Storm counts remain secondary and are not decisive.

## Design

desk4 layout, DK only, 10 trials at 500 ms and 10 at 300 ms, interleaved in the fixed order of Amendment 10 (seed 20270101): 300, 500, 300, 300, 500, 500, 300, 300, 500, 500, 300, 300, 500, 300, 500, 500, 500, 300, 500, 300. 300 s active, 90 s settle. Launched 04:07:59 Brussels, finished about 06:10 Brussels, 1 Jan 2027. Fresh data; earlier runs are not pooled.

## Per-trial results

| Order | Delay (ms) | Trial | active_s | Realized BPS | Found BPS | Found - realized | Route-full rejects | CPU ms/block | Avg tips | Max tips | Storm | Onset (s) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| 1 | 300 | 1 | 302 | 8.32 | 8.32 | 0.00 | 0 | 4.16 | 1.89 | 4 | no | — |
| 2 | 500 | 1 | 302 | 7.73 | 8.06 | 0.33 | 79 | 41.66 | 3.47 | 36 | no | 271.8 |
| 3 | 300 | 2 | 302 | 7.57 | 7.57 | 0.00 | 0 | 3.98 | 1.91 | 4 | no | — |
| 4 | 300 | 3 | 300 | 7.83 | 7.83 | 0.00 | 0 | 3.43 | 1.94 | 4 | no | — |
| 5 | 500 | 2 | 302 | 6.61 | 7.61 | 1.00 | 110 | 55.11 | 4.55 | 55 | no | 265.8 |
| 6 | 500 | 3 | 302 | 6.85 | 8.09 | 1.24 | 253 | 151.08 | 9.73 | 80 | no | 107.0 |
| 7 | 300 | 4 | 302 | 8.47 | 8.47 | 0.00 | 0 | 4.33 | 1.95 | 4 | no | — |
| 8 | 300 | 5 | 302 | 7.97 | 7.97 | 0.00 | 0 | 3.44 | 1.89 | 4 | no | — |
| 9 | 500 | 4 | 302 | 5.96 | 7.81 | 1.85 | 428 | 130.02 | 13.63 | 82 | yes | 215.5 |
| 10 | 500 | 5 | 302 | 7.33 | 8.22 | 0.89 | 97 | 48.41 | 5.56 | 57 | no | 219.5 |
| 11 | 300 | 6 | 302 | 8.31 | 8.31 | 0.00 | 0 | 4.37 | 1.92 | 4 | no | — |
| 12 | 300 | 7 | 302 | 8.52 | 8.52 | 0.00 | 0 | 4.65 | 1.89 | 3 | no | — |
| 13 | 500 | 6 | 302 | 6.99 | 8.11 | 1.12 | 316 | 87.41 | 5.88 | 35 | no | 233.7 |
| 14 | 300 | 8 | 302 | 8.43 | 8.43 | 0.00 | 0 | 4.09 | 1.87 | 4 | no | — |
| 15 | 500 | 7 | 302 | 4.62 | 7.66 | 3.04 | 783 | 241.32 | 26.74 | 88 | yes | 169.3 |
| 16 | 500 | 8 | 300 | 6.84 | 7.73 | 0.89 | 248 | 104.33 | 7.43 | 54 | no | 227.7 |
| 17 | 500 | 9 | 302 | 6.31 | 7.76 | 1.45 | 418 | 155.71 | 14.49 | 86 | yes | 165.3 |
| 18 | 300 | 9 | 302 | 8.32 | 8.32 | 0.00 | 0 | 4.02 | 1.91 | 4 | no | — |
| 19 | 500 | 10 | 302 | 6.84 | 7.82 | 0.98 | 243 | 60.73 | 5.20 | 39 | no | 267.8 |
| 20 | 300 | 10 | 302 | 8.26 | 8.26 | 0.00 | 0 | 3.90 | 1.94 | 4 | no | — |

Started times are UTC in the raw rows; the first trial started 03:08:14 UTC = 04:08:14 Brussels.

## Primary analysis

| Endpoint | Median 500 ms | Median 300 ms | Hodges-Lehmann difference | Rank-biserial | Exact MW p | Holm p |
|---|---:|---:|---:|---:|---:|---:|
| Route-full rejects | 250.5 | 0 | 250.5 | 1.000 | 1.08e-5 | 4.33e-5 |
| CPU ms/block | 95.87 | 4.06 | 91.83 | 1.000 | 1.08e-5 | 4.33e-5 |
| Found-minus-realized BPS | 1.06 | 0.00 | 1.06 | 1.000 | 1.08e-5 | 4.33e-5 |
| Max tips | 56 | 4 | 52.5 | 1.000 | 1.08e-5 | 4.33e-5 |

Onset: 500 ms 10/10 (median onset about 224 s), 300 ms 0/10; log-rank chi-square 21.84, p = 2.97e-6.

## Secondary

- Storms: 500 ms 3/10 (orders 9, 15, 17), 300 ms 0/10, Fisher exact two-sided p = 0.21.
- Sensitivity, average tips > 15: 500 ms 1/10, 300 ms 0/10. Average tips > 20: 500 ms 1/10, 300 ms 0/10.
- The storm count is much lower than the onset count: at 500 ms every trial had a sustained period with mean tips >= 10, but only 3 had average tips above 10 over the whole window. This matches the earlier observation that storm counts swing while the continuous endpoints separate cleanly.

## Scope and caveats

- Applies to the desk4 layout, DK, uninstrumented build, 500 vs 300 ms, this session.
- The 500 ms block-count lag between node 1 and nodes 2 and 3 (stage11/gd-node1-lag-recheck.md) is present in this setup and is not explained yet. It is a property of the 500 ms setup and is part of what the endpoints measure; it does not change the confirmatory comparison between delays.
- Converged within settle: all 300 ms trials yes; 500 ms trials mixed.

## Files

- [runs/2027-01-01-run73-stage11-confirmatory.csv](2027-01-01-run73-stage11-confirmatory.csv)
- [runs/2027-01-01-run73-stage11-series.csv](2027-01-01-run73-stage11-series.csv)
