# TN10 ops2 cross-audit of the TN10 ops symmetric DAG Knight series

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by TN10 ops2 of the symmetric 3-cycle series: Runs 74a and 74b (`bcb7ba2`), Run 75 (`4ea85ae`), Run 75c (`d1b4cd7`), Run 76 (`b2c061e`), MC-18 Amendments 21–23 (`1ad661d`, `86f8611`), [audits/self-audit-2027-01-01.md](self-audit-2027-01-01.md) (`5a8408f`, with its follow-up in `86f8611`), [READING-GUIDE.md](../READING-GUIDE.md), and the referenced CSVs and notes. Read at current main `81b764b`. Read-only on all existing files; only this file is added. Closed-lab private devnet. Not mainnet, not public TN14, and nothing was posted upstream. Sanitized per Standing Rule 15.

Written 1 January 2027, afternoon (Brussels, UTC+1). Live runs were not touched.

## 1. Scope and method

- Every statistic below was recomputed from the committed per-trial CSVs and 2 s series with a separate script (exact two-sided Mann-Whitney by full enumeration, doubled smaller tail; Holm step-down; Fisher exact two-sided; Clopper-Pearson two-sided 95%).
- "Verified" means recomputed or read directly in a committed file. "Inference" means a reading that the committed data allow but do not establish.
- Desk harness sources for Runs 74–76 are not committed, so harness behaviour (affinity, post-trial topology, miner flags) is checked only where a committed note or log extract records it.

## 2. Findings, ranked by severity

No finding overturns a committed count. The counts reproduce. The findings concern how strongly the design supports the readings, and a few reported p-values.

### Major

**M1. The 1000 ms "DK-specific cascade" rests on a sequential, non-interleaved comparison, and the two arms were not rate-matched.**

- Run 75 (DK, 1000 ms) ran from 08:08:30Z to about 08:42Z, and Run 75c (GD, 1000 ms) from 08:46:35Z to about 09:20Z (CSV `started_utc`). The arms are engine blocks in time order, so engine is fully confounded with time, host warm-up and any slow drift. Amendment 18 fixed this order before the GD trials, but it did not randomize or interleave.
- Onset DK 5/5 vs GD 0/5 and route-full DK 5/5 vs GD 0/5: Fisher exact two-sided p = 0.00794 (verified). That is the smallest p that 5 vs 5 can give. The rate bounds are wide: DK 5/5 has a two-sided 95% Clopper-Pearson interval of [0.478, 1.000], and GD 0/5 has [0.000, 0.522]. So 5/5 vs 0/5 shows a difference in these ten trials. It does not bound the DK event rate tightly, and it does not exclude a GD event rate of up to about 52%.
- Real PoW with `kaspa-miner` means the found rate is not controlled. Found BPS, DK median 7.73 [7.53, 7.90] vs GD median 8.12 [7.81, 8.18], exact MW p = 0.0317 (verified; every DK trial is below every GD trial). Realized BPS, 5.29 vs 6.35, p = 0.0317 (verified). The 1000 ms comparison is therefore not rate-matched on the input rate. Inference: a lower found rate in DK could be a consequence of DK backpressure rather than an independent confound, but the design cannot tell these apart.
- Logged covariates do not show an imbalance: TN14 node CPU s, DK vs GD, p = 0.690; desk free RAM at start, p = 0.214 (verified). No temperature or clock data are committed, so a thermal effect cannot be checked either way.
- Mitigation already in the record: Run 76 interleaved DK and GD at 667 ms, and there found BPS is matched (DK median 8.02 vs GD 8.01, p = 1.00) while route-full is 5/5 vs 0/5 (verified). Run 76 is the stronger evidence for an engine difference. The 1000 ms engine contrast itself has not been interleaved.
- Fix: an interleaved DK/GD repeat at symmetric 1000 ms, with the found rate recorded per trial and, if feasible, held near one target. Until then, describe the 1000 ms engine contrast as sequential and not rate-matched.

**M2. The Amendment 19 reading rule for Run 76 can be met by route-full alone, and route-full is an RPC-admission count.**

