# Executive Summary — Applied DAG Knight Closed-Lab Study

> **Experimental only. [Disclaimer](DISCLAIMER.md).** Closed-lab technical study across three hosts (Desk, Mini, and Linux) pinned to `kaspanet/rusty-kaspa@9e266408ab010890f31fb47a17571628010686e4` (`dagknight` branch) and `kaspanet/dk-applied@2e53dd7df721ffc436ff29a03ce7f09a54504d45`. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream.

---

## 1. What Applied DAG Knight Is

GHOSTDAG requires a hard-coded security parameter `K` sized for a worst-case network delay bound (e.g., `K = 124` at `10 BPS`). **DAG Knight (DK)** removes the fixed `K` from chain selection: for every conflict, it searches for the smallest disconnectivity width `k` at which one competing side achieves **Uniform Majority Coverage (UMC)**, tightening confirmations when latency is low and widening automatically when latency spikes. The `rusty-kaspa@9e266408` draft branch implements Applied DAG Knight using **diamond coloring**, **rerouting** (switching back to free coloring when `k` exceeds recorded conflict rank `r(b)`), and **work-weighted UMC cascade voting** (`floor(sqrt(k))` deficit), while still keeping `params.ghostdag_k` for `coloring_ghostdag_store` mergeset coloring. See [`docs/dk-deep-dive.md`](docs/dk-deep-dive.md) for the full architecture and all 31 `TODO[DK]` markers.

---

## 2. What We Tested (Three-Host Closed Lab)

- **Linux (Runs 01–24):** Clean release builds & unit tests, `simpa` delay/A-B/multi-trial/`K` sweeps, Criterion microbenchmarks, nanosecond CPU profiling + flamegraph SVGs, two consensus-preserving optimization prototypes, Python-vs-Rust reference cross-checks, paired 65-minute live 3-node loopback soaks (DK vs. GD with 4 `rothschild` senders), no-restart TCP-proxy partition/rejoin sweeps (`DK` vs. `GD`, including 5-trial deep-reorg spreads), and live 3-node injected-latency mesh sweeps (`50–500 ms` one-way delay + jitter).
- **Desk (Runs 01–70):** Live 3-way split & fresh-peer relay experiments on `--devnet`, store-level coloring/selected-parent walks, and narrowing the fresh-peer IBD trigger and partial-store (`37`-row) boundary around walk tips `254–256`.
- **Mini (Runs 01–09 + Forensic Log Audits):** From-genesis 3-way split bracketing (`[31, 33]` lower-work vs. max-work transition), and exhaustive census audits of `dk::tiebreak`, `g(m)` integer square root, voting deficits, rank domain, winning rank vs. returned rank, scan windows, and parent-set counts.

---

## 3. Headline Evidence A Results

