# Run 30 (Stage 11): interleaved desk4 DK at 300 and 500 ms, 5 + 5

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on desk, rusty-kaspa@9e266408. Not mainnet, not public TN14. Nothing posted upstream.

**Pre-registration:** [MC-18 Amendment 7](../audits/mc-18-stage11-preregistration.md), committed as a0e1b72 before any interleaved data. Order fixed before launch in [the order record](2026-12-31-run30-interleaved-order.md) (70506f6): 500, 300, 300, 500, 500, 500, 500, 300, 300, 300 (mulberry32 seed 20261231).
**Data:** [checkpoint CSV](2027-01-01-stage11-run30-interleaved.csv).

**Gap addressed:** Run 27 (desk4, 500 ms, DK 7/10 storms) and Run 27b (desk4, 300 ms, DK 0/10 storms) ran one after the other, so delay was confounded with time of day and background load. Run 30 alternates the two delays within one session and logs public TN14 CPU per trial.

## Result

All 10 trials completed with active_s = 302. No trial was cut off.

| Order | Delay | Trial | Started (UTC) | Realized BPS | Found BPS | Submitted BPS | Route-full | CPU ms/block | Avg tips | Max tips | Storm | Avg lag | Converged | TN14 node CPU s | TN14 miner CPU s | Desk free RAM GB |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---|---:|---:|---:|
| 1 | 500 | t1 | 2027-01-01T00:24:48Z | 6.58 | 7.83 | 6.51 | 339 | 144.98 | 9.02 | 53 | no | 149.1 | yes | 43.94 | 2408.48 | 10.61 |
| 2 | 300 | t1 | 2027-01-01T00:31:23Z | 8.41 | 8.41 | 8.41 | 0 | 4.69 | 1.91 | 4 | no | 6.9 | yes | 41.28 | 2409.84 | 10.67 |
| 3 | 300 | t2 | 2027-01-01T00:36:44Z | 8.10 | 8.10 | 8.10 | 0 | 5.23 | 1.83 | 4 | no | 22.3 | yes | 40.48 | 2409.23 | 10.67 |
| 4 | 500 | t2 | 2027-01-01T00:42:05Z | 6.64 | 7.70 | 7.17 | 101 | 88.92 | 5.30 | 54 | no | 119.8 | no | 41.33 | 2409.34 | 10.53 |
| 5 | 500 | t3 | 2027-01-01T00:48:55Z | 6.88 | 7.95 | 6.88 | 322 | 141.53 | 10.97 | 74 | **yes** | 199.5 | yes | 39.33 | 2407.80 | 10.72 |
| 6 | 500 | t4 | 2027-01-01T00:55:35Z | 4.47 | 7.87 | 4.64 | 885 | 282.00 | 30.18 | 96 | **yes** | 75.0 | no | 36.64 | 2407.98 | 10.72 |
| 7 | 500 | t5 | 2027-01-01T01:02:25Z | 7.43 | 7.75 | 7.42 | 71 | 119.17 | 5.65 | 42 | no | 193.2 | no | 43.92 | 2408.72 | 10.70 |
| 8 | 300 | t3 | 2027-01-01T01:09:14Z | 8.11 | 8.11 | 8.11 | 0 | 3.93 | 1.97 | 4 | no | 6.1 | yes | 42.73 | 2408.80 | 10.72 |
| 9 | 300 | t4 | 2027-01-01T01:14:34Z | 8.12 | 8.12 | 8.12 | 0 | 4.27 | 1.88 | 4 | no | 5.5 | yes | 42.72 | 2409.58 | 10.72 |
| 10 | 300 | t5 | 2027-01-01T01:19:54Z | 8.24 | 8.24 | 8.24 | 0 | 4.00 | 1.92 | 3 | no | 7.2 | yes | 41.25 | 2410.47 | 10.72 |

| Summary | 500 ms DK | 300 ms DK |
|---|---:|---:|
| Storms (avg tips > 10) | 2/5 | 0/5 |
| Storms at tips > 15 | 1/5 | 0/5 |
| Storms at tips > 20 | 1/5 | 0/5 |
| Trials with route-full rejects | 5/5 (71-885) | 0/5 |
| Median realized BPS | 6.64 | 8.12 |
| Median found BPS | 7.83 | 8.12 |
| Median CPU ms/block | 141.53 | 4.27 |
| Median avg tips | 9.02 | 1.91 |
| Median avg lag | 149.1 | 6.9 |
| Converged within 90 s | 2/5 | 5/5 |

Fisher exact two-sided p for 2/5 vs 0/5 = 0.444.

## Decision against Amendment 7

The rule: the delay contrast survives interleaving if 500 ms DK storms in at least 3 of 5 and 300 ms DK storms in at most 1 of 5. Observed: **500 ms 2/5, 300 ms 0/5**. That is neither the survival condition nor "both or neither storm similarly" in a strict sense, but 2/5 is below the 3/5 threshold. Under the pre-registered rule this split is **inconclusive**.

What the interleaved data do show, consistently:
- Every 500 ms trial had route-full rejects, lower realized BPS than found BPS, CPU of 89-282 ms/block, and max tips of 42-96.
- Every 300 ms trial had 0 route-full rejects, realized = found BPS, CPU of 3.9-5.2 ms/block, and max tips of 3-4.
- So the delay-dependent DK backpressure reproduced under interleaving. The sustained tip storm (avg tips > 10) appeared in 2 of 5 trials at 500 ms, fewer than the 7 of 10 in Run 27.