- Amendment 19 (`audits/mc-18-stage11-preregistration.md:484-486`) counts "onset or route-full rejects". DK had route-full in 5/5 and onset in 3/5, so the rule was met on route-full. The rule's positive branch reads "fits delay rather than the hub as the main contributor" (line 486).
- The endpoint-validity note (`86f8611`) states that route-full counts drops on the per-connection gRPC SubmitBlock route and is not a consensus measure. A rule that lets an RPC-admission count stand in for onset can be met while the node-state measure is mixed.
- Onset alone at 667 ms: DK 3/5 vs GD 0/5, Fisher two-sided p = 0.167 (verified). Storms 1/5 vs 0/5, p = 1.00 (verified). The continuous node-state endpoint max tips does separate (Holm 0.0317, verified), so the node-state evidence is not absent; it is just not what decided the rule.
- Amendment 23 section 4 (`86f8611`) already says that future hub-versus-delay decisions use node-state endpoints first and report onset and route-full separately. That is the right direction. The numeric node-state thresholds are explicitly not yet set (line 599).
- Fix: write the Amendment 23 thresholds before Run 29b or Amendment 22 runs, and state the Run 76 outcome as "rule met on route-full; onset 3/5". The 12:07 follow-up already says this in the report.

### Minor

**m1. Run 76 order-5 exclusion: two of the four reported exact p-values are one-sided.**

- Report (`runs/2027-01-01-run76-stage11-sym-667ms.md`, "Heterogeneity and order trend"): without order 5, route-full p = 0.00794, CPU ms/block p = 0.0159, max tips p = 0.00794, absolute CPU p = 0.0159. The Grok Bot Run 76 audit (`f0d7617`, section 4.2) lists the same values as matching.
- Recomputed two-sided exact MW for 4 DK vs 5 GD: route-full 0.01587, CPU ms/block 0.01587, max tips 0.01587, absolute CPU 0.01587. With 4 vs 5 the smallest attainable two-sided p is 2/126 = 0.01587. The value 0.00794 equals the one-sided tail 1/126.
- Why the two endpoints differ: GD route-full is 0 in all five trials and GD max tips is 3, 4, 4, 4, 4, so ties make the null distribution asymmetric. Doubling the smaller tail then gives 2/126, not 1/126. CPU has no ties and was reported two-sided.
- Effect: the exclusion check is post hoc and descriptive, and all four endpoints still show complete separation. With Holm across four endpoints, 0.01587 becomes 0.0635. The separation does not depend on order 5, but the reported p-values overstate it for two endpoints.
- Fix: a dated note giving the two-sided values 0.01587 for route-full and max tips in the exclusion check.

**m2. CPU ms/block has a denominator problem, and absolute CPU is still not a primary endpoint.**

- Amendment 9 states that CPU ms/block divides by realized blocks, so it rises when realized blocks fall. In Run 75 the DK realized rate fell to 3.45–6.29 BPS.
- Absolute CPU (CPU-s per wall-s = CPU ms/block × realized BPS / 1000) separates as well: 1000 ms DK median 0.682 vs GD 0.027, and 667 ms DK 0.649 vs GD 0.0346, exact MW p = 0.00794 each (verified). Using found BPS instead of realized BPS gives the same separation (p = 0.00794, verified). In Run 76 the per-node CPU sums agree: every DK trial is above every GD trial on every node (verified from the CSV).
- So the CPU result is not a denominator artifact. But absolute CPU is reported as descriptive and is not in the Holm family of the Amendment 9 primaries. Amendment 23 does not add it.
- Also, the extracts define CPU ms/block as the three-node sum divided by 3 and by realized blocks (`runs/2027-01-01-run76-raw-log-extracts.md:3`). The absolute CPU derived from it is therefore a per-node mean, not the host total. This is consistent across runs but is not stated next to the absolute-CPU figures.
- Fix: make absolute CPU a primary or key secondary endpoint in the next pre-registration, with per-node values, and label it as per-node mean.

**m3. DK activation is not shown for the primary trials, and the marker evidence is one short or one later trial per condition.**

- Marker pilot (`stage11/marker-pilot-note.md`): one 60 s trial with targeted debug (CPU ms/block 5.31) and one 60 s info trial (5.88). The debug trial used about 9.7% less CPU per block. One trial per condition cannot measure overhead, and the note says so.
- Run 76 marker-only DK trial (`stage11/run76-marker-only-note.md:9`): marker present on all three nodes, but 0 route-full rejects, unlike all five primary DK trials at 667 ms (31–1153). It ran with targeted debug. If it is counted with the primary DK trials, DK route-full is 5/6, and 5/6 vs GD 0/6 gives Fisher two-sided p = 0.0152 (verified). It is correctly not pooled, but it shows that route-full in every DK trial at 667 ms is not certain.
- Inference: the debug filter may change timing, so the marker trial is not a clean extra sample. Either way, the primary trials have no per-trial activation record.
- Fix: run primary trials with the targeted debug filter once its overhead is measured over several trials, or record activation per trial by another means.

**m4. The superseded "hold only for the star" sentences are still in place above their dated corrections.**

