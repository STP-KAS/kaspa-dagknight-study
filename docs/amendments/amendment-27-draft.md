# Amendment 27 — DRAFT: CPU confound category and settle criterion before Run 29b

> **DRAFT. Not adopted. Not implemented.** Proposal only, from a read-only review of the existing Amendment 26 data and harness. No new trials were run.
>
> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

## Scope

Source data: Amendment 26 interleaved symmetric 1000 ms repeat, desk, 5 DK + 5 GD, commit `4744d1a`. Harness: `run75_marker_host.mjs`. This draft does not change that result. Under the pre-registered rule the Amendment 26 repeat remains mixed.

## 1. CPU confound

Recorded affinity, desk4: nodes `0x00000F`, `0x0000F0`, `0x000F00` (logical processors 0-11, physical P-cores 0-5). All three private miners and the delay proxy: `0x00F000` (logical processors 12-15, physical P-cores 6-7). Harness mask `0xFFFFFF`.

Miner CPU did not drop while DK node CPU rose. Across 30 s windows, the three private miners together stayed between 2.60 and 3.01 cores in every trial. In the DK windows where node CPU was highest, miner CPU stayed at the top of that range:

| Trial | Window s | Found BPS | Node cores | Miner cores | Host CPU % | Host queue max |
|---|---|---:|---:|---:|---:|---:|
| DK t2 | 90-120 | 6.97 | 8.01 | 2.98 | 82.0 | 16 |
| DK t2 | 120-150 | 8.20 | 8.68 | 3.00 | 85.3 | 11 |
| DK t4 | 180-210 | 7.70 | 7.66 | 2.98 | 80.9 | 3 |
| DK t5 | 180-210 | 7.67 | 7.90 | 3.01 | 81.3 | 8 |
| GD t1 | 180-210 | 8.93 | 0.13 | 2.88 | 49.0 | 0 |

Host CPU during the active window: GD mean 48.3-48.4%, max 50.8%. DK t1 mean 49.2%, max 51.3%, and DK t1 had no block-count stall. DK t2 mean 66.9%, max 90.5%. DK t3 mean 53.2%, max 67.4%. DK t4 mean 65.2%, max 85.8%. DK t5 mean 69.2%, max 87.5%. The public node used about 0.14 cores and the public miner about 7.98 cores in every trial. Host CPU never reached 100%.

Found-rate loss does not line up with the stalls. Inside merged stall intervals versus the rest of the active window:

| Trial | Stall events | Found BPS in stalls | Found BPS outside |
|---|---:|---:|---:|
| DK t2 | 13 | 7.77 | 7.68 |
| DK t3 | 3 | 6.67 | 7.95 |
| DK t4 | 8 | 7.45 | 7.56 |
| DK t5 | 17 | 7.33 | 7.62 |

DK t2, the trial with the highest host CPU, found blocks slightly faster during its stalls than outside them. DK t1 had no stall, and its last 30 s found BPS was 6.93, with node CPU only 0.37 cores. GD t5 had no stall, and its 180-210 s window found BPS was 6.93.

**Reading.** The DK stalls do not look like host starvation caused by DK's own CPU load. Miner CPU on the reserved cores 6-7 did not fall, host CPU peaked at 90.5% rather than saturating, and found-rate dips are modest and not confined to stall intervals. The stalls stay node-state stalls. They should not be moved into a separate "DK-induced host starvation" category on this data. That category is still worth keeping available for a later run that shows miner CPU or found rate falling together with host saturation and the stalls. This review does not show that.

The Amendment 26 found-rate gap remains: median found BPS 7.72 DK versus 8.26 GD. That gap is a rate-matching problem, not evidence that the miners were starved during the stalls.

## 2. Settle

The harness stops the three miners at the end of the active window, before the settle loop. Host-capture records show those miners exiting by planned SIGTERM at about 300.3-300.4 s. The nodes and proxy stay up until about 390.7-390.8 s.

The settle loop then polls `getBlockDagInfo` for up to `SETTLE_MS` (90000). It sets converged only when all three sinks are equal and all three `blockCount` values are equal. Otherwise it leaves `converged = false` and `settle_ms = -1`.

All 10 trials, GD included, returned that failure. During the active window, `sink_agree_pct` was 0 in all 10 trials, and none of the 149 samples per trial had equal block counts on all three nodes. End-of-active block-count spreads were 125, 77, 34, 10, 364, 99, 17, 78, 222 and 91, in run order.

Mining did not continue through settle. The failure is not continuous mining during the settle window.

It is also not only the 1000 ms link delay. Proxy `maxWait` stayed about 1150 ms. After the miners stopped, nodes kept logging accepted blocks that had been found much earlier. In GD, the named hashes accepted after 310 s were all blocks the private miners had found, and the median delay from find to that later acceptance was about 136-178 s. Through the end of settle, each GD node, and each DK t1 node, kept one virtual split point, and that split point was the last block found by that node's own miner. The three split points were different. DK t2, DK t4 and DK t5 did not stay on those last-found hashes, and they still did not show all three nodes on one split point at the end of the logs.

The final per-node sink and block count were not saved, so this review cannot say whether the counts were still unequal at the timeout. The split-point logs show that the three views had not joined by the end of the 90 s window.

**Reading.** The criterion is not unreachable merely because the link delay is 1000 ms, and it is not defeated by mining continuing during settle. It failed because, within 90 s after the miners stopped, the three nodes had not reached one shared sink and one shared block count. On this data the 90 s window is shorter than the observed late acceptance of blocks found 2-3 minutes earlier, at least for GD and DK t1.

## 3. Proposed changes before Run 29b

Proposal only. Do not implement from this draft.

1. **Rate matching, keeping the reserved miner cores.** Keep the private miners and proxy on logical processors 12-15 (P-cores 6-7), separate from the node processors 0-11. Before Run 29b, match found BPS between DK and GD, for example by a miner-side rate cap or template pacing chosen from the Amendment 26 found rates, and record the realized found BPS. Add per-logical-processor CPU to the host capture, so a later stall can be tested directly for starvation on the node processors. Do not treat the Amendment 26 stalls as DK-induced host starvation unless that per-processor evidence appears.

2. **A settle criterion that can succeed at 1000 ms.** Keep stopping the miners before settle. Save each node's sink and block count at the start of settle, during settle, and at the end. Replace the single equality check with a recorded time-to-agreement: the first time all three sinks and all three block counts are equal and stay equal for a short hold, for example 5 s. If that does not happen, record the censored duration and the final three sinks and block counts, instead of only `-1`. Size the settle window from the observed catch-up, not from the 1000 ms link delay. The late GD acceptances were of blocks found about 120-200 s earlier, so a candidate window is several minutes, to be fixed before Run 29b and not tuned after seeing that run. Report agreement and censoring separately from the primary endpoints.

## Status

DRAFT. Not approved, not implemented, and not a change to Amendment 26 or to Run 29b until reviewed.
