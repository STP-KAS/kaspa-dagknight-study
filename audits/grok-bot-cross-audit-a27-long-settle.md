# Grok Bot cross-audit of Amendment 27 and the long-settle check

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of Amendment 27 final (`3629b8f`), the revised draft and Amendment 26 evidence (`904e407`), the TN10 ops2 audit (`708afcf`), and the long-settle check (`ccdfe55`). Source checks use rusty-kaspa `9e266408ab010890f31fb47a17571628010686e4`. Closed private devnet. Not mainnet, not public TN14, not an audit sign-off. Sanitized per Standing Rule 15.

Written 1 January 2027, evening (Brussels, UTC+1).

## 1. Scope and method

Read in full at `ccdfe55`: `docs/amendments/amendment-27.md`, the revised draft at `904e407`, `audits/ops2-audit-of-a26-and-a27-draft.md`, the Amendment 26 addendum and evidence README and setup evidence, `desk/2027-01-01-a27-long-settle.md`, and the long-settle rows and settle series. The long-settle harness on the Linux box has the SHA-256 recorded for the Amendment 27 harness, so its settle loop was read. It is not committed in the repository.

## 2. Headline findings

1. **Amendment 27 final adopts most of both audits, and it was committed before the run that uses it.** The final text was committed at 19:26:25 Brussels, and the long-settle check started at 19:26:36 Brussels, 11 s later. The margin is small, and it rests on commit and report times.
2. **The long-settle numbers reproduce.** GD agreed in 3 of 3 trials at 254.7–295.0 s. DK agreed in 1 of 3, at 128.8 s, and DK t2 and DK t3 were censored at 600 s with equal sinks and unequal block counts.
3. **The "block count" is not a count of stored blocks.** In `getBlockDagInfo` it is the virtual DAA score minus the DAA score of the retention-period root (`consensus/src/consensus/mod.rs:845-858`). It can go down when virtual moves to a view with a lower DAA score. GD trials show many such drops during settle.
4. **Equal sinks with unequal counts can be a real difference, but the count is a weak agreement measure.** The sink is virtual's selected parent (`consensus/src/consensus/mod.rs:752-753`). Virtual's DAA score comes from the DAA window of virtual's colouring data (`processor.rs:611`, `:630-632`), which depends on all virtual parents. Two nodes can share a sink and still differ in virtual parents and DAA score. The committed data do not record virtual parents, DAA score, blue score or tips during settle, so the cause of the remaining differences is not established.
5. **Three trials per engine with censoring cannot establish an engine difference in settle.** Agreement was 1 of 3 DK versus 3 of 3 GD, Fisher two-sided p = 0.4. The DK median time-to-agreement is censored above 600 s. The check is descriptive, as pre-registered, and it does show that 90 s was too short for GD as well.

## 3. Amendment 27 against the audit recommendations

### 3.1 Grok Bot recommendations from the Amendment 26 audit (`aba1b56`)

| # | Recommendation | Final text | Status |
|---|---|---|---|
| 1 | Keep Amendment 26 mixed; do not change endpoints, thresholds or rule | "Amendment 26 stays mixed" and the primary family is restated (lines 14-16) | Adopted |
| 2 | Commit missing setup evidence and the 2 s series with per-node tips | Evidence bundle in `904e407`: series, host summaries, per-node CPU and affinity, transport evidence, GD debug-filter check | Adopted, in the addendum and bundle rather than in Amendment 27 itself |
| 3 | Label addPeer retries as H1 and review DK stalls under the host-first rule | Addendum labels orders 2 and 7 as H1 and keeps the stalls as H2; Amendment 27 line 56 says the stalls remain H2 candidates | Adopted |
| 4 | Rate matching only with the same offered rate, fixed before launch, with an uncapped reference | Lines 20-24: no tuning from Amendment 26, identical settings, separate pre-registered arm if needed, uncapped reference kept | Adopted |
| 5 | Fix settle window and hold numerically before Run 29b; record time-to-agreement and final sinks | Hold 5 s fixed (line 39). Window left to the long-settle check (line 41), which later kept 600 s (`ccdfe55`) | Adopted for the hold; weakened for the window at finalization, then fixed by the check before Run 29b |
| 6 | Pre-define how a starvation finding would be decided | Line 52 states a three-part rule | Adopted |
| 7 | State the Run 29b consequence of Amendment 26 | Addendum states it: condition met on counts, subject to the open stall review | Adopted, in the addendum |

### 3.2 TN10 ops2 points (`708afcf`)

