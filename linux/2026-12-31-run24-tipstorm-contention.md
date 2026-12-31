# Linux Run 24 — Tip-storm investigation, intermediate: CPU pinning at 150 ms

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab devnet on the Linux host, `rusty-kaspa@9e266408`. Not mainnet, not public TN14. Evidence A. **Intermediate and preliminary**: this page covers the trials finished by 11:59 CET. The target is 5 trials per engine and arm.

## Method

- Same 3-node mesh, 150 ms one-way FIFO delay with ±15% jitter, and three 1-thread miners as Run 22. 300 s active window.
- **Pinned arm:** each node and its own miner are pinned with `taskset` to two dedicated cores (cores 0-1, 2-3, 4-5). The delay proxy is pinned to core 6. Affinity was read back from `/proc` and matched.
- **Unpinned arm:** the same script with no pinning, so all processes share the 8 cores.
- Node and miner logs are kept, and tips, block counts and per-process CPU are sampled every 2 s.
- Storm definition carried over from Run 22: average tips above 10 over the window.
- Raw CSV: [`2026-12-31-run24-tipstorm-contention.csv`](2026-12-31-run24-tipstorm-contention.csv).

## Trials so far

| Arm | Engine | Trial | BPS | CPU ms/block | Avg tips | Max tips | Avg lag | IBD lines |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pinned | DK | 1 | 8.05 | 10.76 | 2.02 | 20 | 27 | 11 |
| pinned | DK | 2 | 7.69 | 4.25 | 1.84 | 7 | 8.7 | 0 |
| pinned | DK | 3 | 7.92 | 6.71 | 1.88 | 10 | 7.7 | 0 |
| pinned | DK | 4 | 7.53 | 5.65 | 1.81 | 11 | 4.3 | 0 |
| pinned | GD | 1 | 7.72 | 2.40 | 1.87 | 4 | 7.3 | 0 |
| pinned | GD | 2 | 7.37 | 2.64 | 1.80 | 4 | 5.1 | 0 |
| pinned | GD | 3 | 7.35 | 2.86 | 1.74 | 4 | 6.9 | 3 |
| pinned | GD | 4 | 7.73 | 2.68 | 1.79 | 5 | 8.1 | 0 |
| unpinned | DK | 1 | 7.14 | 92.16 | 3.99 | 41 | 101 | 14 |
| unpinned | DK | 2 | 5.52 | 43.63 | 1.45 | 15 | 242 | 30 |
| unpinned | DK | 3 | 5.95 | 19.19 | 1.38 | 12 | 408.8 | 52 |
| unpinned | DK | 4 | 5.40 | 92.13 | 1.98 | 22 | 348 | 14 |
| unpinned | GD | 1 | 7.64 | 3.87 | 1.72 | 4 | 14.1 | 19 |
| unpinned | GD | 2 | 7.83 | 4.14 | 1.73 | 3 | 16.2 | 15 |
| unpinned | GD | 3 | 7.91 | 4.17 | 1.80 | 4 | 2.6 | 0 |

0 panics and 0 errors in all 15 trials. No trial so far met the Run 22 storm definition (average tips above 10).

## Preliminary reading

- Pinned DK trials stayed quiet: average tips 1.81–2.02, average lag 4.3–27, CPU 4.25–10.76 ms/block (4 trials).
- Unpinned DK trials had much higher block-count lag (average lag 101–409) and higher CPU per block (19.19–92.16 ms/block) (4 trials). One of them, trial 1, had a tip episode: max tips 41, and 26% of 2 s samples had a node with at least 10 tips.
- GD stayed quiet in both arms (max tips 3–5).
- So far, removing cross-process CPU contention removes the DK lag and the DK tip episode seen when processes share cores. This does not yet show that the sustained Run 22 storms were caused by contention, because no sustained storm has occurred in either arm of Run 24.

## Still open

- Finish 5 trials per engine and arm.
- Storm onset: in unpinned DK trial 1, repeated orphan lines with missing roots and IBD preceded the tip rise, and node CPU reached about 10 s per 2 s sample during catch-up. This is one episode and is preliminary.
- Storm frequency at 150 ms.
- Contention-free repeats at 300 ms and 500 ms.
