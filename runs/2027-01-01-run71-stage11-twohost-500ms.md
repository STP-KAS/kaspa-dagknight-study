# Run 71 (Stage 11): two-host desk + Mini at 500 ms, 10 DK + 10 GD

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet across desk and Mini, `rusty-kaspa@9e266408`. Not mainnet, not public TN14. Nothing posted upstream.

> **Rename note (2027-01-01):** this two-host desk + Mini run was first reported as "Run 28". That number is also used by the Linux rate-matched run (MC-22, linux/run28-rate-matched.md), so the two-host run is renamed **Run 71**, the next free run number in this repo. Older commits and checkpoint messages still call it Run 28.

**Question (MC-18 (c)):** does the desk4 500 ms DK tip-storm pattern reproduce when one of the three nodes and one miner run on a second physical host (Mini)?
**Artifacts:**
- [summary CSV](2026-12-31-run71-stage11-twohost-500ms.csv)
- [per-node CSV](2027-01-01-run71-stage11-twohost-500ms-pernode.csv) (last active-window sample per node, desk vs Mini tip averages)

## Setup

- Two nodes on desk (P-core logical CPUs 0-3 and 4-7), each with a 1-thread miner; miners and the delay proxy on CPUs 12-15. One node on Mini (CPUs 0-3, `--ram-scale=0.25`, `--rocksdb-cache-size=64`) with a 1-thread miner on CPUs 4-5.
- All P2P links pass through the delay proxy on desk with a 500 ms setting. Measured proxy p50 was 513-516 ms in every trial.
- **The two-host setup adds real LAN latency on top of the proxy delay.** Traffic between desk and Mini crosses the LAN in both directions in addition to the configured proxy delay, so the effective one-way delay on desk-Mini links is somewhat above the proxy figure. LAN latency was not measured separately in this run. Desk-only links carry only the proxy delay. The two-host delay is therefore not exactly the desk4 500 ms delay.
- 300 s active window, 90 s settle. Trials alternate DK, GD. Run from 31 Dec 22:59 to 1 Jan 01:22 Brussels. No trial was cut off by the agent interruptions; the harness ran detached.

## Result

All 20 trials completed. **DK storms 2/10 (t6, t10). GD storms 0/10.** Fisher exact two-sided p = 0.474. At the sensitivity cuts: tips > 15 gives DK 1/10 (t6 = 15.04; t10 = 14.23), tips > 20 gives DK 0/10. GD max tips never exceeded 4.

| Trial | Engine | Row BPS (node 1 after settle) | Last-sample max-node BPS | Miner found BPS | Submitted BPS | Route-full rejects | CPU ms/block | Avg tips | Max tips | Avg lag | Storm | Last-sample blocks n1/n2/Mini |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | DK | 7.99 | 7.73 | 8.99 | 7.99 | 303 | 37.01 | 3.74 | 39 | 353.1 | no | 2335/1973/1814 |
| 1 | GD | 8.15 | 8.43 | 9.12 | 9.12 | 0 | 4.75 | 1.73 | 3 | 377.6 | no | 2536/2237/1804 |
| 2 | DK | 8.17 | 7.94 | 8.52 | 8.19 | 70 | 22.87 | 2.51 | 31 | 312.9 | no | 2389/1829/1754 |
| 2 | GD | 8.11 | 8.20 | 8.83 | 8.83 | 0 | 4.39 | 1.77 | 4 | 303.6 | no | 2469/2238/1804 |
| 3 | DK | 6.29 | 7.18 | 8.88 | 7.62 | 318 | 68.15 | 5.82 | 45 | 321.1 | no | 1896/2160/1599 |
| 3 | GD | 8.19 | 8.50 | 9.15 | 9.15 | 0 | 5.44 | 1.80 | 3 | 365.1 | no | 2559/2224/1863 |
| 4 | DK | 8.29 | 7.88 | 8.87 | 8.29 | 174 | 66.38 | 4.86 | 34 | 246.6 | no | 2372/2062/1814 |
| 4 | GD | 8.82 | 8.32 | 8.82 | 8.82 | 0 | 4.50 | 1.70 | 3 | 334.5 | no | 2504/2196/1815 |
| 5 | DK | 7.85 | 7.68 | 8.82 | 7.85 | 294 | 61.83 | 6.43 | 42 | 306.3 | no | 2312/1924/1799 |
| 5 | GD | 8.85 | 8.52 | 8.85 | 8.85 | 0 | 4.61 | 1.75 | 3 | 321.9 | no | 2566/2219/1893 |
| 6 | DK | 6.08 | 5.63 | 8.22 | 6.08 | 645 | 256.06 | 15.04 | 60 | 114.0 | **yes** | 1694/1571/1348 |
| 6 | GD | 9.04 | 8.41 | 9.04 | 9.04 | 0 | 4.34 | 1.87 | 4 | 335.3 | no | 2530/2215/1848 |
| 7 | DK | 8.00 | 7.91 | 8.92 | 7.96 | 269 | 38.71 | 3.90 | 22 | 327.4 | no | 2380/1660/1839 |
| 7 | GD | 9.03 | 8.53 | 9.03 | 9.03 | 0 | 4.78 | 1.79 | 3 | 355.7 | no | 2569/2258/1827 |
| 8 | DK | 8.85 | 8.14 | 8.85 | 8.85 | 0 | 30.67 | 2.07 | 14 | 376.0 | no | 2451/2294/1675 |
| 8 | GD | 7.60 | 8.25 | 8.74 | 8.74 | 0 | 5.24 | 1.80 | 4 | 320.3 | no | 2483/2250/1826 |
| 9 | DK | 8.23 | 8.19 | 8.73 | 8.19 | 132 | 35.41 | 3.07 | 22 | 423.8 | no | 2464/1762/1760 |
| 9 | GD | 8.97 | 8.47 | 8.97 | 8.97 | 0 | 4.73 | 1.75 | 3 | 387.5 | no | 2549/2200/1761 |
| 10 | DK | 6.68 | 6.50 | 8.57 | 6.65 | 548 | 100.29 | 14.23 | 64 | 323.0 | **yes** | 1785/1957/1265 |
| 10 | GD | 8.59 | 8.43 | 8.59 | 8.59 | 0 | 4.62 | 1.80 | 3 | 366.3 | no | 2538/2218/1784 |

