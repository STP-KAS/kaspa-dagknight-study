> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 08 — Controlled Dyadic-Rank Ablation (`dk-applied` Spec vs. `9e266408` Integer Binary Search)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab controlled ablation on Linux against `rusty-kaspa@9e266408`. Local tree was immediately restored clean (`git checkout -- .`) after building the temporary ablation binary. Not mainnet, not TN14.

## Why This Run Was Done

Both Desk (`CROSS-AUDIT.md`) and Linux (`docs/dk-deep-dive.md`) noted that `dk-applied@2e53dd7` (`protocol.md`) specifies **dyadic rank bands `{0, 1, 2, 4, 8, 16, ...}`**, whereas `rusty-kaspa@9e266408` (`consensus/src/processes/dagknight/rank_search.rs:45-56`) runs a Phase 1 dyadic sweep followed by a Phase 2 integer binary search. In `docs/dk-deep-dive.md` Section 5, we hypothesized (Evidence B) that switching to dyadic bands would cut search probes and speed up high-`k` conflicts. Run 08 replaces that hypothesis with **direct Evidence A** by ablating Phase 2 (1-line controlled patch, immediately reverted) and measuring both deterministic Criterion fixtures and paired 3-trial `simpa` runs.

## 1. Zero-Noise Deterministic Criterion A/B (`dagknight_benches`, Evidence A)

Identical repository JSON fixtures (`--sample-size 10 --warm-up-time 1 --measurement-time 3` on 8-vCPU Linux box):

| Fixture | `k` | Stock `9e266408` (Integer Binary Search) | Dyadic Bands (`{0,1,2,4,8,16,32}`) | Speedup | Time Saved |
| --- | ---: | ---: | ---: | ---: | ---: |
| `dagknight/tie_breaking/k=4` | 4 | `15.81 ms` (`[15.73, 15.92]`) | **`13.85 ms`** (`[13.66, 14.07]`) | **1.14x** | **-12.4%** |
| `dagknight/tie_breaking/k=9` | 9 | `1.059 s` (`[1.046, 1.075]`) | **`682.5 ms`** (`[673.5, 692.6]`) | **1.55x** | **-35.6%** |
| `dagknight/tie_breaking/k=16` | 16 | `7.420 s` (`[7.384, 7.460]`) | **`4.996 s`** (`[4.970, 5.027]`) | **1.49x** | **-32.7%** |
| `dagknight/tie_breaking/k=25` | 25 | `5.343 s` (`[5.297, 5.394]`) | **`3.013 s`** (`[2.997, 3.033]`) | **1.77x** | **-43.6%** |

## 2. Paired 3-Trial `simpa` A/B (`BPS = 10, n = 500, -t 0`, Evidence A)

Because `simpa` generates a fresh random DAG per invocation (and `simpa-dk -i` rejects a `simpa-gd -o` DB with a `UTXO commitment is invalid` mismatch even at `D = 0.2 s, n = 100` — itself direct Evidence A of DK-vs-GD consensus divergence on simulated 10-BPS DAGs), we ran 3 paired trials per delay with `-t 0` (pure consensus, zero user tx overhead):

| Delay `D` (`2Dλ`) | Trial | Stock `simpa-dk` Time / Rate | Stock UMC Calls / Voting Blocks | Dyadic `simpa-dyadic` Time / Rate | Dyadic UMC Calls / Voting Blocks |
| --- | ---: | --- | --- | --- | --- |
| `0.5 s` (`10`) | T1 | `3.418 s` (`146.27 b/s`) | `40,667` / `573,034` | `2.166 s` (`230.85 b/s`) | `32,767` / `409,012` |
| `0.5 s` (`10`) | T2 | `3.546 s` (`141.02 b/s`) | `32,807` / `422,179` | `2.724 s` (`183.56 b/s`) | `34,043` / `453,937` |
| `0.5 s` (`10`) | T3 | `2.770 s` (`180.52 b/s`) | `35,655` / `463,847` | `4.017 s` (`124.46 b/s`) | `34,737` / `476,052` |
| **`0.5 s` Mean** | — | **`3.245 s` (`155.94 b/s`)** | **`36,376` / `486,353`** | **`2.969 s` (`179.62 b/s`, 1.15x)** | **`33,849` (-7.0%) / `446,334` (-8.2%)** |
| `0.8 s` (`16`) | T1 | `14.749 s` (`33.90 b/s`) | `63,966` / `1,197,301` | `8.145 s` (`61.39 b/s`) | `46,897` / `740,763` |
| `0.8 s` (`16`) | T2 | `17.916 s` (`27.91 b/s`) | `66,615` / `1,238,428` | `11.066 s` (`45.18 b/s`) | `53,546` / `1,008,810` |
| `0.8 s` (`16`) | T3 | `17.210 s` (`29.05 b/s`) | `64,011` / `1,174,230` | `15.235 s` (`32.82 b/s`) | `57,575` / `1,041,291` |
| **`0.8 s` Mean** | — | **`16.625 s` (`30.29 b/s`)** | **`64,864` / `1,203,320`** | **`11.482 s` (`46.46 b/s`, 1.53x)** | **`52,673` (-18.8%) / `930,288` (-22.7%)** |

## Key Diagnostic Finding (Evidence A + B)

1. **Dyadic bands deliver a real `1.49x–1.77x` speedup on high-`k` conflicts (`k = 9..25` and `D = 0.8 s`)**, saving `32.7%–43.6%` of tiebreak runtime on deterministic fixtures and `18.8%` of UMC calls at `D = 0.8 s`.
2. **Dyadic bands alone do NOT close the gap against GHOSTDAG**: even with dyadic bands enabled, `D = 0.8 s` averages `46.46 b/s` on this page (`46.46 / 30.29 = 1.53` against this page's own baseline). Run 06's GHOSTDAG validation rate at `tpb = 10` is `1,773.44 b/s`. `1,773.44 / 46.46 = 38.2`. That Run 06 rate is not a column of this page. *(Stage 3 Evidence B inference — subsequently tested directly in [Run 11](2026-12-31-run11-weak-conflict-prototype-and-adversarial.md)):* This shows `RankSearcher`'s binary-search probes are **not** the dominant bottleneck. Direct prototyping in Run 11 later proved that the 30 Sep 2026 weak-conflict shortcut delivers **8.1x–72.4x** speedup on deep asymmetric attacker conflicts, while symmetric `D = 0.8 s` `simpa` DAGs gain only `1.025x–1.26x` — isolating **symmetric full-cone diamond coloring and UMC work** as the dominant remaining cost under sustained high delay.

Note: Temporary ablation binary removed after run; `/workspace/dk-study/rusty-kaspa` verified clean (`git status --short` empty) at `9e266408`.
