# Our harness used DAA-score estimates as block and header counts

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01). Extended on 2027-01-01 to cover `headerCount`, after TN10 ops confirmed the extension.
Scope: this finding concerns the study harness metric only. It is not a finding about Kaspa, GHOSTDAG or DAG Knight. The RPC fields behave as the node source defines them.

## Finding

The harness field called "block count" is `getBlockDagInfo.blockCount`. In kaspad this value is computed as the virtual DAA score minus the DAA score of the retention-period root (`consensus/src/consensus/mod.rs:845-859`, served at `rpc/service/src/service.rs:1030-1048`). It is an estimate, not a count of stored or received blocks, and it can decrease during normal operation without any block being lost.

`headerCount` from the same call is also a DAA-score estimate. In the same function, `header_count = max(DAA score of the headers selected tip, virtual DAA score) - retention-root DAA score` (`consensus/src/consensus/mod.rs:850-857`). The doc comment (`consensus/src/consensus/mod.rs:841-844`) says the function "Estimates the number of blocks and headers stored in the node database" and that the estimation "does not include non-daa blocks, and does not include headers stored as part of the pruning proof". So neither field is a count of stored blocks or headers. The Amendment 28 harness records `headerCount` and `header_count_equal` during settle (`desk/harness/run75_marker_a28.sanitized.mjs`, lines 399, 404, 427, 432); those fields carry the same limitation.

Observed in the A27 long-settle check: during settle, `blockCount` decreased 195 times across the three GD trials, 152 of them with the sink unchanged. It also decreased twice in the DK trials (DK t1: node 2 from 1024 to 981 at 8.8 s; DK t2: node 1 from 1106 to 989 at 25.2 s). The DK node that went from 1024 to 981 later reached 1551, so 1024 is not a cap.

## Where the harness depends on it

Verified in `desk/harness/run75_marker_a27.sanitized.mjs` (the A28 harness is the same):
- Average and maximum lag: max minus min of `blockCount` across the three nodes at each 2 s sample (lines 310-313).
- CPU ms per block: `totalCpuActiveMs / (3 x finalInfos[0].blockCount)` (lines 422-425). The denominator is node 1's final DAA estimate, not blocks found or stored.
- Settle agreement (A27, and A28 at line 408): required equal `blockCount` in addition to equal sink, held for 5 s.
- Absolute CPU (`cpu_s_per_wall_s`) does not depend on it.

## Effect on earlier verdicts

- Equal `blockCount` is not a valid convergence criterion. In the A27 long-settle check, all 3 DK trials reached equal sinks: DK t3 at 72.3 s, DK t1 at 129.1 s and DK t2 at 314.2 s (first sample with equal sinks in `desk/a27-long-settle/dk_t*_settle_series.json`). DK t1 also had equal counts at that point and agreed at 129 s. DK t2 and DK t3 were censored at 600 s only because the counts stayed unequal (1456, 1455, 1456 and 1211, 1219, 1215) while the sinks stayed equal. They cannot be classed as non-converged on this basis.
- Lag endpoints are spreads of the estimate and should be labelled that way. The A26 lag result was not significant either way.
- A26 stays "mixed". Absolute CPU passes without using the estimate, and CPU per found block (from miner logs, Grok Bot audit) separates DK from GD completely. The CPU result holds; only its per-block form as computed by the harness is affected.
- The Run 31 "converged" result (120/120 after mining stopped, Linux and desk) also used a rule requiring equal sinks and equal block counts. See [the sink-agreement finding](2027-01-01-live-sink-agreement-is-snapshot-artefact.md).

## Still open

Whether the censored DK settles reflected real differences in virtual state. Virtual parents, tips and virtual DAA score were not recorded during settle. Amendment 28 records virtual parents from the next run, and agreement should be defined as equal sink plus equal virtual parent set.

## Sources

- TN10 ops2 cross-audit: 133b004 (`audits/ops2-audit-of-a27-final-and-long-settle.md`)
- Grok Bot cross-audit: 4dd74c8
- TN10 ops metric note and Amendment 28: d7598fd, follow-up 1b997c9
- TN10 ops2 historical sweep: a02cc0b (`audits/ops2-historical-findings-sweep-2027-01-01.md`, C01)
- TN10 ops check of the sweep (2027-01-01): confirmed the `headerCount` extension and the harness dependencies above
- A27 long-settle check: ccdfe55 (`desk/2027-01-01-a27-long-settle.md`, `desk/a27-long-settle/`)