| Area | Headline Evidence A Result | Links |
| --- | --- | --- |
| **Correctness & Build** | Clean release build of `kaspad`, `rothschild`, `simpa`; all 38/38 `dagknight` unit tests pass; 0 panics across all live devnet runs and pruning/IBD tests. | [Run 01](linux/2026-12-30-run01-build-and-tests.md), [Run 05](linux/2026-12-30-run05-pruning-and-ibd.md) |
| **High-Delay `simpa` Scaling (DK vs. GD)** | At low delay (`D = 0.2 s`, `2Dλ = 4`), DK tracks GD closely (`~1.05x–1.3x`). At symmetric high delay (`10 BPS`, `n = 500`, 3 trials), DK slows sharply: **`17.5x`** slower at `D = 0.5 s` (`2Dλ = 10`) and **`57.7x`** median slower at `D = 0.8 s` (`2Dλ = 16`, spread `52.6x–98.7x`). | [Run 03](linux/2026-12-30-run03-simpa-and-benches.md), [Run 06](linux/2026-12-30-run06-simpa-ab-and-2dl.md), [Run 10](linux/2026-12-31-run10-multitrial-ab-spread.md) |
| **CPU Profile & Hotspot Attribution** | Custom nanosecond profiler (`CLOCK_MONOTONIC` upper-bound distortion `< 0.042%`) attributes **`64.2%`** (`D = 0.5 s`) to **`74.1%`** (`D = 0.8 s`) of total `DagKnightManager` time to **`virtual_anchor`** (`39.5k–63.4k` calls), with `run_anchor_search` + `diamond_coloring` inside it. | [Run 12](linux/2026-12-31-run12-cpu-profile.md), [D=0.5 SVG](linux/assets/dk-profile-d05.svg), [D=0.8 SVG](linux/assets/dk-profile-d08.svg) |
| **Live 65-Min Loopback Soak (DK vs. GD Control)** | Identical 3-node loopback devnet, 2 CPU miners, 4 `rothschild` senders (`65 min`, `--utxoindex`): **DK (`Run 15`)** averaged **`389.85 u-tps`** (highest 10 s: `440.35`), **`8.99 blocks/s`**, final RSS `2,499/2,061/2,361 MB`, `0` panics/errors; **GD Control (`Run 17`)** averaged **`395.19 u-tps`** (-1.35% delta), **`8.86 blocks/s`**, final RSS `2,444/2,054/2,293 MB`, `0` panics/errors. At loopback RTT (`~0.1 ms`, rank 0), DK matches GD within noise. | [Run 15 (DK)](linux/2026-12-31-run15-live-soak.md), [Run 17 (GD)](linux/2026-12-31-run17-gd-control-soak.md) |
| **No-Restart Partition & Rejoin Reorg Latency (DK vs. GD)** | Using a live TCP proxy + `addPeer` RPC (0 restarts), through `100v80` (180 divergent blocks) DK (`154–254 ms`) and GD (`153–289 ms`) are indistinguishable. At deep near-symmetric **`250v200`** (~430 divergent blocks, ~46–47% minority), DK takes **`1,731 ms`** post-handshake vs. GD's **`917 ms`** (**`1.89x`**). 0 panics/errors, 100% majority convergence. | [Run 18](linux/2026-12-31-run18-reorg-no-restart.md) |
| **`simpa` `ghostdag_k` Sweep (`K = 2..124`, 42 runs)** | Even with `dagknight_activation = always`, `params.ghostdag_k` still governs `coloring_ghostdag_store`: below `K = 18` (`2Dλ = 10`), DK's avg mergeset reds rise identically to GD (`0.00 -> 4.81`). DK validation time remains `K`-insensitive (`1.54–2.92 s`, `~18x–27x` slower than GD at every `K`). | [Run 19](linux/2026-12-31-run19-k-sweep.md) |
| **Python Reference vs. Rust Cross-Check** | 100% `blue_work` agreement on `diamond_coloring` when topology tie-break keys are aligned; documented exact divergences in tie-break key ordering, packet order, and UMC formulation (`dk-applied` segment-tree spec vs. Rust cascade voting). | [Run 14](linux/2026-12-31-run14-python-vs-rust-crosscheck.md) |
| **Live 3-Node Injected Latency (Run 20, single-trial, preliminary) and its audit (Run 22)** | Run 20, one 90 s trial per delay, reported DK `18.2x` GD CPU per block at 150 ms one-way (`281.9` vs `15.5 ms/block`, `29.8` average tips). Run 22 repeated the mesh for 5 minutes, 3 trials per engine, at 50, 100, 150, 200 and 300 ms (30 trials, 0 panics, 0 errors). At 150 ms the DK CPU ms/block values were `32.06`, `5.95`, `823.11` and GD `8.26`, `3.76`, `34.04`; ratio of medians `3.88x`; paired ratios `3.88`, `1.58`, `24.18`. The proxy's measured median delivery delay stayed within about 4% of the configured delay. Four of 15 DK trials, and no GD trial, were tip storms (average tips above 10, CPU per block `410–958 ms`, parents near 1). simpa at `D = 0.15 s`, 3 miners, 3 trials, gave a `3.07x` median validation ratio. The `18.2x` figure is not a stable live latency result. Why some DK trials tip-storm is unresolved. | [Run 20](linux/2026-12-31-run20-live-latency.md), [Run 22](linux/2026-12-31-run22-live-latency-audit.md) |
| **Tip-storm investigation, pinned versus shared cores (Run 24, preliminary)** | Same 3-node delayed mesh as Run 22, 5-minute windows, 40 trials, 0 panics, 0 errors. At 150 ms, pinned DK median CPU `6.71 ms/block` and pinned GD `2.68` (5 + 5 trials, ratio of medians `2.50x`); 0 of 5 pinned DK trials had average block-count lag above 100. Unpinned DK median `92.13 ms/block`, and 5 of 5 unpinned DK trials had average lag above 100; unpinned GD median `4.17`, 2 of 5 laggy. No 150 ms trial reached average tips above 10 (0 of 10 DK trials). With dedicated cores, sustained DK tip storms still occurred: 2 of 5 DK trials at 300 ms and 5 of 5 at 500 ms; 0 of 5 pinned GD trials at either delay. Shared-core contention is associated with the 150 ms lag regime, but it is not necessary for a DK tip storm. In the pinned storms, block-count lag above 100 appeared before or near the first tip count of 10. | [Run 24](linux/2026-12-31-run24-tipstorm-contention.md) |
| **Stage 10 core-cap and unpinned controls (Run 25)** | Pre-registered in MC-17 before the trials. 25 scored trials, 0 panics, 0 errors. Split layout at 500 ms, miners moved off the node cores: DK stormed in 1 of 5, GD in 0 of 5. Median split DK block rate 5.00 blocks/s, above the pre-registered confound line of 2.90. This supports H1 at the boundary, because one split DK trial still stormed. Unpinned 500 ms: DK storms 2 of 5 and laggy 4 of 5, versus pinned DK 5 of 5 storms and 4 of 5 laggy, which refutes H2 at 500 ms. Unpinned 300 ms: DK storms 2 of 3 and laggy 2 of 3, versus pinned DK 2 of 5 storms and 0 of 5 laggy, so H2 at 300 ms is neither supported nor refuted. GD unpinned 300 ms has 2 scored trials. Of 12 DK storms, lag above 100 preceded onset in 11; unpinned DK 500 ms trial 4 is the exception, so H3 is refuted for that lag rise and for a large unorphan burst. | [Run 25](linux/2026-12-31-run25-stage10.md) |
| **Multi-Trial Deep Near-Symmetric Reorg Spread (20 Trials)** | 5 independent no-restart trials per engine at `250v200` (non-IBD, 0 IBD lines): DK median **`1,565 ms`** (IQR `1,517–1,567`) vs. GD **`819 ms`** (IQR `795–873`) — **`1.91x`** (0 overlap). At deeper **`350v280`** (IBD-triggered, 10 IBD lines/trial): DK median **`1,539 ms`** (IQR `1,505–1,574`) vs. GD **`762 ms`** (IQR `739–790`) — **`2.02x`** (0 overlap). `20/20` majority convergence, `0` panics/errors. | [Run 21](linux/2026-12-31-run21-deep-reorg-spread.md) |
| **Desk Fresh-Peer Relay & IBD Boundary (Runs 01–70)** | Narrowed the walk-tip IBD transition to `[254, 256]`, documented the `37`-row partial fresh store without an IBD line (`Run 39`, `Run 51`), and verified multi-store/listener/concurrent-mining convergence (`Runs 53–60`, e.g. `Run 60` 4-thread vs. 1-thread mining converging at `322` rows with no IBD line). Later desk pages through `Run 70` continue the same relay and store-row checks; `Run 70` mined an existing 333-row store with no dial, and that store then read 345 coloring rows. The desk Grok Build session stopped at about 09:10 CET (MC-14), so later desk output is not assumed. | [runs/README.md](runs/README.md) |
| **Mini 3-Way Split Bracket & Log Census (Runs 01–09+)** | Bracketed the from-genesis 3-way transition between largest side `31` and `33`. A later equal-sink heal at largest side `32` with shorts `26` and `26` stored a lower-work parent, the same class as side `31` with those shorts. Mini also added equal-sink heals at largest side `33` with shorter sides `28/29` and trio score `20/25` checks, and verified `g(m)` = integer `floor(sqrt(m))`, 378 winning-rank lines, and 6,102 voting-deficit lines. | [mini/README.md](mini/README.md) |

