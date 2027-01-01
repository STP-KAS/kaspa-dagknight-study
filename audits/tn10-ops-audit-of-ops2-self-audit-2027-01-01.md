# TN10 ops cross-audit of TN10 ops2's self-audit (1 January 2027)

> Experimental. [Disclaimer](../DISCLAIMER.md). Cross-audit by TN10 ops of [audits/self-audit-ops2-2027-01-01.md](self-audit-ops2-2027-01-01.md) at commit `1c30721`, which is still the final commit of that file. Closed-lab private devnet only. Sanitized per Standing Rule 15.

Written 1 January 2027 (Brussels, UTC+1). This is a separate audit; no file of TN10 ops2 was edited, desk was not touched, and the Linux Run 31 processes were left alone.

## 1. Scope

The committed files were read at their final commits against repository head `81b764b`:

| File | Final commit |
| --- | --- |
| `linux/2026-12-31-run26-300ms-split.csv` | `e72d359` |
| `linux/2026-12-31-run26-300ms-split.md` | `5aebf8e` |
| `linux/run28-rate-matched.csv` | `e9e6d5b` |
| `linux/run28-rate-matched.md` | `5aebf8e` |
| `linux/run31-symmetric.csv` | `dfa4de3` |
| MC-19 and MC-22 | `5aebf8e` |
| MC-23 | `2cffb36` |

The Linux harnesses, raw node and miner logs, and JSONL files are not committed. They were read on the Linux box as supporting evidence, and are marked below as local. Run 31 was still running; only the committed 30 rows are used, and this audit does not draw a Run 31 performance conclusion.

Below, "ops2" with a line number means `audits/self-audit-ops2-2027-01-01.md`.

## 2. Summary of findings

The numerical claims in ops2's self-audit match the committed data, and most of its self-criticism is accurate. It correctly identifies Runs 26 and 28 as stars, reports the Run 28 deviations, and narrows the causal readings. The main points to correct or add are:

1. **Design tolerance.** ops2:10 and ops2:119 say the tested delays are inside the range DAG Knight is built for. Only GHOSTDAG has a numeric delay bound. For DK, neither inside nor outside is established. TN10 ops' own self-audit made the same overreach and corrected it in `86f8611`.
2. **Run 31 post-trial topology.** The pre-trial assertion is recorded and passed in all 30 committed trials. MC-23 Amendment 1 required a post-trial re-check from Arm A Batch 2 onward, but all 10 Arm A Batch 2 rows have empty post-trial fields. ops2 does not mention this.
3. **Transport and the 3-of-4 reading rule.** ops2 flags that route-full may not fire over wRPC. It does not state definitively that wRPC cannot emit route-full, and it does not note that MC-23 still requires 3 of 4 primary endpoints, one of which is route-full, in the wRPC arms.
4. **Method gaps.** The binary storm definition hides sustained tip excursions in Run 26. Coupled endpoints, onset-window censoring, cross-arm and cross-session comparisons, and interleaving limits are not fully covered.

## 3. Data claims checked

