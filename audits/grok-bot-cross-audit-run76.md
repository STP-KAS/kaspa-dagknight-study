# Grok Bot cross-audit of Run 76 (symmetric 667 ms, interleaved DK and GD)

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of `STP-KAS/kaspa-dagknight-study` Run 76 (report `b2c061e`, order 10 in `5ad385a`, marker trials and Run 29b decision in `41fee28`), pre-registered in MC-18 Amendments 19 (`55614e8`) and 20 (`a78556c`). Closed-lab private devnet on desk only. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Sanitized per Standing Rule 15. Each report cited here was read in full at its final committed version.

## 1. Scope and method

**Targets:** [`runs/2027-01-01-run76-stage11-sym-667ms.md`](../runs/2027-01-01-run76-stage11-sym-667ms.md), [`.csv`](../runs/2027-01-01-run76-stage11-sym-667ms.csv), [`runs/2027-01-01-run76-stage11-series.csv`](../runs/2027-01-01-run76-stage11-series.csv) (1,490 sample rows), [`runs/2027-01-01-run76-raw-log-extracts.md`](../runs/2027-01-01-run76-raw-log-extracts.md), [`stage11/run76-marker-only-note.md`](../stage11/run76-marker-only-note.md), [`stage11/run29b-delay-decision.md`](../stage11/run29b-delay-decision.md), [`stage11/marker-pilot-note.md`](../stage11/marker-pilot-note.md), and Amendments 11, 19 and 20 in [`audits/mc-18-stage11-preregistration.md`](mc-18-stage11-preregistration.md). Dose comparison uses Runs 74a, 74b, 75, 75c and 73.

**Recomputation:** Plain Python 3 standard library: exact two-sided Mann-Whitney U by enumeration, Holm adjustment, Hodges-Lehmann differences with exact 96.83% intervals, absolute CPU (`cpu_ms_per_blk * realized_bps / 1000`), onset by the Amendment 9 rule and per node from the 2 s series, log-rank with exact permutation over all 252 labelings, Spearman order trends with exact permutation, and the same statistics with order 5 left out.

## 2. Top findings

1. **The numbers in the Run 76 report reproduce.** All four primary endpoints, the HL intervals, absolute CPU, the order trends, the exclusion analysis and the log-rank (asymptotic `p = 0.0494`, exact permutation `p = 0.1667`) match. The 2 s series matches the summary CSV on average tips, max tips, average lag and onset in all 10 orders (0 mismatches).
2. **The pre-registered reading rule is met as written, but the sentence "fits delay rather than the hub as the main contributor" is stronger than the data.** The rule counts onset **or** route-full rejects, and DK had route-full rejects in 5/5 while onset occurred in only 3/5. The route-full counts in four of the five DK trials were 31, 56, 69 and 216, far below the star Run 73 median of 250.5, and one storm trial (order 5, 1153) carries the extremes. Leaving order 5 out, DK still sits above GD on route-full, CPU and max tips, so the DK-versus-GD separation does not depend on that trial; what depends on it is how severe the backlog looks.
3. **The exclusion of order 5 was not pre-registered, and the report says so.** Amendments 19 and 20 contain no exclusion rule. The report labels the exclusion "post hoc and descriptive". With order 5 included or excluded, the DK-versus-GD conclusion on route-full, CPU and max tips is the same.
4. **The DK marker trial shows DK was active in that one later trial, not in the five primary trials.** It logged the Dagknight marker on all three nodes (2402/2295/2250) and the GD marker trial logged none. It had 0 route-full rejects, unlike all 5 primary DK trials. One trial cannot tell normal trial-to-trial variation apart from an effect of debug logging.
5. **Keeping Run 29b at 1000 ms is recorded, but not in an amendment.** The decision note (`41fee28`) is dated and says the choice "should be written into the Run 29b launch record before the run starts". Amendment 11 still says "desk4, 500 ms", and the Run 75 report (`4ea85ae`) earlier recorded the move to 1000 ms. It is disclosed in notes, so not silent, but the pre-registration text is out of date and a dated amendment is needed before Run 29b starts.

## 3. Pre-registration timing and adherence

| Item | Commit | Commit time (CET) | Note |
|---|---|---|---|
| Amendment 19 (Run 76 design, reading rule) | `55614e8` | 09:51:24 | Heading says 09:56 Brussels |
| Amendment 20 (seeded interleave, seed 20270101) | `a78556c` | 10:29:41 | Heading says 10:42 Brussels |
| First trial start | — | 10:29:59 (09:29:59 UTC) | 18 s after the Amendment 20 commit |
| Order 10 committed / full report | `5ad385a` / `b2c061e` | 11:38:10 / 11:39:05 | |
| Marker trials and Run 29b decision | `41fee28` | 11:53:41 | |

