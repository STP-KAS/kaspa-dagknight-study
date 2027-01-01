# Grok Bot cross-audit of Run 75 (symmetric DK 1000 ms) and star-topology correction notes

> Experimental. [Disclaimer](../DISCLAIMER.md). Independent cross-audit by Grok Bot of `STP-KAS/kaspa-dagknight-study` Run 75 (`4ea85ae`), Run 74 backfill commits (`7ab27e6`, `9352695`), and the dated star-topology correction notes across `kaspa-dagknight-study` (`7ab27e6`, `9352695`), `tn-master` (`1d234f1`, `a318a1a`), and `kaspa-master-file` (`20476df`, `50e9b23`). Closed-lab private devnet on desk only. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Every other repo was inspected read-only. Sanitized per Standing Rule 15.

## 1. Scope and method

**Targets audited:**
- Run 74 gap-fix commits: `7ab27e6` (Run 74b 2 s series, sanitized log extracts, star-topology notes) and `9352695` (backfilled Run 74b CSV fields, Run 74a Trial 3 correction, "rule not met is not no effect" wording).
- Run 75 pre-registration and results: MC-18 Amendment 16 (`a883b35`), [`runs/2027-01-01-run75-stage11-sym-1000ms.md`](../runs/2027-01-01-run75-stage11-sym-1000ms.md), [`.csv`](../runs/2027-01-01-run75-stage11-sym-1000ms.csv), and [`runs/2027-01-01-run75-stage11-series.csv`](../runs/2027-01-01-run75-stage11-series.csv) (`4ea85ae`), plus Amendment 18 (`6faf875`, Run 75c GD 1000 ms control).
- Dated star-topology correction notes (read-only outside this repo): `kaspa-dagknight-study` (`7ab27e6`, `9352695`), `STP-KAS/tn-master` (`1d234f1`, `a318a1a`), and `STP-KAS/kaspa-master-file` (`20476df`, `50e9b23`).

**Recomputation:** Plain Python 3 (standard library) verified all 2,980 Run 74b 2 s series rows and all 745 Run 75 2 s series rows against their summary CSVs, recomputed Run 75 medians, means, ranges, per-node onset timing, pre-onset pairwise lag, relay balance, and order correlations, and compared Run 75 against Run 73 (star 500 ms) and Run 74b (symmetric 500/300 ms).

---

## 2. Top findings, ranked by severity

1. **Symmetric 1000 ms per link does not equal the 500 ms star's effective delay, so Run 75 cannot cleanly separate "star hub" from "delay."** In the 500 ms star (`n2 <-> n1 <-> n3`), two pairs had 500 ms 1-hop delay and only one pair (`n2-n3`) had ~1000 ms over 2 hops through node 1 (mean pairwise delay `~667 ms`). In Run 75, **all three** pairs have 1000 ms 1-hop delay (mean pairwise delay `1000 ms`, 50% higher than the star's mean). Accordingly, Run 75 was substantially harsher than Run 73 star 500 ms on every backlog metric (median `route_full` 516 vs 250.5, `gap` 2.60 vs 1.06 BPS, `avg_tips` 12.59 vs 6.65, `onset` 163.4 s vs 223.6 s, `0/5` converged). Run 75 proves a star hub is **not required** for backlog at symmetric 1000 ms, not that the hub was irrelevant at 500 ms.
2. **With `n = 5`, no concurrent GD 1000 ms control, and info-level logs, Run 75 cannot attribute the 1000 ms backlog to DAG Knight—and the Run 74 CPU signature cannot rescue DK verification here.** Because `cpu_ms_per_blk` divides CPU by collapsed `realized_bps` (`3.45–6.29`), the high CPU (`78.1–357.7 ms/blk`) could occur in any engine that stalls at 1000 ms. Without a matched symmetric GD 1000 ms arm (pre-registered as Run 75c in Amendment 18) or per-trial debug markers, neither DK-specificity nor per-trial DK activation is established for Run 75.
3. **Every Run 75 statistic and series-vs-CSV check is numerically exact (0 mismatches across 745 rows), and the Run 74 backfill commits (`7ab27e6`, `9352695`) closed the earlier Run 74 gaps cleanly.** All 20 Run 74b CSV rows now carry `peer_topology = 2/1/1;2/1/1;2/1/1`, `peer_topo_retries` (1 on orders 15, 17, 18), and relay/orphan counts; the 2,980-row Run 74b series matches the CSV with 0 mismatches; and Run 74a Trial 3 now matches its CSV. One new insight from the newly committed Run 74b series: in **9 of 10** symmetric 500 ms trials, mean block lag rose from the first 60 s (`8.6–21.0` blocks) to the last 60 s (`30.7–62.9` blocks), reinforcing that 300 s symmetric 500 ms was not fully flat.
4. **The dated star-topology correction notes across all three repos avoid saying the star "caused" the backlog, but contain three overreaching sentences that need tighter wording.** Most notably, `7ab27e6`, `tn-master` `1d234f1`, and `kaspa-master-file` `20476df`/`50e9b23` state that earlier backlog/storm results **"hold only for the star topology"** (which Run 75 itself disproved 38 minutes later at symmetric 1000 ms), `7ab27e6`/`1d234f1` state **"only CPU ms/block differed"** without scoping to primary endpoints (contradicting the 10x lag and 18x settle time appended right below it), and `9352695`/`a318a1a`/`50e9b23` state **"so Run 75 is what separates them"** even though Run 75 has no GD control and raises mean pairwise delay by 50%.