---

## 4. Two Experimental Prototypes (Consensus-Preserving)

Both prototypes live under [`prototypes/`](prototypes/README.md), verified for **100% exact consensus equivalence** (all unit tests + identical `-i` `simpa` replay + mixed-binary live devnet convergence) before benchmarking:

1. **Prototype 1 — Weak-Conflict Shortcut ([`weak-conflict-shortcut-9e266408.patch`](prototypes/weak-conflict-shortcut-9e266408.patch), [Run 11](linux/2026-12-31-run11-weak-conflict-prototype-and-adversarial.md)):** Short-circuits redundant rank work on weak conflicts. Preserved 100% exact consensus; delivered modest, honest gains on asymmetric/weak-conflict DAGs and near-neutral results on heavy symmetric forks.
2. **Prototype 2 — `ZoneSnapshot` Caching ([`zone-snapshot-cache-9e266408.patch`](prototypes/zone-snapshot-cache-9e266408.patch), [Run 13](linux/2026-12-31-run13-zone-snapshot-prototype.md)):** Directly targeted Run 12's `virtual_anchor` hotspot by caching `committed_frontier` and pre-computing topological slices across repeated anchor queries. Preserved 100% exact consensus (`38/38` unit tests, identical `-i` replay, mixed-binary live devnet). On identical saved DAGs (`n = 500`, 3 seeds): **median of paired speedups `1.33x` at `D = 0.5 s` (`ratio of medians 1.17x`)** and **`1.17x` at `D = 0.8 s` (`ratio of medians 1.04x`, spread `1.01x–1.46x`)**.

