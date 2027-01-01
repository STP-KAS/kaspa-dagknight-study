# 400 ms bracket (Stage 11, descriptive): desk4 DK, four trials

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on desk, rusty-kaspa@9e266408. Not mainnet, not public TN14. Nothing posted upstream.

**Basis:** Amendment 7 bracket clause: four DK trials at 400 ms, descriptive, not a decisive arm. Run 30 had storms at 500 ms (2/5) and none at 300 ms (0/5), which meets the literal condition, although Amendment 7 rates the Run 30 split inconclusive.
**Data:** [bracket CSV](2027-01-01-stage11-400ms-bracket.csv). Ran 1 Jan 02:31-03:00 Brussels. ACTIVE_SEC=300 set explicitly. All trials active_s 302.

| Trial | Realized BPS | Found BPS | Submitted BPS | Route-full | CPU ms/block | Avg tips | Max tips | Storm | Avg lag | IBD lines | Converged | Proxy p50 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---|---:|
| 1 | 7.91 | 7.91 | 7.91 | 0 | 5.84 | 1.92 | 4 | no | 25.3 | 0 | yes | 409.6 |
| 2 | 8.33 | 8.33 | 8.33 | 0 | 6.36 | 1.81 | 4 | no | 51.1 | 0 | yes | 410.4 |
| 3 | 8.25 | 8.25 | 8.25 | 0 | 15.55 | 1.34 | 16 | no | 255.1 | 83 | no | 411.2 |
| 4 | 7.97 | 7.97 | 7.97 | 0 | 5.01 | 1.94 | 4 | no | 31.6 | 0 | yes | 410.3 |

**Result:** 0/4 storms. No route-full rejects in any trial. Realized BPS equals found BPS in all four. Trials 1, 2 and 4 look like the 300 ms DK trials (CPU 5-6 ms/block, max tips 4).

**Trial 3 anomaly:** average tips stayed low (1.34), but max tips reached 16, CPU was 15.55 ms/block, average lag 255, and the node logs show IBD episodes around 02:44 Brussels, including one "IBD ... completed with error: invalid merkle root". The per-node block counts diverged during the trial (for example 1012/499/649 at t=121 s, and 2471/1643/1818 at t=300 s). This is not a tip storm by the pre-registered cut. It looks like a sync/IBD disturbance rather than DK backpressure, since there were no route-full rejects. Cause not established.

**Reading:** in these four trials, 400 ms DK did not show the 500 ms backpressure signature. With four descriptive trials this does not locate the onset delay; it only suggests onset, if tied to delay, lies above 400 ms on this layout. Under Amendment 9 the continuous endpoints are the primary ones, and they are quiet here except for trial 3's CPU and lag.

Amendment 9 continuous endpoints for these trials: route-full 0/0/0/0; CPU ms/block 5.84/6.36/15.55/5.01; found-minus-realized 0 in all; max tips 4/4/16/4.


## Correction note (2027-01-01, 09:15 Brussels)

[Superseded 2027-01-01 — see correction below] The delay-dependent DAG Knight backlog or storm results in this report hold only for the star topology used by the earlier 3-node harness. In that harness, nodes 2 and 3 were started with `--connect`, which sets `inbound_limit = 0` (`kaspad/src/daemon.rs:566-568`), so node 2 could not accept node 3. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the configured link delay. On the symmetric 3-cycle, Run 74b found no backlog at 500 ms: route-full rejects 0 in all 20 trials, onset 0/10 at 500 ms and 0/10 at 300 ms, and only CPU ms/block differed (median 9.485 vs 4.32). See [stage11/asymmetric-star-root-cause.md](../stage11/asymmetric-star-root-cause.md) (`53057ba`) and [runs/2027-01-01-run74b-stage11-sym-confirm.md](../runs/2027-01-01-run74b-stage11-sym-confirm.md) (`bcb7ba2`).

"Rule not met" means no storms were observed (0/10, exact 95% upper bound 30.8%), not no effect. Symmetric 500 ms DK still showed 2.2x the CPU, about 10x the steady-state lag (30.25 vs 3.00 blocks) and about 18x the settle time (12.1 vs 0.65 s). [Superseded 2027-01-01 — see correction below] 74b changed two factors together (it removed the hub and halved the maximum pairwise delay), so Run 75 is what separates them.

## Follow-up correction (2027-01-01, 09:55 Brussels)

This dated follow-up narrows three sentences in the correction note above. The earlier text is left in place.

- The earlier delay-dependent DAG Knight backlog and storm results were obtained on the star topology (`--connect`, `inbound_limit = 0`), with an effective delay of about twice the link delay on the node 2 to node 3 pair. They were not reproduced at 500 ms per link on the symmetric 3-cycle (Run 74b). Run 75 shows that backlog also occurs on the symmetric 3-cycle at 1000 ms per link.
- In Run 74b, among the four pre-registered primary endpoints, only CPU ms/block differed (median 9.485 vs 4.32). Steady-state lag and settle time, which are not primary endpoints, also differed.
- Run 74b changed two factors together (it removed the hub and halved the maximum pairwise delay). Run 75 shows that a hub is not necessary for backlog at 1000 ms per link. Run 75 does not separate the two factors at 500 ms: it set all three links to 1000 ms, so its mean pairwise delay is about 1000 ms, against about 667 ms in the 500 ms star, and it had no GHOSTDAG arm. Run 75c is the pre-registered GHOSTDAG control at symmetric 1000 ms.

See [audits/grok-bot-cross-audit-run75.md](../audits/grok-bot-cross-audit-run75.md) (`4c75368`).