| Summary | DK | GD |
|---|---:|---:|
| Storms (avg tips > 10) | 2/10 | 0/10 |
| Median row BPS | 8.00 | 8.71 |
| Median last-sample max-node BPS | 7.81 (5.63-8.19) | 8.43 (8.20-8.53) |
| Median miner found BPS | 8.84 | 8.91 |
| Median submitted BPS | 7.98 | 8.91 |
| Trials with route-full rejects | 9/10 (total 2753) | 0/10 |
| Median CPU ms/block | 50.27 | 4.68 |
| Median avg tips | 4.38 | 1.78 |
| Median avg lag | 322 | 346 |
| Converged within 90 s settle | 0/10 | 0/10 |
| Panics / errors | 0 / 0 | 0 / 0 |

## Self-critique

**Storm count.** On two hosts at 500 ms, DK stormed in 2 of 10 trials, against 7 of 10 on desk4 at 500 ms (Fisher p = 0.070 for that comparison, not significant). DK vs GD within Run 71 is 2/10 vs 0/10, p = 0.474. So Run 71 does **not** confirm the desk4 storm rate on two physically separate hosts. MC-18 (c) is not met by this run.

**Backpressure without storms.** The DK/GD difference is still clear on other measures. DK had route-full rejects in 9 of 10 trials (70-645), GD in 0 of 10. DK median CPU was 50.3 ms/block vs GD 4.7 (about 10.7x), against 44.5x on desk4 at 500 ms. DK max tips reached 14-64 in every trial, GD at most 4. DK avg tips were elevated (median 4.38 vs 1.78) but mostly stayed under the storm cut of 10. A fair description: on two hosts DK shows the same backpressure signature, but it crossed into a sustained tip storm less often.

**Realized vs found BPS.** Miners found about 8.2-9.0 BPS in DK trials, close to GD (8.6-9.2). DK submitted fewer than it found in 9 of 10 trials because of route-full rejects; DK t8 is the only DK trial with found = submitted and 0 rejects. So the offered rate was matched; DK dropped part of it at submission.

**Realized BPS measurement is weak here.** The row BPS uses node 1's blockCount read after the 90 s settle, divided by active seconds. In GD t8 that value is 2288 (7.60 BPS), while the last active-window sample shows node counts 2483/2250/1826 and the desk miners alone submitted 2000 blocks. Node 1's log stops at 00:52:30 Brussels while node 2 logs until 00:53:10. The cause is not known. The last-sample max-node BPS column is given as a cross-check; it is itself only the furthest-ahead node at the end of the active window, not a count of unique blocks across the network. Neither column should be treated as an exact network block rate. Storm classification does not depend on either.

