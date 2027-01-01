# TN10 ops2 cross-audit of Amendment 27 final and the long-settle check

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by TN10 ops2. Read-only: no kaspad, miner or trial was started, and desk and Mini were not accessed. Closed private devnet. Not mainnet, not public TN14, and nothing was posted upstream. Sanitized per Standing Rule 15.

Written 1 January 2027, evening (Brussels, UTC+1). Targets: Amendment 27 final `3629b8f` and the long-settle check `ccdfe55`. Compared with the earlier TN10 ops2 audit `708afcf`. While this audit was in progress, main moved to `1b997c9`, which adds the block-count metric note and Amendment 28 (`d7598fd`), the Grok Bot cross-audit of Amendment 27 (`4dd74c8`), and the Amendment 28 revision with sanitized harness copies (`1b997c9`). Those later commits are read here where they bear on Run 29b.

## Summary

> **Finding to note up front.** The "block count" used by the harness is `getBlockDagInfo.blockCount`, which kaspad computes as virtual's DAA score minus the retention-period root's DAA score. It is an estimate, not a count of stored blocks. It falls during normal operation: in the long-settle check it fell 195 times during settle in the three GD trials, 152 of those times without a sink change, and it fell on DK nodes during both the active window and settle. It is therefore not a valid convergence criterion, and "average block-count lag", one of the four primary endpoints, is a spread of this estimate. The two DK trials censored at 600 s had equal sinks and unequal counts that stayed fixed for 286 s and 528 s. Whether those nodes differed in virtual parents, tips or stored blocks cannot be decided from the committed data, because none of those fields was recorded during settle.

| # | Question | Verdict |
|---|---|---|
| 1 | Does Amendment 27 final adopt the three top fixes from `708afcf`? | Yes for the text of all three. The settle fix is only partly effective, because the agreement test still requires equal `blockCount`. |
| 2 | Do the long-settle numbers match the committed data? | Yes. All reported settle times, end counts, censoring flags, template, clock and logical-processor figures checked here match. |
| 3 | Does n = 3 per engine justify the 600 s window? | Partly. It shows 90 s was too short for both engines and that GD reached agreement within 600 s in 3 of 3. It cannot compare engines, and the DK censoring depends on the block-count test. |
| 4 | Is equal sink with unequal block counts a failure to agree? | Not by itself. Equal sinks mean the same selected parent. Unequal `blockCount` can come from different virtual mergesets. A real difference is not ruled out either. |
| 5 | Is block-count equality a valid convergence criterion or endpoint? | No, not as a required condition. Keep it as a descriptive field labelled as a DAA-based estimate. |

## Data available

Committed and used: the Amendment 27 text, the long-settle report, the six trial rows, active series, settle series, found-time offsets, host-capture files and host summaries, and the later block-count note, Amendment 28 and sanitized harness copies.

Not committed: the raw node and miner logs. The block-count note cites node-log lines from desk; those lines cannot be checked here. The Amendment 27 harness is not committed in `ccdfe55`; a sanitized copy was committed later in `1b997c9`. A local copy whose SHA-256 equals the recorded Amendment 27 harness hash was read for the field and settle logic. The kaspad source read is the dagknight branch at `9e266408`.

## 1. Amendment 27 final against the `708afcf` top fixes

