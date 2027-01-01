> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 07 — Reproducible Level-0 Selected-Parent Divergence Proof (3-Node Loopback)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab `--devnet` run on Linux (`rusty-kaspa@9e266408`, `override-dk.json`). Not mainnet, not TN14.

## Why This Run Was Done (Direct Response to Desk Cross-Audit)

In `STP-KAS/tn-master@d371aef` and `README.md`, Desk raised a fair, concrete challenge to Linux Run 02:

> *"Desk runs 1–9 still store the same coloring selected parent and topology selected parent on every level-0 row read, including run 9's 1,486 rows. The Linux run 02 page is a separate host. It reports a tie-break log that selected the lower blue-score tip. That page does not report a level-0 store comparison."*

In Linux Run 02 Phase D, the divergence was captured on the *virtual* sink before mining a merge block. Run 07 extends that experiment by:
1. Running a **lossless** 3-way split well under the 100-block orphan relay window (`base = 11`, branches `+13`, `+10`, `+11`, total `45` blocks — zero orphan drops),
2. Reconnecting all 3 nodes (`L1`, `L2`, `L3`) and verifying identical virtual sink agreement across all 3 nodes, and
3. **Mining a real level-0 merge block** whose direct parents are the 3 competing tips, then inspecting the stored block via wRPC on **all 3 nodes** to confirm that the persisted `selectedParent` has strictly lower `blueScore` and `blueWork` than another direct parent (`coloring.selectedParent != topology.selectedParent`).

## Setup & Timestamps (Evidence A)

- **Date/Time:** `2026-12-30 23:47–23:54 CET` (`22:47–22:54 UTC`).
- **Topology:** 3 isolated `--devnet` nodes (`L1`, `L2`, `L3`) on loopback, `--override-params-file=override-dk.json` (`dagknight_activation = 0`), `--nodnsseed --disable-upnp --enable-unsynced-mining`, `--loglevel=info,kaspa_consensus::processes::dagknight=debug`.
- **Miner:** `kaspa-miner` (1 thread per node during split; 2 s merge burst on `L1` after heal).

## Trial 1 (Control — >50% Majority Side, No Divergence)

- Split counts: `base = 8`, `L1 = 29` (`+21`), `L2 = 18` (`+10`), `L3 = 13` (`+5`), expected total = `44`.
- Because `L1` alone held `21 > 10 + 5 = 15` (>50% majority), healing converged cleanly to `44` blocks on all 3 nodes in `1 s` with `dkDivergenceCount = 0` after mining a 3-parent merge block.

## Trial 2 (No >50% Majority — Real Stored Level-0 Divergence Across All 3 Nodes, Evidence A)

- **Split counts:** `base = 11`, `L1 = 24` (`+13`), `L2 = 21` (`+10`), `L3 = 22` (`+11`), expected total = `45`. No side held >50% of post-split work (`13 < 10 + 11 = 21`).
- **Pre-merge 3-node sync:** All 3 nodes (`L1`, `L2`, `L3`) independently converged to the **exact same virtual sink** with `blueScore = 21`, `blueWork = 0x9f5c46` (`10,443,846`), even though `L1`'s own tip had `blueScore = 24`, `blueWork = 0xb62050` (`11,935,824`).
- **Debug trace captured on `L1` (`23:49:24.558 CET`):**
  - `RankSearcher` binary-searched `k = 12 -> 10 -> 11` and settled on non-dyadic integer **`m = 11`** (`voting_deficit = 1,491,978 = 3 * 497,326 = floor(sqrt(11)) * conflict_genesis_work`).
  - `dk::tiebreak: m = 11 | g(m) = 3 | ell = 5 | sides = 2`.
  - `reference F of 14 blocks, horizon 14`; scanned `7 of 14` reference positions across 2 sides.
  - Both sides hit `witness score 14` (no suffix witness), falling back to smallest NCA hash (`index 0`, winning rank `11`).
- **Post-merge stored level-0 block verification (`L1`, `L2`, `L3`):**

| Node | Merge Block `blueScore` | Merge Block `daaScore` | Direct Parents | Stored `selectedParent` `blueScore` / `blueWork` | Max Direct Parent `blueScore` / `blueWork` | `dkDivergenceCount` |
| --- | ---: | ---: | ---: | --- | --- | ---: |
| **L1** | `45` | `44` | `3` | `21` / `0x0000...009f5c46` (`10,443,846`) | `24` / `0x0000...00b62050` (`11,935,824`) | **`1`** |
| **L2** | `45` | `44` | `3` | `21` / `0x0000...009f5c46` (`10,443,846`) | `24` / `0x0000...00b62050` (`11,935,824`) | **`1`** |
| **L3** | `45` | `44` | `3` | `21` / `0x0000...009f5c46` (`10,443,846`) | `24` / `0x0000...00b62050` (`11,935,824`) | **`1`** |

## Key Takeaway (Evidence A + B)

- **Evidence A:** A real, mined, level-0 merge block stored identically across 3 independent nodes persisted a DAGKnight `selectedParent` (`blueScore 21`, `blueWork 0x9f5c46`) that is **strictly lower** than another direct parent (`blueScore 24`, `blueWork 0xb62050`) that GHOSTDAG topology would select.
- **Evidence B (Why Desk Runs 1–9 saw 0 diffs):** In 2-way splits or peered low-latency weaves (Desk Runs 1–9), one side almost always holds >50% of post-split work, so `k = 0` or low-rank UMC selects the heaviest side — coinciding with GHOSTDAG's max-`blueWork` parent. A **3-way split with no >50% majority** (or a narrow-vs-wide DAG where a tighter `k`-cluster beats a wider higher-work sub-DAG) is the clean, deterministic trigger for live `coloring.selectedParent != topology.selectedParent`.

Temp datadirs deleted after verification; zero panics or errors; disk remained `118 GB` free on `/` and `47 GB` free on `/workspace`.