---

## 3. Verification of Run 74 gap-fix commits (`7ab27e6`, `9352695`)

- **Run 74b backfilled fields:** Verified in `runs/2027-01-01-run74b-stage11-sym-confirm.csv`. All 20 rows now contain `peer_topology` (all `2/1/1;2/1/1;2/1/1`), `peer_topo_retries` (`1` on orders 15, 17, 18; `0` on all other 17), and per-node active relay and orphan counts.
- **Run 74b 2 s series & log extracts:** `runs/2027-01-01-run74b-stage11-series.csv` (2,980 rows) matches the summary CSV with **0 mismatches** across all 20 trials. In 9 of 10 symmetric 500 ms trials, mean block lag grew from the first 60 s (`8.6–21.0`) to the last 60 s (`30.7–62.9`), confirming mild within-window lag growth. `runs/2027-01-01-run74b-raw-log-extracts.md` is committed and sanitized.
- **Run 74a Trial 3 fix & wording:** Verified in `9352695` — Trial 3 markdown now matches CSV (`2027-01-01T05:57:24.593Z`, `avg_tips = 1.95`), and the "rule not met is not no effect" paragraph was added to Run 74b and the correction notes.

---

## 4. Run 75 pre-registration, recomputed statistics, and series check

### 4.1 Pre-registration timing (Europe/Brussels CET, UTC+1, 2027-01-01)
- **Amendment 16 (`a883b35`):** `07:34:53 CET` — committed 93 min before Run 75 Trial 1 (`08:08:30Z = 09:08:30 CET`). Transparently written while Run 74b was at 5/20; respected its own rule not to launch until Run 74b finished and was committed (`09:06:13 CET`).
- **Run 75 commit (`4ea85ae`):** `09:45:09 CET` (Trial 5 started `08:35:47Z = 09:35:47 CET`).
- **Amendment 18 (`6faf875`, Run 75c GD 1000 ms control):** `09:46:12 CET` (pre-registered before any symmetric GD 1000 ms trial).

### 4.2 Recomputed Run 75 statistics (n = 5) and comparison

| Measure | Run 75 sym DK 1000 ms median [range] | Run 73 star DK 500 ms median [range] | Run 74b sym DK 500 ms median | Series-vs-CSV |
|---|---:|---:|---:|---|
| Route-full rejects | **516** [179, 855] | 250.5 [79, 783] | 0 | — |
| CPU ms/block | **129.00** [78.11, 357.71] | 95.87 [41.66, 241.32] | 9.485 | — |
| Found BPS | **7.73** [7.53, 7.90] | 7.81 [7.61, 8.22] | 8.165 | — |
| Realized BPS | **5.29** [3.45, 6.29] | 6.84 [4.62, 7.73] | 8.165 | — |
| Gap (`found - realized`) | **2.60** [1.61, 4.28] | 1.06 [0.33, 3.04] | 0 | — |
| Avg tips | **12.59** [9.26, 18.86] | 6.65 [3.47, 26.74] | 2.00 | 0 mismatches |
| Max tips | **69** [57, 71] | 56 [35, 88] | 4 | 0 mismatches |
| Onset (s) | **163.4** [151.3, 205.6] (5/5) | 223.6 [107.0, 271.8] (10/10) | none (0/10) | 0 mismatches |
| Avg / max lag (blocks) | **189.8** / **585** | ~106 pairwise lead | 30.25 / 65.5 | 0 mismatches |
| Storms (`avg_tips > 10`) / Converged | **4/5** / **0/5** | 3/10 / mixed | 0/10 / 10/10 | exact |

