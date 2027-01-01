> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 24 — Tip-storm investigation: CPU pinning versus shared cores at 150 ms

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab devnet on the Linux host, `rusty-kaspa@9e266408`. Not mainnet, not public TN14. Evidence A. Preliminary: 5 trials per engine and arm.

## Method

- Same 3-node mesh, 150 ms one-way FIFO delay with ±15% jitter, and three 1-thread miners as Run 22. 300 s active window.
- **Pinned arm:** each node and its own miner are pinned with `taskset` to two dedicated cores (0-1, 2-3, 4-5). The delay proxy is pinned to core 6. Affinity was read back from `/proc` and matched.
- **Unpinned arm:** the same script with no pinning, so all processes share the 8 cores. This matches the Run 22 host arrangement.
- Node and miner logs are kept, and tips, block counts and per-process CPU are sampled every 2 s.
- Storm definition carried over from Run 22: average tips above 10 over the window.
- Raw CSV: [`2026-12-31-run24-tipstorm-contention.csv`](2026-12-31-run24-tipstorm-contention.csv).

## Results (5 trials per engine and arm, 20 trials, 0 panics, 0 errors)

| Arm | Engine | Trials | Median CPU ms/block | CPU ms/block per trial | Median avg tips | Avg tips per trial | Median avg lag | Trials with avg lag > 100 | Storms (avg tips > 10) |
| --- | --- | ---: | ---: | --- | ---: | --- | ---: | ---: | ---: |
| pinned | DK | 5 | 6.71 | 10.76, 4.25, 6.71, 5.65, 6.81 | 1.88 | 2.02, 1.84, 1.88, 1.81, 1.88 | 8.1 | 0 | 0 |
| pinned | GD | 5 | 2.68 | 2.40, 2.64, 2.86, 2.68, 3.00 | 1.79 | 1.87, 1.80, 1.74, 1.79, 1.73 | 7.3 | 0 | 0 |
| unpinned | DK | 5 | 92.13 | 92.16, 43.63, 19.19, 92.13, 180.91 | 1.98 | 3.99, 1.45, 1.38, 1.98, 8.19 | 348 | 5 | 0 |
| unpinned | GD | 5 | 4.17 | 3.87, 4.14, 4.17, 50.65, 59.75 | 1.72 | 1.72, 1.73, 1.80, 1.49, 1.69 | 16.2 | 2 | 0 |

Ratio of median CPU ms/block, pinned DK / pinned GD: `6.71 / 2.68 = 2.50x` (5 + 5 trials).
Ratio of median CPU ms/block, unpinned DK / unpinned GD: `92.13 / 4.17 = 22.1x` (5 + 5 trials). This ratio is dominated by the lag regime, not by a steady consensus cost.

## Storm onset

- No Run 24 trial reached average tips above 10, so the sustained Run 22 tip storm did not recur in these 20 trials. Storm frequency at 150 ms therefore cannot be estimated from Run 24 alone. Combining Run 22 (1 of 3 DK trials at 150 ms) with Run 24 (0 of 10 DK trials at 150 ms, pinned and unpinned) gives 1 of 13 DK trials, which is too few to estimate a rate.
- The closest episode was unpinned DK trial 5 (average tips 8.19, max tips 58, CPU 180.91 ms/block). Its 2 s series shows the order of events:
  1. From about 30 s, one node fell behind. Block-count lag grew steadily from about 87 to about 360 by 139 s, while tips stayed at 1–2.
  2. At about 142 s, the lagging node's CPU jumped to several seconds per 2 s sample (catch-up), and its tips began to rise (7, then 10, 18, 22).
  3. Tips then spread to a second node and peaked at 58 on one node between about 175 s and 280 s, while lag stayed above 400.
- Unpinned DK trial 1 shows the same order: lag rose first (from about 34 s), and the tip rise followed during catch-up CPU bursts of up to about 10.8 s per 2 s sample.
- So in these episodes the tip rise follows a period of block-count lag and coincides with catch-up processing. It does not start from a quiet, in-sync DAG.
- Run 22's sustained storm trials had low average lag (for example DK 150 ms trial 3: average lag 22.2, average tips 82.1). The Run 24 episodes are lag episodes with a tip rise, and they are not shown to be the same regime as the Run 22 storms. Run 22 logs were deleted, so their onset cannot be checked directly.

## Log observation: invalid merkle root during IBD

- Several unpinned trials logged `invalid merkle root` rejects and IBD disconnects: unpinned DK trials 2–5 had 14, 24, 23 and 26 such lines; unpinned GD trials 1, 2, 4 and 5 had 3, 6, 12 and 21. Pinned trials had 0, except pinned DK trial 1 with 3.
- These lines appear during IBD on trials that also had high block-count lag. Whether they are a consequence of the lag, a proxy interaction, or something else is not established. They are recorded here as an observation, not a diagnosis.

## Preliminary reading