- Both amendments were committed before the first trial. The headings' stated times are later than the commit times; this does not change the ordering.
- The executed order (DK t5, GD t2, GD t5, DK t3, DK t2, DK t1, GD t1, GD t3, DK t4, GD t4) equals `random.Random(20270101).shuffle` of the five DK and five GD trials, matching Amendment 20.
- Amendment 19 lists `peer_topology` among the recorded fields. The committed CSV has `peer_topo_retries` but no `peer_topology` column; the report states every trial passed `2/1/1` on all three nodes with 0 retries. The CSV also has no `started` time, TN14 CPU or free-RAM columns, so the TN14 and RAM figures in the report cannot be checked from committed data.
- Amendment 19 did not pre-register absolute CPU, but the report includes it as descriptive, which is fine.

## 4. Recomputed statistics

### 4.1 DK vs GD, all 5 + 5

| Endpoint | DK median [range] | GD median [range] | HL [exact 96.83% CI] | Exact MW p | Holm p | Report |
|---|---|---|---|---:|---:|---|
| Route-full rejects | 69 [31, 1153] | 0 [0, 0] | 69 [31, 1153] | 0.00794 | 0.0317 | match |
| CPU ms/block | 81.24 [20.63, 601.29] | 4.51 [4.14, 5.26] | 76.73 [16.21, 596.67] | 0.00794 | 0.0317 | match |
| Found-minus-realized BPS | 0.51 [0.17, 4.55] | 0.32 [0.06, 0.82] | 0.19 [-0.31, 4.05] | 0.421 | 0.421 | match |
| Max tips | 66 [13, 135] | 4 [3, 4] | 62 [9, 131] | 0.00794 | 0.0317 | match |
| Absolute CPU (CPU-s per wall-s) | 0.649 [0.156, 1.792] | 0.0346 [0.0324, 0.0387] | 0.615 [0.122, 1.756] | 0.00794 | — | match |
| Average lag | 99.8 [25.3, 230.5] | 87.0 [32.6, 113.5] | 31.1 | 0.548 | — | match |

Counts: route-full > 0 in DK 5/5 vs GD 0/5; onset DK 3/5 vs GD 0/5; storms DK 1/5 vs GD 0/5; converged DK 1/5 vs GD 1/5. Log-rank on onset: chi-square `3.862`, asymptotic `p = 0.0494`, exact permutation `p = 0.1667`. The exact value is the one to quote at this n; onset alone does not separate the engines.

Absolute CPU: the DK/GD median ratio is about 18.8x (0.649 / 0.0346), and every DK trial is above every GD trial, so the CPU separation is not produced by the collapsed realized-block denominator. The per-node CPU sums in the log extracts agree: every DK trial used more node CPU than every GD trial on every node.

### 4.2 Without order 5 (4 DK + 5 GD)

| Endpoint | DK median | Exact MW p | Holm p |
|---|---:|---:|---:|
| Route-full rejects | 62.5 | 0.00794 | 0.0317 |
| CPU ms/block | 62.52 | 0.01587 | 0.0317 |
| Found-minus-realized BPS | 0.46 | 0.730 | 0.730 |
| Max tips | 40.5 | 0.01587 | 0.0317 |
| Absolute CPU | 0.496 | 0.01587 | — |
| Average lag | 128.3 | 0.190 | — |

The report's exclusion figures (route-full `p = 0.00794`, CPU `p = 0.0159`, max tips `p = 0.00794`, absolute CPU `p = 0.0159`) match. With 4 vs 5 the smallest attainable exact two-sided p is `2/126 = 0.01587`, so the CPU and absolute-CPU results sit at that floor.

### 4.3 Onset by node (from the 2 s series)

| Order | Engine | Combined onset (s) | Per-node sustained onset n1 / n2 / n3 (s) | Nodes with >= 10 tips at combined onset | Tips at onset (n1, n2, n3) |
|---:|---|---:|---|---:|---|
| 1 | DK | 173.5 | 145.3 / none / 209.7 | 1 | (32, 3, 2) |
| 4 | DK | none | 278.2 / none / none | — | — |
| 5 | DK | 93.0 | 91.0 / 99.1 / 83.0 | 2 | (12, 8, 12) |
| 6 | DK | 203.7 | none / 191.7 / 205.8 | 1 | (2, 21, 9) |
| 9 | DK | none | 274.1 / none / none | — | — |
| 2, 3, 7, 8, 10 | GD | none | none / none / none | — | — |

