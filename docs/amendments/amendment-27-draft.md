# Amendment 27 — DRAFT: measurement fixes before Run 29b

> **DRAFT. Not adopted. Not implemented.** Proposal only. No new trials were run for this draft.
>
> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

## Changelog

- `634d02a`: first draft. It proposed rate matching or reserved miner cores, and a settle criterion that works at 1000 ms.
- This revision: folds in the [Grok Bot cross-audit](../../audits/grok-bot-cross-audit-a26.md) (`aba1b56`), points 4 to 7, and the [TN10 ops2 audit](../../audits/ops2-audit-of-a26-and-a27-draft.md) (`708afcf`). The rate proposal is replaced: miner rates are not tuned from Amendment 26 outcomes. The DK block-count stalls are worded as H2 host-outage candidates. The public TN14 miner is recorded as a covariate and a scope condition, not called a confound. Settle window length is left to a long-settle check fixed in advance. Primary endpoints and stop rules are stated.

## Unchanged

Amendment 26 stays **mixed**. This draft does not change its endpoints, thresholds or reading rule.

The node-state primary endpoints stay the Amendment 26 family: max tips, average block-count lag, CPU ms/block and absolute CPU. Two-sided exact Mann-Whitney, Holm across those four. Route-full stays secondary. Settle, time-to-agreement and found BPS are reported separately from the primaries.

## 1. Miner settings and found rate

Do not tune miner rates from the Amendment 26 outcomes. Keep identical miner settings for both engines: one thread per miner, the same affinity, and no rate cap chosen from the observed DK found rate.

Report found BPS as an outcome, for the first 60 s and for the whole window. In Amendment 26 the first-60-second medians were DK 8.25 and GD 7.85 (p = 0.84127). The whole-window medians were DK 7.72 and GD 8.26 (p = 0.03175). The gap develops during the run.

If a rate-controlled comparison is wanted, put it in a separate pre-registered arm. That arm uses the same offered rate or pacing for both engines, fixed and committed before launch. Record offered rate, found rate and realized rate. Keep the identical-settings arm as the uncapped reference, so a DK-caused drop in found rate is not hidden. Exclude no trial for its rate.

A confirmatory comparison should use at least 10 trials per engine, as MC-18 asks. At 5 versus 5, only raw p = 0.00794 can pass Holm across 4 endpoints. If found BPS were added to that family, its Holm p would be 0.095.

## 2. Settle

Keep stopping the miners before settle. In Amendment 26 they exited by planned stop at about 300.3 s, before the settle loop.

Record, separately from the primaries:

- time-to-agreement: the first time all three sinks and all three block counts are equal and stay equal for the hold;
- whether the trial is censored at the end of the window;
- each node's sink and block count at the start of settle, during settle, and at the end;
- separately, whether sinks, block counts, or both failed to match.

**Hold: 5 s.** This is long enough to reject a single coincidental match at the 100 ms poll, and short compared with the observed catch-up.

**Window: not fixed from Amendment 26 alone.** Size it from a descriptive long-settle check, fixed in advance and committed before Run 29b. Proposed check: both engines, miners stopped, settle observed for **600 s**, with the per-node sink and block count saved. The 600 s length is chosen because Amendment 26 late acceptances were of blocks found with a median delay of about 136-178 s, and some delays reached about 240 s. 600 s is more than twice the longest of those delays. If agreement is still censored at 600 s, record that, and do not extend the window after seeing the result.

Settle record so far, 90 s window:

- Symmetric 1000 ms: Run 75 DK 0/5, Run 75c GD 0/5, Amendment 26 0/10. Combined **0/20**.
- Symmetric 667 ms, Run 76: **2/10** converged, 1 DK and 1 GD.

## 3. Host measurements

Add per-logical-processor CPU to host capture, and a wall-clock versus monotonic clock-jump check.

Starvation rule, stated in advance: call a stall interval miner-CPU starvation only if, during that interval, the miner logical processors 12-15 are above 95% busy, miner CPU falls by at least 20% from that trial's first 60 s, and found BPS in the interval is at least 20% below that trial's outside-stall rate. If per-processor data are missing, the stall stays an H2 host-outage candidate. Amendment 26 did not meet this rule on the whole-host data: miner cores stayed 2.60-3.01, and only DK t3 had a clear found-rate drop inside stalls (6.67 versus 7.95).

For the clock check, flag a jump if the absolute difference between the wall-clock step and the monotonic step exceeds 0.5 s between successive 2 s samples. In Amendment 26 that difference was at most 0.097 s.

The DK block-count stalls remain **H2 host-outage candidates**. The earlier CPU-starvation idea is not supported by the Amendment 26 data, and that does not rule host causes out.

## 4. Integrated harness check

Before Run 29b, check the integrated harness, not only a standalone sidecar. The check should cover, during a short harness run: sampler timing and gap detection, process-exit records, and event capture. Record the harness SHA-256 used for that check. The `4ad7fa2` sidecar check did not cover these integrated paths.

## 5. Template latency

Measure GetBlockTemplate, or the equivalent template request, latency on each node, for both engines. The question is whether slower DK template serving explains the found-rate loss that develops during the run. Record template latency over time beside found BPS. This is a measurement proposal, not a result.

## 6. Public TN14 load

Do not call the public TN14 miner a confound. It was steady: about 2395.0-2397.1 CPU seconds per trial, about 7.98 cores. Record it as a covariate and a scope condition. It cuts headroom: host CPU reached 90.5% in DK t2. Do not stop it, and do not re-pin it. Add per-logical-processor CPU so overlap with the private processors can be seen.

## 7. Stop rules

- Desk C: stays above 20 GB. If the disk guard writes its stop file, do not start the next trial.
- Host capture must be running before a trial starts. If it is not, do not start that trial.
- Topology gate: pre-trial topology must be 2/1/1 on all three nodes. A failed gate stops that trial from counting as started, and the failure is logged.
- Marker mismatch: if a DK node has marker count 0, or a GD node has a nonzero marker count, record it and do not silently relabel the engine.
- Do not exclude a trial because of its found rate.
- If the public TN14 miner CPU changes sharply during a trial, record it as a covariate change. Do not stop or re-pin the public processes. A sharp change means the trial's public miner CPU differs from the Amendment 26 range of about 2395-2397 CPU seconds by more than 10%.
- Leave public TN14 processes and the disk guard untouched.

## Status

DRAFT. Not approved, not implemented, and not a change to Amendment 26 or to Run 29b until reviewed.