- Giving each node dedicated cores removed the DK lag regime at 150 ms: 0 of 5 pinned DK trials had average lag above 100, versus 5 of 5 unpinned DK trials.
- Pinned DK CPU per block (median 6.71 ms) is far below unpinned DK (median 92.13 ms) and in the same range as the quiet Run 22 DK trials.
- Shared-core contention on this host is therefore a strong contributor to the DK lag and the DK CPU inflation seen at 150 ms when processes share cores. GD was less affected but not immune: 2 of 5 unpinned GD trials were laggy.
- Because the sustained tip storm did not recur, this does not prove that contention caused the Run 22 storms.


## Pinned repeat at 300 ms (5 trials per engine, preliminary)

| Engine | Trial | BPS | CPU ms/block | Avg tips | Max tips | Avg lag | Storm |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| DK | 1 | 7.88 | 15.52 | 2.04 | 12 | 41.8 | no |
| DK | 2 | 2.38 | 435.06 | 65.75 | 120 | 37.7 | yes |
| DK | 3 | 7.23 | 40.56 | 5.78 | 62 | 87.2 | no |
| GD | 1 | 7.69 | 2.79 | 1.79 | 4 | 20.2 | no |
| GD | 2 | 7.69 | 3.27 | 1.84 | 4 | 36.6 | no |
| GD | 3 | 7.41 | 2.86 | 1.85 | 4 | 22.3 | no |
| DK | 4 | 2.67 | 357.19 | 68.19 | 125 | 39.3 | yes |
| DK | 5 | 7.69 | 11.09 | 1.94 | 13 | 21.9 | no |
| GD | 4 | 7.22 | 3.10 | 1.78 | 4 | 11.6 | no |
| GD | 5 | 7.74 | 2.69 | 1.81 | 5 | 24.5 | no |

- DK trial 2 at 300 ms is a sustained tip storm (average tips 65.75, CPU 435 ms/block, 2.38 blocks/s) and it happened with dedicated cores. Shared-core contention is therefore not necessary for a DK tip storm.
- Affinity for that trial was read back as nodes and miners on cores 0-1, 2-3 and 4-5, and the proxy on core 6.
- Onset in that trial: before the tip rise, node 1 logged repeated orphan lines with missing roots and parents 1.00 for about 20 s. At 12:38:43 it unorphaned 129 blocks. The 2 s series shows block-count lag rising to about 125–180 between about 44 s and 66 s, and node 1 tips rising from 7 at about 50 s to 11–12 by about 60 s. Tips then climbed on all three nodes, past 100 per node, while block-count lag fell back to about 20–40. No IBD line and no merkle-root reject was logged in that trial.
- DK trial 3 had a tip episode (max tips 62, average tips 5.78) that did not last the whole window.
- GD stayed quiet in all 5 pinned 300 ms trials (max tips 4–5).
- 2 of 5 pinned DK trials at 300 ms were sustained storms (trials 2 and 4). 0 of 5 pinned GD trials were. This is preliminary.


## Pinned repeat at 500 ms (5 trials per engine, preliminary)

| Engine | Trial | BPS | CPU ms/block | Avg tips | Max tips | Avg lag | Storm |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| DK | 1 | 5.22 | 126.36 | 19.45 | 105 | 287.8 | yes |
| DK | 2 | 3.00 | 281.54 | 37.77 | 104 | 103 | yes |
| DK | 3 | 4.03 | 191.50 | 24.12 | 83 | 89.1 | yes |
| GD | 1 | 7.50 | 6.88 | 1.66 | 3 | 262 | no |
| GD | 2 | 7.56 | 7.50 | 1.76 | 8 | 236.2 | no |
| GD | 3 | 7.50 | 6.52 | 1.65 | 4 | 294.9 | no |
| DK | 4 | 3.62 | 216.17 | 30.40 | 103 | 149.4 | yes |
| DK | 5 | 3.36 | 248.84 | 33.14 | 105 | 149.4 | yes |
| GD | 4 | 7.19 | 6.96 | 1.70 | 6 | 262.8 | no |
| GD | 5 | 7.44 | 6.94 | 1.68 | 4 | 294.4 | no |

- All 5 pinned DK trials at 500 ms met the storm definition (average tips 19.45–37.77). None of the 5 pinned GD trials did (max tips 3–8).
- The pinned GD trials at 500 ms still had high average block-count lag (236–295), with tips near 2. Block-count lag alone is therefore not the same thing as a tip storm.
- Proxy median delivery delay was 516.6–520.0 ms, close to the 500 ms setting.
- Run 20's single 500 ms trial reported DK 4.17x GD. These pinned repeats are a different regime: DK average tips 19–38. They do not confirm Run 20's 4.17x as a stable ratio.

## Storm onset across the pinned storms

| Trial | First sample with lag > 100 | First sample with a node at 10 or more tips |
| --- | ---: | ---: |
| pinned DK 300 ms trial 2 | 44.6 s | 60.6 s |
| pinned DK 500 ms trial 1 | 56.6 s | 92.7 s |
| pinned DK 500 ms trial 2 | 60.6 s | 94.7 s |
| pinned DK 500 ms trial 3 | 78.6 s | 82.6 s |