- Two of the three DK onsets (orders 1 and 6) began with only one node at >= 10 tips. Only the storm trial (order 5) had more than one.
- Orders 4 and 9 had no combined onset, but node 1 alone reached a sustained >= 10 tips late (278.2 s and 274.1 s), and both had max tips of 15 and 13. So "no onset" in those trials does not mean no node ever piled up tips.
- Late-window drift: mean lag in the last 60 s versus the first 60 s rose in DK orders 1 (43.7 to 553.2), 4 (27.0 to 178.5), 6 (52.9 to 125.6) and 9 (38.3 to 246.9), and fell slightly in order 5 (23.3 to 16.4). GD lag also rose in orders 2 (31.1 to 129.9), 3 (17.9 to 98.1), 7 (13.7 to 60.5) and 10 (21.8 to 181.4). Lag growth late in the window is therefore not DK-only, while the tip rise is: GD mean tips stayed near 1.8 to 2.0.
- Order trends: Spearman correlations with run order are small and none is significant (DK route-full rho +0.10, CPU -0.20; GD CPU +0.30), matching the report. With n = 5 this only rules out a strong trend.

## 5. Challenges

### (a) "Fits delay rather than the hub as the main contributor"

- The reading rule was fixed in advance and is applied as written: DK met "onset or route-full" in 5/5, and GD met it in 0/5, so the "not DK-specific" clause is not triggered.
- But the rule is satisfied by route-full rejects alone. Onset, the stricter sign, occurred in 3/5 DK trials, and the exact log-rank p is 0.1667.
- Severity is uneven. Order 5 had 1153 route-full rejects, CPU 601.29 ms/block, realized BPS 2.98 and max tips 135. The other four DK trials had 31 to 216 route-full rejects, CPU 20.63 to 104.31, realized BPS 7.30 to 7.99 and max tips 13 to 79. Without order 5 the DK median route-full is 62.5 and median CPU 62.52, and the separation from GD remains.
- The comparison with the star (Run 73, 500 ms, DK only, n = 10, not interleaved, different session) gives star medians of route-full 250.5, CPU 95.87, max tips 56 and onset 10/10. Run 76 DK medians are route-full 69, CPU 81.24, max tips 66 and onset 3/5. The report itself says this comparison does not test a difference. Similar CPU and max-tips medians do not show that the symmetric 667 ms condition reproduces the star's backlog, because onset was much less consistent and route-full counts were lower.
- Also, matching the star's **mean** pairwise delay (about 667 ms) is not the same as matching its delay pattern: the star had two pairs at about 500 ms and one at about 1000 ms.
- Tighter wording: "At symmetric 667 ms, DK showed route-full rejects in 5/5 trials and onset in 3/5, while GD showed neither. This is consistent with delay contributing to the backlog without a hub, but it does not establish delay as the main contributor, and the severity was uneven across DK trials."

### (b) Post hoc exclusion of order 5

- No exclusion rule appears in Amendment 19 or 20. The report calls the exclusion "post hoc and descriptive", which is accurate.
- Included: route-full, CPU and max tips separate at Holm 0.0317. Excluded: the same three separate, with CPU and max tips at exact p 0.01587 (Holm 0.0317). The gap does not separate in either case (Holm 0.421 included, 0.730 excluded).
- Order 5 should stay in the primary analysis, as the report does. The exclusion is a useful sensitivity check only.

### (c) Marker trial with 0 route-full rejects

- The DK marker-only trial (300 s active, 667 ms, targeted debug) had 0 route-full rejects, CPU 19.75 ms/block, max tips 12, no onset, realized BPS 8.38. The five primary DK trials had 31 to 1153 route-full rejects, and CPU from 20.63 to 601.29.
- Its CPU is close to the lowest primary DK trial (20.63), and its realized BPS is higher than any primary DK trial (7.30 to 7.99, and 2.98 in the storm). So it looks like a mild DK trial rather than a slowed one.
- Primary DK trials were themselves heterogeneous (two had no onset, with 31 and 56 route-full rejects), so one trial with 0 route-full rejects can be ordinary variation. It can also be an effect of debug logging. One trial per condition cannot separate these, and the 60 s pilot (marker 5.31 vs info 5.88 ms/block) is also too small.
- On DK activation: the marker trial shows DK was active in that trial, and the GD marker trial shows the marker is absent under GD. It does not show DK was active in the five primary trials, which ran at info level. It supports that the harness and configuration activate DK, nothing more.

### (d) Run 29b at 1000 ms versus Amendment 11's 500 ms