Background covariates: public TN14 node CPU was 36.6-43.9 s per window and miner CPU 2407.8-2410.5 s, similar for both delays. Desk free RAM at start was 10.5-10.7 GB throughout. Nothing in these covariates separates the 500 ms storms from the 500 ms non-storms.

Pooled desk4 DK counts, descriptive only and not a pre-registered test: 500 ms 9/15 storms (Run 27 7/10 + Run 30 2/5), 300 ms 0/15 (Run 27b 0/10 + Run 30 0/5). The pooled runs are not exchangeable, because Run 27 and Run 27b were sequential.

## Bracket

Amendment 7 says to run four DK trials at 400 ms only if the interleaved series shows storms at 500 ms and not at 300 ms. Storms occurred at 500 ms (2/5) and not at 300 ms (0/5), so the literal condition is met, and the bracket is run as a descriptive check. Because the decision rule rates this split inconclusive, the bracket is read only as descriptive.

## Method notes and issues

- **Invalid first launch:** the first launch at 01:23 Brussels inherited ACTIVE_SEC=15 from the desk command environment. Its first trial ran 17 s and is excluded, as is the next partial trial, which was stopped before writing a row. The relaunch at 01:24:32 set ACTIVE_SEC=300 explicitly. All 10 rows above have active_s 302.
- Order 1 (500 ms) averaged 9.02 tips, just under the cut, with 339 route-full rejects. It is counted as no storm, as pre-registered.
- The storm metric is a threshold on a continuous quantity. Several 500 ms trials show strong backpressure without crossing avg tips > 10, so storm counts alone understate the 300 vs 500 difference.
- TN10 ops2's Linux rate-matched Run 28, cited only from its narrowed addendum (d0aa2fe): that skip-PoW setup showed 0 storms in 42 trials. It does not show that mining CPU caused the PoW-run storms, because Run 24 differs in PoW, CPU, layout, session and rate. Its 500 ms DK nodes reached about 78% CPU and 149.5 ms/block without storming, so high node CPU alone is not sufficient for a storm. The addendum lists protocol deviations, and its 500 ms DK arm has only 4 valid trials. This is consistent with Run 30, where 500 ms trials with high CPU per block did not all storm (orders 1, 4 and 7).

Started timestamps are UTC. Brussels is UTC+1.


## Correction note (2027-01-01, 09:15 Brussels)

[Superseded 2027-01-01 — see correction below] The delay-dependent DAG Knight backlog or storm results in this report hold only for the star topology used by the earlier 3-node harness. In that harness, nodes 2 and 3 were started with `--connect`, which sets `inbound_limit = 0` (`kaspad/src/daemon.rs:566-568`), so node 2 could not accept node 3. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the configured link delay. On the symmetric 3-cycle, Run 74b found no backlog at 500 ms: route-full rejects 0 in all 20 trials, onset 0/10 at 500 ms and 0/10 at 300 ms, and only CPU ms/block differed (median 9.485 vs 4.32). See [stage11/asymmetric-star-root-cause.md](../stage11/asymmetric-star-root-cause.md) (`53057ba`) and [runs/2027-01-01-run74b-stage11-sym-confirm.md](../runs/2027-01-01-run74b-stage11-sym-confirm.md) (`bcb7ba2`).

"Rule not met" means no storms were observed (0/10, exact 95% upper bound 30.8%), not no effect. Symmetric 500 ms DK still showed 2.2x the CPU, about 10x the steady-state lag (30.25 vs 3.00 blocks) and about 18x the settle time (12.1 vs 0.65 s). [Superseded 2027-01-01 — see correction below] 74b changed two factors together (it removed the hub and halved the maximum pairwise delay), so Run 75 is what separates them.

## Follow-up correction (2027-01-01, 09:55 Brussels)

This dated follow-up narrows three sentences in the correction note above. The earlier text is left in place.

- The earlier delay-dependent DAG Knight backlog and storm results were obtained on the star topology (`--connect`, `inbound_limit = 0`), with an effective delay of about twice the link delay on the node 2 to node 3 pair. They were not reproduced at 500 ms per link on the symmetric 3-cycle (Run 74b). Run 75 shows that backlog also occurs on the symmetric 3-cycle at 1000 ms per link.
- In Run 74b, among the four pre-registered primary endpoints, only CPU ms/block differed (median 9.485 vs 4.32). Steady-state lag and settle time, which are not primary endpoints, also differed.
- Run 74b changed two factors together (it removed the hub and halved the maximum pairwise delay). Run 75 shows that a hub is not necessary for backlog at 1000 ms per link. Run 75 does not separate the two factors at 500 ms: it set all three links to 1000 ms, so its mean pairwise delay is about 1000 ms, against about 667 ms in the 500 ms star, and it had no GHOSTDAG arm. Run 75c is the pre-registered GHOSTDAG control at symmetric 1000 ms.

See [audits/grok-bot-cross-audit-run75.md](../audits/grok-bot-cross-audit-run75.md) (`4c75368`).
