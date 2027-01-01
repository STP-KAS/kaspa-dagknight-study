> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 22 — Run 20 Audit: Repeated 5-Minute Live Latency Trials (DK vs. GD)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab audit on the Linux host against `rusty-kaspa@9e266408`, `--devnet`. Run 20 was a single 90 s trial per delay and is treated as preliminary. This run repeats the live delayed mesh with 5-minute windows and 3 trials per engine. Not mainnet, not TN14. Evidence A.

## Setup

- Same 3-node full mesh and bidirectional FIFO delaying proxy as Run 20, with one change: the proxy records the delivery delay it actually applies (p50, p95, max, and peak in-flight chunks).
- One-way delay `D ± 15%` at `50, 100, 150, 200, 300 ms`. Three independent trials per engine, interleaved DK then GD.
- Three concurrent 1-thread CPU miners, one on each node. `300 s` active mining, then up to `30 s` quiet settle. Zero user transactions.
- CPU per block is the sum of user+system CPU of the three `kaspad` processes during the active window, divided by `3 ×` final block count.
- Raw CSV: [`2026-12-31-run22-live-latency-audit.csv`](2026-12-31-run22-live-latency-audit.csv). 30 trials, 0 panics, 0 errors.
- simpa matched-delay CSV: [`2026-12-31-run22-simpa-matched-delay.csv`](2026-12-31-run22-simpa-matched-delay.csv).

## Summary (median of 3 trials; range in parentheses)

| One-way delay | Trials DK + GD | DK CPU ms/block | GD CPU ms/block | Ratio of medians | Paired ratios (t1, t2, t3) | Median paired ratio |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| 50 | 3 + 3 | 8.74 (7.01–45.77) | 48.04 (19.78–54.99) | 0.18x | 0.35, 0.83, 0.18 | 0.35x |
| 100 | 3 + 3 | 8.56 (6.71–958.05) | 20.69 (3.49–55.92) | 0.41x | 2.45, 0.12, 46.30 | 2.45x |
| 150 | 3 + 3 | 32.06 (5.95–823.11) | 8.26 (3.76–34.04) | 3.88x | 3.88, 1.58, 24.18 | 3.88x |
| 200 | 3 + 3 | 52.03 (7.12–410.67) | 45.38 (4.22–81.90) | 1.15x | 9.05, 12.33, 0.09 | 9.05x |
| 300 | 3 + 3 | 40.31 (24.40–514.55) | 27.92 (15.83–132.89) | 1.44x | 2.55, 0.18, 18.43 | 2.55x |

The paired ratio compares the DK trial and the GD trial that ran next to each other. Because the two engines often landed in different regimes, paired ratios and ratios of medians disagree, and neither is a stable latency curve.

At 50 ms the ratio of medians is below 1 because two of the three GD trials were in a lag/IBD regime with elevated CPU, while two of the three DK trials were quiet. That is a regime difference, not evidence that DK is cheaper than GD.

## What the proxy actually imposed

Across all 30 trials the proxy median delivery delay stayed within about 4% of the configured one-way delay:

| Configured | p50 range | p95 range | max |
| ---: | ---: | ---: | ---: |
| 50 ms | 50.3–51.1 | 56.8–56.9 | 57.5 |
| 100 ms | 100.9–103.2 | 113.5–114.1 | 115 |
| 150 ms | 151.7–153.7 | 170.4–171.0 | 172.5 |
| 200 ms | 202.5–205.7 | 227.0–228.5 | 230 |
| 300 ms | 306.0–312.6 | 340.8–343.7 | 345 |

FIFO queuing under load did **not** inflate the imposed delay beyond the configured `±15%` jitter. That candidate does not explain Run 20.

## Regimes, not a smooth curve

- **Tip storm (DK only, 4 of 15 DK trials, 0 of 15 GD trials):** average tips above 10, CPU per block `410–958 ms`, realized block rate `1.7–3.0` blocks/s, and average parents near `1.0–1.1`. Seen at DK 100 ms trial 3 (`94.7` tips, `958 ms`), DK 150 ms trial 3 (`82.1` tips, `823 ms`), DK 200 ms trial 1 (`51.9` tips, `411 ms`), and DK 300 ms trial 3 (`39.6` tips, `515 ms`). Not seen at 50 ms.
- **Lag / IBD regime:** average block-count spread above 100, many IBD log lines, tips usually near 1–2. This happened on both engines, including at 50 ms.
- **Quiet regime:** low tips and low lag.