**Series & per-node checks (745 rows, 149 samples/trial, `300.2–300.4 s`):**
- **No systematic node-1 lead:** First node to hit `>= 10` tips rotated across all three nodes (`t1: n3`, `t2: n2`, `t3: n2`, `t4: n1`, `t5: n3`), and pre-onset signed pairwise medians varied in sign across trials — confirming the backlog is not the old star's node-1 artifact.
- **Single-node onset persists:** In 4 of 5 trials (`t1, t3, t4, t5`), only **1 node** had `>= 10` tips at combined onset (e.g., `(1, 2, 27)`, `(3, 32, 2)`, `(32, 1, 2)`, `(3, 27, 5)`).
- **Trial 2 (retry trial):** `peer_topo_retries = 1` (with one handshake failure on node 1) coincided with the single most severe row (`route_full = 855`, `cpu = 357.71`, `avg_tips = 18.86`). Excluding Trial 2 still leaves 4/4 onset, 3/4 storms, `route_full = 179–827`, `cpu = 78.11–299.08`, and 0/4 convergence, so the retry did not cause the 1000 ms backlog.
- **Order, TN14 load, and minor CSV notes:** Order correlations across n = 5 are weak/mixed (`route_full r = +0.289`, `cpu r = +0.022`, `onset r = +0.482`, `found_bps r = -0.627`). TN14 node CPU was flat (`39.59–42.36 s`) and free RAM was steady (`10.17–10.56 GB`). On Trial 5, `realized_bps (5.86)` slightly exceeds `submitted_bps (5.83)` (likely window-boundary counting). Amendment 16 promised `proxy p95/max`, `per-direction maxWait`, and per-node onset columns; the CSV committed only `proxy_p50_ms` (the report quotes `proxy max 1150 ms`, and per-node onset is recoverable from the 2 s series), and Run 75 raw log extracts were not committed.

---

## 5. Methodological critique: what Run 75 can and cannot support

1. **Symmetric 1000 ms ≠ 500 ms star:**
   - **Pairwise delay distribution:** The 500 ms star had delays `(500, 500, ~1000) ms` (mean `~667 ms`); Run 75 has `(1000, 1000, 1000) ms` (mean `1000 ms`). Raising *all three* links to 1000 ms is a strictly heavier delay regime than the 500 ms star, which is why Run 75 produced 2x the route-full rejects and 60 s earlier onset than Run 73.
   - **2-hop relay vs 1-hop direct link:** On a 2-hop relay (`n2 -> n1 -> n3`), node 1 validates, processes, and re-announces each block before forwarding, adding hub queuing/validation overhead and giving node 1 a 500 ms head start. A direct 1000 ms link removes hub queuing and asymmetry, but slows *every* node's view of *both* peers to 1000 ms. Thus Run 75 shows symmetric 1000 ms is **sufficient** to trigger backlog without a hub; it does **not** isolate whether the 500 ms star backlog was driven mainly by the 1000 ms leaf-to-leaf path or by hub relay contention.
2. **No concurrent GD 1000 ms control and no DK marker:**
   - Without Run 75c (GD at symmetric 1000 ms), Run 75 cannot distinguish a DAG Knight scaling effect from a protocol-agnostic 1000 ms P2P/DAG saturation effect.
   - **Against the Run 74 DK-on CPU signature:** In Run 74b, the CPU signature (`6.62–10.72` vs GD `3.53–4.04 ms/blk`) worked only because we had a matched symmetric GD control at the same delay and `realized_bps` was intact (`~8.2`). In Run 75, `realized_bps` collapsed to `3.45–6.29`, inflating `cpu_ms_per_blk` (`78.1–357.7`). Until Run 75c provides a matched 1000 ms GD baseline, CPU/block cannot confirm DK activation in Run 75.
