> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 10 — Stage 3 Self-Audit: Multi-Trial Pure-Consensus A/B `simpa` Spreads (GHOSTDAG vs. DAGKnight)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab multi-trial `simpa` benchmark on Linux (`rusty-kaspa@9e266408` vs `simpa-gd` with `dagknight_activation = never()`). Not mainnet, not TN14.

## Why This Run Was Done (Stage 3 Self-Audit)

In Stage 3 (Run 06), our controlled A/B `simpa` comparison (`BPS = 10, n = 500, K = 124`) used `tpb = 10` and a single trial per delay point. Two methodological issues were caught during self-audit:
1. `simpa` draws a fresh random DAG per invocation, so single-trial ratios carry ~15–25% Monte Carlo variance.
2. A non-zero transaction count mixes user-transaction verification cost into both GHOSTDAG and DAGKnight. Run 06's header is `tpb = 10`, not 200 transactions per block.

Run 10 repeats the A/B comparison with **`-t 0` (coinbase-only, pure consensus)** across **5 trials each** at `D = 0.2 s` and `D = 0.5 s` and **3 trials each** at `D = 0.8 s`, reporting median and full min–max spread.

## Summary Table (Evidence A — `BPS = 10, n = 500, K = 124, -t 0`)

| Delay `D` (`2Dλ`) | Trials | GHOSTDAG (`simpa-gd`) Median [Min–Max] | DAGKnight (`simpa-dk`) Median [Min–Max] | Median Slowdown (GD / DK) | Extreme cross-ratio |
| --- | ---: | --- | --- | ---: | --- | ---: |
| `0.2 s` (`4`) | 5 | **`5,053.0 b/s`** [`4,440.2–5,787.6`] (`86.4–112.6 ms`) | **`1,643.8 b/s`** [`1,556.1–1,929.5`] (`259.1–321.3 ms`) | **3.07x** | `2.30x–3.72x` |
| `0.5 s` (`10`) | 5 | **`3,516.8 b/s`** [`3,319.7–3,748.6`] (`133.4–150.6 ms`) | **`200.5 b/s`** [`188.8–242.8`] (`2.060–2.648 s`) | **17.54x** | `13.67x–19.85x` |
| `0.8 s` (`16`) | 3 | **`1,786.2 b/s`** [`1,758.7–2,035.3`] (`245.7–284.3 ms`) | **`30.94 b/s`** [`20.62–33.45`] (`14.95–24.25 s`) | **57.7x** | `52.6x–98.7x` |

## Raw Trial Data (Evidence A, `2026-12-31 00:31–00:34 CET`)

- **`D = 0.2 s` (`simpa-gd`):** `4,474.7`, `4,440.2`, `5,053.0`, `5,147.3`, `5,787.6 b/s` (`blues == parents` on all 5).
- **`D = 0.2 s` (`simpa-dk`):** `1,643.8`, `1,591.1`, `1,869.9`, `1,556.1`, `1,929.5 b/s` (UMC calls `10,186–12,355`, voting blocks `59,761–80,987`).
- **`D = 0.5 s` (`simpa-gd`):** `3,516.8`, `3,748.6`, `3,319.7`, `3,352.5`, `3,668.5 b/s` (`blues == parents` on all 5).
- **`D = 0.5 s` (`simpa-dk`):** `190.2`, `200.5`, `224.8`, `188.8`, `242.8 b/s` (UMC calls `34,052–38,330`, voting blocks `401,378–463,037`).
- **`D = 0.8 s` (`simpa-gd`):** `1,786.2`, `2,035.3`, `1,758.7 b/s` (`blues == parents` on all 3).
- **`D = 0.8 s` (`simpa-dk`):** `33.45`, `30.94`, `20.62 b/s` (UMC calls `59,024–71,267`, voting blocks `985,166–1,373,222`).

## Key Takeaway (Evidence A)

The steep `2Dλ` slowdown curve holds across every trial and seed. Isolating pure consensus (`-t 0`) gives a higher low-delay ratio than Run 06's `tpb = 10` row (`3.07x` vs `1.63x` at `D = 0.2 s`; `17.54x` vs `11.34x` at `D = 0.5 s`). The extreme cross-ratio is the lowest printed GHOSTDAG rate over the highest printed DAGKnight rate, through the highest GHOSTDAG rate over the lowest DAGKnight rate. At `D = 0.2 s` that is `4,440.2 / 1,929.5 = 2.30` and `5,787.6 / 1,556.1 = 3.72`. It is not a paired-trial ratio. This page does not give the blue and parent counts behind a mergeset-depth delta.