Run 20's 150 ms DK trial (`281.9 ms/block`, `29.8` average tips, `111.6%` CPU per node) sits in the tip-storm direction. It was one 90 s sample. In the three 5-minute trials at 150 ms, DK CPU per block was `32.06`, `5.95`, and `823.11`. The ratio of medians is `3.88x`, and the paired ratios are `3.88`, `1.58`, and `24.18`.

## simpa at matched delay (3 miners, `n = 300`, 3 trials)

| simpa delay | Nominal `2Dλ` at 10 BPS | DK median validation s | GD median validation s | Ratio of medians | DK median parents | GD median parents |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.15 s | 3.0 | 0.1696 | 0.0553 | 3.07x | 2.59 | 2.55 |
| 0.20 s | 4.0 | 0.1503 | 0.0554 | 2.71x | 2.91 | 3.05 |
| 0.50 s | 10.0 | 2.2841 | 0.0947 | 24.12x | 5.57 | 5.88 |

At `D = 0.15 s` (nominal `2Dλ = 3`), simpa's DK/GD validation ratio is **`3.07x`**, close to the live 150 ms ratio of medians (`3.88x`) and far from Run 20's single-trial `18.2x`. At `D = 0.50 s`, simpa is **`24.1x`**, with median parents about `5.6–5.9`. The live tip storms do **not** look like that simpa DAG: live storm trials have average parents near `1.0–1.1`, so blocks are mostly not merging peers, while tips pile up. A matched-delay simpa run therefore does **not** reproduce the storm shape.

## Explanation of the 150 ms versus simpa inconsistency

**Best supported reading:** Run 20's `18.2x` at 150 ms is a single-trial observation from a tip-storm episode, not the typical live ratio at that delay. The proxy imposed the configured delay. The repeated trials show that the same configured delay can produce a quiet DAG or a DK tip storm, and the CPU ratio follows that regime. The median repeated ratio at 150 ms (`3.88x`) is in the same range as simpa at `D = 0.15 s` (`3.07x`).

**Still preliminary:** why a tip storm starts on some DK trials and not others is not isolated. Three trials per point is enough to show the spread, not enough to estimate how often a storm occurs. CPU contention among three miners and three nodes on one host is not ruled out as an amplifier, but GD trials on the same host did not produce average tips above 10. The 500 ms point from Run 20 was not repeated.

## All trials

