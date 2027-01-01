# Our harness used a DAA-score estimate as a block count

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01)
Scope: this finding concerns the study harness metric only. It is not a finding about Kaspa, GHOSTDAG or DAG Knight. The RPC field behaves as the node source defines it.

## Finding

The harness field called "block count" is `getBlockDagInfo.blockCount`. In kaspad this value is computed as the virtual DAA score minus the DAA score of the retention-period root (`consensus/src/consensus/mod.rs:845-859`, served at `rpc/service/src/service.rs:1030-1048`). It is an estimate, not a count of stored or received blocks, and it can decrease during normal operation without any block being lost.

Observed in the A27 long-settle check: during settle it decreased 195 times across the three GD trials, 152 of them with the sink unchanged. One DK node went from 1024 to 981 and later reached 1551, so 1024 is not a cap.

## Where the harness depends on it

Verified in `desk/harness/run75_marker_a27.sanitized.mjs` (the A28 harness is the same):
- Average and maximum lag: max minus min of `blockCount` across the three nodes at each 2 s sample (lines 310-313).
- CPU ms per block: `totalCpuActiveMs / (3 x finalInfos[0].blockCount)` (lines 422-425). The denominator is node 1's final DAA estimate, not blocks found or stored.
- Settle agreement (A27): required equal `blockCount` in addition to equal sink.
- Absolute CPU (`cpu_s_per_wall_s`) does not depend on it.

## Effect on earlier verdicts

- Equal `blockCount` is not a valid convergence criterion. The two DK long-settle trials censored at 600 s had equal sinks and unequal estimates. They cannot be classed as non-converged on this basis.
- Lag endpoints are spreads of the estimate and should be labelled that way. The A26 lag result was not significant either way.
- A26 stays "mixed". Absolute CPU passes without using the estimate, and CPU per found block (from miner logs, Grok Bot audit) separates DK from GD completely. The CPU result holds; only its per-block form as computed by the harness is affected.

## Still open

Whether the censored DK settles reflected real differences in virtual state. Virtual parents, tips and virtual DAA score were not recorded during settle. Amendment 28 records virtual parents from the next run, and agreement should be defined as equal sink plus equal virtual parent set.

## Sources

- TN10 ops2 cross-audit: 133b004 (`audits/ops2-audit-of-a27-final-and-long-settle.md`)
- Grok Bot cross-audit: 4dd74c8
- TN10 ops metric note and Amendment 28: d7598fd, follow-up 1b997c9