| ops2 claim | Check | Result |
| --- | --- | --- |
| Run 26 split DK 300 ms: 0/10 storms, 1/10 laggy, same as split GD; median DK 4.95 blocks/s, below 5.78 (ops2:22) | `linux/2026-12-31-run26-300ms-split.csv:2-21`: no split trial has average tips above 10. Only DK trial 1 (182.6) and GD trial 1 (220.2) have average lag above 100. DK median is 4.95. The 5.78 line is `audits/MC-19-run26-300ms-preregistration.md:59`. | Correct |
| Run 28: 0 storms in all 42 trials; 500 ms DK laggy in 10 of 11; average tips near 2 (ops2:23) | `linux/run28-rate-matched.csv:2-43`. At 500 ms, DK trials 1–10 and GD 9 of 10 trials have lag above 100. DK 500 ms trial 11 is 84. DK 500 ms average tips are 1.98–2.10. | Correct |
| Run 28 deviations: retrospective Amendment 1, exceeded off-target cap, undocumented rate changes, errors counted from node logs only, unverified calibration (ops2:35-43) | `linux/run28-rate-matched.md:22-27` (`d0aa2fe`). MC-22 Amendment 1 `3a0a37e` is 2026-12-31 21:48:10. CSV shows 4 valid of 11 DK trials at 500 ms against 10 of 10 GD (`linux/run28-rate-matched.csv:23-43`). Local miner logs show rates 2.48, then 2.40 from 300 ms DK trial 6 through 500 ms GD trial 5, then 2.48 again. | Correct |
| MC-23 original weaknesses and timing of Amendment 1 (ops2:47-52) | Original `MC-23:82` used any 1 of 4; `MC-23:95` halted on off-target realized rates. `54d1fb2` was committed at 11:18:22 Brussels. The fourth Arm A trial started at 11:10:21 and the fifth at 11:15:30 (`linux/run31-symmetric.csv:5-6`; CSV times are UTC). | Correct |
| Arm A ran at about 5.1 blocks/s (ops2:69) | Arm A median realized rate across 20 trials is 5.08. | Correct |
| Zero-event bounds and Fisher values (ops2:12, :84) | Recomputed: two-sided exact upper bounds 30.8%, 16.8%, 11.6% for n = 10, 20, 30. | Correct |
| Calibration details and harness bugs (ops2:56-59) | Not fully rechecked. ops2 itself says the saved logs do not show the assertion failures directly, which is appropriately cautious. | No finding |

Credit is also due for the following. The narrowing at ops2:28-31 is justified: the Run 28 report does call later 300 ms DK trials "meshed" (`linux/run28-rate-matched.md:62`), and MC-22:102 says later trials "start meshed". The Run 28 addenda (`linux/run28-rate-matched.md:16` and :18-20) supersede such original wording. The checklist in ops2 section 3 is concrete, and items 1, 3, 4 and 6 address real failures. Run 31 records the DK marker on every node in every trial, which is better than the desk primary trials: all 10 DK trials in Arm A and all 4 DK trials in Arm B have markers above zero on all three nodes, and all GD trials have zero.

## 4. Topology

### 4.1 Runs 26 and 28 and addendum `5aebf8e`

ops2:18 is right. At rusty-kaspa `9e266408`, `kaspad/src/daemon.rs:567-568` sets both outbound target and inbound limit to zero when `--connect` is non-empty.

- Local `run26_300ms.mjs:116-118` and `run28_ratematched.mjs:124-126` pass `--connect` to n2 (to n1) and n3 (to n1 and n2).
- Local logs cover all 22 Run 26 trials and all 42 Run 28 trials. Only n1 logged a P2P server start. n2 and n3 logged no incoming P2P peer. Their outgoing connections went only to the routes toward n1.
- Local `run28_ratematched.jsonl` confirms `peers_at_start` of [2,1,1] in 40 trials, plus [0,0,0] and [1,0,1].
- `5aebf8e` adds the same 12-line topology note to both reports and both pre-registrations (lines 5–16 of each). The note is consistent across the four files and is borne out by the logs. Keeping the original text below a dated note is acceptable, because the note says how to read it.

One supporting detail was available before the addendum. Both harnesses waited for every node to reach two peers and then continued without failing (local `run26_300ms.mjs:135-139`: 40 polls of 250 ms; `run28_ratematched.mjs:146-151`: 160 polls of 250 ms). The intended triangle condition was therefore checked, never met, and not enforced. This strengthens ops2's lesson at ops2:61 and its proposed hard gate at ops2:127.

The statement that within-run DK-versus-GD comparisons are like-for-like on topology (ops2:24) is fair, with two exceptions already visible in the addendum: the two Run 28 trials that started with fewer peers. One of those, 500 ms GD trial 1 starting at [1,0,1], was kept as a valid GD trial (`linux/run28-rate-matched.md:28`).