- Amendment 11's design line reads "same as Amendment 6: desk4, 500 ms, 3 DK and 3 GD trials". The Run 75 report (`4ea85ae`) recorded the change to 1000 ms per link on the symmetric harness, and `stage11/run29b-delay-decision.md` (`41fee28`) keeps 1000 ms after Run 76, with reasons.
- Because the change is written down with reasons and dated, it is not a silent deviation. But no amendment updates Amendment 11, and the decision note itself says the choice should go into the launch record.
- Needed: a dated amendment, committed before Run 29b starts, that sets the Run 29b delay to 1000 ms per link, states the symmetric 3-cycle harness, says it supersedes the "500 ms" design line of Amendment 11, and keeps Amendment 11's instrument and decision rules unchanged. If 667 ms is later used as a timing target, that should be a separate amendment.

### (e) Pattern across 500, 667 and 1000 ms

| Delay per link | Engine (run) | n | Route-full > 0 | Median route-full | Median CPU ms/block | Median absolute CPU | Median gap | Median max tips | Median avg lag | Onset | Storms | Converged |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 300 ms | DK (74b) | 10 | 0/10 | 0 | 4.32 | 0.0354 | 0 | 4 | 3.00 | 0/10 | 0/10 | 10/10 |
| 500 ms | DK (74b) | 10 | 0/10 | 0 | 9.485 | 0.0776 | 0 | 4 | 30.25 | 0/10 | 0/10 | 10/10 |
| 500 ms | GD (74a) | 3 | 0/3 | 0 | 3.59 | 0.0295 | 0 | 4 | 36.6 | — | — | 3/3 |
| 667 ms | DK (76) | 5 | 5/5 | 69 | 81.24 | 0.649 | 0.51 | 66 | 99.8 | 3/5 | 1/5 | 1/5 |
| 667 ms | GD (76) | 5 | 0/5 | 0 | 4.51 | 0.0346 | 0.32 | 4 | 87.0 | 0/5 | 0/5 | 1/5 |
| 1000 ms | DK (75) | 5 | 5/5 | 516 | 129 | 0.682 | 2.60 | 69 | 189.8 | 5/5 | 4/5 | 0/5 |
| 1000 ms | GD (75c) | 5 | 0/5 | 0 | 4.38 | 0.0265 | 1.77 | 4 | 74.0 | 0/5 | 0/5 | 0/5 |

For 74a, found and realized BPS are equal in the committed CSV, so its gap is 0. Onset and storm counts for 74a are not listed here.

- **Supports:** On the symmetric harness, DK shows no route-full rejects and no onset at 300 and 500 ms, route-full rejects in every trial at 667 and 1000 ms, and more onset, storms and gap at 1000 ms than at 667 ms. DK absolute CPU rises from 0.0354 (300 ms) to 0.0776 (500 ms), 0.649 (667 ms) and 0.682 (1000 ms). GD never had route-full rejects or onset at 500, 667 or 1000 ms, but GD did lag and lose BPS at 667 and 1000 ms (gap median 0.32 and 1.77) and mostly failed to converge.
- **Does not support a clean dose-response or a located threshold:** there is no symmetric DK data between 500 and 667 ms, so the change between "quiet" and "route-full in every trial" is only bracketed, not located. With n = 5 per cell at 667 and 1000 ms, and strong variation within DK at 667 ms, the shape of the rise cannot be estimated.
- **Mixed conditions:** the runs are separate sessions on the same day (74a/74b about 06:46 to 09:02 CET by trial start, 75/75c about 09:08 to 10:20 CET, 76 about 10:30 to 11:36 CET). Only Run 76 interleaves DK and GD; 75 and 75c ran in sequence, and 74b has no interleaved GD arm (74a is a separate 3-trial GD run). Sample sizes differ (10, 10, 5, 5, 5, 3). TN14 node CPU was broadly similar in the runs that recorded it (medians about 42 to 45), but Run 76's TN14 values are only in the report text. These differences mean the table is descriptive across runs, not a controlled dose series.

## 6. Other points

- The Run 76 CSV omits `peer_topology`, start times and covariates, although the report describes them.
- The dated withdrawal note in `6c3ae75` correctly withdraws finding 4 of the Run 75c audit.

## 7. Could not verify

- TN14 node CPU and desk free RAM per trial for Run 76 (report text only).
- Per-trial `peer_topology` for Run 76 (not in the CSV; report states all passed).
- Whether debug logging changes route-full behaviour (one marker trial per engine).
- DK activation in the five primary DK trials (info log level, no per-trial marker).
- Raw node logs beyond the sanitized extracts.
