# Low live sink agreement at 300-500 ms in Run 31 is a propagation snapshot artefact

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01)
Scope: this finding concerns our harness metric `sink_agree_pct` in Run 31 (Linux and desk), at 300-500 ms only. It is not a finding about Kaspa, GHOSTDAG or DAG Knight. It is limited to 300-500 ms: at 1000 ms, convergence after mining stops is not guaranteed (see below).

## Finding

`sink_agree_pct` is the percentage of successful 2 s samples during the active mining window in which all three nodes reported the same selected sink. In Run 31 at 300-500 ms it was very low (median 0-2%) in every arm and both engines. This is expected under these delays and is not evidence of consensus disagreement: at about 7-8 blocks/s a new block appears roughly every 120-140 ms, while each link delays delivery by 300 or 500 ms, so the nodes usually point to different latest sinks at the same instant. After mining stopped, all 120 of 120 Run 31 trials (60 Linux, 60 desk) were recorded as converged.

## Evidence

Median `sink_agree_pct` and converged trials, from `linux/run31-symmetric.csv` and `desk/run31-desk-replicas.csv`:

| Host | Arm (delay, mining) | DK median | GD median | Converged |
| --- | --- | --- | --- | --- |
| Desk | A (300 ms, real-PoW) | 1.0% | 0.0% | 20/20 |
| Desk | B (300 ms, skip-PoW) | 1.0% | 1.0% | 20/20 |
| Desk | C (500 ms, skip-PoW) | 0.0% | 0.0% | 20/20 |
| Linux | A (300 ms, real-PoW) | 2.0% | 1.0% | 20/20 |
| Linux | B (300 ms, skip-PoW) | 1.0% | 0.0% | 20/20 |
| Linux | C (500 ms, skip-PoW) | 0.0% | 0.0% | 20/20 |

- The Run 31 "converged" rule required all three nodes to report the same sink and the same block count (desk: up to 90 s settle; Linux: up to 30 s). The block count is a DAA-score estimate, so this rule rests partly on that estimate. See [the block and header count finding](2027-01-01-blockcount-is-daa-estimate.md).
- Already clarified in fe80b2c (`linux/run31-symmetric.md`) and 7672dd2 (`desk/run31-desk-replicas.md`).

## Effect on earlier verdicts

- Low live `sink_agree_pct` during active mining at 300-500 ms should not be used as a consensus-failure indicator.
- The 120/120 post-mining convergence applies to Run 31 at 300-500 ms only.
- At symmetric 1000 ms, convergence after mining is not guaranteed. In the A27 long-settle check (600 s window), GD agreed 3/3 between 255 s and 295 s, while DK was recorded as agreed in 1/3 and censored in 2/3 under the rule requiring equal sinks and equal block counts; all 3 DK trials did reach equal sinks (72.3, 129.1 and 314.2 s). See [the settle-window finding](2027-01-01-90s-settle-too-short-at-1000ms.md).

## Still open

Whether the two censored DK settles at 1000 ms reflected real differences in virtual state. Amendment 28 records virtual parents from the next run.

## Sources

- Linux Run 31: 000b3dc, follow-up fe80b2c
- Desk Run 31: 7672dd2
- A27 long-settle check: ccdfe55
- TN10 ops2 historical sweep: a02cc0b (`audits/ops2-historical-findings-sweep-2027-01-01.md`, C04)
- TN10 ops check of the sweep (2027-01-01): agreed with this scope
