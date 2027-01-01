> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 11 — Experimental Weak-Conflict Early-Stop Prototype & Closed-Lab Adversarial Tests

> Experimental. [Disclaimer](../DISCLAIMER.md). **Our experimental prototype (`prototypes/weak-conflict-shortcut-9e266408.patch`), NOT upstream `rusty-kaspa` code.** Tested strictly in our closed Linux lab against `rusty-kaspa@9e266408`; local `rusty-kaspa` checkout restored clean to `9e266408` after extracting the patch. Never pushed upstream.

## 1. Prototype Design (`dk-applied/journal/2026-09-30-deep-conflict-shortcut.md`)

Implemented in `consensus/src/processes/dagknight/weak_conflict_shortcut.rs` (wired into `protocol.rs::rank()`) with two mathematically sound, consensus-preserving shortcuts:
1. **O(1)-gated `k = 0` weak-conflict early stop (`try_weak_conflict_k0_shortcut`):** Checks an O(1) `blue_score` asymmetry gate (`max_depth >= 2 * second_depth + 4`) so symmetric conflicts pay zero traversal cost. On asymmetric conflicts, verifies that strong side `S` has a valid `k = 0` chain with `chain_work >= work(non_S)` (with no `non_S` block descending from `nca_S`) and that every competing side `W != S` is provably disqualified at both `k = 0` and `k = 1` via exact anticone work upper bounds (`work(D_W) + 2 * top_k(A_W) + cg_work * floor(sqrt(k)) < work(A_W)`, checking for reroute safety). When satisfied, skips `ConflictZoneManager::fill_zone_data` and UMC cascade completely for both `k = 0` and `k = 1`.
2. **Exact `m + 1` weak-side pruner (`can_possibly_qualify_at_width`):** Before allocating `ConflictZoneManager(m + 1)` at `k_wide <= 2`, drops any side provably unable to qualify at `k_wide`.

## 2. Consensus Equivalence Verification (Evidence A — 100% Exact Match)

| Verification Suite | Scope | Verdict |
| --- | --- | --- |
| `kaspa-consensus --lib dagknight` | All 89 unit tests | **89/89 passed** (`62.16 s`) |
| `simpa-dk -o` → `simpa-shortcut -i` bit-for-bit replay | `D = 0.2 s, 0.5 s, 0.8 s` (`500` blks each, `BPS = 10, -t 0`) | **3/3 exact UTXO/consensus match** (`0` panics, `0` disqualified) |
| Deep-conflict attacker equivalence (`bench_deep_weak_conflict_attacker_equivalence`) | Honest chain `50, 100, 250, 500` blks vs 1 attacker blk on `genesis` | **4/4 exact match** (`selected_parent`, `conflict_ordered_parents`, `winning_ranks`) |
| Live mixed-binary 3-node loopback devnet (Part A: 3-way split + merge) | `L1 = kaspad-shortcut`, `L2 & L3 = stock kaspad` | **Exact 3-node sync**: all 3 nodes at `blockCount = 47`, identical sink, `0` errors |
| Live mixed-binary 3-node adversarial withholding (Part B) | Honest `+83` blks (`L1/L3`) vs withheld `+16` blks (`L2`), released & merged | **Exact 3-node sync**: all 3 nodes at `blockCount = 150` (`47+83+16+4`), identical sink, `0` errors |

## 3. Measured Speedups — Two Very Different Regimes (Evidence A)

### Regime A: Deep Asymmetric Old-Fork Attacker (`--release`, Honest Chain vs. 1 Attacker Block on `genesis`)

| Honest Chain Depth | Stock `9e266408` | Experimental Prototype | **Measured Speedup** |
| ---: | ---: | ---: | ---: |
| `50` blocks | `1.017 ms` | **`125.6 µs`** | **8.09x** |
| `100` blocks | `2.310 ms` | **`99.9 µs`** | **23.12x** |
| `250` blocks | `8.311 ms` | **`170.8 µs`** | **48.67x** |
| `500` blocks | `28.458 ms` | **`393.3 µs`** | **72.36x** |

Stock `9e266408` slows down super-linearly (`28x` slower from 50 to 500 blocks) against a single old-fork attacker block; the prototype keeps resolution sub-millisecond (`393 µs` at 500 blocks, **72.36x faster**), directly demonstrating the 30 Sep 2026 proportionality goal.

### Regime B: Symmetric High-Delay `simpa` Replay (`simpa-dk -o` → `-i`, `BPS = 10, n = 500, -t 0`, Identical Saved DAGs)

| Delay `D` (`2Dλ`) | Stock `simpa-dk -i` | Prototype `simpa-shortcut -i` (O(1)-gated) | Speedup | Note on Ungated Prototype (v1) |
| --- | ---: | ---: | ---: | --- |
| `0.2 s` (`4`) | `368.4 ms` (`1,357.3 b/s`) | **`292.5 ms` (`1,709.2 b/s`)** | **1.26x** | Ungated v1 was `376.2 ms` (`0.98x`) |
| `0.5 s` (`10`) | `3.246 s` (`154.0 b/s`) | **`2.658 s` (`188.1 b/s`)** | **1.22x** | Ungated v1 was `2.755 s` (`0.84x` vs its pair) |
| `0.8 s` (`16`) | `31.813 s` (`15.72 b/s`) | **`31.039 s` (`16.11 b/s`)** | **1.025x** | Ungated v1 was `27.955 s` vs `22.969 s` (`0.82x`) |

## 4. Honest Scientific Conclusion (Refuting Our Own Stage 3 Inference)

In Stage 3 (Run 08), we inferred (Evidence B) that the missing weak-conflict shortcut was the primary bottleneck behind the `57x` slowdown on symmetric `D = 0.8 s` `simpa` DAGs. **Direct experimentation in Run 11 refutes that inference:**
- The weak-conflict shortcut is **enormously effective (`8.1x–72.4x`) on deep asymmetric / old-fork attacker conflicts** — the exact DoS vector `2026-09-30-deep-conflict-shortcut.md` targets.
- On **symmetric high-delay `simpa` DAGs**, even an O(1)-gated weak-conflict shortcut yields only **`1.025x–1.26x`** (`368.4 / 292.5 = 1.26`, `3.246 / 2.658 = 1.22`, `31.813 / 31.039 = 1.025`). The `D = 0.8 s` replay is `31.813 s` against `31.039 s` on `15.72` blocks/s. This page does not divide a GHOSTDAG rate into that gap. The ungated `D = 0.8 s` pair is `22.969 s` against `27.955 s` (`0.82x`). Honest miners continuously produce symmetric conflicts where neither side is weak. The remaining symmetric cost on this page is diamond coloring and UMC work, not the weak-conflict early stop alone.
- **Patch artifact:** Published at [prototypes/weak-conflict-shortcut-9e266408.patch](../prototypes/weak-conflict-shortcut-9e266408.patch) (experimental prototype only, not upstream code).