| Engine | Delay ms | Trial | BPS | CPU ms/block | CPU %/node | Avg tips | Max tips | Avg lag | Avg parents | Avg mergeset | IBD lines | Proxy p50 ms | Proxy p95 ms | Settled in 30 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| DK | 50 | 1 | 7.74 | 7.01 | 5.4 | 1.63 | 3 | 1.7 | 1.49 | 4.88 | 0 | 50.3 | 56.8 | yes |
| GD | 50 | 1 | 6.03 | 19.78 | 11.9 | 1.21 | 4 | 369.9 | 1 | 1 | 31 | 50.8 | 56.9 | no |
| DK | 50 | 2 | 6.73 | 45.77 | 30.8 | 1.22 | 3 | 459.3 | 1.01 | 1.01 | 47 | 51.1 | 56.9 | no |
| GD | 50 | 2 | 7.2 | 54.99 | 39.6 | 1.68 | 22 | 417.5 | 1.19 | 1.66 | 36 | 50.8 | 56.8 | no |
| DK | 50 | 3 | 6.27 | 8.74 | 5.5 | 1.34 | 12 | 311 | 1.13 | 1.42 | 46 | 50.9 | 56.9 | no |
| GD | 50 | 3 | 7.03 | 48.04 | 33.8 | 1.87 | 25 | 48.4 | 1.15 | 1.34 | 8 | 50.4 | 56.8 | yes |
| DK | 100 | 1 | 5.54 | 8.56 | 4.7 | 1.31 | 3 | 303.7 | 1.43 | 1.56 | 15 | 101.1 | 113.6 | no |
| GD | 100 | 1 | 7.52 | 3.49 | 2.6 | 1.72 | 3 | 5.7 | 1.1 | 2.53 | 6 | 100.9 | 113.5 | yes |
| DK | 100 | 2 | 5.56 | 6.71 | 3.7 | 1.39 | 7 | 410.7 | 1.14 | 1.92 | 17 | 100.9 | 113.5 | no |
| GD | 100 | 2 | 6.58 | 55.92 | 36.8 | 1.71 | 11 | 365.9 | 1.21 | 1.48 | 42 | 102.5 | 113.9 | no |
| DK | 100 | 3 | 1.71 | 958.05 | 163.6 | 94.73 | 136 | 13.9 | 1.07 | 1.64 | 0 | 101.8 | 113.6 | no |
| GD | 100 | 3 | 4.56 | 20.69 | 9.4 | 1.12 | 3 | 224.8 | 1 | 1 | 47 | 103.2 | 114.1 | no |
| DK | 150 | 1 | 7.19 | 32.06 | 23 | 2.78 | 26 | 7.7 | 1.62 | 4.46 | 0 | 152.1 | 170.4 | yes |
| GD | 150 | 1 | 6.23 | 8.26 | 5.2 | 1.29 | 3 | 390.5 | 1.25 | 1.55 | 45 | 153.3 | 170.9 | no |
| DK | 150 | 2 | 7.7 | 5.95 | 4.6 | 1.64 | 3 | 8.9 | 1.1 | 1.62 | 10 | 151.7 | 170.5 | yes |
| GD | 150 | 2 | 5.68 | 3.76 | 2.1 | 1.29 | 3 | 390.1 | 1.22 | 1.6 | 31 | 152.9 | 170.7 | no |
| DK | 150 | 3 | 1.99 | 823.11 | 163.8 | 82.14 | 123 | 22.2 | 1.08 | 1.66 | 5 | 153 | 170.4 | no |
| GD | 150 | 3 | 6.63 | 34.04 | 22.6 | 1.41 | 7 | 282 | 1.22 | 1.58 | 58 | 153.7 | 171 | no |
| DK | 200 | 1 | 2.73 | 410.67 | 112.1 | 51.88 | 102 | 53.9 | 1.01 | 1.01 | 0 | 203.8 | 227.4 | no |
| GD | 200 | 1 | 5.15 | 45.38 | 23.4 | 1.32 | 9 | 403.3 | 1 | 1 | 14 | 202.9 | 227 | no |
| DK | 200 | 2 | 5.8 | 52.03 | 30.2 | 1.42 | 12 | 291.6 | 1.01 | 1.01 | 47 | 205.7 | 228.5 | no |
| GD | 200 | 2 | 7.73 | 4.22 | 3.3 | 1.77 | 4 | 13.6 | 1.09 | 1.44 | 0 | 202.5 | 227 | yes |
| DK | 200 | 3 | 8 | 7.12 | 5.7 | 1.96 | 4 | 13.8 | 1.46 | 1.81 | 0 | 202.9 | 227.3 | yes |
| GD | 200 | 3 | 6.06 | 81.9 | 49.6 | 1.96 | 25 | 389.5 | 1 | 1 | 23 | 205 | 228.1 | no |
| DK | 300 | 1 | 6.13 | 40.31 | 24.7 | 1.77 | 23 | 187.3 | 1.07 | 2.05 | 47 | 309.8 | 342.5 | no |
| GD | 300 | 1 | 7.55 | 15.83 | 11.9 | 1.84 | 6 | 107.7 | 1.02 | 1.02 | 7 | 307.6 | 341.3 | yes |
| DK | 300 | 2 | 7.34 | 24.4 | 17.9 | 1.98 | 17 | 38.1 | 1.09 | 1.56 | 8 | 306 | 340.8 | yes |
| GD | 300 | 2 | 6.43 | 132.89 | 85.5 | 6.04 | 68 | 280.8 | 1.21 | 1.97 | 4 | 307.1 | 341.4 | no |
| DK | 300 | 3 | 3 | 514.55 | 154.3 | 39.57 | 91 | 155.3 | 1.07 | 4.59 | 26 | 306.3 | 341.2 | no |
| GD | 300 | 3 | 3.34 | 27.92 | 9.3 | 1.06 | 5 | 122 | 1 | 1 | 76 | 312.6 | 343.7 | no |

## Scope

Closed-lab 3-node single-host devnet, userspace FIFO delay, 3 one-thread miners, 0 user transactions, 3 trials per engine and delay, 5-minute windows. Not a WAN measurement.