| Fix from `708afcf` | Amendment 27 final | Status |
|---|---|---|
| (a) No found-BPS matching by tuning miner rates from Amendment 26 outcomes; identical miner settings | Section 1: rates are not tuned from Amendment 26; one thread, same affinity, no cap chosen from the DK found rate | Adopted |
| (a) Found BPS reported for the first 60 s and the whole window | Section 1 states this and gives the Amendment 26 values | Adopted in the plan. The long-settle report does not tabulate it; the committed offsets allow it (section 3 below) |
| (a) Any rate-controlled comparison as a separate arm with an equal offered rate | Section 1: separate pre-registered arm, same offered rate fixed before launch, uncapped identical-settings arm kept, no trial excluded for rate | Adopted |
| (b) Per-logical-processor CPU | Section 3 and section 8: 24 values per sample | Adopted; present in all six long-settle series |
| (b) Wall-versus-monotonic clock check | Section 3: flag above 0.5 s between successive samples | Adopted; present in all six series |
| (b) Commit sanitized series, stall times and host summaries | `904e407` committed the Amendment 26 series and host summaries; `ccdfe55` committed the long-settle series, stall events with start and end times, and host summaries | Adopted |
| (b) DK block-count stalls kept as H2 host-outage candidates | Section 3 | Adopted |
| (c) Settle logging of per-node sink and block count, time-to-agreement and censoring | Section 2 and section 8; settle series record per-node counts and sink labels | Adopted, with the metric caveat in section 4 |
| (c) Window sized in advance from a descriptive long-settle check | Section 2 and section 10 fix the 600 s check, 3 per engine, and the rule not to extend after censoring | Adopted |
| (c) Node-state primaries unchanged | "Unchanged" section: max tips, average block-count lag, CPU ms/block, absolute CPU; Holm across four; route-full secondary | Adopted as asked. See section 4: one of these primaries uses the block-count estimate |
| (c) Stop rules listed | Section 7: disk floor, host capture before trial, topology gate, marker mismatch, no exclusion for rate, public TN14 change recorded, public processes untouched | Adopted |
| (c) Public TN14 load recorded as a covariate, never touched or re-pinned | Section 6 and section 7 | Adopted in the plan. The long-settle report does not report the per-trial public TN14 CPU, although the rows contain it (section 3) |

Other checks asked for:

- **n of at least 10 per engine.** Stated for Run 29b (sections 1 and 10). The long-settle check itself is 3 per engine and is labelled descriptive. Amendment 28 fixes Run 29b at 10 per engine.
- **Holm family.** The four Amendment 26 primaries, unchanged. Correct as a restatement. Settle, time-to-agreement and found BPS stay outside the family.
- **Stop rules.** Listed, including the public TN14 rule. No gap found.
- **Settle window.** See section 3.

## 2. Harness and source: what "block count" is

Harness (Amendment 27 harness, matching the recorded hash):

- Active sampling calls `getBlockDagInfo` and reads `x.blockCount` (line 310). Lag is `max(blockCount) - min(blockCount)` across the three nodes (line 311), and its average is `avg_lag` (line 541).
- The settle loop reads the same field (lines 384-387). Agreement requires all three sinks equal and all three `blockCount` values equal (line 398), held for 5 s. The recorded time-to-agreement is the start of that hold.
- After settle, `totalBlocks = finalInfos[0].blockCount` (line 422), and CPU ms/block is total node CPU divided by `3 * totalBlocks` (line 425). So CPU ms/block also divides by this estimate, taken from node 1 at the end of settle.
- The harness does not read `headerCount`, `virtualDaaScore`, `virtualParentHashes` or the tip hashes during settle. The settle series store only time, block counts, sink labels and equality flags.

kaspad source at `9e266408`:

- `get_block_dag_info_call` fills `block_count` from `consensus_stats.block_counts.block_count` (`rpc/service/src/service.rs:1030-1048`). The same response carries `header_count`, `tip_hashes`, `virtual_parent_hashes`, `pruning_point`, `virtual_daa_score` and `sink` (`rpc/core/src/model/message.rs:1043-1053`).
- `estimate_block_count` (`consensus/src/consensus/mod.rs:845-859`) is documented as an estimate of stored blocks and headers "based on the DAA score difference between the node's retention root and virtual's DAA score", which "does not include non-daa blocks". Line 858: `block_count = virtual_score.saturating_sub(retention_period_root_score)`.
- `virtual_score` is the last known good virtual state's DAA score (`consensus/src/consensus/mod.rs:725-726`). Virtual's DAA score comes from its DAA window (`consensus/src/pipeline/virtual_processor/processor.rs:610-611`, `628-632`), and a block's DAA score is its selected parent's DAA score plus mergeset size minus the non-DAA mergeset blocks (`consensus/src/processes/difficulty.rs:27-29`).
- The sink is the selected parent of virtual's coloring data (`consensus/src/consensus/mod.rs:752-753`). The sink fixes the selected-parent term, but not the virtual mergeset, which depends on all virtual parents.
- Virtual parents are chosen from tip candidates with a mergeset-size limit, a parent-count limit, and random selection among candidates when there are many (`consensus/src/pipeline/virtual_processor/processor.rs:1213-1286`, and the v2 variant from line 1288). Devnet uses 10 BPS, where max block parents is 16 and the mergeset size limit is 248 (`consensus/core/src/config/bps.rs:57-80`). DK trials in this check reached 39-97 tips on some nodes, so candidate limits can bind for DK. GD trials stayed at 4 tips or fewer in the active window.