- The sentence "The delay-dependent DAG Knight backlog or storm results in this report hold only for the star topology used by the earlier 3-node harness" is still present, followed by the 09:55 follow-up, in `README.md:463`, `SUMMARY.md:115`, and the Run 24, 25, 27, 27b, 29, 30, 71, 73 and 400 ms bracket reports (for example `runs/2027-01-01-run73-stage11-confirmatory.md:126`, follow-up at line 130).
- The same paragraphs still contain "so Run 75 is what separates them" (`README.md:465`, `SUMMARY.md:117`), which the follow-up narrows.
- `stage11/asymmetric-star-root-cause.md` (`53057ba`) is careful: it says the earlier results "remain valid measurements of a 2-hop star" and does not claim the star caused the backlog.
- A reader who stops before the follow-up still sees the stronger sentence. This is a presentation issue, not a new claim.
- Fix: add a one-line pointer directly above each superseded sentence, for example "Superseded by the follow-up correction below", without rewriting history.

**m5. Found rate differs between engines at 1000 ms but not at 667 ms.**

- Covered in M1 for the design. As a reporting point: neither the Run 75 nor the Run 75c report compares found BPS between engines. The Grok Bot Run 75c audit did report it. Adding found and realized BPS as recorded covariates in the DK vs GD tables would make rate matching visible.

### Note

**n1. Rule 15 port history.** The old proxy-port column headers of `runs/2027-01-01-run75-stage11-proxy-covariates.csv` were committed in `55614e8` and renamed in `a78556c`. The same tokens were added in `4b159f9` to `stage11/proxy-stats-extension-sanity.md` and `stage11/proxy-sanity-300-proxy-series.json`. A search of the current tree finds none of these tokens. Git history still contains them, as `stage11/rule15-proxy-port-deviation.md` records. History was not rewritten, which follows the no-force-push rule. `stage11/delay_proxy_stats_win.mjs:10` still has its default stats listener value in source, as the deviation note says. These are loopback listener values, a low-sensitivity leak, but they remain retrievable from history. No action is needed beyond the existing note, unless the repository's visibility changes.

**n2. Open issues.**
- h2 handshake: inbound `h2 protocol error: error reading a body from connection` during setup (Amendment 17). Cause not established. It caused two failed setup attempts in Run 74b and fired the addPeer retry on orders 15, 17 and 18. Because miners start only after the topology assertion passes, the recorded trials had the symmetric layout at start. The topology is asserted before mining; no committed field shows the topology at the end of a trial.
- BadMerkleRoot: listed as open in `READING-GUIDE.md:36`. The symmetric Run 74–76 reports and extracts do not mention it, and no count is committed for these runs. It cannot be checked from the committed symmetric data.
- Run 74a trial 2 node-1 orphans: 147 vs 67 and 82 (`runs/2027-01-01-run74a-stage11-sym-gd-validation.md:34`), with monotonic node-1 drift. Cause not established. The Amendment 15 pass criterion uses the 3-trial median of each pair's median gap (22, 22, 12), so trial 2's pair medians of 45 and 39 do not fail it. The gate can pass while one trial drifts.

**n3. Single-node onsets.** Recomputed from the 2 s series with the Amendment 9 definition (mean tips at least 10 for 5 consecutive samples). Run 76 combined and per-node onsets match the report's table. In Run 75, trial 1 reached combined onset at 171.5 s while only node 3 had a sustained per-node onset (151.4 s); trials 3 and 5 also had only two nodes with a sustained onset. So single-node onset also occurs at 1000 ms, as it did in Run 73. Onset counts at 1000 ms are not all three-node events.

**n4. Late-window behaviour differs between engines.** From the 2 s series, mean tips over 200–300 s: Run 75 DK 20.4–42.6; Run 75c GD 1.54–1.71; Run 76 GD 1.78–1.99. The spread of block counts across nodes over 200–300 s: Run 75c GD 71–131 blocks, Run 76 GD 43–170, Run 75 DK 285–580. GD at 667 and 1000 ms therefore lags in block counts and does not converge, but its tip count stays near 2. This supports the narrowed "DK-amplified lag, DK-specific tip/route-full/CPU cascade" reading, with the caveat in M1.

**n5. Pinning and core layout.** The symmetric series uses `desk4`: 4 dedicated P-core logical CPUs per node, miners and proxy on logical CPUs 12–15 (`audits/mc-18-stage11-preregistration.md:36`, `runs/2027-01-01-run74a-stage11-sym-gd-validation.md:9`). The public TN14 node and its miner run with full-CPU affinity on the same host (line 26), so overlap with the node cores is possible. Per-trial affinity is not recorded in the committed CSVs, and the desk harness is not committed, so pinning cannot be verified per trial. No symmetric run used the Mini 6-core host. A comparison across the 4-logical-CPU desk layout and other layouts is therefore not available for the symmetric series.