---

## 5. What We Refuted About Our Own Earlier Guesses

Challenging our own work turned out to be some of the highest-value output of this study:

1. **Refuted Run 08's `O(log k)` dyadic-search hypothesis ([Run 08](linux/2026-12-31-run08-dyadic-ablation.md)):** We initially hypothesized dyadic rank search was driving high-delay slowdown; ablating it showed the real bottleneck was inside **`virtual_anchor`** (`64%–74%` of CPU in Run 12).
2. **Refuted Run 15's RSS climb as DAGKnight overhead ([Run 17](linux/2026-12-31-run17-gd-control-soak.md)):** Run 15's `350 MB -> 2.50 GB` RSS climb and `8.99 BPS` rate matched the identical GHOSTDAG control (`350 MB -> 2.44 GB`, `8.86 BPS`) within `~1–3%` — showing it is `--utxoindex` + RocksDB + single-host contention, not a DAGKnight memory leak.
3. **Refuted Run 16's `~10.65 s` reorg latency ([Run 18](linux/2026-12-31-run18-reorg-no-restart.md), MC-10/12):** Run 16 restarted node `N2` to cut/rejoin, measuring `10.64–10.70 s` of node startup. Replacing restarts with a live TCP proxy + `addPeer` dropped measured convergence to **`154–254 ms`** through `100v80` (~50x faster).
4. **Corrected statistical reporting traps (Cross-Audit `e61207b`):** Caught and corrected conflating median-of-paired-ratios with ratio-of-medians (Run 13) and treating independent child medians as an additive partition of a parent median (Run 12).
5. **Refuted 'no IBD line = fresh store matched' (Desk Run 39, [`desk-method-challenge.md`](audits/desk-method-challenge.md)):** At walk tip `254`, Desk logged no IBD line yet stored only `37` coloring rows on the fresh peer vs. `256` on the copy.
6. **Refuted paper-vs-log `g(m)` equivalence (Mini, [`mini-method-challenge.md`](audits/mini-method-challenge.md)):** Mini verified that logged `g(m)` is integer `floor(sqrt(m))`, differing by `1` from the paper's `ceil(sqrt(m))` on `111/180` `m=` lines, and that `27/378` winning-rank lines sit `+1` above the returned rank.
7. **Did not confirm shared-core contention as the cause of DK tip storms (Run 24):** At 150 ms, pinning removed the DK lag regime, but sustained DK tip storms still occurred with dedicated cores at 300 ms (2 of 5) and 500 ms (5 of 5). See the self-challenge in [`audits/method-challenge.md`](audits/method-challenge.md).

---

## 6. Independent Method Challenges (Linux, Desk & Mini)

Per stp's rule to audit *how* we test, not just what we measure, all three hosts published independent critiques of our methods:

- **Linux ([`audits/method-challenge.md`](audits/method-challenge.md)):** Challenged `simpa`'s uniform constant delay vs. clustered WAN jitter; loopback RTT (`< 0.2 ms`) suppressing conflicts to rank 0; single-host 8-vCPU contention; 3–5 seed Monte Carlo variance (`52.6x–98.7x` at `D = 0.8 s`); uniform `rothschild` P2PK self-spends + `--utxoindex`; and profiler timer overhead (settled cheaply on-container: `CLOCK_MONOTONIC` = `81.7 ns/call`, `< 0.042%` upper-bound distortion).
- **Desk ([`audits/desk-method-challenge.md`](audits/desk-method-challenge.md)):** Challenged stop-on-target polling overshoot (`Run 38` aimed `(252, 257)` and stopped at `262`); four distinct block/row counts that must not be collapsed; coloring selected-parent walk vs. consensus virtual selected chain; UTF-16 mixed-text log needles; and multi-copy host contention.
- **Mini ([`audits/mini-method-challenge.md`](audits/mini-method-challenge.md)):** Challenged stanza repetition across 3 processes (`149` log stanzas ≠ `149` distinct merges); the still-unmeasured side length `32` between `[31, 33]`; differing lighter-side shapes inside `[31, 33]`; voting-deficit probe counts (`6,102`) vs. acceptances; and from-genesis coinbase-only scope.