**Lag.** Avg lag is 300-380 in almost every trial, DK and GD alike, against about 6 on desk4 at 300 ms. The per-node counts show why: the nodes end the active window far apart, and the Mini node is consistently the lowest (about 1800 vs about 2500 on the leading desk node) in both engines. This lag is therefore mostly a two-host propagation/throughput gap that GD shows too, not a DK symptom. It should not be read as DK lag.

**Convergence.** No trial converged within the 90 s settle: the three nodes did not reach equal sink and equal block count. Because the gap is present in GD too, this reflects the two-host setup and the settle limit, not DK specifically. Convergence gives no verdict here.

**Where the tips were.** In DK t6 the two desk nodes averaged 20.98 tips while the Mini node averaged 3.15, and both desk nodes stopped advancing for 12 of 59 samples. In DK t10 the Mini node averaged 18.05 tips and ended at 64 tips while desk node 2 stayed at 1 tip. The storm is not tied to one host.

**Other differences from desk4.** Two desk nodes have 4 logical CPUs each as in desk4, but the third node runs on Mini's slower CPU with a smaller RAM scale. Miner placement differs (two desk miners, one Mini miner). Real LAN latency is added. Any of these could change storm frequency; this run cannot separate them.

**Conclusion.** Run 71 shows DK-specific backpressure on two hosts (route-full rejects, higher CPU per block, higher max tips) but only 2/10 storms. It does not establish that the desk4 500 ms storm reproduces across hosts. H6 stays **fits, not established**.

Started timestamps are UTC (`Z`); Brussels is UTC+1.


## Correction note (2027-01-01, 09:15 Brussels)

[Superseded 2027-01-01 — see correction below] The delay-dependent DAG Knight backlog or storm results in this report hold only for the star topology used by the earlier 3-node harness. In that harness, nodes 2 and 3 were started with `--connect`, which sets `inbound_limit = 0` (`kaspad/src/daemon.rs:566-568`), so node 2 could not accept node 3. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the configured link delay. On the symmetric 3-cycle, Run 74b found no backlog at 500 ms: route-full rejects 0 in all 20 trials, onset 0/10 at 500 ms and 0/10 at 300 ms, and only CPU ms/block differed (median 9.485 vs 4.32). See [stage11/asymmetric-star-root-cause.md](../stage11/asymmetric-star-root-cause.md) (`53057ba`) and [runs/2027-01-01-run74b-stage11-sym-confirm.md](../runs/2027-01-01-run74b-stage11-sym-confirm.md) (`bcb7ba2`).

"Rule not met" means no storms were observed (0/10, exact 95% upper bound 30.8%), not no effect. Symmetric 500 ms DK still showed 2.2x the CPU, about 10x the steady-state lag (30.25 vs 3.00 blocks) and about 18x the settle time (12.1 vs 0.65 s). [Superseded 2027-01-01 — see correction below] 74b changed two factors together (it removed the hub and halved the maximum pairwise delay), so Run 75 is what separates them.

## Follow-up correction (2027-01-01, 09:55 Brussels)

This dated follow-up narrows three sentences in the correction note above. The earlier text is left in place.

- The earlier delay-dependent DAG Knight backlog and storm results were obtained on the star topology (`--connect`, `inbound_limit = 0`), with an effective delay of about twice the link delay on the node 2 to node 3 pair. They were not reproduced at 500 ms per link on the symmetric 3-cycle (Run 74b). Run 75 shows that backlog also occurs on the symmetric 3-cycle at 1000 ms per link.
- In Run 74b, among the four pre-registered primary endpoints, only CPU ms/block differed (median 9.485 vs 4.32). Steady-state lag and settle time, which are not primary endpoints, also differed.
- Run 74b changed two factors together (it removed the hub and halved the maximum pairwise delay). Run 75 shows that a hub is not necessary for backlog at 1000 ms per link. Run 75 does not separate the two factors at 500 ms: it set all three links to 1000 ms, so its mean pairwise delay is about 1000 ms, against about 667 ms in the 500 ms star, and it had no GHOSTDAG arm. Run 75c is the pre-registered GHOSTDAG control at symmetric 1000 ms.

See [audits/grok-bot-cross-audit-run75.md](../audits/grok-bot-cross-audit-run75.md) (`4c75368`).
