# Applied DAG Knight Study

> **Experimental only. [Disclaimer](DISCLAIMER.md).** Closed-lab independent technical study of a draft development branch (`kaspanet/dk-applied` + `kaspanet/rusty-kaspa` branch `dagknight`). Not a network launch, not mainnet, not an audit sign-off, and not a wallet.

## What, Why, and How

- **What:** A reproducible, multi-host, closed-lab study and two-way adversarial cross-audit of **Applied DAG Knight**, combining source reading, unit/reference test verification, Criterion benchmarks, `simpa` latency/pruning sweeps, and live private `--devnet` multi-node experiments across three hosts (Desk, Mini, and Linux).
- **Why:** On 30 Dec 2026 at `21:02:24 UTC`, Michael Sutton published [Applied DAG Knight](https://github.com/kaspanet/dk-applied) ([post](https://x.com/michaelsuttonil/status/2138380205916103077), [reply](https://x.com/michaelsuttonil/status/2138380208923378005)) detailing the algorithmic delta from the [2022 DAGKNIGHT paper](https://eprint.iacr.org/2022/1494) and pointing to `rusty-kaspa`'s unpublished `dagknight` branch. Because no public DAG Knight testnet exists yet, a closed lab is the right way to verify what is implemented today, where it diverges from the spec, and how it actually behaves under load and latency.
- **How:** Pin exact commit SHAs, build `kaspad` / `rothschild` / `simpa` in release mode, activate DAG Knight cleanly on `--devnet` via [override-dk.json](override-dk.json) (`{"dagknight_activation": 0}`), isolate peers strictly to private LAN/loopback (`--nodnsseed --disable-upnp`), log every run to the second with raw counts and Evidence A/B labels, and cross-audit continuously.

**Evidence labels:** **Evidence A** = direct reproducible code, test, benchmark, simulation, or live node output; **Evidence B** = analytical inference or recommendation grounded in Evidence A.

---

## Pinned Sources (Evidence A)

| Source | Commit SHA | Timestamp (UTC) | Subject |
| --- | --- | --- | --- |
| `kaspanet/dk-applied` (`master`) | `2e53dd7df721ffc436ff29a03ce7f09a54504d45` | author `2026-12-30 13:48:27` / committer `20:13:43` | `initial publication` |
| `kaspanet/rusty-kaspa` (`dagknight`) | `9e266408ab010890f31fb47a17571628010686e4` | `2026-12-30 01:38:17` | `DAGKnight reroute logic (#1200)` |

`master...dagknight` at `9e266408`: 134 commits ahead, 25 behind, 90 files changed. The branch intentionally panics if started on mainnet (`kaspad/src/daemon.rs:285`).

---

## Plain-Language Explainer: Applied DAG Knight

For the full technical breakdown (including all 31 `TODO[DK]` markers, spec-vs-code deltas, and concrete engineering suggestions), read **[docs/dk-deep-dive.md](docs/dk-deep-dive.md)**.

- **Parameterless `k`:** GHOSTDAG hard-codes a fixed delay parameter `k` (e.g., `124` at 10 BPS). DAG Knight searches for the *smallest* disconnectivity width `k` at which one competing side achieves Uniform Majority Coverage (UMC) — tightening confirmations when latency is low and widening automatically when latency spikes.
- **Diamond Coloring:** Builds valid `k`-clusters by chaining ancestor anchors with capped open-diamond packets (`min(k + 1, |D(a, b)|)`), avoiding per-block Blue Anticone Set bookkeeping.
- **Rerouting:** Committed colorings normally stick to agreeing anchors; rerouting lets a block switch back to the free coloring whenever `k` exceeds its recorded conflict rank `r(b)`, preventing early low-rank choices from trapping later wide-`k` searches.
- **Incremental UMC:** Maintains every blue block's future blue-minus-red score (`>= -d`) using a versioned segment tree with bounded prefix-with-holes updates (in `9e266408`, implemented via work-weighted UMC cascade voting with `floor(sqrt(k))` deficit and persisted checkpoints).
- **Weak-Conflict Shortcut:** Spec design (30 Sep 2026) to stop coloring upward once a verifiable cut proves the strong side wins at low rank. **Not yet in `9e266408`.** The symmetric `D >= 0.8 s` slowdown is a measurement of that unpatched commit. Run 11's experimental patch did not remove it: `8.1x–72.4x` on the old-fork attacker, and `1.025x–1.26x` on symmetric `simpa`.
- **Pruning:** Separates fixed-width reward/blueScore coloring from monotonically increasing topology `blueWork`, and defines conflict-local `Qualified(B)` / `Consistent(B)` predicates for pruning above `P` (still marked `TODO[DK]` in `pruning_processor/processor.rs:509`).

---

## Architecture & Study Flow

### Closed-Lab Topologies
```mermaid
flowchart LR
    subgraph DeskLab["Desk Closed Devnet (LAN / Local)"]
        D1["Node A Listener (--devnet + override-dk.json)"]
        D2["Node B Joiner / Mini LAN Peer"]
        DM["CPU Miners & Rothschild"]
        D2 -->|"Private P2P (no DNS seeders)"| D1
        DM -->|"Loopback gRPC"| D1
        DM -->|"Loopback gRPC"| D2
    end
    subgraph LinuxLab["Linux Independent Lab (Loopback Only)"]
        L1["L1 Listener"]
        L2["L2 Peer / Partition Node"]
        L3["L3 Fresh IBD / 3-Way Split Node"]
        SIM["simpa (10-BPS Latency & Pruning Sweeps)"]
        BN["Criterion dagknight_benches (k=4..36)"]
        L2 -->|"Loopback P2P"| L1
        L3 -->|"Loopback P2P"| L1
    end
```

### Partition-and-Heal & Conflict Resolution Flow
```mermaid
sequenceDiagram
    participant L1 as Node L1 (Side A)
    participant L2 as Node L2 (Side B)
    Note over L1,L2: Synced at common base (conflict root c)
    L1--xL2: Partition (peer disconnected)
    par Concurrent Mining
        L1->>L1: Mine Side A blocks
        L2->>L2: Mine Side B blocks
    end
    L2->>L1: Reconnect & relay competing branch
    L1->>L1: DagknightExecutor: RankSearcher + UMC + Tiebreak
    L2->>L2: DagknightExecutor: RankSearcher + UMC + Tiebreak
    Note over L1,L2: Verify identical sink, selectedParent & blockCount
```

### Study & Two-Way Cross-Audit Pipeline
```mermaid
flowchart LR
    PIN["1. Pin SHAs (dk-applied + rusty-kaspa)"] --> READ["2. Independent Source Reading"]
    READ --> BUILD["3. Release Build + Unit/Ref Tests"]
    BUILD --> RUNS["4. Live Devnet + simpa + Benches"]
    RUNS --> AUDIT["5. Two-Way Cross-Audit & Method Changes"]
    AUDIT -->|"Challenge assumptions & refine tests"| RUNS
```

---

## Run Index (Desk, Mini, and Linux)

| Host | Run | Time (CET) | Focus | Headline Result (Evidence A) | Log |
| --- | --- | --- | --- | --- | --- |
| **Desk** | Run 1 | 2026-12-30 22:39 | 1-node linear coinbase chain | 129 blocks mined (1t); highest 10s window 30 blocks; 0 submit failures | [runs/2026-12-30-run1-linear.md](runs/2026-12-30-run1-linear.md) |
| **Desk** | Run 2 | 2026-12-30 22:54 | 1-host partition & merge | 269 level-0 rows, max blue-set 50, 0 coloring-vs-topology SP diffs | [runs/2026-12-30-run2-partition.md](runs/2026-12-30-run2-partition.md) |
| **Desk** | Run 3 | 2026-12-30 22:56 | Peered 1t vs 1t weave | 159 blocks each (428 rows), 0 SP diffs, RSS 87.9 / 76.0 MB | [runs/2026-12-30-run3-weave.md](runs/2026-12-30-run3-weave.md) |
| **Desk** | Run 4 | 2026-12-30 22:58 | Longer split (red-set 144) | 215 listener blocks; max red-set 144 (`> ghostdag_k = 124`); 0 SP diffs | [runs/2026-12-30-run4-reds.md](runs/2026-12-30-run4-reds.md) |
| **Desk** | Run 5 | 2026-12-30 23:09 | Peered 1t vs 4t skewed weave | 1,364 blocks (265 + 1,099), 0 failures | [runs/2026-12-30-run5-skew.md](runs/2026-12-30-run5-skew.md) |
| **Desk** | Run 6 | 2026-12-30 23:14 | Two-key `rothschild` self-spends | Verified `2x` maturity filter (2,000 DAA) and block inclusion | [runs/2026-12-30-run6-tx.md](runs/2026-12-30-run6-tx.md) |
| **Desk** | Run 7 | 2026-12-30 23:19 | Debug restart + peered mine | 146 blocks, `584 dk::sp:`, `150` conflicts, `24 dk::tiebreak:`, 0 SP diffs across 2,579 rows | [runs/2026-12-30-run7-debug.md](runs/2026-12-30-run7-debug.md) |
| **Desk** | Run 8 | 2026-12-30 23:23 | Fresh-datadir IBD | 2,577 blocks (2,725 txs) synced in `1.696 s` on same host | [runs/2026-12-30-run8-ibd.md](runs/2026-12-30-run8-ibd.md) |
| **Desk** | Run 9 | 2026-12-30 23:31 | Separate short pruning depths | Fresh pair. Merge depth 400, finality depth 100, pruning depth 300. Eleven passes, each pruned 0, last traversed 1,100. Selected parents equal on 1,486 rows. Datadirs deleted. | [runs/2026-12-30-run9-prune.md](runs/2026-12-30-run9-prune.md) |
| **Desk** | Run 10 | 2026-12-30 23:44 | Three-process even split, no mine after reconnect | Fresh trio, stock devnet blockrate, activation 0. Submitted 609. Stores 611 rows, selected parents equal, max red-set 0. | [runs/2026-12-30-run10-trio.md](runs/2026-12-30-run10-trio.md) |
| **Desk** | Run 11 | 2026-12-30 23:54 | Mine after the three sides reconnect | Same trio. 57 blocks. 668 level-0 rows, 8 with different selected parents, on all three processes. Coloring max red-set 225, topology max red-set 188. | [runs/2026-12-30-run11-merge.md](runs/2026-12-30-run11-merge.md) |
| **Desk** | Run 12 | 2026-12-31 00:00 | Fresh-datadir IBD of that chain | Started to completed in 5.134s. Fresh store matched: 668 rows, the same 8 selected-parent differences. Datadir deleted. | [runs/2026-12-30-run12-ibd.md](runs/2026-12-30-run12-ibd.md) |
| **Desk** | Run 13 | 2026-12-31 00:03 | Topology blue score of those 8 parents | Both parents on each row have equal topology blue score and equal topology blue work. Not a lower-work choice. | [runs/2026-12-30-run13-equal-work.md](runs/2026-12-30-run13-equal-work.md) |
| **Desk** | Run 14 | 2026-12-31 01:32 | Fresh three-process split, sides 13, 12, 12 | 40 blocks in the processed windows. 42 level-0 rows, 0 selected-parent differences, one mergeset of 25 blues and 0 reds, on all three processes. | [runs/2026-12-31-run14-gap1.md](runs/2026-12-31-run14-gap1.md) |
| **Desk** | Run 15 | 2026-12-31 01:37 | Fresh three-process split, sides 13, 11, 11 | 2 level-0 rows on all three processes store a coloring parent at blue score 11, work 5470586, against a topology parent at blue score 13. Coloring work is lower. Red-set 0. | [runs/2026-12-31-run15-lower-work.md](runs/2026-12-31-run15-lower-work.md) |
| **Desk** | Run 16 | 2026-12-31 01:40 | Reopen the run 15 datadirs | No new blocks. After a hard stop, dialer C and the listener each read back the same 2 lower-work rows. | [runs/2026-12-31-run16-reopen.md](runs/2026-12-31-run16-reopen.md) |
| **Desk** | Run 17 | 2026-12-31 01:41 | Fresh peer of the run 15 chain | No new mine. Three empty datadirs each stored 37 level-0 rows and 0 selected-parent differences. Each log accepted 3, orphaned 36, and unorphaned 32. The source stayed at 41 rows and the same 2 lower-work differences. | [runs/2026-12-31-run17-fresh-peer.md](runs/2026-12-31-run17-fresh-peer.md) |
| **Desk** | Run 18 | 2026-12-31 01:57 | Fresh peer of a cold copy of that store | No new mine. The copy read 41 rows and the same 2 lower-work differences. The fresh peer stored 37 rows and 0 differences. Accepted 3, orphaned 36, unorphaned 32. No IBD line. | [runs/2026-12-31-run18-cold-copy.md](runs/2026-12-31-run18-cold-copy.md) |
| **Desk** | Run 19 | 2026-12-31 02:26 | Which four source rows that fresh peer omits | No new mine. The fresh store is the 37-row subset. The four absent rows are two blue-score-36 merges, both with all three direct parents already in the fresh store, then blue scores 38 and 39. Three of the four sit on a 16-row coloring selected-parent walk. No IBD line. | [runs/2026-12-31-run19-missing-four.md](runs/2026-12-31-run19-missing-four.md) |
| **Desk** | Run 20 | 2026-12-31 02:33 | Same opening lines, unorphan 36 of 36 | A copy and one empty datadir. Accepted 3, orphaned 36, unorphaned 36. Store compare before the extra block: 41 and 41. One later block was stored by both sides, 42 and 42, with the 2 selected-parent differences. No IBD line. | [runs/2026-12-31-run20-unorphan-36.md](runs/2026-12-31-run20-unorphan-36.md) |
| **Desk** | Run 21 | 2026-12-31 02:35 | Restarted original listener, unorphan 32 | No new mine. Accepted 3, orphaned 36, unorphaned 32. Fresh store 37 linear rows. The four absent rows match run 19's groups. No IBD line. | [runs/2026-12-31-run21-restarted-listener.md](runs/2026-12-31-run21-restarted-listener.md) |
| **Desk** | Run 22 | 2026-12-31 02:37 | Second same-second copy, no extra block | Accepted 3, orphaned 36, unorphaned 36. Both sides 41 rows, 0 rows on only one side. Original listener stayed at 41 and 2 differences. No IBD line. | [runs/2026-12-31-run22-samestart.md](runs/2026-12-31-run22-samestart.md) |
| **Desk** | Run 23 | 2026-12-31 02:41 | Quiet copy, then dial, unorphan 32 | The copy was listening, and its log had been still for eight one-second checks with no peer, before the empty peer started. Accepted 3, orphaned 36, unorphaned 32. Fresh store 37 rows. Same four absent groups. No IBD line. | [runs/2026-12-31-run23-quiet-copy.md](runs/2026-12-31-run23-quiet-copy.md) |
| **Desk** | Run 24 | 2026-12-31 02:44 | Empty peer first, unorphan 36 | The empty peer was up before the copy. The connection line is 26.769 seconds after the copy's server line. Accepted 3, orphaned 36, unorphaned 36. Both sides 41 rows. No IBD line. | [runs/2026-12-31-run24-dial-first.md](runs/2026-12-31-run24-dial-first.md) |
| **Desk** | Run 25 | 2026-12-31 02:47 | Same order as run 24, unorphan 32 | Connection line 26.618 seconds after the server line. Accepted 3, orphaned 36, unorphaned 32. Fresh store 37 rows. Same four absent groups. No IBD line. | [runs/2026-12-31-run25-dial-first-repeat.md](runs/2026-12-31-run25-dial-first-repeat.md) |
| **Desk** | Run 26 | 2026-12-31 02:49 | Third empty-peer-first attempt, unorphan 32 | Connection line 26.624 seconds after the server line. Accepted 3, orphaned 36, unorphaned 32. Fresh store 37 rows. Same four absent groups. No IBD line. | [runs/2026-12-31-run26-dial-first-third.md](runs/2026-12-31-run26-dial-first-third.md) |
| **Desk** | Run 27 | 2026-12-31 02:51 | Tiebreak lines in six relay windows | Re-read only. 237 `dk::tiebreak` lines, all inside the connection-to-unorphan windows of runs 20 and 22–26. An `m = 0` search with blue score 2 appears on each unorphan-36 window and on no unorphan-32 window. | [runs/2026-12-31-run27-tiebreak-windows.md](runs/2026-12-31-run27-tiebreak-windows.md) |
| **Desk** | Run 28 | 2026-12-31 03:05 | Which store rows those three searches name | Read-only. Both sides are the only two coloring-blue-score-36 rows. The winner on all three is the one on the 16-row coloring selected-parent walk. Not a cause. | [runs/2026-12-31-run28-score36-sides.md](runs/2026-12-31-run28-score36-sides.md) |
| **Desk** | Run 29 | 2026-12-31 03:15 | IBD of the extended copy | Copy mined from 41 to 478 rows, still 2 differences. Empty peer logged IBD started to completed in 181 ms, 476 headers and 476 blocks. Fresh store matched, including the 2 lower-work rows. Not a rate. | [runs/2026-12-31-run29-ibd-extended.md](runs/2026-12-31-run29-ibd-extended.md) |
| **Desk** | Run 30 | 2026-12-31 03:18 | Second IBD of that same copy | No new mine. IBD started to completed in 157 ms. Same 476 headers and 476 blocks. Fresh store matched again. Not a rate. | [runs/2026-12-31-run30-ibd-repeat.md](runs/2026-12-31-run30-ibd-repeat.md) |
| **Desk** | Run 31 | 2026-12-31 03:23 | Under-span copy, no IBD line | Copy mined from 41 to 203 rows, walk tip coloring blue score 201, still 2 differences. Empty peer logged no IBD line. Accepted 3, orphaned 100 then 98, unorphaned 20 then 178. Fresh store matched. The 10-second summary logged 201 blocks. Not a rate. | [runs/2026-12-31-run31-under-span.md](runs/2026-12-31-run31-under-span.md) |
| **Desk** | Run 32 | 2026-12-31 03:33 | Past-span copy, IBD line | Copy mined from 41 to 327 rows, walk tip coloring blue score 325, still 2 differences on a later read. Empty peer logged IBD started to completed in 185 ms, 325 headers and 325 blocks. Fresh store matched. The 10-second summary logged 325 blocks. Not a rate. | [runs/2026-12-31-run32-past-span.md](runs/2026-12-31-run32-past-span.md) |
| **Desk** | Run 33 | 2026-12-31 03:37 | Mid-span copy, IBD line | Copy mined from 41 to 273 rows, walk tip coloring blue score 271. Empty peer logged IBD started to completed in 109 ms, 271 headers and 271 blocks. Fresh store matched. A later read had 2 differences. The 10-second summary logged 271 blocks. Not a rate. | [runs/2026-12-31-run33-mid-span.md](runs/2026-12-31-run33-mid-span.md) |
| **Linux** | Run 01 | 2026-12-30 22:20 | Release build + Python & Rust suites | 52/52 Python pass; 89/89 DK unit pass; `dagknight_test` empty stub | [linux/2026-12-30-run01-build-and-tests.md](linux/2026-12-30-run01-build-and-tests.md) |
| **Linux** | Run 02 | 2026-12-30 22:36 | 3-node loopback devnet & live DK divergence | 430-blk IBD `16.274 s`; `SIGKILL` recovery `6.081 s`; live tiebreak at `m = 42` picked lower-`blueWork` tip (`blueScore 62` vs `72`) | [linux/2026-12-30-run02-loopback-devnet.md](linux/2026-12-30-run02-loopback-devnet.md) |
| **Linux** | Run 03 | 2026-12-30 23:11 | `dagknight_benches` + `simpa` sweeps & pruning | `k = 4 -> 36`: `15.81 ms -> ~125.2 s`; `simpa` 10 BPS: `1,733 b/s` (`0.2 s`) -> `22.9 b/s` (`0.8 s`) -> `< 1.5 b/s` (`2.0 s`); 1-BPS pruning pass, 10-BPS panic | [linux/2026-12-30-run03-simpa-and-benches.md](linux/2026-12-30-run03-simpa-and-benches.md) |
| **Linux** | Run 04 | 2026-12-30 23:32 | 3-node weaving + rothschild TX ramp | 3,668 blks exact 3-node sync; 14,669 dk::sp:, 820 conflicts; peak 1,261 txs/10s (mempool 0) | [linux/2026-12-30-run04-tx-and-concurrency.md](linux/2026-12-30-run04-tx-and-concurrency.md) |
| **Linux** | Run 05 | 2026-12-30 23:42 | Live 10-BPS short-depth pruning & IBD | 2 pruning movements (192 pruned, 0 panics); fresh pruned IBD (proof + 598 UTXOs + SMT) in 0.363 s | [linux/2026-12-30-run05-pruning-and-ibd.md](linux/2026-12-30-run05-pruning-and-ibd.md) |
| **Linux** | Run 06 | 2026-12-30 23:32 | Controlled A/B simpa (DK vs GD) & 2Dλ law | DK 1.63x->77.4x->165x+ slower vs GD at D=0.2..2.0s; 2Dλ=10 invariant 1-20 BPS; 10-BPS simpa panic confirmed GD-identical | [linux/2026-12-30-run06-simpa-ab-and-2dl.md](linux/2026-12-30-run06-simpa-ab-and-2dl.md) |
| **Linux** | Run 07 | 2026-12-30 23:47 | Lossless 3-node level-0 divergence proof | Real stored merge block (`blueScore 45`, 3 parents) on all 3 nodes persisted `selectedParent` `blueScore 21` (`0x9f5c46`) over `24` (`0xb62050`) via `m = 11` tiebreak | [linux/2026-12-30-run07-level0-divergence.md](linux/2026-12-30-run07-level0-divergence.md) |
| **Linux** | Run 08 | 2026-12-31 00:05 | Controlled dyadic-rank ablation (`simpa` + Criterion) | Dyadic bands cut `k=9..25` bench time **32.7%–43.6%** (`1.49x–1.77x`) and `D=0.8s` `simpa` **1.53x**. The symmetric slowdown remains an unpatched `9e266408` measurement. Run 11's patch did not remove it. | [linux/2026-12-31-run08-dyadic-ablation.md](linux/2026-12-31-run08-dyadic-ablation.md) |
| **Linux** | Run 09 | 2026-12-31 00:12 | Multi-miner `simpa` (`m=1..8`) + dual-sender TX | `m=1..8` invariant (`157–193 b/s`), DK `blues > parents` (`+0.80..1.02`); 3-node 7,045 blks exact sync, peak `2,253 txs/10s` (`225.3 tx/s`), `0` errors | [linux/2026-12-31-run09-multiminer-and-dual-tx.md](linux/2026-12-31-run09-multiminer-and-dual-tx.md) |
| **Linux** | Run 11 | 2026-12-31 00:55 | Prototype #1: weak-conflict shortcut + adversarial tests | 100% consensus match (89/89 unit, replay, mixed 3-node); **8.09x–72.36x** on 50–500-blk old-fork attacks, only `1.025x–1.26x` on symmetric `simpa` (refuting Run 08 inference) | [linux/2026-12-31-run11-weak-conflict-prototype-and-adversarial.md](linux/2026-12-31-run11-weak-conflict-prototype-and-adversarial.md) |
| **Linux** | Run 12 | 2026-12-31 01:12 | Nanosecond CPU attribution profiling + flamegraph SVGs | `virtual_anchor` dominates symmetric high-delay DK: **64.2%** at `D=0.5s` (`39.5k` calls) and **74.1%** at `D=0.8s` (`63.4k` calls); reachability `<=0.1%`, store reads `1.2%–3.1%` | [linux/2026-12-31-run12-cpu-profile.md](linux/2026-12-31-run12-cpu-profile.md) |
| **Linux** | Run 13 | 2026-12-31 01:18 | Prototype #2: `ZoneSnapshot` + cached `committed_frontier` | 3-layer exact match (89/89 unit, 7/7 `simpa` replay, mixed 3-node). Paired-ratio medians **1.33x** at `D=0.5s` and **1.17x** at `D=0.8s`. Ratio of the median times is 1.17 and 1.04. The `k=9..25` speedups are against the stock times printed on that page. | [linux/2026-12-31-run13-zone-snapshot-prototype.md](linux/2026-12-31-run13-zone-snapshot-prototype.md) |
| **Linux** | Run 14 | 2026-12-31 01:25 | Executable Python (`dk-applied/code`) vs Rust cross-check | **2,755/2,755 (100.00%)** `blue_work` match on 103 DAGs once matching `(hbw, hash)` key; exact tie-break & single-chain vs multi-chain UMC divergences documented | [linux/2026-12-31-run14-python-vs-rust-crosscheck.md](linux/2026-12-31-run14-python-vs-rust-crosscheck.md) |
| **Linux** | Run 15 | 2026-12-31 01:57 | 65-minute 3-node loopback soak, four senders | Mean included rate 389.85 tx/s, highest observed 440.35 tx/s, 0 of 396 load windows below 225 tx/s; after drain all three nodes at 38,732 blocks and the same sink; 0 panics | [linux/2026-12-31-run15-live-soak.md](linux/2026-12-31-run15-live-soak.md) |
| **Linux** | Run 16 | 2026-12-31 03:09 | Two-node partition and rejoin by side length | 12/12 trials ended with the same sink; heal clock stayed 10.644–10.697 s and is dominated by node restart, so it is not reorg latency | [linux/2026-12-31-run16-reorg-depth.md](linux/2026-12-31-run16-reorg-depth.md) |
| **Linux** | Run 10 | 2026-12-31 00:31 | Multi-trial pure-consensus A/B `simpa` (`-t 0`) | 5-trial medians: DK `3.07x` (`D=0.2s`), `17.54x` (`D=0.5s`), `57.7x` (`D=0.8s`, 3t) slower vs GD. The page does not give the blue and parent counts behind a mergeset-depth delta. | [linux/2026-12-31-run10-multitrial-ab-spread.md](linux/2026-12-31-run10-multitrial-ab-spread.md) |
| **Linux** | Run 11 | 2026-12-31 00:42 | Experimental weak-conflict prototype & adversarial tests | 100% exact consensus match (89/89 unit, `-o/-i` replay, live mixed 3-node + withholding); **8.1x–72.4x** on 50–500-blk old-fork attacker, `1.025x–1.26x` on symmetric `simpa` | [linux/2026-12-31-run11-weak-conflict-prototype-and-adversarial.md](linux/2026-12-31-run11-weak-conflict-prototype-and-adversarial.md) |
| **Mini** | Idle | 2026-12-30 23:34 | Joiner up, no mine, no peer | Genesis RPC, block count 0, one outbound SYN_SENT, no handshake | [mini/2026-12-30-idle-joiner.md](mini/2026-12-30-idle-joiner.md) |
| **Mini** | Run 1 | 2026-12-30 23:56 | Solo debug mine, two threads, joiner still dialing | 270 blocks, 268 chain-blocks, 1080 `dk::sp`, 12 rank-0 tie-breaks, equal blue work on all 12, five transport-error dials, no peer | [mini/2026-12-30-run1-solo-debug.md](mini/2026-12-30-run1-solo-debug.md) |
| **Mini** | Run 2 | 2026-12-31 00:13 | Loopback 3-process split, no side over half | Sides 13, 11, 11, then one merge block. Coloring selected parent blue work 5470586 (blue score 11) against a direct parent at 6465238 (blue score 13). Same verdict on all three processes. | [mini/2026-12-31-run2-loopback-split.md](mini/2026-12-31-run2-loopback-split.md) |
| **Mini** | Run 3 | 2026-12-31 00:17 | Longer loopback split, same shape, reds present | Sides 90, 80, 80. Merge block blue score 158, red list 93, blue list 68. Coloring selected parent is the max-work parent, blue score 90, blue work 44759340. | [mini/2026-12-31-run3-longer-split.md](mini/2026-12-31-run3-longer-split.md) |
| **Mini** | Run 4 | 2026-12-31 00:21 | Same shape, empty red list, witness score 1 | Sides 40, 35, 35. Merge block blue score 111, red list 0, blue list 71. Coloring selected parent is the max-work parent, blue score 40, blue work 19893040. Search `m = 39`, winning rank 40. | [mini/2026-12-31-run4-boundary.md](mini/2026-12-31-run4-boundary.md) |
| **Mini** | Run 5 | 2026-12-31 00:34 | Same shape, listener target 20 stopped at 21 | Sides 21, 18, 18. Merge block blue score 58, red list 0. Coloring selected parent blue score 18, blue work 8951868, under a parent at 10443846. Winning rank 19. | [mini/2026-12-31-run5-lower-again.md](mini/2026-12-31-run5-lower-again.md) |
| **Mini** | Run 6 | 2026-12-31 00:38 | Same shape, listener target 30 stopped at 31 | Sides 31, 26, 26. Merge block blue score 84, red list 0. Coloring selected parent blue score 26, blue work 12930476, under a parent at 15417106. Winning rank 29. | [mini/2026-12-31-run6-side-31.md](mini/2026-12-31-run6-side-31.md) |
| **Mini** | Run 7 | 2026-12-31 00:45 | Same shape, three sibling tips, max-work parent | Sides 36, 32, 32. Selected chain grew by 1 while block count went 100 to 103. Each tip blue score 101, red list 0. Coloring selected parent blue score 36, blue work 17903736. Witness scores 37, 37, and 1. Winning rank 36. | [mini/2026-12-31-run7-side-36.md](mini/2026-12-31-run7-side-36.md) |
| **Mini** | Side identity | 2026-12-31 01:29 | Re-read of runs 2–7, which chain each side is | No new mine. At largest side 13, 21, and 31 the longest chain is not a tie-break side and the selected parent is a shorter chain's tip. At 36, 40, and 90 all three chains are sides and the score-1 side is the longest chain. | [mini/2026-12-31-side-identity.md](mini/2026-12-31-side-identity.md) |
| **Mini** | Run 8 | 2026-12-31 01:37 | Same shape, third process stopped at 31 | Sides 33, 30, 31. One merge block, blue score 95, red list 0, blue list 62. Coloring selected parent blue score 33. Search `m = 34`, scores 34, 34, and 1, winning rank 34. | [mini/2026-12-31-run8-side-33.md](mini/2026-12-31-run8-side-33.md) |
| **Mini** | Run 9 | 2026-12-31 01:49 | Same shape, listener target 32 stopped at 33 | Sides 33, 29, 29. One merge block, blue score 92, red list 0, blue list 59. Coloring selected parent blue score 33, blue work 16411758, against two parents at 14422454. Search `m = 33`, scores 1, 34, and 34, winning rank 33. | [mini/2026-12-31-run9-side-33-gap4.md](mini/2026-12-31-run9-side-33-gap4.md) |
| **Mini** | Scan window | 2026-12-31 03:25 | Re-read of runs 2–9, how far the witness scan went | No new mine. Lower-work merges stop at `ell + 2` with both scores still at the horizon. Max-work merges scan all of F, and exactly one score is 1. Side length 32 still unmeasured. | [mini/2026-12-31-scan-window.md](mini/2026-12-31-scan-window.md) |
| **Mini** | Rank domain | 2026-12-31 03:28 | Re-read of the same logs, which ranks are logged | No new mine. Every complete max-m stanza is rank `m` or `m + 1` only. Two sides on runs 2, 5, and 6. Three sides on runs 3, 4, 7, 8, and 9. | [mini/2026-12-31-rank-domain.md](mini/2026-12-31-rank-domain.md) |
| **Mini** | Score 1 | 2026-12-31 03:31 | Re-read, what a witness score of 1 is | No new mine. Score 1 is the second-to-last scanned position. Every complete max-m stanza on runs 3, 4, 7, 8, and 9 has one such score and scans all of F. | [mini/2026-12-31-score-one.md](mini/2026-12-31-score-one.md) |
| **Mini** | Scan classes | 2026-12-31 03:35 | Re-read, every gap-free tie-break | No new mine. 149 gap-free stanzas. 66 stop at `ell + 2` with every score at the horizon. 83 scan the whole horizon and have a score below it. No other shape. | [mini/2026-12-31-scan-classes.md](mini/2026-12-31-scan-classes.md) |
| **Mini** | Logged g(m) | 2026-12-31 03:40 | Re-read, every `m =` line | No new mine. 180 lines. Logged `g` is the integer square root on all of them. 111 are smaller by 1 than the smallest integer whose square is at least `m`. Logged `ell` matches on all 180. | [mini/2026-12-31-g-of-m.md](mini/2026-12-31-g-of-m.md) |

---

## Key Documents

- **[docs/dk-deep-dive.md](docs/dk-deep-dive.md)** — Plain + technical explainer, promised claims, complete 31-item `TODO[DK]` inventory, empirical latency cliff, and spec-vs-code improvement proposals.
- **[NODE-RECIPE.md](NODE-RECIPE.md)** — Closed-lab build and peer-isolation recipe.
- **[CROSS-AUDIT.md](CROSS-AUDIT.md)** — Desk independent source reading cross-audit.
- **[audits/linux-crossaudit.md](audits/linux-crossaudit.md)** — Hourly two-way Linux cross-audit of Desk & Mini runs.
- **[audits/method-changes.md](audits/method-changes.md)** — Honest log of where we challenged and changed our own testing methodology.
- **[prototypes/README.md](prototypes/README.md)** — Experimental closed-lab prototype patches (not upstream code).
- **[DISCLAIMER.md](DISCLAIMER.md)** — Standard repository disclaimer.

---

## What This Study Does Not Claim

- **Not a mainnet or public-testnet benchmark:** Every live node run here is on a closed `--devnet` with CPU mining and local/LAN latency; `simpa` runs simulate delay in-process without real P2P serialization.
- **Not a final performance bound for DAG Knight:** The `D >= 0.8 s` slowdown is a measurement of unpatched `9e266408`. The `k = 36` figure is Run 03's stopped-early Criterion warmup estimate: `1252.2 s` for 10 samples, reported as `125.2 s`. Run 11's shortcut patch did not remove the symmetric slowdown. We report only what was highest observed under this setup, never a protocol limit.
- **Not a formal security proof or audit sign-off:** We test observable code behavior, unit suites, and live conflict edge cases; formal security proofs (including pruning's working security hypothesis and tiebreak horizon conjecture) belong to the spec authors.
- **Not a product, release, or wallet:** Nothing here is submitted upstream or recommended for production.

Desk runs 1–10 stored the same coloring selected parent and topology selected parent on every level-0 row read (including run 9's 1,486 rows and run 10's 611 rows; run 10 tested a 3-process even split but stopped mining before the three sides reconnected, so no merge block was mined on top of the three tips). Answering Desk's cross-audit note on Run 02, Linux Run 07 reproduced a lossless 3-way no-majority split and mined a real level-0 merge block (`blueScore 45`, 3 direct parents) after reconnect — stored identically across all 3 nodes — whose persisted `selectedParent` (`blueScore 21`, `0x9f5c46`) diverges from max-`blueWork` topology (`blueScore 24`, `0xb62050`).

Desk run 11 mined 57 blocks on the run 10 trio after reconnect. All three processes then had 668 level-0 rows, 8 of them with different coloring and topology selected parents. That probe compares the stored fields and the set lengths. It does not report blue scores of those parents. Desk run 12 downloaded that same chain into a fresh datadir. Started to completed was 5.134 seconds. The fresh store had the same 668 rows and the same 8 differences. Desk run 13 read those parents in the topology store: on all 8 rows the two parents have equal topology blue score and equal topology blue work.

Mini run 1 is one process on the joiner, two miner threads, no completed peer. 270 blocks, 12 rank-0 tie-breaks, equal blue work on every event. It does not read the coloring store against the topology store.

Mini run 2 is three loopback processes on the joiner host. Sides of 13, 11, and 11, then one merge block of blue score 36. Its coloring selected parent has blue work 5470586. Another direct parent has blue work 6465238. All three processes returned that shape. The red list length on that block is 0. This is not the Linux run 07 block and not the desk's eight equal-work rows.

Mini run 3 repeats the three-way shape at sides 90, 80, and 80. The largest side is still under the other two combined. The one merge block stored a red list of 93 and a blue list of 68, and its coloring selected parent was the max-work parent (blue score 90, blue work 44759340). The merge-second witness scores are 91, 1, and 91, and the score-1 side won. A short chain and a longer chain with the same shape did not select the same way.

Mini run 4 is the same shape at sides 40, 35, and 35. The merge block has blue score 111, a red list of length 0, and a blue list of 71. The coloring selected parent is the unique max-work parent, blue score 40, blue work 19893040, against two parents at 17406410. The merge-second search has `m = 39` and winning rank 40. The score-1 side won on all three processes. On this pin the blue list starts with the selected parent, so the run 3 count 68 + 93 = 161 is that parent plus 160 blocks from the other two sides.

Mini run 5 aimed at sides 20, 18, and 18. The listener stopped at 21. The merge block has blue score 58, a red list of length 0, and a blue list of 40. The coloring selected parent has blue score 18 and blue work 8951868. Another direct parent has blue score 21 and blue work 10443846. The third parent ties the selected parent. A following block has one parent and blue score 59. The lower-work choice is back at largest side 21.

Mini run 6 aimed at sides 30, 26, and 26. The listener stopped at 31. The merge block has blue score 84, a red list of length 0, and a blue list of 58. The coloring selected parent has blue score 26 and blue work 12930476. Another direct parent has blue score 31 and blue work 15417106. The third parent ties the selected parent. Two following blocks have one parent each. The lower-work choice still holds at largest side 31. The red list is empty.

Mini run 7 hit sides 36, 32, and 32. The merge mine stopped at block count 103 from a target of 101. The added selected chain has length 1. Three new blocks are siblings: each has blue score 101, a red list of length 0, a blue list of 65, and the same three parents. The coloring selected parent is the unique max-work parent, blue score 36, blue work 17903736, against two parents at 15914432. Tip count stayed 3. The chain-conflict search has `m = 36`, winning rank 36, and witness scores 37, 37, and 1. The score-1 side won. This run stores a max-work parent at largest side 36. Run 8 later stores a max-work parent at largest side 33, so the change for this from-genesis shape sits between largest side 31 and largest side 33. The red list is empty on this run.

Desk run 14 is a fresh three-process split on this host, sides 13, 12, and 12, then 3 more blocks. The processed windows sum to 40 blocks on each process. The level-0 walk returned 42 rows, with 0 selected-parent differences, on all three processes. One mergeset has 25 blues and 0 reds in both stores. The listener log has tie-break lines at `m = 11` and `m = 12`. Those lines are not a stored difference. This is not the other host's 13, 11, 11 measurement.

Desk run 15 is the same fresh shape with sides 13, 11, and 11, then 4 blocks. All three processes store 41 level-0 rows and 2 selected-parent differences. On both rows the coloring parent has topology blue score 11 and work 5470586, and the topology parent has topology blue score 13. The coloring work is lower. The red-set length is 0. Run 14's one-block gap did not store a difference. This two-block gap did.

Desk run 16 stops and reopens those datadirs. No new blocks. Dialer C, reopened at 01:40:06, and the listener, reopened at 01:40:31, each read back the same 41 rows and the same 2 lower-work differences. This is not a fresh download.

Desk run 17 dials that same listener from three empty datadirs. No new mine. Each fresh store has 37 level-0 rows, 0 selected-parent differences, and max blue-set length 1. Each log accepted 3 blocks via relay, orphaned 36, and unorphaned 32. The processed window is 35 blocks. The source store stayed at 41 rows and the same 2 lower-work differences. The third attempt ran with the other two peers stopped, and the connection was still up at 01:51:35. This page does not say the 4 blocks that stayed orphaned cannot be downloaded.

Desk run 18 stops that listener, copies the datadir, and starts the listener again. A new process opens the copy. One empty datadir dials only the copy. The copy reads 41 rows and the same 2 lower-work differences. The fresh peer stores 37 rows and 0 differences, with the same 3 / 36 / 32 log counts and no IBD line. The connection was still up at 01:57:43. A freshly opened copy does not remove the stop.

Desk run 19 dials that same listener again from one empty datadir. No new mine. The log at 02:26:28.416 accepted 3 blocks via relay, orphaned 36, queued a missing-root sum of 41, and unorphaned 32. The processed window at 02:26:37.400 is 35 blocks. Store reads at 02:28:09 and 02:30:02 are the same: the fresh store has 37 level-0 rows, 0 selected-parent differences, and max blue-set length 1, and every fresh row is in the source. The four absent rows are the two blue-score-36 merges, one blue-score-38 row with two parents, and one blue-score-39 row with one parent. Both merges have all three direct parents in the fresh store. A coloring selected-parent walk from the blue-score-39 row visits 16 rows and includes three of the four. The peer was still established at 02:30:02. No IBD line. [Desk run 19](runs/2026-12-31-run19-missing-four.md).

Desk run 20 stops that listener, copies the datadir, and starts the listener again. The copy and one empty datadir start in the same second. The empty peer logs the same accepted 3, orphaned 36, and missing-root sum 41, then unorphans 36. A compare at 02:33:50, before the extra block, is 41 rows on each side and 0 rows on only one side. One CPU thread then adds one block on the copy. Both sides read 42 rows. The fresh side has 2 selected-parent differences and a max coloring blue-set of 25. The original listener stays at 41 rows and 2 differences. No IBD line. [Desk run 20](runs/2026-12-31-run20-unorphan-36.md).

Desk run 21 dials that restarted original listener, not the deleted copy. No new mine. At 02:35:40.701 the empty peer accepts 3, orphans 36, and unorphans 32. The processed window at 02:35:49.682 is 35 blocks, 11 of them UTXO-validated. A compare at 02:35:51 is 41 rows on the source and 37 on the fresh peer, 0 selected-parent differences and max blue-set length 1 on the fresh side. The four absent rows are the same groups as run 19. No IBD line. [Desk run 21](runs/2026-12-31-run21-restarted-listener.md).

Desk run 22 stops that listener again, copies it, and starts the listener and the empty peer in the same second. No new mine. At 02:37:26.568 the empty peer accepts 3, orphans 36, and unorphans 36. The processed window is 39 blocks, 21 of them UTXO-validated, with the same logged averages 1.13 and 2.26. A compare at 02:37:38 is 41 rows on each side and 0 rows on only one side. The original listener stays at 41 rows and 2 differences. No IBD line. [Desk run 22](runs/2026-12-31-run22-samestart.md).

Desk run 23 stops that listener, copies it, and starts only the copy. The empty peer stays down until the copy log has been unchanged, with zero peers, on eight consecutive one-second checks. At 02:41:48.310 the empty peer accepts 3, orphans 36, and unorphans 32. The processed window is 35 blocks, 15 of them UTXO-validated, with logged averages 1.00 and 1.00. A compare at 02:41:59 is 41 rows on the copy and 37 on the fresh peer. The four absent rows match run 19. The original listener stays at 41 rows and 2 differences. No IBD line. [Desk run 23](runs/2026-12-31-run23-quiet-copy.md).

Desk run 24 stops that listener, copies it, and starts the empty peer while the copy's port is closed. The copy starts at 02:44:29.848. Its server line is 02:44:31.137. The connection line is 02:44:57.906, 26.769 seconds later. At 02:44:58.919 the empty peer accepts 3, orphans 36, and unorphans 36. The processed window is 39 blocks, 14 of them UTXO-validated, with logged averages 1.13 and 2.26. A compare at 02:45:10 is 41 rows on each side and 0 rows on only one side. The original listener stays at 41 rows and 2 differences. No IBD line. [Desk run 24](runs/2026-12-31-run24-dial-first.md).

Desk run 25 repeats that order. The connection line is 02:47:35.866, 26.618 seconds after the server line at 02:47:09.248. At 02:47:36.881 the empty peer accepts 3, orphans 36, and unorphans 32. The processed window is 35 blocks in 10.02s, 11 of them UTXO-validated, with logged averages 1.00 and 1.00. A compare at 02:47:48 is 41 rows on the copy and 37 on the fresh peer. The four absent rows match run 19. The original listener stays at 41 rows and 2 differences. No IBD line. [Desk run 25](runs/2026-12-31-run25-dial-first-repeat.md).

Desk run 26 repeats that order again. The connection line is 02:49:42.216, 26.624 seconds after the server line at 02:49:15.592. At 02:49:43.233 the empty peer accepts 3. At 02:49:43.234 it orphans 36 and unorphans 32. The processed window is 35 blocks in 10.01s, 17 of them UTXO-validated, with logged averages 1.00 and 1.00. A compare at 02:49:55 is 41 rows on the copy and 37 on the fresh peer. The four absent rows match run 19. Of the three empty-peer-first attempts, one unorphaned 36 and two unorphaned 32. No IBD line. [Desk run 26](runs/2026-12-31-run26-dial-first-third.md).

Desk run 27 re-reads the empty-peer log for runs 20 and 22 through 26. The log has 237 `dk::tiebreak` lines, and every line sits between a connection line and that attempt's unorphan line. The counts are 72, 18, 18, 57, 54, and 18. Every window logged `m = 11`, `g(m) = 3`, `ell = 5`, `sides = 2`, with blue score 14 and witness score 14 at ranks 11 and 12. The `m = 0` search with blue score 2 and horizon 2 appears once on each unorphan-36 window and on no unorphan-32 window. On those three searches both sides are rank 0, the witness scores are 1 and 2, and the winner is the side with score 1. Run 25 unorphaned 32 and logged three `m = 0` searches with blue score 4. The line count does not separate the two results. [Desk run 27](runs/2026-12-31-run27-tiebreak-windows.md).

Desk run 28 opens that same store read-only at 03:05:14.188. It has 41 coloring rows and 41 topology rows, and exactly two rows at coloring blue score 36. A second open at 03:05:38.627 reports 2 selected-parent differences, both on that pair. The three blue-score-2 searches name those two rows. The row on the 16-row coloring selected-parent walk has witness score 1. The other has witness score 2. The winner index from run 27 is the on-walk row on all three searches. Parent coloring blue scores are 11, 11, and 13 on both rows. The page does not say this caused the unorphan count. [Desk run 28](runs/2026-12-31-run28-score36-sides.md).

Desk run 29 copies that listener and mines the copy only. At 03:15:30.028 the copy has 478 rows and still 2 selected-parent differences. An empty peer launched at 03:15:30.068 connects at 03:15:31.159, logs IBD started at 03:15:31.162, and logs IBD completed at 03:15:31.343. The log counts 476 headers and 476 blocks. At 03:16:19 both stores have 478 coloring rows and 0 rows on only one side. At 03:17:32 the fresh store's 2 differences are the lower-work pair from run 15. The original listener stays at 41 and 2. The page does not say IBD is the only way those rows can be stored. [Desk run 29](runs/2026-12-31-run29-ibd-extended.md).

Desk run 30 deletes that fresh datadir and dials the same copy again. No new mine. At 03:18:43.563 the copy is still 478 rows and 2 differences. The second peer connects at 03:18:44.867, logs IBD started at 03:18:44.869, and logs IBD completed at 03:18:45.026, which is 157 ms. The log counts are the same 476 headers and 476 blocks, and the 10-second summary logs the same 450 UTXO-validated blocks. At 03:19:06 both stores have 478 coloring rows and 0 rows on only one side. The original listener stays at 41 and 2. [Desk run 30](runs/2026-12-31-run30-ibd-repeat.md).

Desk run 31 copies that listener again and mines only the copy. The miner logs 162 submitted blocks and is stopped at 03:22:22.563. At 03:22:48.520 the copy has 203 rows, still 2 differences, and a coloring selected-parent walk tip at blue score 201. An empty peer launched at 03:23:14.546 connects at 03:23:15.658 and logs no IBD line. It logs orphaned 100, then orphaned 98, unorphaned 20, accepted 3, and unorphaned 178. The 10-second summary at 03:23:25.656 logs 201 blocks and 201 headers. At 03:23:44 both stores have 203 coloring rows and 0 rows on only one side. The fresh store's 2 differences are the lower-work pair. The original listener stays at 41 and 2. The page does not say the span caused the missing IBD line. [Desk run 31](runs/2026-12-31-run31-under-span.md).

Desk run 32 copies that listener again and mines only the copy. The miner logs 285 submitted blocks and is stopped at 03:32:40.015. At 03:33:17.693 the copy has 327 rows and a coloring selected-parent walk tip at blue score 325. An empty peer launched at 03:33:19.873 connects at 03:33:21.317, logs IBD started at 03:33:21.318, and logs IBD completed at 03:33:21.503, which is 185 ms. The log counts 325 headers and 325 blocks. The 10-second summary logs 325 blocks and 306 UTXO-validated blocks. At 03:33:35 both stores have 327 coloring rows and 0 rows on only one side. The fresh store's 2 differences are the lower-work pair. A later read of the copy at 03:33:51.312 still has 2 differences. The original listener stays at 41 and 2. The page does not say the span caused the IBD line. [Desk run 32](runs/2026-12-31-run32-past-span.md).

Desk run 33 copies that listener again and mines only the copy. The miner logs 231 submitted blocks and is stopped at 03:36:43.949. At 03:37:17.593 the copy has 273 rows and a coloring selected-parent walk tip at blue score 271. An empty peer launched at 03:37:19.757 connects at 03:37:20.937, logs IBD started at 03:37:20.939, and logs IBD completed at 03:37:21.048, which is 109 ms. The log counts 271 headers and 271 blocks. The 10-second summary logs 271 blocks and 245 UTXO-validated blocks. At 03:37:34 both stores have 273 coloring rows and 0 rows on only one side. The fresh store's 2 differences are the lower-work pair. A later read of the copy at 03:37:47.783 still has 2 differences. The original listener stays at 41 and 2. The page does not say the span caused the IBD line. [Desk run 33](runs/2026-12-31-run33-mid-span.md).

A re-read at 01:29 paired each merge-second side identifier with the first block of one isolated chain, and paired the selected parent with that chain's tip. No hash is written down. On runs 2 and 5 the chains of 13 and 21 are outside the tie-break. On run 4 the score-1 side is the chain of 40. Run 6 matches the first shape and runs 3 and 7 match the second, with one UTXO line missing on one process in each of those three. The bracket is unchanged. [Mini side identity](mini/2026-12-31-side-identity.md).

Mini run 8 aimed at sides 33, 30, and 30. Dialer C stopped at 31. Sum 94. One merge block has blue score 95, a red list of length 0, and a blue list of 62. The coloring selected parent is the unique max-work parent, blue score 33. The search has `m = 34`, sides 3, witness scores 34, 34, and 1, and winning rank 34. Tip count went from 3 to 1. A later parent walk of the listener database reached 96 blocks. The blue score 95 block has selected-parent blue work 16411758, and the other parents have blue work 15417106 and 14919780. Three earlier two-parent blocks, blue scores 9, 12, and 13, have equal parent blue work. No reached block has a lower-work coloring parent or a red list. The change from a lower-work parent to a max-work parent, for this from-genesis shape, still sits between largest side 31 and largest side 33. [Mini run 8](mini/2026-12-31-run8-side-33.md).

Mini run 9 aimed at sides 32, 29, and 29. The listener stopped at 33. Both dialers stopped at 29. Sum 91. One merge block has blue score 92, a red list of length 0, and a blue list of 59. The coloring selected parent is the unique max-work parent, blue score 33, blue work 16411758, against two parents at blue score 29 and blue work 14422454. The search has `m = 33`, sides 3, witness scores 1, 34, and 34, and winning rank 33. Tip count went from 3 to 1. This is a second max-work point at largest side 33. A parent walk of the listener database reached 93 blocks and found one three-parent block, blue score 92, the unique max-work parent, and no red list on any reached block. A side of length 32 was not measured. The change still sits between largest side 31 and largest side 33. [Mini run 9](mini/2026-12-31-run9-side-33-gap4.md).

A re-read at 03:25 of the run 2 through 9 loopback logs counts how many reference positions each complete tie-break visited. On the lower-work merges the scan length is `ell + 2`: 7 of 14 at `m = 11`, 11 of 22 at `m = 19`, and 16 of 32 at `m = 29`. Both scores stay at the horizon. On the max-work merges every complete stanza scans the whole reference, and exactly one score is 1. Run 7 has 9 further `m = 36` lines that are not complete stanzas. The stored parents are unchanged. On these eight searches F is one more than the longest isolated side already logged, including the three lower-work runs, where that side is outside the tie-break. An independent read at 03:31:12 agreed with the stanza totals and the scan lengths. [Mini scan window](mini/2026-12-31-scan-window.md).

The same stanzas log only ranks `m` and `m + 1`. On this pin the search keeps sides that qualify at the minimum width, then adds a side that qualifies at the next width, and does not keep a side that misses both. Runs 2, 5, and 6 log two sides. Runs 3, 4, 7, 8, and 9 log three. Run 5's 15 stanzas split into 3 with both ranks at 19 and 12 with ranks 19 and 20. An independent read at 03:34:04 agreed with those rank lists. [Mini rank domain](mini/2026-12-31-rank-domain.md).

On this pin a witness score of 1 is the second-to-last scanned position, and a score of 0 would be the last position. The free-reference iterator's comment says the conflict root is yielded last. Every complete max-m stanza on the max-work runs scanned the whole reference and has exactly one score of 1, so the last scanned block did not witness for that side. This does not name the block. An independent read at 03:34:04 agreed with those counts and with the pin formulas. [Mini score 1](mini/2026-12-31-score-one.md).

The same gap-free definition, applied to every tie-break in those logs rather than only the max-m line, gives 149 stanzas. 66 stop at `ell + 2` with every score at the horizon. 83 scan the whole horizon and have at least one lower score. None have another shape. The three negative scores are not gap-free. An independent read at 03:43:19 agreed with those class counts. [Mini scan classes](mini/2026-12-31-scan-classes.md).

Every `m =` line in those logs, including lines that are not gap-free, numbers 180. On this pin the logged `g(m)` is the integer square root of `m`, and the free reference is colored at that width. All 180 match. 69 of them have a perfect-square `m` (0, 1, 16, 25, or 36), so that integer equals the smallest integer whose square is at least `m`. The other 111 are smaller by 1. Logged `ell` matches both definitions on this set. An independent read at 03:44:06 agreed with that count and with the pin. [Mini logged g(m)](mini/2026-12-31-g-of-m.md).
