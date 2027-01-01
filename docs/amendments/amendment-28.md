# Amendment 28 — block-count metric and a secondary agreement measure

> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.
>
> Committed before Run 29b starts.

## Issue

The harness field called block count is `getBlockDagInfo.blockCount`. In rusty-kaspa `9e26640` that value is an estimate: virtual DAA score minus the retention root DAA score (`consensus/src/consensus/mod.rs:845-859`, served at `rpc/service/src/service.rs:1030-1048`). It is not a count of stored bodies. It can decrease. Equal sinks do not require equal values, because virtual DAA also depends on the virtual mergeset (`consensus/src/processes/difficulty.rs:27-29`), while the sink is only the selected parent (`consensus/src/consensus/mod.rs:752-753`).

Details: [block-count metric note](../../desk/2027-01-01-block-count-metric-note.md).

## Unchanged

Run 29b primary endpoints stay the Amendment 26 family: max tips, average block-count lag, CPU ms/block and absolute CPU. Two-sided exact Mann-Whitney, Holm across those four. The existing settle rule, equal sinks and equal `blockCount` held for 5 s, stays the pre-registered settle measure. It is reported with the knowledge that `blockCount` is a virtual DAA estimate.

## Secondary agreement measure

Record, during settle, without using it to decide the primary endpoints or to redefine convergence:

- `headerCount` per node, and whether the three header counts are equal;
- `virtualDaaScore` per node, and whether the three virtual DAA scores are equal;
- tip count per node, and whether the three tip sets are equal. Tip hashes are compared in memory and are not written to the committed series;
- the number of settle samples where sinks, tip sets and virtual DAA scores are all equal.

Harness for Run 29b: `run75_marker_a28.mjs`, SHA-256 `2F26131D0D7572E7825519BCA9AD8B1FBB02025ABB3DA5AB133DB1DCCE34D946`. It keeps the Amendment 27 harness `DD4ACA872FB2F31023360C2B5C2BFEA88CB229F7AA4B29C88A3B3710CAF4A0D9` unchanged and adds only these secondary settle fields.

## Run 29b plan fixed here

- Desk, symmetric 1000 ms, desk4, 300 s active, 600 s settle, 5 s hold.
- 10 trials per engine.
- Seed `2027010129`, Python `random.Random`, shuffle DK and GD within each trial index.
- Order: DK t1, GD t1, DK t2, GD t2, GD t3, DK t3, DK t4, GD t4, DK t5, GD t5, GD t6, DK t6, GD t7, DK t7, DK t8, GD t8, DK t9, GD t9, GD t10, DK t10.
- Identical miner settings: one thread, `--mine-when-not-synced`, gRPC, desk4 affinity.
- DK marker mandatory: `info,kaspa_consensus::pipeline::virtual_processor::processor=debug`.
- Node binary: the uninstrumented kaspad used by Amendment 26 and the Amendment 27 checks, SHA-256 `4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05`. The older Run 29b timer build is not used, so CPU ms/block stays comparable with Amendment 26.
- Stop rules as in Amendment 27. C: stays above 20 GB.