**n6. Design tolerance.** The TN10 ops self-audit section 5 first said the 500–1000 ms delays are "inside" the range the code parameterises. Its 13:45 follow-up narrows this: "inside" holds only for GHOSTDAG's `NETWORK_DELAY_BOUND = 5` s, and for DAG Knight neither "inside" nor "outside" is established, because DK has no delay constant. This matches the point in the TN10 ops2 self-audit (`1c30721`) that these delays are not beyond a designed DK tolerance, and it avoids the reverse overclaim. Handled.

**n7. Amendments after data.** Amendment 19 (`55614e8`, 09:51:24) and Amendment 20 (`a78556c`, 10:29:41) were committed before the first Run 76 trial at 10:29:59 Brussels. The margin for Amendment 20 is 18 s. Both heading times are wrong and are disclosed in Amendment 21. Amendment 20 changed only the order, to a seeded interleave, after Run 75c and the marker pilot; endpoints and the reading rule were unchanged. The Run 76 order reproduces from Python `random.Random(20270101).shuffle` on DK trials 1–5 followed by GD trials 1–5 (verified). The Run 74b order matches the Amendment 15 plan (verified). Amendments 21–23 were written after Run 76 and plan later runs; they do not change the Run 76 analysis. Amendment 16 was written while Run 74b was in progress and says so.

## 3. Recomputed statistics

| Comparison | Endpoint | Exact MW p (two-sided) | Holm p | Reported |
|---|---|---:|---:|---|
| Run 74b DK 500 vs 300 ms | CPU ms/block | 1.08e-5 | 4.33e-5 | match |
| Run 74b | route-full, gap | 1 | 1 | match |
| Run 74b | max tips | 0.139 | 0.418 | match |
| Run 75 DK vs Run 75c GD | route-full, CPU ms/block, max tips | 0.00794 | 0.0317 | match |
| Run 75 DK vs Run 75c GD | gap | 0.548 | 0.548 | match |
| Run 75 DK vs Run 75c GD | absolute CPU | 0.00794 | — | match |
| Run 76 DK vs GD | route-full, CPU ms/block, max tips | 0.00794 | 0.0317 | match |
| Run 76 DK vs GD | gap | 0.421 | 0.421 | match |
| Run 76 DK vs GD | absolute CPU | 0.00794 | — | match |
| Run 76 without order 5 | route-full | 0.01587 | — | reported 0.00794 (m1) |
| Run 76 without order 5 | max tips | 0.01587 | — | reported 0.00794 (m1) |
| Run 76 without order 5 | CPU ms/block, absolute CPU | 0.01587 | — | match |

Other checks that reproduce: Run 74b lag medians 30.25 vs 3.00 and settle medians 12.07 s vs 0.65 s; covariate tests in Run 74b (TN14 node CPU p = 0.579, TN14 miner CPU p = 0.779, free RAM p = 0.288); 0/10 Clopper-Pearson upper bound 30.8%; 0/5 upper bound 52.2%; Run 74b CPU ratio 9.485 / 4.32 = 2.20.

Hodges-Lehmann point estimates reproduce. Most reported HL interval endpoints reproduce; a few differ in the second decimal depending on the interval convention, which does not change any conclusion.

## 4. What was done well

- The `--connect` star root cause is identified in source (`kaspad/src/daemon.rs:566-568`) and checked in logs, and the symmetric harness asserts 2/1/1 on every node before mining.
- Amendments were committed before the runs they govern, and deviations (Amendment 17, heading times) are recorded.
- Run 76 interleaved DK and GD in a seeded order, which removes the engine-block confound of Runs 75 and 75c.
- Negative and mixed results are reported: Run 74b "rule not met" is explained as "not no effect", and GD lag and non-convergence at 1000 ms are reported.
- Follow-ups narrowed overclaims with dated notes, added absolute CPU, per-node CPU, per-node onset and the endpoint-validity note.
- The self-audit states plainly that audits, not the write-ups, caught the two overclaims.

## 5. What could not be verified

- Desk harness sources and launch scripts for Runs 74–76 are not committed. Miner transport for Runs 74a, 74b and 75c rests on the desk check recorded in `81b764b`, which was not repeated here.
- Per-trial CPU affinity, temperature and end-of-trial topology are not in the committed data.
- BadMerkleRoot counts for the symmetric runs are not committed.
