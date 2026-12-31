# Applied DAG Knight — Deep Dive

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab technical study of a draft development branch. Not a mainnet release, not an audit sign-off, and not a wallet.

**Evidence labels used throughout:**
- **Evidence A**: directly observed in pinned source code (exact file and line), unit/reference test output, Criterion benchmark output, `simpa` simulation logs, or live closed-devnet node logs/RPC.
- **Evidence B**: analytical inference, mathematical derivation, or design recommendation grounded in Evidence A.

**Pinned sources (Evidence A):**
- Spec: `kaspanet/dk-applied` commit `2e53dd7df721ffc436ff29a03ce7f09a54504d45` (author `2026-12-30 13:48:27 UTC`, committer `2026-12-30 20:13:43 UTC`).
- Implementation: `kaspanet/rusty-kaspa` branch `dagknight` commit `9e266408ab010890f31fb47a17571628010686e4` (`2026-12-30 01:38:17 UTC`, `DAGKnight reroute logic (#1200)`).
- Original paper: Sompolinsky & Sutton, *The DAGKNIGHT Protocol: A Parameterless Generalization of Nakamoto Consensus*, [ePrint 2022/1494](https://eprint.iacr.org/2022/1494).

---

## 1. What DAG Knight Is and How It Works (Plain + Technical)

### Plain-language summary
GHOSTDAG (Kaspa's current consensus) fixes a single network-delay parameter `k` in advance (for example, `k = 124` at 10 BPS). Every node assumes network delay stays within that fixed envelope: if real latency is much smaller, confirmations still wait for the worst-case `k`; if real latency spikes past the assumed bound, GHOSTDAG's 50% security guarantee degrades.

**DAG Knight removes the fixed `k` from chain selection.** Instead of asking "which side has the most blocks inside a fixed width `k`?", DAG Knight asks: *"at the smallest disconnectivity width `k` that actually fits the observed DAG, which competing side has a majority of support?"* When the network is fast and clean, `k` is small (even `k = 0`) and confirmations tighten automatically. When latency spikes or a partition occurs, `k` expands smoothly to whatever width the DAG actually exhibits, preserving 50% security without hard-coding a delay bound.

### The six building blocks in Applied DAG Knight (`dk-applied@2e53dd7`, Evidence A)

1. **Conflict resolution via Main-Chain Splits (`protocol.md`)**: Given current tips, find their latest common main-chain ancestor `c` (the conflict root). Group tips by their chain successor of `c` (their Next Chain Ancestor, NCA). Evaluate each side's qualifying rank `k` in `c`'s visible DAG future `G`, pick the winning group, and recurse on the winning group's next unresolved conflict until one tip remains.
2. **Diamond Coloring (`protocol.md`, `diamond-search.md`)**: Replaces the quadratic anticone allowance of Algorithm 5 in the 2022 paper with a strict `k`-cluster bound: every blue block has at most `k` incomparable blue partners. For an anchor `a` and block `b`, define the open diamond `D(a, b) = Future(a) ∩ Past(b)`. Free Diamond coloring maximizes `s_k(b) = 1 + max_{a ∈ Past(b) ∩ G} [ s_k(a) + min(k + 1, |D(a, b)|) ]`. Each packet contributes at most `k + 1` internal blocks strictly above `a`, so blocks in different packets are comparable and the result is a genuine `k`-cluster without maintaining per-block Blue Anticone Sets (BACs).
3. **Committed Coloring and Rerouting (`protocol.md`)**: Committed coloring `C_k(b)` normally inherits only from agreeing anchors so past ordering decisions retain weight. **Rerouting** (17 Nov 2026) adds an escape hatch: if `r(b) < k` (where `r(b)` is `b`'s recorded rank for that conflict), return `C_k(b) = F_k(b)` (the free coloring) directly. This prevents an early low-rank decision from permanently trapping optimization at wider `k`.
4. **Uniform Majority Coverage (UMC) & Dyadic Ranks (`protocol.md`, `umc-storage.md`)**: A candidate blue set `U ⊆ V` is a `d`-UMC of `V` iff every blue block `x ∈ U` has at most `d` more red strict descendants than blue strict descendants: `|Future(x) ∩ (V \ U)| - |Future(x) ∩ U| <= d`. Testing *every* blue block prevents an old surplus from subsidizing a long recent loss. `protocol.md` (19 Nov 2026) proposes dyadic bands `K = {0, 1, 2, 4, 8, ...}` with `d_max(0) = 0` and `d_max(R) = 2R - 1`. `umc-storage.md` specifies a versioned binary segment tree with prefix-with-holes updates (at most `K` holes within the last `2K - 1` leaves).
5. **Tiebreaking through a Common Reference (`protocol.md`)**: When multiple sides qualify at minimum rank `m`, build a common free reference `F = F_{g(m)}(G)` with `g(m) = min{k : k^2 >= m}` and gap parameter `ell = max(g(m), floor(m/2))`. Prefer the side whose agreeing blocks form the earliest causal suffix witness in `F` (ending at or before a candidate tip of that side). If no witness exists (score `n + 1`), break ties by smallest side identifier (NCA hash). On this pin the logged `g(m)` is the integer square root of `m`, and the free reference is colored at that width. Mini runs 2 through 9 have 180 `m =` lines: 69 agree with the paper `g(m)` above, and 111 are smaller by 1. Logged `ell` matches both formulas on all 180. [Mini logged g(m)](../mini/2026-12-31-g-of-m.md).
6. **Weak-Conflict Shortcut, System Integration, and Pruning (`journal/2026-09-30-deep-conflict-shortcut.md`, `system.md`, `pruning.md`)**:
   - *Weak-conflict shortcut*: stop coloring upward once a verifiable cut shows the strong side already wins at low rank, avoiding traversing the entire strong side.
   - *System design*: separates **coloring store** (fixed-width GHOSTDAG along the DK-selected parent, providing rewards and header `blueScore`) from **topology store** (free GHOSTDAG, providing monotonically increasing `blueWork` for DAA/sync).
   - *Pruning*: defines two objective predicates `Qualified(B)` (every parent carries `F(SP_0(B))` on its first-parent chain) and `Consistent(B)` (`SP_0(B) = SP_r(B)`) so nodes can prune history while retaining conflict-local records above the pruning point `P`.

```mermaid
flowchart TD
    T["Current DAG Tips"] --> LCA["Find Latest Common Main-Chain Ancestor c"]
    LCA --> GRP["Group Tips by NCA (Next Chain Ancestor above c)"]
    GRP --> RS["Rank Search: find smallest k where >=1 side passes UMC"]
    RS -->|"1 winning side"| WIN["Retain Winning Subgroup"]
    RS -->|">=2 tied sides at rank m"| TB["Tiebreak via Free Reference F_g(m)(G) Suffix Witness"]
    TB -->|"Earliest witness start (or smallest NCA hash)"| WIN
    WIN -->|"More than 1 tip left"| LCA
    WIN -->|"1 tip p left"| OUT["Selected Parent = p; emit conflict-ordered parents"]
```

---

## 2. What Has Been Promised (Quoted & Sourced, Evidence A)

| Source | Concrete claim / scope | Exact reference |
| --- | --- | --- |
| **2022 DK Paper** | Parameterless 50%-resilient consensus where confirmation times adapt to observed network latency rather than a worst-case delay bound `D_max`. | [ePrint 2022/1494](https://eprint.iacr.org/2022/1494) |
| **Michael Sutton (30 Dec 2026, 21:02 UTC)** | Introduces *Applied DAG Knight* (`dk-applied`) as the algorithmic delta from the 2022 paper: Diamond coloring, rerouting, incremental UMC, weak-conflict shortcut, pruning design, and integration with rewards/DAA; links the `rusty-kaspa` `dagknight` branch. | [Post 2138380205916103077](https://x.com/michaelsuttonil/status/2138380205916103077), [Reply 2138380208923378005](https://x.com/michaelsuttonil/status/2138380208923378005) |
| **`dk-applied/README.md`** | *"This repository is intended to become the reference specification for DAG Knight in Kaspa."* Explicitly frames journal notes as tentative proposals. | `dk-applied@2e53dd7:README.md:3`, `journal/README.md` |
| **`dk-applied/protocol.md`** | Explicitly marks **unproved / conjectured** parts: (a) superlinear tiebreak horizon `ell^2` remains conjectured; (b) single-tip gray UMC simplification remains unproved; (c) work-weighted voting needs explicit work normalization for `d`. | `dk-applied@2e53dd7:protocol.md` |
| **`dk-applied/pruning.md`** | Explicitly states that preservation of DK's chain-agreement and growth guarantees under conflict-local pruning *"remains the working security hypothesis"* and score-noise bound `C_0` must still be established. | `dk-applied@2e53dd7:pruning.md` |

---

## 2B. What Was Promised vs. What Exists Today (Scoped & Sourced, Evidence A)

> **Draft status & target timeline:** Applied DAG Knight is an active **draft development branch** (`kaspanet/dk-applied@2e53dd7` + `kaspanet/rusty-kaspa` branch `dagknight@9e266408`, which panics on mainnet at `kaspad/src/daemon.rs:285`). No public DAG Knight testnet is live yet; the earliest targeted mainnet window is **Q2–Q3 2027** (subject to completion of the spec/code convergence items below, TN13 public testing, and formal review).

| Capability / Claim | Promised / Specified (`ePrint 2022/1494` & `dk-applied@2e53dd7`) | What Actually Exists Today (`rusty-kaspa@9e266408`, Evidence A) | Verified Lab Status |
| --- | --- | --- | --- |
| **Parameterless adaptive `k` chain selection** | Replace fixed-`k` GHOSTDAG with smallest qualifying width `k` via UMC (`protocol.md`). | Implemented in `consensus/src/processes/dagknight/` (`protocol.rs`, `manager.rs`, `umc_cascade.rs`, `tie_breaking.rs`), activated on `--devnet` via `override-dk.json` (`dagknight_activation = 0`). | **Working in closed lab** (89/89 unit pass; live 3-node divergence on Linux Run 07 and Desk Runs 11–12. Desk Run 13 is an equal-work read of those 8 pairs. Mini Runs 2–6). |
| **Dyadic rank grid `{0, 1, 2, 4, 8, ...}`** | Dyadic bands with `d_max(R) = 2R - 1` (`protocol.md`, `journal/2026-11-19-why-dyadic-ranks.md`). | **Not yet aligned:** `rank_search.rs` performs integer binary search `0..u16::MAX` (e.g. `m = 11`, `m = 42`, `m = 94`); `umc_cascade.rs:64` uses `floor(sqrt(k)) * cg_work`. | **Partial delta** (Run 08 ablation shows dyadic bands cut `k=9..25` bench time `32.7%–43.6%`). |
| **Deep weak-conflict early-stop shortcut** | Keep extra work proportional to attacker PoW via cut-based early stop (`journal/2026-09-30-deep-conflict-shortcut.md`). | **Not implemented** in `9e266408` (stock code scales `28x` slower from 50 to 500 honest blocks against 1 attacker block). | **Prototyped in Run 11** (`8.1x–72.4x` speedup on 50–500-blk old-fork attacker, 100% exact consensus match; not upstream). |
| **10-BPS WAN-latency performance (`D ~ 1–2 s`)** | Sustain high-BPS Kaspa DAGs under realistic network delay without fixed-`k` collapse. | Run 10 (`-t 0`) median slowdown is `3.07x` at `D = 0.2 s`, `17.54x` at `D = 0.5 s`, and `57.7x` at `D = 0.8 s` (`30.94 b/s` vs `1,786.2 b/s`). Run 10 stops at `D = 0.8 s`. Both `30.94` and Run 06's `22.92` are above 10 blocks/s. The `>165x` point is Run 06 at `D = 2.0 s`, where DAGKnight stays under `1.5 b/s`. | **Major open optimization gap** (symmetric diamond coloring and UMC reuse). |
| **Pruning & pruned-node IBD** | Retain sufficient history to resolve conflicts & bootstrap new nodes (`pruning.md`, working security hypothesis). | Pruning-point movement, block/SMT deletion, and pruned IBD work on live 10-BPS devnet when DAA window is scaled consistently (Linux Run 05: `192` pruned, `0.363 s` pure IBD, `0` panics). `simpa --test-pruning` at 10 BPS panics identically on GHOSTDAG & DK (test-harness clamping bug). | **Working on scaled devnet**; formal pruning security proof remains open in `pruning.md`. |
| **End-to-end integration tests & reroute completeness** | Complete rerouting with persisted ranks (`protocol.md`) and E2E consensus test coverage. | `manager.rs:501` skips reroute if rank is missing (`TODO[DK]`); `consensus_integration_tests.rs:344` `dagknight_test` is an empty stub; **31 `TODO[DK]` markers** remain in the branch. | **Incomplete** (pre-TN13 engineering work remaining). |

---

## 3. What Actually Exists Today in `rusty-kaspa@9e266408` (Evidence A)

### Implemented and passing unit tests
- **Core DK module** (`consensus/src/processes/dagknight/`, 14 files): `manager.rs` (Diamond coloring `#1190`, rerouting `#1200`), `protocol.rs`, `rank_search.rs`, `tie_breaking.rs` (`#1172`), `umc_cascade.rs`, `umc_cascade_persistence.rs`, `umc_voting.rs`, `appendable_segment_tree_impl.rs`, `topology_iterator.rs` (`#1181`), `chain_coloring_iterator.rs`.
- **Dual GHOSTDAG stores**: `coloring_ghostdag_store` (rewards + `blueScore` along DK selected parent) and `topology_ghostdag_store` (free GHOSTDAG `blueWork`).
- **Test suites verified on Linux (30 Dec 2026)**:
  - `dk-applied/code` Python reference suite: **52 passed, 0 failed** (`8.845 s`).
  - `cargo test --release -p kaspa-consensus --lib dagknight`: **89 passed, 0 failed, 0 ignored** (`54.57 s`).
  - `cargo test --release -p kaspa-consensus --lib`: **163 passed, 0 failed, 1 ignored** (`54.39 s`).
  - `cargo test --release -p kaspa-consensus-core`: **58 passed, 0 failed, 1 ignored** + **7 passed** (`0.00 s`).

### Stubs, TODOs, and Gaps (all 31 `TODO[DK]` markers verified via grep, Evidence A)
1. **Empty E2E integration test**: `testing/integration/src/consensus_integration_tests.rs:344-346` — `async fn dagknight_test()` contains **only a comment** (`// TODO[DK]: Add an actual e2e test...`). It reports `ok` in `0.00 s` without testing anything.
2. **Missing-rank reroute skip**: `consensus/src/processes/dagknight/manager.rs:499-502` — `// TODO[DK]: Compute and store missing ranks before evaluating reroute. Placeholder strategy currently skips reroute if rank is unavailable.`
3. **Pruning of DK data unfinished**: `consensus/src/pipeline/pruning_processor/processor.rs:509-513` (`// TODO[DK]: Revisit pruning for DagKnight data`) and `pruning_proof/apply.rs:180` (`// TODO[DK]: Check if I need a different coloring GD for here too`).
4. **Window store ambiguity**: `consensus/src/processes/window.rs:320` (`// TODO[DK]: Verify which store to use here since ordering matters`).
5. **Header-sync & virtual processor TODOs**: `header_processor/processor.rs:402`, `virtual_processor/processor.rs:327, 610-614, 1154, 1177, 1921`.
6. **Temporary P2P proto fields**: `protocol/p2p/proto/p2p.proto:260, 267` (`topologyGhostdagData // TODO[DK]: added for dk tmp`) and `trusted.rs:74`.
7. **Mainnet safety panic**: `kaspad/src/daemon.rs:285` panics on mainnet (`Experimental. Don't run on mainnet`).
8. **Activation defaults**: `consensus/core/src/config/params.rs` sets `dagknight_activation: ForkActivation::never()` on `MAINNET_PARAMS`, `TESTNET_PARAMS` (10), `SIMNET_PARAMS`, and `DEVNET_PARAMS`. Only `TESTNET13_PARAMS` sets `ForkActivation::always()`, unless overridden via `--override-params-file`.

---

## 4. How It Actually Behaves Under Test (Evidence A)

### 4.1 The Latency Scaling Cliff in `simpa` (BPS = 10, 500 blocks, `dagknight_activation: always`)
Running the in-tree `simpa` simulator on Linux (8 vCPU, 15 GB RAM, release build `9e266408`, `GHOSTDAG K = 124`) reveals a sharp super-linear performance cliff as simulated network delay `D` increases:

| Delay `D` | `2Dλ` | Avg Parents | UMC Calls (500 blks) | UMC Calls / blk | Cascade Flips (Max) | Voting Blocks | Checkpoint Hit % | Validation Time | **Block Processing Rate** |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.2 s | 4 | 2.99 | 11,308 | 22.6 | 6,829 (7) | 67,044 | 58.7% | 0.289 s | **1,733.03 b/s** |
| 0.5 s | 10 | 5.46 | 31,003 | 62.0 | 43,464 (21) | 352,423 | 67.2% | 2.233 s | **223.93 b/s** |
| 0.8 s | 16 | 9.06 | 66,831 | 133.7 | 174,526 (49) | 1,279,472 | 64.5% | 21.812 s | **22.92 b/s** |
| 1.0 s | 20 | 10.43 | 81,575 | 163.2 | 336,383 (135) | 2,061,369 | 68.1% | > 25.8 s (gen 64.2 s; hit 90 s cap) | **< 19.4 b/s** |
| 2.0 s | 40 | — | — | — | — | — | — | > 330 s (timed out in generation) | **< 1.5 b/s** |

**Controlled A/B vs. GHOSTDAG (`simpa-gd` with `dagknight_activation = never()`, identical seeds, `BPS = 10, n = 500, K = 124`, Linux Run 06, Evidence A):**

| Delay `D` | `2Dλ` | GHOSTDAG (`simpa-gd`) | DAGKnight (`simpa-dk`) | Slowdown (GD / DK) |
| ---: | ---: | ---: | ---: | ---: |
| 0.2 s | 4 | **2,826.15 b/s** (`176.9 ms`) | 1,733.03 b/s (`288.5 ms`) | **1.63x** |
| 0.5 s | 10 | **2,538.77 b/s** (`196.9 ms`) | 223.93 b/s (`2.233 s`) | **11.34x** |
| 0.8 s | 16 | **1,773.44 b/s** (`281.9 ms`) | 22.92 b/s (`21.812 s`) | **77.38x** |
| 1.0 s | 20 | **1,597.93 b/s** (`312.9 ms`) | < 19.4 b/s (`> 25.8 s`, gen `64.2 s`) | **> 82x** |
| 2.0 s | 40 | **250.87 b/s** (`1.993 s` validation; wall `4.863 s`) | < 1.5 b/s (`> 330 s` in gen) | **> 165x** |

**`2Dλ = 10` Invariance Law (Linux Run 06, Evidence A):** Across `(BPS, D)` pairs `(1, 5.0 s)`, `(5, 1.0 s)`, `(10, 0.5 s)`, and `(20, 0.25 s)` (`n = 500`), average parents (`5.70–6.08`), UMC calls (`34.6k–38.8k`), and validation rate (`128–175 b/s`) remain tightly invariant — proving the slowdown is governed by dimensionless DAG width `2Dλ`, not raw BPS.

**Key observation (Evidence A):** On this 8-vCPU Linux box, Run 06's `dagknight@9e266408` rate at `D = 0.8 s` is `22.92 b/s`, still above 10 blocks/s. The table has no `D = 1.2 s` rate. The point under 10 blocks/s is `D = 2.0 s`, where DAGKnight stays under `1.5 b/s`. GHOSTDAG's validation rate on that row is `250.87 b/s` in `1.993 s`. The wall time is `4.863 s`, and `500 / 4.863` is not `250.87`. Highest observed under this setup at `D = 0.2 s` was `1,733.03 b/s`.

### 4.2 Official Criterion Benchmarks (`dagknight_benches`, Evidence A)
Measuring `DagknightExecutor::dagknight` on the repository's own captured tie-breaking fixtures:

| Fixture | `k` | Blocks | Tips | Median time / call | Ratio vs `k = 4` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `tie_breaking_k4.json` | 4 | 28 | 5 | **15.81 ms** (`[15.73, 15.92]`) | 1x |
| `tie_breaking_k9.json` | 9 | 94 | 13 | **1.059 s** (`[1.046, 1.075]`) | 67x |
| `tie_breaking_k16.json` | 16 | 130 | 20 | **7.420 s** (`[7.384, 7.460]`) | 469x |
| `tie_breaking_k25.json` | 25 | 152 | 46 | **5.343 s** (`[5.297, 5.394]`) | 338x |
| `tie_breaking_k36.json` | 36 | 257 | 60 | **~125.2 s** (Criterion warmup est.) | **~7,920x** |

### 4.3 Live Multi-Node Loopback Behavior (Evidence A)
- **Baseline sync, IBD, and crash recovery**: 2–3 loopback nodes converge cleanly; fresh-node IBD of 430 blocks completed in `16.274 s` (including startup/poll); `SIGKILL` crash recovery on L2 restored exact RocksDB state and sink in `6.081 s`.
- **Live DAGKnight vs GHOSTDAG divergence observed (both virtual sink & stored level-0 merge block)**: In Run 02 (virtual sink, `m = 42`, `blueScore 62` vs `72`) and cleanly reproduced in Run 07 (lossless 3-way split `base = 11`, `+13/+10/+11`, `m = 11`, `g(11) = 3`, `ell = 5`), a **real mined level-0 merge block (`blueScore 45`, `3` direct parents)** stored identically on all 3 nodes persisted `selectedParent` with `blueScore = 21` (`blueWork = 0x9f5c46`) over a direct parent with `blueScore = 24` (`blueWork = 0xb62050`).
- **Live 3-node TX load (`rothschild`, Run 04)**: `3,668` blocks, exact 3-node sync, `14,669 dk::sp:`, `820` conflicts, `4,947 dk::tiebreak:`, peak `1,261 txs / 10 s`, `mempoolSize = 0`.
- **Live 10-BPS short-depth pruning & pruned IBD (Run 05) + `simpa --test-pruning` resolution (Run 06)**: Running `simpa-gd` (GHOSTDAG control) hit the exact same `InsufficientDaaWindowSize(20)` panic at `pruning_proof/mod.rs:280:109`, proving it is a `simpa --test-pruning` parameter-clamping artifact (`simpa/src/main.rs:391-403`), **not** a DAGKnight bug. On live 10-BPS `kaspad` with consistent scaled DAA (`difficulty_window_size = 32`, `difficulty_sample_rate = 2`, `pruning_depth = 450`), `L1` pruned `192` blocks + SMT with zero panics and fresh `L2` completed pruned IBD (`868`-header proof, `598` UTXOs, SMT, `612` post-pruning blocks) in `0.363 s` pure IBD.

---

## 5. Spec vs. Paper vs. Code Inconsistencies & Suggested Improvements (Evidence A + B)

| Topic | `dk-applied@2e53dd7` (Spec) | `rusty-kaspa@9e266408` (Code) | Impact & Suggested Improvement (Evidence B) |
| --- | --- | --- | --- |
| **Rank grid** | Dyadic bands `{0, 1, 2, 4, 8, ...}` with `d_max(R) = 2R - 1` (`protocol.md`). | Integer binary search `0..u16::MAX` (`rank_search.rs`); tiebreak extra width is `m + 1`. | Measured via controlled ablation (Linux Run 08, Evidence A): pure dyadic bands speed up `tie_breaking/k=4..25` by **1.14x–1.77x** (`-32.7%` to `-43.6%` at `k = 9..25`) and `simpa` `D = 0.8 s` by **1.53x** (`30.3 -> 46.5 b/s`). Direct prototyping in Run 11 then proved the weak-conflict shortcut speeds up deep asymmetric conflicts by **8.1x–72.4x** while giving only `1.025x–1.26x` on symmetric `simpa` DAGs — isolating symmetric diamond coloring/UMC work as the main high-delay bottleneck. |
| **UMC deficit** | Unit-count `d_max(R) = 2R - 1`; notes work-weighted voting needs explicit normalization. | Work-weighted `floor(sqrt(k)) * conflict_genesis.work` (`umc_cascade.rs:64`). | `sqrt(k)` grows much slower than `2R - 1`, forcing higher `k` on 3-way/no-majority splits (e.g. `m = 42`). **Suggestion:** formalize work normalization and benchmark dyadic `2R - 1` work-equivalent deficit. |
| **Weak-conflict shortcut** | 30 Sep 2026 journal design to stop coloring upward once a verifiable cut settles the conflict. | **Not implemented** in `9e266408`. | Run 11 (`prototypes/weak-conflict-shortcut-9e266408.patch`, Evidence A) proved **8.09x–72.36x** speedup on 50–500-block old-fork attacker conflicts, but only **1.025x–1.26x** on symmetric `simpa` DAGs — refuting our earlier Stage 3 inference. Run 12 proved symmetric high-delay cost is dominated instead by `virtual_anchor` (`64.2%–74.1%`). |
| **Diamond search early stop & Python cross-check** | `diamond_search.py::color_work` explicitly disables cardinality saturation under weighted work; unit-score `color_unit` stops at `len(packet) == q`. | `run_anchor_search` matches `color_work` (does not stop on cardinality saturation). | Run 14 (Evidence A) cross-checked both on **103 identical DAGs (2,755 blocks)**: **100.00% (`2,755 / 2,755`)** `blue_work` agreement once matching Rust's `(header_blue_work, hash)` topology key; all remaining differences are deterministic tie-break rules (smaller ID in Python vs. larger `Hash` in Rust). |
| **Missing-rank reroute** | `protocol.md` requires recording ranks even at unanimous endpoints for later rerouting. | `manager.rs:501` skips reroute if rank is missing (`TODO[DK]`). | Can cause path-dependent reroute behavior across nodes with different cache states. **Suggestion:** enforce rank persistence or deterministic on-demand backfill before TN13. |
| **Empty E2E test** | N/A | `consensus_integration_tests.rs:344` `dagknight_test()` is empty. | **Suggestion:** populate `dagknight_test()` with both a narrow-vs-wide divergence fixture and a pruning-boundary fixture so CI guards real DK behavior. |
| **`simpa --test-pruning` at 10 BPS** | N/A | Panics at `pruning_proof/mod.rs:280` (`InsufficientDaaWindowSize(20)`). | **Suggestion:** scale `difficulty_sample_rate` / `pruning_depth` consistently in `simpa/src/main.rs:391-403` so 10-BPS pruning tests run in CI. |

### 4.4 CPU Attribution Profiling & Second Optimisation Prototype (Linux Runs 12–13, Evidence A)
- **Where symmetric high-delay CPU time actually goes (Run 12):** Nanosecond hierarchical instrumentation of `DagKnightManager` (`simpa -t 0 -n 500 --bps 10`, 3 trials each; flamegraph SVGs in [`linux/assets/dk-profile-d05.svg`](../linux/assets/dk-profile-d05.svg) and [`dk-profile-d08.svg`](../linux/assets/dk-profile-d08.svg)) established that:
  - `rank()` accounts for **96.5%** of `dk_total` at `D = 0.5 s` and **98.6%** at `D = 0.8 s`.
  - Inside `rank()`, **`virtual_anchor`** (`find_selected_anchor(all_tips, Committed, Some(nca), None)`) dominates: **64.2%** at `D = 0.5 s` (`39.5k` calls / 500 blocks) rising to **74.1%** at `D = 0.8 s` (`63.4k` calls / 500 blocks).
  - `fill_zone_total` is `16.0%` (`D = 0.5 s`) / `14.2%` (`D = 0.8 s`); `umc_total` is `17.5%` / `9.8%`; `tiebreak_total` is `2.9%` / `1.3%`; reachability (`cca_reachability <= 0.1%`) and store reads (`umc_walk_store = 1.2%–3.1%`) are **not** the bottleneck.
- **Prototype #2 — `ZoneSnapshot` & cached `committed_frontier` (Run 13, [`prototypes/zone-snapshot-cache-9e266408.patch`](../prototypes/zone-snapshot-cache-9e266408.patch)):** Pre-computing `Future(root) ∩ Past(all_tips)` once per `rank()` call and caching per-NCA `committed_frontier` sets passed 3-layer exact equivalence (**89/89** unit tests, **7/7** bit-for-bit `simpa -o/-i` replays, live mixed-binary 3-node loopback devnet) and delivered paired-ratio medians of **1.33×** at `D = 0.5 s` (`1.01×–1.39×`) and **1.17×** at `D = 0.8 s` (`1.01×–1.46×`). The ratio of the median times is `2.621 / 2.238 = 1.17` at `D = 0.5 s` and `13.740 / 13.158 = 1.04` at `D = 0.8 s`. The `k = 9, 16, 25` speedups on that page are against the stock times printed there, not against Run 03 (`1.059 s`, `7.420 s`, `5.343 s`).

### 4.5 Python Reference (`dk-applied/code`) vs. Rust Branch (`9e266408`) Cross-Check (Linux Run 14, Evidence A)
- **Diamond search:** Across 50 synthetic unit-work DAGs, 50 synthetic variable-work DAGs, and 3 real `tie_breaking_k{4,9,16}.json` DAGs (**2,755 blocks total**), Rust `ConflictZoneManager::find_selected_anchor(..., Free, ...)` matched `diamond_search.py::color_work` on **2,755 / 2,755 (100.00%)** `blue_work` values once supplied with Rust's exact `(header_blue_work, hash)` topology key. Order-adjusted packet match is `2,754 / 2,755`. The one miss is in the synthetic unit-work suite. Passing raw `header.blue_work` without the hash tie-breaker produced `4 / 1,250` variable-work differences and `6 / 255` differences across the three tie-breaking fixtures (`252` blocks plus 3 synthetic roots), not the `k = 16` file alone, because Python breaks equal-`T` ties by smaller ID while Rust breaks by larger `Hash`.
- **UMC:** `umc_storage.py` (single-chain, unweighted, non-cascading `∀ blue >= -deficit` persistent segment tree) and Rust `CascadeMaintainer` (`umc_cascade.rs`: multi-chain decomposition, `calc_work(bits)`-weighted, cascading negative-blue flips with `-2w` propagation and aggregate `virtual_score >= 0`) agreed on 4/4 linear-chain accept/reject tests (`U1–U4`) despite large numeric differences (`U3`: `min_score = -3` vs `10` flips and `virtual_score = -11`), and diverged structurally on a branching blue DAG (`U5`), where `umc_storage.py`'s single-chain binary search does not visit parallel blue chains.

---

## 6. Open Questions for Upstream (Humble, Verified, Draft-Scoped)

*These questions are scoped strictly to pinned `kaspanet/rusty-kaspa@9e266408` (WIP draft branch) and `kaspanet/dk-applied@2e53dd7d`. Nothing in this section is a bug report or criticism — DAGKnight is active research targeting Q2–Q3 2027 at the earliest — and none of these items have been posted upstream.*

1. **Symmetric high-delay `virtual_anchor` scaling (`64.2%–74.1%` of CPU at `D = 0.5–0.8 s`):** Run 12 showed `rank()` invoking `find_selected_anchor(all_tips, Committed, Some(nca), None)` a median of `39,511` times at `D = 0.5 s` and `63,402` times at `D = 0.8 s`, per 500 blocks. Run 13's paired ratios run from `1.01×` to `1.46×`. Is upstream planning incremental/memoized anchor-search or coloring reuse across sibling blocks and successive `k` probes, or a different rank-search structure?
2. **Dyadic bands vs. integer binary search & work-weighted deficit:** Run 08 measured `1.14×–1.77×` speedup from dyadic bands on `k = 4..25`, while `9e266408` uses integer binary search `0..u16::MAX` with `floor(sqrt(k)) * conflict_genesis.work`. Does upstream intend to converge on dyadic bands and `2R - 1`-equivalent work deficits before a public testnet, or keep the `sqrt(k)` deficit?
3. **Weak-conflict cut shortcut priority:** Run 11's prototype gave `8.1×–72.4×` on 50–500-block old-fork conflicts (a DoS/adversarial regime) while barely moving symmetric `simpa` DAGs (`1.025×–1.26×`). Is the 30 Sep 2026 cut shortcut still on the roadmap as an adversarial-DoS defense alongside symmetric optimizations?
4. **UMC formulation alignment (`umc_storage.py` vs. `umc_cascade.rs`):** `umc_cascade.rs` already implements multi-chain, work-weighted, cascading-flip voting, whereas `dk-applied/code/umc_storage.py` models a single-chain non-cascading persistent tree. Is `CascadeMaintainer` the intended protocol semantics going forward, and will `umc-storage.md` / `umc_storage.py` be updated to match (or vice versa)?
5. **Missing-rank reroute (`manager.rs:501`) & `dagknight_test()` stub:** Does upstream plan to guarantee unanimous-endpoint rank persistence (eliminating the `TODO[DK]` skip) and populate the empty `dagknight_test()` E2E stub with both divergence and pruning-boundary fixtures prior to TN13?
6. **Witness-emergence threshold on 3-way splits:** Across Mini Runs 2–7 and Linux Run 07 on `9e266408`, from-genesis 3-way splits with no >50% majority transitioned from unwitnessed lower-work parent selection (up to largest side `31`) to witnessed max-work selection (at largest side `36`, `40`, `90`). Is that transition around `m ≈ 32–36` an expected consequence of `floor(sqrt(k))` deficit + `g(m)` window sizing under `9e266408`?