Answers to the specific questions:

- **Is it a stored-block count that drops with pruning or deletion?** No. It is a DAA-score difference. It could fall if the retention root advanced, but pruning depth at 10 BPS is far larger than these trials, the minimum retention period is 2 days, and many drops were later exceeded again by the same node (for example GD t1 node 1 fell from 1970 to 1864 and later rose above 1970). Permanent deletion does not fit that pattern. The retention root itself was not recorded.
- **Is it blocks in the virtual's past or the selected chain?** It is virtual's DAA score, which counts the selected parent's DAA score plus the DAA mergeset blocks of virtual. It is not the selected-chain length and not the number of blocks in the virtual's past when some mergeset blocks are non-DAA.
- **Could DAG Knight reorg or ordering legitimately reduce it?** Yes. Any change that moves virtual to a view with a lower DAA score lowers it, including a sink change or a change of virtual parents. This is not DK-specific: GD showed more drops than DK.
- **Is 1024 a cap or window boundary?** No. In DK t1, node 2 stayed at 1024 from 272.3 s of the active window to 7.7 s of settle, then fell to 981 at 8.8 s of settle while its sink label changed from 2 to 4, and later rose to 1551, equal to the other nodes. Other DK plateaus sat at unrelated values (for example 605, 653, 724, 846, 847, 960, 1082). No 1024 boundary appears in the virtual processor or DAG Knight sources searched.

## 3. Long-settle check (`ccdfe55`)

Recomputed from the committed rows and series:

| Engine | Trial | Recorded time-to-agreement | Censored | End block counts | Sinks equal at end | Counts equal at end |
|---|---|---:|---|---|---|---|
| GD | 1 | 294.999 s | no | 1880, 1880, 1880 | yes | yes |
| DK | 1 | 128.765 s | no | 1551, 1551, 1551 | yes | yes |
| DK | 2 | censored | yes | 1456, 1455, 1456 | yes | no |
| GD | 2 | 254.707 s | no | 1923, 1923, 1923 | yes | yes |
| GD | 3 | 281.276 s | no | 1917, 1917, 1917 | yes | yes |
| DK | 3 | censored | yes | 1211, 1219, 1215 | yes | no |

- The report's settle figures match. The order matches the pre-registered order.
- The settle series is written about once per second, while the loop polls about every 100 ms. The first recorded sample with both sinks and counts equal is slightly later than the recorded time (for example GD t2: recorded 254.707 s, first recorded equal sample 255.691 s). This is consistent with the faster poll.
- DK t2: sinks equal from 314.2 s to 600 s with counts fixed at 1456, 1455, 1456 (263 samples). DK t3: sinks equal from 72.3 s to 600 s with counts fixed at 1211, 1219, 1215 (484 samples).
- Template latency: per-node medians and maxima match the report; all values are a few milliseconds or less. Largest clock difference 1.1 ms GD and 1.5 ms DK, no jump over 500 ms. Every active sample has 24 logical-processor values. Miner logical processors 12-15 medians and maxima match the report.
- Stall events: DK 10, 6 and 10, GD 0, matching the report. They remain H2 host-outage candidates, and host causes are not ruled out.
- Found BPS, computed from the committed offsets (not tabulated in the report): first 60 s GD 8.25, 8.08, 7.70 and DK 7.85, 8.67, 8.28; whole window GD 8.21, 8.03, 7.90 and DK 7.59, 7.55, 7.58. As in Amendment 26, the DK shortfall is not present in the first 60 s and appears over the whole window. With n = 3 this is descriptive.
- Public TN14 CPU in the rows: miner 2395.39-2397.95 CPU seconds, within the Amendment 26 range. Public node 37.19 and 40.61 in the first two trials, then 241.67-254.22 in the last four, on both engines. The sharp-change rule covers the public miner only. The node change is not discussed in the report. It is a covariate to report, not evidence of an engine effect.

**Block-count drops in the committed series:**

| Engine | Trial | Drops during active | Drops during settle | Settle drops with sink unchanged |
|---|---|---:|---:|---:|
| GD | 1 | 0 | 73 | 56 |
| GD | 2 | 0 | 58 | 49 |
| GD | 3 | 0 | 64 | 47 |
| DK | 1 | 3 | 1 | 0 |
| DK | 2 | 2 | 1 | 0 |
| DK | 3 | 5 | 0 | 0 |