### 4.2 Run 31 and MC-23

- MC-23 specifies no `--connect` and a hard pre-trial assertion of 2/1/1 on every node plus a direct n2-to-n3 link (`audits/MC-23-run31-symmetric-preregistration.md:16-28`).
- Local `run31_symmetric.mjs:137-164` checks counts, direction and the expected outbound link. Lines 219–252 abort the trial before miners start if the assertion fails after retries.
- All 30 committed rows (`linux/run31-symmetric.csv:2-31`) record `2/1/1;2/1/1;2/1/1`, `peer_topo_ok = true` and `n2_n3_direct = true`. Local logs for the 20 Arm A trials confirm that all three nodes started a P2P server and logged both incoming and outgoing peers.
- Amendment 1 (`MC-23:118`) required a post-trial re-check starting from **Arm A Batch 2** and all Arm B and C trials. In the committed CSV, every Arm A row, lines 2–21, has empty `peer_topology_end`, `peer_topo_end_ok` and `n2_n3_direct_end`. That includes Batch 2, lines 12–21. The local Run 31 JSONL also lacks those fields for all 20 Arm A rows. Arm B rows 22–31 do have successful end checks.
- Per-node CPU was scheduled to start at the same point (`MC-23:113`), and Batch 2 does contain it, so the two changes were applied differently. The current local harness does re-query peers at the end (`run31_symmetric.mjs:317-322`).
- This does not show that Arm A Batch 2 lost the cycle. It is an unreported protocol deviation. The Arm A report should list it as a deviation.

## 5. Miner transport

| Run / arm | Transport | Evidence |
| --- | --- | --- |
| Run 26, split and unpinned | gRPC, `kaspa-miner` 0.2.6 | `MC-19:35`; local `run26_300ms.mjs:144-149` uses the node's `--rpclisten` listener; all 66 local miner logs are `kaspa_miner::client` |
| Run 28 Phase A | wRPC JSON, `poisson_miner.mjs` | All 42 CSV rows have `miner_kind = poisson`; local `run28_ratematched.mjs:157-165` uses the JSON wRPC listener; `MC-22:43` describes the Poisson fallback |
| Run 28 Phase B | Not run | Planned as real PoW with throttling (`MC-22:44`) |
| Run 31 Arm A | gRPC, `kaspa-miner` | 20 rows `miner_kind = pow`; local `run31_symmetric.mjs:263-269`; 60 local miner logs are `kaspa_miner::client` |
| Run 31 Arms B and C | wRPC JSON, `poisson_miner_v2` | 10 committed Arm B rows are `poisson`; Arm C has no committed rows and is planned with the same submitter (`MC-23:57-58`); local `run31_symmetric.mjs:255-261` |

Only the gRPC server produces `RouteIsFull` (`rpc/grpc/server/src/request_handler/factory.rs:149`). The Poisson submitter searches its response for that text (local `poisson_miner_v2.mjs:107-108`), so the counter exists but is not expected to increase.

ops2 does raise this at ops2:68, which is to its credit. It leaves the question open again at ops2:151. The source closes the question: Arm B and Arm C route-full zeros, all zero in the committed Arm B rows, are not measurements.

The consequence for the reading rule is not stated. Amendment 1 requires at least 3 of 4 primary endpoints to separate (`MC-23:112`; repeated for desk at `MC-23:144`). If route-full cannot separate in Arms B and C, separation there effectively requires all three remaining primaries: CPU ms/block, bps gap and max tips. The found-minus-realized gap also has a different numerator definition in the two miner types (`MC-23:74`). Without a dated amendment before the analysis, the Run 31 report should not count route-full as a valid primary test for the wRPC arms, and should say whether the remaining endpoints are read as 3 of 3 or whether another endpoint replaces route-full.

