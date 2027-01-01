# Run 29b analysis script, pre-specified while the run was in progress

Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet. Sanitized per Standing Rule 15.

`analyze_run29b.py` was written and checked against the first 4 of 20 rows, before the run finished. Those 4 rows are not a result. The script does not start or stop any process.

Run name used in the output: "Run 29b as launched: 10+10 symmetric 1000 ms replication on the uninstrumented build under A28 at d7598fd". It is not the timer run. Timer attribution moves to a later run.

What it computes:

- The four primaries (max tips, average block-count lag, CPU ms/block, absolute CPU), two-sided exact Mann-Whitney, Holm across the four, and the 3-of-4 rule. The exact test reproduces the Amendment 26 raw p-values 0.03968, 0.42063, 0.00794 and 0.00794, and Holm 0.07937, 0.42063, 0.03175 and 0.03175.
- Average lag and CPU ms/block are flagged as resting on `blockCount`, a DAA-score estimate (virtual DAA score minus retention-root DAA score), not stored blocks. Absolute CPU is not flagged.
- Found BPS for the first 60 s and the whole active window, from miner "Found a block" lines.
- Settle as registered: the harness time-to-agreement, equal sink and equal `blockCount`, held 5 s, with censoring. A recomputation from the ~1 s settle series is included only as a check.
- Sensitivity, labelled: equal sink only, held 5 s, from the ~1 s settle series. Trials censored under the registered rule but agreed under equal sink only are listed as censored only by unequal `blockCount`.
- Kaplan-Meier and a two-sample log-rank for both settle definitions.
- End-of-settle `headerCount`, virtual DAA score and tip-set equality, and a sink + tips + virtual DAA hold. `headerCount` is also a DAA-score estimate. Virtual parent sets are not recorded in this run.
- Template RPC latency, miner logical processors 12-15, the starvation rule on block-count stalls, clock steps, host event tiers, and DK marker counts.

The starvation check uses the merged stall intervals together: miner logical processors 12-15 above 95% on every in-stall sample, miner CPU rate inside the stalls at least 20% below that trial's first 60 s, and found BPS inside at least 20% below outside. That is the Amendment 27 rule applied to the merged intervals.

## Completed run

The [Run 29b report](../2027-01-02-run29b-replication.md) and [evidence](evidence/) cover all 20 trials.
To reproduce the pre-specified output from committed evidence: python3 -B desk/run29b/reproduce_from_evidence.py.
Post-hoc checks: python3 -B desk/run29b/posthoc_run29b.py.