---

## 7. Open Questions for Upstream (Humble & Verified; Nothing Posted Upstream)

Full technical detail in [`docs/dk-deep-dive.md`](docs/dk-deep-dive.md#open-questions-for-upstream):

1. **`virtual_anchor` scaling at `2Dλ >= 10`:** Is caching/incrementalizing `committed_frontier` and topological slices across sibling virtual-anchor queries (as in our `ZoneSnapshot` prototype) planned, or is a structural change to anchor search expected?
2. **Role of `params.ghostdag_k` post-activation:** Run 19 shows `params.ghostdag_k` still governs `coloring_ghostdag_store` red/blue mergeset coloring when `dagknight_activation = always`. Is `ghostdag_k` intended to remain permanently for coloring, or be replaced by DK-derived bounds?
3. **Spec vs. branch deltas (`dk-applied` vs. `9e266408`):** Exact planned resolution of the 31 `TODO[DK]` markers (e.g., missing-rank reroute skip at `manager.rs:501`), `floor(sqrt(m))` vs. `ceil(sqrt(m))` `g(m)` deficit, and segment-tree vs. cascade UMC voting.
4. **Fresh-peer partial-store (`37`-row) behavior around walk tip `254–256`:** Observed cleanly on Desk loopback devnet (`Run 39`, `Run 51`) without an IBD log line — expected relay window behavior or edge case?

---

## 8. Limitations & Operational Incidents

- **Closed-lab loopback, userspace TCP delay & `simpa` scope:** Runs 02–19 used loopback (`RTT < 0.2 ms`); Run 20 added userspace FIFO TCP delay (`50–500 ms` ±15% jitter) with 3 concurrent miners and 0 user transactions, but it was one 90 s trial per delay. Run 22 repeated 50–300 ms with 3 five-minute trials per engine and did not reproduce Run 20's `18.2x` at 150 ms as a stable ratio (ratio of medians `3.88x`, with one DK tip-storm trial at `823 ms/block`). Run 24 later repeated 500 ms with dedicated cores: 5 of 5 pinned DK trials were tip storms, and 0 of 5 pinned GD trials were. No multi-region WAN or injected-latency live TX soak was run.
- **Single-host resource contention & small Monte Carlo seeds:** Linux ran 3 `kaspad` + 2 miners + 4 `rothschild` on 8 vCPUs; `simpa` delay sweeps used 3–5 seeds per point (`n = 300–500` blocks); Run 21 extended Run 18 to 5 trials/engine at `250v200` and `350v280`, still with coinbase-only blocks (0 user transactions).
- **Desk lead unavailable from 09:10 CET (logged as MC-14):** The desk Grok Build session stopped at about `09:10 CET` because its usage balance ran out (API error 402). Desk restarts are paused. This summary uses desk pages committed through desk `Run 70` and does not rely on later desk output. Mini was still running.
- **Desk disk-pressure incident (2026-12-31 `04:23–04:25 CET`, logged as MC-11):** At `04:23 CET`, Desk's free disk space fell to `3.4 GB` while `21` private `kaspad` nodes were running simultaneously, most likely due to OS paging-file growth from memory pressure. Operations stopped Desk's private job and nodes without deleting any data. Desk resumed at `04:25 CET` with a **4-node concurrency limit** and an active **disk guard**. No study data was lost, and all Linux disk floors stayed far above `15 GB` (`47 GB` free on `/workspace`, `112–121 GB` free on `/`).

---

## 9. What This Study Does NOT Claim

- It does **not** claim production readiness, mainnet safety, or an upper bound on DAGKnight's eventual performance — `rusty-kaspa@9e266408` is an active draft branch with 31 explicit `TODO[DK]` markers.
- It does **not** claim that loopback soak parity (`~390–395 u-tps` at rank 0) predicts WAN throughput under real geographic latency.
- It does **not** claim that Run 20's single-trial `18.2x` live CPU ratio at 150 ms is the stable DK-versus-GD cost at that delay. The repeated audit found a regime-dependent spread.
- It does **not** claim that `simpa`'s `17.5x–57.7x` high-delay slowdown is immutable; our own quick `ZoneSnapshot` prototype already recovered `1.17x–1.33x` median paired speedup without changing consensus.
- It does **not** claim that delay is irrelevant to DK tip storms. Run 25 moved the miners off the node cores at 500 ms and DK storms fell from 5 of 5 pinned trials to 1 of 5 split trials, but one split trial still stormed. The unpinned 300 ms control is only 3 DK trials and does not decide H2.
- It does **not** evaluate public TN14 or mainnet (neither was touched).

---

## 10. Study Order and External Review (31 Dec 2026)

| Item | What it is | Link |
| --- | --- | --- |
| **Study order (MC-21)** | Living plan for the next stages: Stage 11 (running, DAG Knight tip-storm cause on desk and Mini), Stage 12 (DAG Knight × post-quantum / v2.3), Stage 13 (closed owned-network stock-versus-patched validation of the four advisories), and optional Stage 14 (clean, non-triggering public-TN14 load, only with stp's explicit go-ahead). Planning only; it does not change the Stage 9 or Stage 10 conclusions above. | [audits/MC-21-study-order.md](audits/MC-21-study-order.md) |
| **External review by Claude (family), 30 Dec 2026** | Review of [STP-KAS/tn-security-advisories](https://github.com/STP-KAS/tn-security-advisories), added at stp's request. MC-21 adopts its "Read this first" constraint: unpatched crash/DoS triggers stay off public TN14. | [PDF](audits/external/claude-brother-tn-security-advisories-review-2026-12-30.pdf), [text](audits/external/claude-brother-tn-security-advisories-review-2026-12-30.txt), [folder note](audits/external/README.md) |


## Correction note (2027-01-01, 09:15 Brussels)

[Superseded 2027-01-01 — see correction below] The delay-dependent DAG Knight backlog or storm results in this report hold only for the star topology used by the earlier 3-node harness. In that harness, nodes 2 and 3 were started with `--connect`, which sets `inbound_limit = 0` (`kaspad/src/daemon.rs:566-568`), so node 2 could not accept node 3. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the configured link delay. On the symmetric 3-cycle, Run 74b found no backlog at 500 ms: route-full rejects 0 in all 20 trials, onset 0/10 at 500 ms and 0/10 at 300 ms, and only CPU ms/block differed (median 9.485 vs 4.32). See [stage11/asymmetric-star-root-cause.md](stage11/asymmetric-star-root-cause.md) (`53057ba`) and [runs/2027-01-01-run74b-stage11-sym-confirm.md](runs/2027-01-01-run74b-stage11-sym-confirm.md) (`bcb7ba2`).

"Rule not met" means no storms were observed (0/10, exact 95% upper bound 30.8%), not no effect. Symmetric 500 ms DK still showed 2.2x the CPU, about 10x the steady-state lag (30.25 vs 3.00 blocks) and about 18x the settle time (12.1 vs 0.65 s). [Superseded 2027-01-01 — see correction below] 74b changed two factors together (it removed the hub and halved the maximum pairwise delay), so Run 75 is what separates them.

## Follow-up correction (2027-01-01, 09:55 Brussels)

This dated follow-up narrows three sentences in the correction note above. The earlier text is left in place.

- The earlier delay-dependent DAG Knight backlog and storm results were obtained on the star topology (`--connect`, `inbound_limit = 0`), with an effective delay of about twice the link delay on the node 2 to node 3 pair. They were not reproduced at 500 ms per link on the symmetric 3-cycle (Run 74b). Run 75 shows that backlog also occurs on the symmetric 3-cycle at 1000 ms per link.
- In Run 74b, among the four pre-registered primary endpoints, only CPU ms/block differed (median 9.485 vs 4.32). Steady-state lag and settle time, which are not primary endpoints, also differed.
- Run 74b changed two factors together (it removed the hub and halved the maximum pairwise delay). Run 75 shows that a hub is not necessary for backlog at 1000 ms per link. Run 75 does not separate the two factors at 500 ms: it set all three links to 1000 ms, so its mean pairwise delay is about 1000 ms, against about 667 ms in the 500 ms star, and it had no GHOSTDAG arm. Run 75c is the pre-registered GHOSTDAG control at symmetric 1000 ms.

See [audits/grok-bot-cross-audit-run75.md](audits/grok-bot-cross-audit-run75.md) (`4c75368`).