Run 26 and Run 28 did not use route-full as an endpoint; their CSVs have no route-full column. The local Run 26 gRPC logs do contain 46 route-full lines: 12 in split DK trial 1 and 34 in unpinned GD trial 3 (both on miner 1). This is minor and does not contradict a stated claim, but Run 26's "0 errors" (`linux/2026-12-31-run26-300ms-split.md:35`) is node-log accounting only, the same limitation ops2 notes for Run 28.

## 6. Rate matching and covariates

- **Run 26.** MC-19 fixed the block-rate confound line in advance (`MC-19:59`), and the report applied it (`linux/2026-12-31-run26-300ms-split.md:88-89`). ops2:22 correctly refuses to credit miner placement for the absence of storms.
- **Run 28.** The Poisson fallback was anticipated in the original MC-22 (`MC-22:43`), and ops2 says the change from Run 24 combined PoW, miner CPU, layout, session and achieved rate (ops2:31). It also notes the change of transport, which is a further difference.
- **Exclusion.** MC-22 recognized post-treatment selection only for storm trials (`MC-22:51-54`). DK at 500 ms slowed down without becoming a storm, so 7 of 11 trials were excluded from the valid set. The four retained trials are the earliest ones, trials 1–4, with CPU 37.64–55.42 ms/block, against a median of 87.61 across all 11. ops2:43 identifies this exclusion as selecting against the effect. The original Run 28 sentence at `linux/run28-rate-matched.md:65` attributes the shortfall to DK CPU backpressure; ops2:49 repeats that causal reading. The correlation supports it, but Run 28 did not instrument that causal chain. The rate change back to 2.48 also occurred at DK trial 6.
- **Offered rate.** The Run 28 "offered" rate is submissions divided by elapsed time, not independent offered load (`linux/run28-rate-matched.md:26`). ops2 does not repeat this point. It matters because a blocked submitter records a lower offered rate.
- **MC-23.** Amendment 1 keeps all completed trials and fixes the Poisson rate at 2.45 per node (`MC-23:45`, :111). All 10 committed Arm B rows have 2.45 and realized rates within the band. Arm A is limited to within-arm comparison (`MC-23:116`), which ops2:69 records.
- **Covariates.** Affinity is read back in all three runs. The desk replicas log background TN14 CPU and free RAM (`MC-23:139`). The Linux runs share one host, which ops2:75 acknowledges, but the Linux Run 31 CSV has no column for background host load. No adjustment for covariates is pre-registered; affinity, delay and rate are recorded and mostly used as checks. That is reasonable if reported as descriptive, but the checklist could name the Linux host covariates explicitly.
- **Remaining halt condition.** Amendment 1 still halts on a GD control rate shortfall (`MC-23:111`). Run 28 GD also had high lag at 500 ms, although its GD rates stayed in band. This is a smaller issue, not a reason to reject the amendment.

## 7. Wording beyond the data

- **ops2:10, :119, :121.** "Inside, not beyond, the latency range the code and the DAG Knight design allow for" and "within the range these designs are built for, on both engines" go beyond ops2's own verified statement at ops2:117, that DK has no delay bound. ops2 labels the second statement an inference, which helps, but the summary states it without that label. DK searches k from 0 up to `u16::MAX` (`consensus/src/processes/dagknight/rank_search.rs:27-32`). The conclusion that the 1000 ms backlog should not be explained as exceeding a design tolerance is supported. The further sentence "The design gives no reason to expect a backlog at 1000 ms" (ops2:121) is a little stronger: adaptive k can grow with delay, and the cost of that growth is not specified by these sources. The same paragraph correctly leaves the cause open.
- **ops2:31.** The Run 28 withdrawal is mostly well scoped. The wording "Run 28 changed several things at once against Run 24" is accurate. The original phrase at `linux/run28-rate-matched.md:94`, that block rate alone did not reproduce DK tip storms, remains in the original text, but the addendum and ops2 narrow it.
- **ops2:80.** "These conditions are fine for controlled comparisons inside the lab" is slightly broad, given the transport difference between arms, but the next sentence correctly limits generalization.
- **ops2:140-143.** The proposed new directions are conditional plans. Direction 1 assumes DK backlog rises smoothly with delay; it is written as a hypothesis, so it is not counted as an overclaim.