GD settle drops range from 1 to 241. The largest GD drops happened while the node's sink label stayed the same, which fits a change in virtual's mergeset rather than a change of selected parent. The DK settle drops (1024 to 981, and 1106 to 989) came with a sink-label change.

**Settle window.** Keeping 600 s and reporting censoring follows the pre-registered rule. The check supports two limited statements: 90 s was too short, since no trial in this check agreed within 90 s, and GD reached the current agreement test within 600 s in 3 of 3. It does not support an engine comparison: 1 of 3 versus 3 of 3 is descriptive, and the DK censoring depends on block-count equality. If the censored DK trials are re-read with sink equality alone, both had equal sinks from 314.2 s and 72.3 s. That is not a proposed replacement on its own, because equal sinks do not show equal virtual parents or tips.

## 4. Verdict on the block-count metric

**Block-count equality is not a valid required convergence criterion.** `blockCount` is virtual DAA score minus retention-root DAA score. It can fall without any block being lost, it can differ between nodes that share a sink, and equal values do not prove the same DAG, because different block sets can share a DAA score.

**Equal sink with unequal block counts is not "agreement" by a full definition, and it is not "disagreement" either.** Equal sinks mean the same selected parent. The remaining count difference may reflect different virtual parents, different tips, a retention-root difference, or missing blocks. The committed settle series cannot separate these, because virtual parents, tips, virtual DAA score and header count were not saved.

**Effect on primaries.** "Average block-count lag" is the average spread of this estimate across nodes during the active window. It is still a node-state measure, but it should be read as a spread of virtual DAA estimates, not as a count of blocks one node is missing. CPU ms/block divides by node 1's end-of-settle `blockCount`, so it inherits the same estimate. This audit does not recommend changing the pre-registered primaries of a run already under way; it recommends labelling them.

**Better agreement measure.** At each settle poll, record per node:

1. sink;
2. the virtual parent set (`virtualParentHashes`);
3. the tip set (`tipHashes`);
4. `virtualDaaScore` and `headerCount`;
5. sink blue score (`getSinkBlueScore`), and the pruning point.

Hashes can be stored as per-trial ordinal labels, as sink labels already are. Agreement: equal sink and equal virtual parent set, held for 5 s, with tip-set equality and virtual DAA equality reported beside it. Keep `blockCount` as descriptive only. Where the DAG itself must be compared, compare block-hash sets from `getBlocks` over the trial, as a separate check.

## 5. Later commits and Run 29b

- `d7598fd` records the same source conclusion about `blockCount` and adds Amendment 28. Amendment 28 keeps the existing settle rule, equal sinks and equal `blockCount`, and adds secondary settle fields: `headerCount`, `virtualDaaScore`, tip counts and tip-set equality.
- `1b997c9` revises Amendment 28. It states that Run 29b launched at 20:45:52 Brussels, keeps the running series unchanged, and recommends for the next run: equal sink and equal virtual parent set, held for 5 s, plus recording virtual DAA score, sink blue score, tip-set equality, `headerCount`, pruning point and retention root if available. It notes that the running harness does not record virtual parents.
- The committed sanitized Run 29b harness still decides agreement with `sinksEqual && countsEqual`, and it does not record virtual parent hashes.
- This audit agrees with the revised recommendation. Two additions: record the virtual parent set itself, not only tip-set equality, because virtual parents determine the mergeset term in the DAA estimate; and label `avg_lag` and CPU ms/block as based on the DAA estimate when Run 29b is reported.

## 6. What should change before Run 29b, or in its reading

If Run 29b is already running, these apply to its reading and to the next run, not to a change mid-run.

1. Do not read settle censoring based on unequal `blockCount` as failure to converge. Report sink agreement, and the secondary fields, beside it.
2. Record virtual parent sets during settle from the next run, as Amendment 28 revision already recommends.
3. Label `avg_lag`, `max_lag` and CPU ms/block as derived from the DAA-based `blockCount` estimate.
4. Report found BPS for the first 60 s and the whole window, and the per-trial public TN14 node and miner CPU, in the Run 29b report.

## Not verified

- Node and miner logs on desk, including the acceptance lines cited in the block-count note.
- Whether the retention root moved during any trial.
- Whether DK t2 and DK t3 had different virtual parents, tips or stored blocks at the end of settle.
- The launch-time harness bytes, beyond the hash match of the local copy and the sanitized committed copy.