| Point | Final text | Status |
|---|---|---|
| Do not match found BPS by tuning from Amendment 26; report found BPS as an outcome for first 60 s and whole window; separate arm if controlled | Lines 20-24 | Adopted |
| Keep DK stalls as H2; add per-logical-processor CPU and clock-jump check; commit series and host summaries | Lines 50-56; bundle in `904e407` | Adopted |
| Save per-node sinks and counts through settle; time-to-agreement and censoring; size window from a long-settle check; record whether sinks, counts or both failed | Lines 32-41 | Adopted |
| State unchanged node-state primaries, route-full secondary | Line 16 | Adopted |
| Stop rules, including public TN14 load change | Lines 72-78 | Adopted |
| Public TN14 load as covariate and scope condition, not a confound | Lines 68 | Adopted |
| Miner CPU does not show miners were not waiting on templates; measure template latency | Section 5, lines 64 | Adopted as a measurement |
| At least 10 trials per engine for a confirmatory comparison | Lines 26 and 152 | Adopted |

### 3.3 New choices made after seeing Amendment 26

These are prospective, because they were fixed before the runs that use them, but they were chosen with Amendment 26 data in view:

- The 600 s check length, chosen from Amendment 26 late-acceptance delays (line 41).
- The 5 s hold (line 39).
- The starvation thresholds: 95% busy and 20% drops (line 52).
- Three trials per engine for the check (line 147).
- Run 29b with at least 10 trials per engine (line 152), where earlier plans used 3 per engine for Run 29b.

None of these changes the Amendment 26 reading. The agreement metric itself, equal sinks plus equal block counts, was carried over from the earlier settle loop and was not re-examined.

### 3.4 Timing

| Item | Time (Brussels) |
|---|---|
| Amendment 27 final `3629b8f` | 19:26:25 |
| Long-settle check started, per its report | 19:26:36 |
| Long-settle report `ccdfe55` | 20:42:47 |

The final text precedes the check. The first smoke pair started at 18:20:43 UTC, 19:20:43 Brussels, before the final commit; it is labelled smoke, not data. No Run 29b result is committed.

## 4. Long-settle check recomputed

From `desk/a27-long-settle/a27_long_settle.jsonl` and the settle series:

| Order | Engine | Trial | Recorded time-to-agreement | Censored | End block counts | Sinks equal | Counts equal |
|---|---|---|---:|---|---|---|---|
| 1 | GD | 1 | 294.999 s | no | 1880, 1880, 1880 | yes | yes |
| 2 | DK | 1 | 128.765 s | no | 1551, 1551, 1551 | yes | yes |
| 3 | DK | 2 | censored | yes | 1456, 1455, 1456 | yes | no |
| 4 | GD | 2 | 254.707 s | no | 1923, 1923, 1923 | yes | yes |
| 5 | GD | 3 | 281.276 s | no | 1917, 1917, 1917 | yes | yes |
| 6 | DK | 3 | censored | yes | 1211, 1219, 1215 | yes | no |

- The order matches seed 2027010127 regenerated with the Amendment 26 procedure.
- The harness polls about every 100 ms and writes the settle series about every 1 s. The first series sample with sinks and counts equal is 295.331 s (GD t1), 129.095 s (DK t1), 255.691 s (GD t2) and 282.044 s (GD t3). The recorded times are earlier because they come from the 100 ms poll. For GD t2 the sinks were equal from 254.599 s while counts were 1923, 1923, 1922, and counts became equal at 255.691 s.
- DK t2: sinks equal continuously from 314.217 s; counts stayed 1456, 1455, 1456 to 600 s.
- DK t3: sinks equal continuously from 72.275 s; counts stayed 1211, 1219, 1215 to 600 s.
- DK t1 node 2 fell from 1024 to 981 between 7.655 s and 8.751 s of settle.
- Drops are not DK-only. During settle, GD t1 counts fell between consecutive samples 23, 34 and 16 times on nodes 1, 2 and 3; GD t2 15, 28 and 15 times; GD t3 13, 27 and 24 times.
- Template latency medians by node match the report (for example DK t1 0.4, 0.7, 0.2 ms).
- Transport evidence in every row: gRPC server start 1 and incoming connection 1 on each node.

## 5. What "block count" measures

- `getBlockDagInfo` returns `block_count` and `header_count` from `estimate_block_count` (`rpc/service/src/service.rs:1036-1041`).
- `consensus/src/consensus/mod.rs:841-844`: "Estimates the number of blocks and headers stored in the node database. This is an estimation based on the DAA score difference between the node's retention root and virtual's DAA score, as such, it does not include non-daa blocks, and does not include headers stored as part of the pruning proof."
- `mod.rs:858`: `let block_count = virtual_score.saturating_sub(retention_period_root_score);`
- The separate `getBlockCount` RPC also returns this estimate (`rpc/service/src/service.rs:781-786`).
- The harness reads `blockCount` from `getBlockDagInfo`.

