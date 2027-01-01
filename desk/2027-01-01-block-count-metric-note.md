# Block-count metric check before Run 29b

Experimental. [Disclaimer](../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

Read-only. No trials were run for this note. Source: rusty-kaspa `9e26640`. Evidence: [a27-long-settle](a27-long-settle/) and the node logs on desk, which still exist.

## Which field the harness reads

The Amendment 27 harness calls `getBlockDagInfo` and reads `blockCount`.

- Active samples: `run75_marker_a27.mjs` lines 309-310.
- Settle samples and the agreement test: lines 381-387 and 413-416.
- End-of-settle row: lines 556-558.

It does not read `headerCount` or `virtualDaaScore`, although `getBlockDagInfo` returns both.

## What `blockCount` means

`get_block_dag_info_call` fills `block_count` from `consensus_stats.block_counts.block_count` (`rpc/service/src/service.rs:1030-1048`). The response also carries `header_count` and `virtual_daa_score` (`rpc/core/src/model/message.rs:1043-1053`).

Those counts come from `estimate_block_count` (`consensus/src/consensus/mod.rs:717` and `845-859`):

- The comment at lines 843-844 says this is an estimation based on the DAA score difference between the retention root and virtual, and that it does not include non-DAA blocks or headers stored as part of the pruning proof.
- `block_count = virtual_score.saturating_sub(retention_period_root_score)` (line 858).
- `header_count` uses the headers-selected tip, not the same virtual score (lines 851-857).

So the harness "block count" is **not** a count of stored block bodies, and it is **not** a count of all blocks in the past of the sink alone. It is virtual's DAA score minus the retention root's DAA score.

Virtual DAA score is `lkg_virtual_state.daa_score` (`consensus/src/consensus/mod.rs:725-726`). It is computed from the virtual coloring data (`consensus/src/pipeline/virtual_processor/processor.rs:610-611` and `628-632`). The DAA score of a view is the selected parent's DAA score plus the mergeset size minus the non-DAA mergeset (`consensus/src/processes/difficulty.rs:27-29`).

The sink is the selected parent of the virtual coloring data (`consensus/src/consensus/mod.rs:752-753`). Two nodes can share a sink and still have different virtual mergesets, hence different virtual DAA scores, hence different `blockCount` values.

The estimate can decrease. `saturating_sub` does not prevent a decrease of the virtual score. A sink change, a virtual-mergeset change, or a retention-root advance can lower it. A decrease is therefore not, by itself, evidence that stored blocks were deleted.

## DK t1 node 2, 1024 to 981

In `dk_t1_settle_series.json`, between settle 7655 ms and 8751 ms, node 2 `block_count` fell from 1024 to 981, and its sink label changed from 2 to 4. The sink changed at the same sample.

DK t1 started at 19:37:40 Brussels. Settle began about 19:42:41. The drop is about 19:42:49. Node 2's log at 19:42:49 shows `Accepted 100 blocks ... 99 via relay and 1 via submit block`, and at 19:42:50 `Accepted 26 blocks ... via relay`. The count fell while blocks were being accepted, not while blocks disappeared.

This drop is consistent with the estimate moving to a different sink or virtual mergeset. It is not evidence of a pruning deletion. The logs contain no pruning lines. Whether the retention root moved is unknown, because that is not logged at this level and was not queried.

The same pattern is larger in GD settle: GD t1 node 2 fell from 1869 to 1777 between 77638 ms and 78730 ms while its sink label stayed 2. A same-sink decrease fits a virtual-mergeset change. It does not fit a stored-body count.

## DK t2 and DK t3, equal sinks and unequal counts

Both ended censored, with equal sink labels and unequal counts:

- DK t2 end: sinks equal, counts 1456, 1455, 1456. That state held for 263 settle samples, from about 314 s to 600 s.
- DK t3 end: sinks equal, counts 1211, 1219, 1215. That state held for 484 settle samples, from about 72 s to 600 s.

Mining had stopped. Late in settle the nodes also stopped accepting blocks:

- DK t2 last acceptances: node 1 at 19:55:42, node 2 at 19:55:08, node 3 at 19:54:10 Brussels. Settle began about 19:50:28 and ended about 20:00:28.
- DK t3 last acceptances: node 1 at 20:25:40, node 2 at 20:26:08, node 3 at 20:26:40 Brussels. Settle began about 20:25:27 and ended about 20:35:27.

So the unequal counts persisted for minutes after relay stopped, with the same sink.

Because `blockCount` is a virtual DAA estimate, equal sinks do not require equal `blockCount`. Different virtual parents can change the mergeset term in `difficulty.rs:27-29` while the selected parent stays the same. That is a possible metric effect. It is not shown: virtual parents were not recorded, so a real difference in stored blocks is not ruled out.

A real body or sync gap is not ruled out. The settle series does not store tip sets, header counts, or virtual DAA scores, so we cannot see whether the tip sets differed. Orphan log counts are close but not a proof that no block stayed missing: DK t2 orphaned/unorphaned lines were 54/53, 46/46 and 53/53; DK t3 were 39/40, 43/46 and 37/37. No pruning lines were found, so a pruning or reachability deletion is not supported by the logs, but it is not directly measured.

**Conclusion.** The settle agreement test treats `blockCount` as if it were a shared stored-block count. It is a virtual DAA estimate. Decreases, and equal sinks with unequal counts, can be artefacts of that estimate. They are not by themselves evidence of missing bodies. Whether a body gap also existed in DK t2 and DK t3 is unknown.

## Consequence

Do not change the Run 29b primary endpoints. Amendment 28 records this and adds a secondary agreement measure, recorded before Run 29b.
