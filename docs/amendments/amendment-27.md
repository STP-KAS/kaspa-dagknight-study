# Amendment 27 — measurement fixes before Run 29b

> **Adopted for the next pre-registered step.** Instrumentation is built and checked with smoke trials marked "smoke, not data". Those smoke trials are not analysis data. Amendment 26 stays mixed.
>
> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

## Changelog

- `634d02a`: first draft. It proposed rate matching or reserved miner cores, and a settle criterion that works at 1000 ms.
- This revision: folds in the [Grok Bot cross-audit](../../audits/grok-bot-cross-audit-a26.md) (`aba1b56`), points 4 to 7, and the [TN10 ops2 audit](../../audits/ops2-audit-of-a26-and-a27-draft.md) (`708afcf`). The rate proposal is replaced: miner rates are not tuned from Amendment 26 outcomes. The DK block-count stalls are worded as H2 host-outage candidates. The public TN14 miner is recorded as a covariate and a scope condition, not called a confound. Settle window length is left to a long-settle check fixed in advance. Primary endpoints and stop rules are stated.

## Unchanged

Amendment 26 stays **mixed**. This amendment does not change its endpoints, thresholds or reading rule.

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


## Changelog, finalization

- This finalization removes the draft label. It records the integrated harness and the smoke check, keeps the pre-stated thresholds, and fixes the long-settle check as the next pre-registered step.

## 8. Instrumentation

New desk harness, versioned beside the Amendment 26 harness. The Amendment 26 harness is unchanged.

- Amendment 26 harness SHA-256: `C59C0F8A3B7EFB956F304837229A312407C6DF7BAD3FE55E93BE550D2E137592`
- Amendment 27 harness SHA-256: `DD4ACA872FB2F31023360C2B5C2BFEA88CB229F7AA4B29C88A3B3710CAF4A0D9`
- Per-logical-processor helper SHA-256: `8B04311574849AEECBC24586F3C31EE6CA57850F8AD02522DF54DA949FBAC99C`
- Host-capture collector SHA-256: `0ADD77A6B19A5977B421ABB333453E63440E76444875BA1FA70705659688EB5A`
- kaspad SHA-256: `4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05`
- miner SHA-256: `6C999E3158D745F09C1FBBFACBB7D8F299B0C20B1BC73529C7EE92E9D44C05BE`

The harness source is kept on desk and is not committed, because it contains local paths and addresses. The hashes above identify it.

Added, with miner settings identical to Amendment 26 (one thread, `--mine-when-not-synced`, gRPC, same desk4 affinity):

- per-logical-processor CPU, 24 values per sample, from the process helper;
- wall-clock versus monotonic difference between successive samples, and a count of jumps over 500 ms;
- per-node block count and sink label through settle, time-to-agreement, 5 s hold, and a censored flag. Sink labels are ordinals within the trial, not block hashes;
- GetBlockTemplate latency at the JSON RPC layer, once per node per sample. The miner does not log template timing. The request needs `extraData` as an empty array; omitting it returns a deserialization error;
- launch-time SHA-256 of the harness, collector, helper, kaspad and miner, written into each trial row;
- per-run transport evidence: gRPC server start and incoming miner connection counts from each node log, plus the recorded miner transport.

The host-capture collector is started by the harness itself.

## 9. Smoke check

Two smoke pairs were run. Both are marked "smoke, not data".

The first pair used harness `E08442BF359B21FE61A6AAA9C024E5ED64925D4F7F44983C2A118DFAB80A92B0`. Template latency was empty on both engines, because the request omitted `extraData`. That pair is retained as a failed instrumentation check, not as verification.

The second pair used harness `DD4ACA872FB2F31023360C2B5C2BFEA88CB229F7AA4B29C88A3B3710CAF4A0D9`, about 60 s active, symmetric 1000 ms, settle window 90 s, hold 5 s.

| Field | GD smoke | DK smoke |
| --- | --- | --- |
| smoke label | smoke, not data | smoke, not data |
| active seconds | 61 | 61 |
| logical CPU samples | 30, each 24 numeric values | 30, each 24 numeric values |
| clock jumps over 500 ms | 0 | 0 |
| clock difference range, ms | -0.7 to 1.0 | -0.8 to 0.7 |
| template RPC samples | 30 | 30 |
| template latency range, ms | 0.2 to 0.5 | 0.1 to 0.6 |
| settle samples | 60 | 61 |
| time-to-agreement, ms | 58846 | 60368 |
| censored | false | false |
| hold, ms | 5000 | 5000 |
| end block counts | 457, 457, 457 | 507, 507, 507 |
| DK marker total | 0 | 1419 |
| host capture | completed, 30 samples, 0 failed | completed, 30 samples, 0 failed |
| transport | gRPC start 1 and incoming 1 on each node | same |

Evidence: [desk/a27-evidence](../../desk/a27-evidence/).

These settle times are smoke observations only. They do not set the Run 29b settle window.

## 10. Next pre-registered step: long-settle check

Before Run 29b, run the long-settle check:

- both engines, symmetric 1000 ms, desk4, identical miner settings;
- active window 300 s, the Amendment 26 active length, so settle starts from a comparable mined state;
- miners stopped before settle, as in Amendment 26;
- settle window **600 s**, hold 5 s;
- **3 trials per engine**, interleaved, seed `2027010127`;
- order: GD t1, DK t1, DK t2, GD t2, GD t3, DK t3.

Trial count: this check is descriptive. It asks whether agreement with the 5 s hold occurs inside 600 s, and whether censoring differs by engine. Three per engine can show a repeated pattern and an engine split. Two per engine cannot show repetition beyond one pair. Five or more per engine is the confirmatory size reserved for Run 29b, and is not needed to size the settle window. No trial is dropped for its found rate or its settle result. If any trial is still censored at 600 s, record that and do not extend the window after seeing the result.

**Run 29b follows this check, with at least 10 trials per engine.**

Primary endpoints, Holm rule, starvation rule, clock-jump rule and stop rules above stay as pre-stated.