So the value is a DAA-score difference. It is not the number of blocks with bodies, not the number of headers, and not reduced by removing orphans as such. It can decrease when virtual's DAA score falls, for example after virtual re-selects its parents, and it can change if the retention root moves. Pruning is not a plausible cause in a short devnet run, but the retention root was not recorded.

Because the sink is virtual's selected parent, equal sinks mean the same selected parent. Virtual's DAA score is taken from the DAA window of virtual's colouring data, which depends on the virtual parents. Equal sinks with unequal counts can therefore mean the nodes agree on the selected parent but not on the rest of virtual's parent set, or differ in retention root. It can be a real difference in virtual state. It is not proof that the nodes hold different blocks, and equal counts would not prove identical DAGs either, because different block sets can share a DAA score.

## 6. A sound agreement metric

Record, per node, at each settle poll:

1. sink hash (virtual selected parent);
2. the full virtual parent set (`virtual_parent_hashes` in `getBlockDagInfo`, `rpc/core/src/model/message.rs:1050`);
3. virtual DAA score (`virtual_daa_score`, `:1052`) and sink blue score;
4. the tip set (`tip_hashes`, `:1047`);
5. pruning point and, if available, retention root;
6. `header_count` beside `block_count`.

Agreement should require equal sink and equal virtual parent set, with equal virtual DAA score and blue score as supporting checks, held for 5 s. Report tips-set equality separately, because tips can differ briefly while relay catches up. Keep `block_count` as a descriptive field labelled as a DAA-based estimate. Sink and parent hashes can be stored as per-trial ordinal labels, as the sink labels already are.

## 7. Is n = 3 per engine enough?

No, not for an engine comparison. With censoring, the DK times are 128.8 s, >600 s and >600 s, and the GD times are 255.0 s, 254.7 s and 281.3 s. The DK median is not observed; it is above 600 s if the censored trials never agree, or unknown otherwise. Treating censored trials as agreement at 600 s would understate DK time; dropping them would bias toward the one DK trial that agreed. Agreement counts, 1 of 3 versus 3 of 3, give Fisher two-sided p = 0.4.

What the check does support: in these trials GD reached agreement within 600 s three times, and a 90 s window would have missed all of them. Two DK trials did not agree on counts within 600 s, with the caveat about what the count measures. Keeping 600 s and reporting censoring follows the pre-registered rule.

## 8. Could stopped miners or the settle procedure cause the count difference?

Miners were stopped before settle in every trial, in both engines, and GD agreed in all three trials. So stopping the miners does not by itself prevent agreement. Blocks already in flight through the delay proxy can still arrive during settle, and the observed count drops show that the recorded value moves as virtual changes. The persistent DK differences are one block (DK t2) and up to eight blocks (DK t3), unchanged for hundreds of seconds after the sinks became equal. Nothing in the committed data shows the procedure creating that difference, and nothing rules out a difference in virtual parents or retention state. The procedure does stop recording soon after agreement in the agreeing trials, so stability after agreement is only observed for about 4–5 s.

## 9. Could not verify

- The harness source is not committed; the copy read on the Linux box matches the recorded Amendment 27 harness hash.
- Virtual parents, virtual DAA score, blue score, tips, header count and retention root during settle are not recorded.
- Raw node logs, so the cause of the count drops and of the persistent DK differences is not established.
- The interruption mentioned in the long-settle self-audit is not described in the committed report.
- Whether the integrated harness check exercised gap detection, as opposed to recording sampler timing, exits and events during smoke runs.

## 10. Later commit `d7598fd` (20:45:44 Brussels)

While this audit was being prepared, `d7598fd` added a block-count metric note and Amendment 28. It is outside the targets, and it was read in full.

- The note reaches the same source conclusion: `blockCount` is virtual DAA score minus the retention root DAA score, it can decrease, and equal sinks do not require equal counts because virtual DAA also depends on the virtual mergeset (`consensus/src/processes/difficulty.rs:27-29`).
- It adds that the DK t1 node 2 drop from 1024 to 981 came with a sink-label change from 2 to 4, which the settle series confirms, and that the node was accepting blocks at that time. Those log lines are not committed.
- It says the metric effect is "sufficient to explain" the equal-sink, unequal-count state. That is possible, but not shown: virtual parents were not recorded, so a real difference in stored blocks is not ruled out. The note itself says a body or sync gap is not ruled out.
- Amendment 28 keeps the existing settle rule and adds a secondary measure: header count, virtual DAA score, and tip-set equality. It does not record the virtual parent set, the sink blue score, the pruning point or the retention root. Recording the virtual parent set would show directly whether the nodes differ in virtual parents while sharing a sink.
- Amendment 28 fixes Run 29b at 10 trials per engine with a 600 s settle, and says it uses the uninstrumented kaspad rather than the older Run 29b timer build. That changes the earlier Run 29b timer plan and should be read as a change of that plan, committed before Run 29b.