- In all four pinned storms, block-count lag above 100 appeared before, or within a few seconds of, the first tip count of 10 or more. The tip rise did not start from a quiet, in-sync DAG.
- In the 300 ms storm, node 1 had logged repeated orphan lines with missing roots and parents 1.00 before it unorphaned 129 blocks, shortly before tips rose.
- After onset, the storms differ: the 300 ms storm kept block-count lag low (about 20–40) while tips grew past 100, while 500 ms DK trial 1 kept lag high (about 300–650) during the storm.

## Self-challenge of the Run 24 method

- **Is "laggy" defined independently of the outcome?** Only partly. "Laggy" means average block-count spread between nodes above 100. That threshold was chosen after looking at the trials, not before. It is also not the storm definition, which is average tips above 10. The two come apart: pinned GD at 500 ms had average lag 236–295 with tips near 2, and the pinned DK storm at 300 ms had average lag 37.7 with average tips 65.75. The raw average lag is in the CSV, so a reader can use another threshold.
- **Could pinning change DK and GD unequally?** Yes, possibly. Each node shares two cores with its own miner, and each `kaspad` had about 21 threads. If DK needs more parallel CPU than GD, the two-core cap could slow DK more than GD. At 150 ms the pinned DK trials were quieter than the unpinned DK trials, so the cap did not by itself produce the 150 ms lag. At 300 and 500 ms there is no unpinned control, so the pinned storms there cannot be separated from the two-core cap.
- **Is the pinned GD baseline comparable?** At 150 ms, pinned GD (median 2.68 ms/block, 5 trials) and unpinned GD (median 4.17 ms/block, 5 trials) were both quiet on tips, so the GD baseline is similar across arms at 150 ms. At 500 ms, pinned GD had high block-count lag but low tips, so its CPU per block (median 6.94 ms) is a lag-regime baseline, not a quiet one.
- **Storm frequency.** At 150 ms, 0 of 10 Run 24 DK trials stormed. At pinned 300 ms, 2 of 5 DK trials stormed. At pinned 500 ms, 5 of 5 DK trials stormed. Five trials per cell is still small.

## Still open

- Cause of the sustained tip storm. It did not recur at 150 ms in Run 24, but it did recur in pinned DK trials at 300 ms (2 of 5) and 500 ms (5 of 5).

- Whether the pinned storms at 300 and 500 ms are caused by the delay itself, by the two-core cap per node plus miner, or by both. No unpinned control was run at 300 or 500 ms in Run 24.
- Cause of the `invalid merkle root` IBD failures in unpinned trials.


## Correction note (2027-01-01, 09:15 Brussels)

[Superseded 2027-01-01 — see correction below] The delay-dependent DAG Knight backlog or storm results in this report hold only for the star topology used by the earlier 3-node harness. In that harness, nodes 2 and 3 were started with `--connect`, which sets `inbound_limit = 0` (`kaspad/src/daemon.rs:566-568`), so node 2 could not accept node 3. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the configured link delay. On the symmetric 3-cycle, Run 74b found no backlog at 500 ms: route-full rejects 0 in all 20 trials, onset 0/10 at 500 ms and 0/10 at 300 ms, and only CPU ms/block differed (median 9.485 vs 4.32). See [stage11/asymmetric-star-root-cause.md](../stage11/asymmetric-star-root-cause.md) (`53057ba`) and [runs/2027-01-01-run74b-stage11-sym-confirm.md](../runs/2027-01-01-run74b-stage11-sym-confirm.md) (`bcb7ba2`).

"Rule not met" means no storms were observed (0/10, exact 95% upper bound 30.8%), not no effect. Symmetric 500 ms DK still showed 2.2x the CPU, about 10x the steady-state lag (30.25 vs 3.00 blocks) and about 18x the settle time (12.1 vs 0.65 s). [Superseded 2027-01-01 — see correction below] 74b changed two factors together (it removed the hub and halved the maximum pairwise delay), so Run 75 is what separates them.

## Follow-up correction (2027-01-01, 09:55 Brussels)

This dated follow-up narrows three sentences in the correction note above. The earlier text is left in place.

- The earlier delay-dependent DAG Knight backlog and storm results were obtained on the star topology (`--connect`, `inbound_limit = 0`), with an effective delay of about twice the link delay on the node 2 to node 3 pair. They were not reproduced at 500 ms per link on the symmetric 3-cycle (Run 74b). Run 75 shows that backlog also occurs on the symmetric 3-cycle at 1000 ms per link.
- In Run 74b, among the four pre-registered primary endpoints, only CPU ms/block differed (median 9.485 vs 4.32). Steady-state lag and settle time, which are not primary endpoints, also differed.
- Run 74b changed two factors together (it removed the hub and halved the maximum pairwise delay). Run 75 shows that a hub is not necessary for backlog at 1000 ms per link. Run 75 does not separate the two factors at 500 ms: it set all three links to 1000 ms, so its mean pairwise delay is about 1000 ms, against about 667 ms in the 500 ms star, and it had no GHOSTDAG arm. Run 75c is the pre-registered GHOSTDAG control at symmetric 1000 ms.

See [audits/grok-bot-cross-audit-run75.md](../audits/grok-bot-cross-audit-run75.md) (`4c75368`).