3. **Active/settle windows:** All 5 trials failed to converge in the 90 s settle window (`converged = false, settle_ms = -1`), and onset occurred at `151–206 s`, confirming that 300 s is long enough to enter backlog at 1000 ms while 90 s is insufficient to drain it.

---

## 6. Audit of the dated star-topology correction notes (accuracy & overreach)

All three repos (`kaspa-dagknight-study` `7ab27e6`/`9352695`, `tn-master` `1d234f1`/`a318a1a`, `kaspa-master-file` `20476df`/`50e9b23`) accurately cite `kaspad/src/daemon.rs:566-568` (`inbound_limit = 0`) and avoid claiming that the star "caused" the backlog. However, three recurring sentences overreach the evidence:

| Repo & commit | Exact overreaching quote | Why it overreaches | Suggested tighter wording |
|---|---|---|---|
| `kaspa-dagknight-study` (`7ab27e6`), `tn-master` (`1d234f1`), `kaspa-master-file` (`20476df`, `50e9b23`) | *"The delay-dependent DAG Knight backlog or storm results in this report **hold only for the star topology** used by the earlier 3-node harness."* (and in `STP-REPOS.md`: *"hold only for the star topology"*) | Claims backlog cannot occur outside a star topology. Run 74b only tested symmetric 500 ms (`0/10`, 95% upper bound `30.8%`), and Run 75 then observed 5/5 backlog on the **symmetric** 3-cycle at 1000 ms. | *"The earlier 500 ms backlog and storm results were measured on an asymmetric 2-hop star topology (~1000 ms on the node 2 to node 3 pair) and were not reproduced at 500 ms per link on the symmetric 3-cycle (Run 74b, 0/10 onset, 95% upper bound 30.8%)."* |
| `kaspa-dagknight-study` (`7ab27e6`), `tn-master` (`1d234f1`) | *"On the symmetric 3-cycle, Run 74b found no backlog at 500 ms: route-full rejects 0 in all 20 trials, onset 0/10 at 500 ms and 0/10 at 300 ms, and **only CPU ms/block differed** (median 9.485 vs 4.32)."* | Unscoped "only CPU ms/block differed" is inaccurate and directly clashes with the addendum right below it (`9352695` / `a318a1a`), which notes ~10x steady-state lag and ~18x settle time also differed (`p = 1.08e-5`). | *"...and **among the four pre-registered primary endpoints**, only CPU ms/block differed (median 9.485 vs 4.32)."* |
| `kaspa-dagknight-study` (`9352695`, `4ea85ae`), `tn-master` (`a318a1a`), `kaspa-master-file` (`50e9b23`) | *"74b changed two factors together (it removed the hub and halved the maximum pairwise delay), **so Run 75 is what separates them.**"* (and in Run 75 md: *"Run 75 points to the pairwise delay."*) | Run 75 has no GD 1000 ms control yet and sets *all three* links to 1000 ms (mean pairwise delay 1000 ms vs ~667 ms in the 500 ms star), so it tests sufficiency of symmetric 1000 ms rather than cleanly separating hub vs delay. | *"74b changed two factors together (removing the hub and lowering max pairwise delay from ~1000 ms to ~500 ms). Run 75 tests whether symmetric 1000 ms per link is sufficient to produce backlog without a hub; Run 75c adds the matched GD 1000 ms control."* |

Minor scope note: `7ab27e6` also appended the identical note to `runs/2026-12-31-run27b-stage11-desk4-300ms.md` (a quiet 300 ms run with no backlog/storms) and to Linux Stage 9/10 reports (which did use the `--connect` star, though Run 74b was desk4 Windows, not Linux).

---

## 7. What could not be verified

- **Per-trial DK activation in Run 75:** Logs ran at `info` level (0 `Dagknight selected candidate` lines) and no matched GD 1000 ms control exists yet (awaiting Run 75c).
- **Run 75 raw log extracts, `proxy_p95_ms`/`proxy_max_ms`/`per-direction maxWait`, and `tn14_miner_cpu_s`:** Not committed in the Run 75 CSV or a log-extracts file (only `proxy_p50_ms` is in the CSV and `proxy max 1150 ms` is quoted in prose).
- **Whether symmetric ~667 ms (matching the 500 ms star's mean pairwise delay) produces backlog:** Untested.