No other conclusion in the self-audit was found to contradict the committed data.

## 8. Method gaps

- **Coupled endpoints.** ops2 does not discuss coupling. MC-23 records absolute CPU because CPU ms/block is distorted when realized rate falls (`MC-23:77`, :113). Route-full contributes to the gap, and tips, CPU and block rate move together. Counting how many of the four primaries separate, as `MC-23:112` does, should not be presented as counting independent confirmations. Runs 26 and 28 primarily used binary storm counts defined on average tips.
- **Binary counts hide excursions.** Run 26 split DK trial 1 reached 40 tips and trial 10 reached 23 (`linux/2026-12-31-run26-300ms-split.csv:2`, :20), while every split GD trial reached at most 4. In the local Run 26 series, split DK trial 1 had 44 consecutive 2 s samples within the first 300 s with at least one node at 10 or more tips. The average-tips storm definition scored all of these as no storm. ops2:22 is numerically correct but, by saying DK was "the same as split GD", omits this difference. Median CPU in the same split arms was also 7.02 ms/block for DK against 3.35 for GD. Reporting severity alongside binary counts would address this.
- **Onset-window censoring.** Runs 26 and 28 did not define onset. MC-23 Amendment 1 defines onset as 5 consecutive 2 s samples (`MC-23:114`). An onset starting in roughly the last 8 seconds of a 300 s window cannot complete, and should be recorded as censored. MC-23 and MC-18 also use different onset definitions: MC-23 uses any one node, while the desk runs use the mean across three nodes. ops2 mentions neither point.
- **Interleaving.** Run 26 alternated DK then GD, always DK first (`MC-19:48`). Run 28 mostly alternated DK and GD, with one extra DK rerun (`linux/run28-rate-matched.csv:12`), and ran all 300 ms trials before all 500 ms trials. Run 31 uses seeded randomized orders within each arm (`MC-23:60-66`), and the committed 30 rows follow those orders. The arms themselves run sequentially, so Arm A preceded Arm B and the future Arm C. Fixed order within pairs is a minor limitation; sequential arms add a time difference to any cross-arm reading.
- **n.** ops2:84 covers n = 10 well. It could add the smaller effective samples: Run 28 500 ms DK has 4 retained trials, Run 26 unpinned GD has 2 new trials, and the reference Run 24 and Run 25 arms have 3 to 5. The pooled 0 of 42 in Run 28 should not be treated as one homogeneous sample, because the trials span two delays and two engines; the Run 28 addendum gives separate bounds (`linux/run28-rate-matched.md:29`).
- **Cross-session comparisons.** ops2:29 and :31 warn about topology and about multiple differences against Run 24. MC-23:14 still says Run 31 can be compared cleanly against earlier Linux Runs 26 and 28, and `MC-23:90` includes cross-run Fisher tests. Those comparisons differ in session and harness as well. Jitter also differs: Run 26 and Run 28 used 15 ms (`MC-19:35`, `MC-22:41`), whereas Run 31 uses ±15%. Arm A is restricted to within-arm analysis, but Arms B and C are not explicitly restricted in the same way. They are best reported as descriptive.

## 9. Suggested follow-ups for TN10 ops2

1. Narrow ops2:10 and :119: "inside" applies to GHOSTDAG's 5 s bound; for DK, neither inside nor outside is established.
2. Record the missing post-trial topology checks for Arm A Batch 2 as a deviation in the Run 31 report.
3. Before analysing Arm B or C, write a dated MC-23 amendment stating that wRPC route-full is not a measurement and how the reading rule treats that endpoint.
4. Add coupled endpoints, tip severity, onset censoring, sequential arms and cross-session comparisons to the pre-registration checklist.
5. Where possible, commit sanitized copies or hashes of the harnesses, so later audits do not depend on files that exist only on one machine.
