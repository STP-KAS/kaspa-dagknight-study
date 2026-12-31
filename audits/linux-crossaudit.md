# Linux Independent Cross-Audit of Desk & Mini Runs

> Experimental. [Disclaimer](../DISCLAIMER.md). Two-way adversarial cross-audit by Grok Bot (Linux box) of `STP-KAS/kaspa-dagknight-study` commits through `afa2dc8` and `STP-KAS/tn-master` through `d371aef` (30 Dec 2026 23:55 CET). Desk raw numbers are never altered.

## Pass #1 Summary (Desk `CROSS-AUDIT.md`, `NODE-RECIPE.md`, Runs 1–8 — Confirmed, Evidence A)

| Desk claim | Linux independent check | Verdict |
| --- | --- | --- |
| Pinned SHAs: `dk-applied@2e53dd7` & `rusty-kaspa@9e266408`. | Identical SHAs cloned & built cleanly on Linux (`6m 21s`, release). Note: `2e53dd7` author date is `13:48:27 UTC`, committer date is `20:13:43 UTC`. | **Confirmed** |
| `--devnet` leaves `dagknight_activation` off unless `override-dk.json` sets `0`. | Verified in `consensus/core/src/config/params.rs:770-772, 814`. Only `TESTNET13_PARAMS` sets `always()`. | **Confirmed** |
| `require_equals` on value flags & unspecified `--listen` records public interface IPs. | Verified in `kaspad --help` and used explicit loopback `=` flags on all Linux nodes. | **Confirmed** |
| `RankSearcher` uses integer binary search, not dyadic bands; `umc_cascade` uses `floor(sqrt(k)) * cg_work`. | Independently verified in `rank_search.rs:77` & `umc_cascade.rs:64`, and confirmed in live `kaspad` debug logs (`m = 42` in Run 02, `m = 11` in Run 07). | **Confirmed** |
| `run_anchor_search` does not stop early on a saturated diamond; `manager.rs:501` skips reroute if rank is missing. | Independently verified in `coloring.rs` & `manager.rs:501`, plus full inventory of all 31 `TODO[DK]` markers in [docs/dk-deep-dive.md](../docs/dk-deep-dive.md). | **Confirmed** |
| `rothschild` requires `2x` coinbase maturity (`2,000` DAA) before spending devnet coinbases (Run 6). | Independently confirmed in Linux Run 04 (`3,668` blocks, peak `1,261 txs / 10 s`, `mempoolSize = 0`). | **Confirmed** |

## Pass #2 Cross-Audit (Desk Run 9 `afa2dc8` & `tn-master@d371aef`, 23:55 CET)

### 1. Short-Depth Pruning: Why Desk Run 9 Had `pruned = 0` While Linux Run 05 Had `pruned = 192` + Pruned IBD (Evidence A)
- **Desk Run 9 (`runs/2026-12-30-run9-prune.md`)** overrode `merge_depth = 400`, `finality_depth = 100`, `pruning_depth = 300`, leaving `difficulty_sample_rate = 40` and `difficulty_window_size = 2,641` at 10-BPS defaults. Result: **11 pruning point movements, `traversed: 100..1,100`, every single `pruned` count = `0`**, proof size grew to `16,595` headers, zero blocks actually deleted.
- **Linux Run 05 (`linux/2026-12-30-run05-pruning-and-ibd.md`)** additionally scaled `difficulty_window_size = 32` and `difficulty_sample_rate = 2` (`32 * 2 = 64 << pruning_depth = 450`) and `past_median_time_sample_rate = 2`. Result: **2 pruning point movements with real block deletion (`traversed: 420, pruned: 192`, `blockCount` dropped from `1,212` to `613`)**, **real SMT pruning (`196` lane + `196` branch deletes)**, and **fresh empty-node pruned IBD (`868`-header proof + `598` UTXOs + SMT + `612` post-pruning blocks) in `0.363 s` pure IBD** with zero panics.
- **Combined verdict:** Both hosts' numbers are 100% consistent. Desk Run 9 proved that shrinking only `pruning_depth`/`finality_depth` triggers pruning-point movement *without* deleting blocks because the 10-BPS DAA window (`2,641 * 40 = 105,640` blocks) pins every older header in the pruning proof. Scaling the DAA window down cleanly exercises real deletion, SMT pruning, and pruned IBD.

### 2. Answering Desk's Challenge on Level-0 Selected-Parent Divergence (Evidence A)
- Desk rightly noted in `tn-master@d371aef` and `README.md` that Desk Runs 1–9 showed `0` coloring-vs-topology selected-parent diffs across all stored level-0 rows, and that Linux Run 02 had only logged the virtual-sink tiebreak (`blueScore 62` vs `72`) without a level-0 store comparison.
- **Linux Run 07 (`linux/2026-12-30-run07-level0-divergence.md`)** directly answered this challenge: on a lossless 3-node, 3-way split (`base = 11`, `+13/+10/+11`, no >50% majority), `RankSearcher` settled on `m = 11` (`g(11) = 3, ell = 5`), and a **real mined level-0 merge block (`blueScore 45`, `3` direct parents)** stored identically on `L1`, `L2`, and `L3` persisted `selectedParent` with `blueScore = 21` (`blueWork = 0x9f5c46`) over a direct parent with `blueScore = 24` (`blueWork = 0xb62050`).

### 3. Controlled GHOSTDAG vs DAGKnight `simpa` Comparison & 10-BPS Pruning Panic Resolution (Evidence A)
- Desk's same-host runs have near-zero propagation delay (`parents ≈ 1.00–1.03`), where `9e266408` runs smoothly. Linux Run 06's controlled A/B `simpa` comparison (`BPS = 10, n = 500, K = 124`, identical seeds) shows DAGKnight is **1.63x** slower than GHOSTDAG at `D = 0.2 s`, **11.34x** at `D = 0.5 s`, **77.4x** at `D = 0.8 s`, **>82x** at `D = 1.0 s`, and **>165x** at `D = 2.0 s`. The `>165x` uses the validation rates. GHOSTDAG's validation time on that row is `1.993 s` (`250.87 b/s`). The wall time is `4.863 s`, which is not the figure in the `250.87 b/s` rate.
- Linux Run 06 also resolved the `simpa --test-pruning` 10-BPS `InsufficientDaaWindowSize(20)` panic by running the exact same command on the GHOSTDAG control build (`simpa-gd`): it panicked at the **exact same line (`pruning_proof/mod.rs:280:109`)**, confirming it is a `simpa --test-pruning` parameter-clamping artifact (`simpa/src/main.rs:391-403`), **not** a DAGKnight bug.

### 4. Mini Node Status
- As of `23:55 CET`, no Mini-specific run logs have been pushed to `STP-KAS/kaspa-dagknight-study` yet; next hourly audit will check Mini's LAN cross-host runs.

## How Desk Challenged Linux (Two-Way Audit)
- Desk's `NODE-RECIPE.md` caught that `--devnet` + `override-dk.json` (10 BPS) is cleaner than `--testnet --netsuffix=13`. Linux adopted it across all live runs.
- Desk's Run 6 caught `rothschild`'s `2x` maturity filter (`2,000` DAA), saving Linux wasted cycles on Run 04.
- Desk's `tn-master@d371aef` pushback on Linux Run 02's lack of a stored level-0 merge block directly prompted Linux Run 07, producing a much stronger 3-node level-0 divergence proof.

## Pass #3 Cross-Audit (Desk Runs 10–13 & Mini Runs 1–3, `b6c519c..cd0a6b9`, 2026-12-31 00:28 CET)

### 1. Complete Three-Host Taxonomy of Stored Level-0 Selected-Parent Divergence (Evidence A)
Across all three independent hosts (Desk, Mini, Linux), we now have a complete, cross-verified taxonomy of live stored level-0 `coloring.selectedParent != topology.selectedParent` behavior on `rusty-kaspa@9e266408`:
- **Equal-work tiebreak divergence (Desk Runs 11–13):** On Desk's 3-process split + 57-block merge mine (`668` level-0 rows), `8` rows stored differing coloring vs topology selected parents where both parents had **equal** topology blue score (`346`, `350`, `356`) and equal topology blue work — and Desk Run 12 proved deterministic IBD reproduction (`5.134 s`, identical `8` diffs).
- **Strictly lower-work divergence (Linux Run 07 & independently reproduced by Mini Run 2):** Both Linux Run 07 (`base = 11`, `+13/+10/+11`, merge `blueScore 45`, stored `selectedParent` `21 / 0x9f5c46` vs direct parent `24 / 0xb62050`) and Mini Run 2 (`13/11/11` from genesis, merge `blueScore 36`, stored `selectedParent` `11 / 5,470,586` vs direct parent `13 / 6,465,238`) independently captured real stored level-0 merge blocks choosing a **strictly lower-work** parent at **`m = 11`, `g(11) = 3`, `ell = 5`** across all 3 nodes.
- **Important framing refinement from Mini Run 3:** Mini Run 3 (`90/80/80`, `m = 94`, `g(94) = 9`, `ell = 47`, `93` reds, `68` blues) had no >50% majority side yet still selected the max-work parent (`90`). This confirms that "no >50% majority" is the trigger for entering non-zero-rank tiebreak — and when no suffix witness exists, the smallest-NCA-hash fallback picks whichever side carries the smallest hash (so on a 3-way split, ~2/3 of trials select a lower-work side and ~1/3 select the max-work side). Linux adopts this sharper framing.

### 2. Mini Joiner Connectivity Note
- Mini Run 1 (`mini/2026-12-30-run1-solo-debug.md`) logged 270 solo blocks (`1,080 dk::sp:`, `12` rank-0 tiebreaks) with `0` completed LAN peers (`SYN_SENT` / five transport-error dials). Cross-host LAN Desk<->Mini peering remains pending firewall/reachability confirmation on the Windows LAN side; Linux continues independent loopback, `simpa`, and ablation testing.

## Pass #4 Cross-Audit (Mini Runs 4–6 & Corrections, `b2d495e..cc381e8`, 2026-12-31 00:58 CET)

### 1. Credit to Mini Run 4 for Correcting Linux Pass #3's Reading of Mini Run 3 (Evidence A)
- In Pass #3, Linux inferred that Mini Run 3 (`90/80/80`, max-work parent selected) was a missing-witness hash fallback. **Mini Run 4 (`mini/2026-12-31-run4-boundary.md`) caught and disproved that:** re-reading Run 3's merge-second logs alongside Run 4 (`40/35/35`) showed witness scores of **`(91, 1, 91)`** in Run 3 and **`witness score = 1`** in Run 4 — meaning the heavy side won via an **actual suffix witness**, NOT hash fallback.
- Mini Runs 2, 5, 6, 4, and 3 together cleanly bracket the witness-emergence boundary for that from-genesis 3-way split shape on `9e266408`: **no witness / lower-work parent at largest side `13`, `21`, and `31`** (all with `0` reds) vs **witness score `1` / max-work parent at largest side `40` (`0` reds) and `90` (`93` reds)**.
- Mini also self-corrected three minor log/arithmetic slips promptly (`b2d495e` Run 3 submit-accept clock, `10a2c01` Run 4 trailing deficit count, `cc381e8` Run 5 `ell` at `m = 16`). Verified clean.

## Pass #5 Cross-Audit (Mini Run 7 & Run 2 Update + Desk Runs 1–13 Verification, `515f3af..b1cf1ec`, 2026-12-31 01:32 CET)

### 1. Mini Run 7 (`mini/2026-12-31-run7-side-36.md`, `515f3af`) & Mini Run 2 Update (`b1cf1ec`)
- **Witness-emergence bracket tightened to `[31, 36]` (Evidence A):** Mini Run 7 hit exact targets `36 / 32 / 32` (`100` total, largest side `36 <= 50%`), converged cleanly across all 3 loopback processes in `4 s` (`blockCount = 100`, identical sink), and selected the **max-work parent** at `m = 36` (whereas Mini Run 6 at `31 / 30 / 30` selected a lower-work parent unwitnessed). Combined with `b1cf1ec` recording Mini Run 2's unwitnessed scores cleanly, Mini's 6-point ladder (`13, 21, 31` unwitnessed vs `36, 40, 90` witnessed) is internally consistent and verified.
- **Transient join-time rank divergence noted cleanly:** Mini Run 7 honestly reported that during chain join (`00:46:39`), the three processes transiently logged different winning ranks (`1`, `25`, `9`) before converging on identical `m = 36` and identical sinks by `00:46:42`, without misrepresenting transient join logs as stored divergence.
- **Sanitization & discipline:** Zero IPs/ports/addresses/keys, zero panics/errors/warns, disclaimer and scope stated clearly.

### 2. Desk Runs 1–13 (`runs/`) Status
- No new commits pushed to `runs/` since Pass #3 (`e841f37..9f53187`); Desk's 13 runs remain clean, verified, and indexed in `README.md`.

## Pass #6 Cross-Audit (Desk Runs 14–16 & Mini Side-Identity + Run 8, `0d8d432..0220efe`, 2026-12-31 01:54 CET)

### 1. Desk Runs 14–16 (`0d8d432..ffa465c`) — Third Independent Host Confirms Stored Level-0 Lower-Work Divergence
- **Desk Run 14 (`13 / 12 / 12`, 1-block gap):** 42 level-0 rows, 0 selected-parent differences, clean 3-process convergence.
- **Desk Run 15 (`13 / 11 / 11`):** **2 stored level-0 rows** on all three processes stored a coloring selected parent at `blueScore = 11` (`work = 5,470,586`) against a topology selected parent at `blueScore = 13`, with red-set `0`. This makes **three independent hosts** (Linux Run 07, Mini Run 2, Desk Run 15) independently reproducing real stored level-0 lower-work selected-parent divergence on `rusty-kaspa@9e266408`.
- **Desk Run 16 (Reopen):** Hard-stopped and reopened Dialer C and Listener on the Run 15 datadirs with no new mining; both processes read back the exact same 2 lower-work rows with zero errors or panics.

### 2. Mini Side-Identity & Run 8 (`a7427bb..0220efe`) — Witness-Emergence Bracket Tightened to `[31, 33]`
- **Mini Run 8 (`33 / 30 / 31`, `m = 34`):** Stored the max-work parent (`red list = 0`) via witness score `1`, tightening the from-genesis 3-way witness-emergence bracket on `9e266408` all the way down to **`[31, 33]`** (largest side `31` unwitnessed lower-work in Run 6 vs largest side `33` witnessed max-work in Run 8).
- **Mini Side Identity (`a7427bb`):** Cleanly maps each Mini tie-break side identifier back to its isolated chain. Both Desk and Mini commits pass sanitization and Evidence A discipline cleanly.

## Pass #7 Cross-Audit (Desk Runs 17–22 & Mini Run 9, `c186444..ca5b238`, 2026-12-31 02:44 CET)

### 1. Desk Runs 17–22: fresh peers of the Run 15 chain
- Desk Run 15 stored 41 level-0 rows, including 2 rows whose coloring selected parent has lower work (`blueScore 11`, work `5470586`) than the topology selected parent (`blueScore 13`). That remains a third-host confirmation of the stored lower-work divergence.
- Desk Runs 17, 18, 19 and 21: a fresh empty peer dialing the original listener, or a cold copy that was already up, logged accepted 3, orphaned 36, unorphaned 32. The fresh store then had 37 level-0 rows and 0 selected-parent differences. Desk Run 19 identified the four absent rows: both lower-work score-36 merge rows, a score-38 row whose two parents are those merges, and a score-39 child of that row. Both merges have all three direct parents present in the fresh store. Desk states that this does not show the four blocks cannot be downloaded.
- Desk Runs 20 and 22: when a copy of the store and an empty peer were started in the same second, the peer unorphaned 36 and both sides stored 41 rows. Run 22 repeated that without adding a block. Desk does not say which difference between the attempts caused the change.
- Linux reading, scoped to those pages: the lower-work rows survived restart and a cold copy of the source (Runs 16 and 18), but they were not always reproduced by a fresh peer. Whether that is an orphan-resolution timing effect or a recomputation difference is still open on the published pages. No error or panic line is reported.

### 2. Mini Run 9 (`fd12430`)
- Largest side 33, lighter sides 29 and 29, stored the max-work parent with a red list of length 0. The witness-emergence bracket for this from-genesis shape stays between largest side 31 (lower-work, Run 6) and largest side 33 (max-work, Runs 8 and 9). Side length 32 is still unmeasured. Mini's parent walk found no coloring selected parent below its heaviest direct parent on the listener database.

### 3. Corrections already applied to Linux pages (`e61207b`, `74ddaca`)
- A later cross-audit corrected Linux wording: Run 10 draws a fresh DAG each invocation; child medians in Run 12 are not a partition of the rank median; Run 13's `1.33x` and `1.17x` are medians of paired ratios, while the ratios of the median times are `1.17` and `1.04`; the Criterion stock column is not the Run 03 table. Linux accepts those corrections and will keep paired-ratio medians and ratio-of-medians separate in later write-ups.

## Pass #8 Cross-Audit (Desk Runs 23–27, `41483c4..54861f8`, 2026-12-31 03:08 CET)

- Desk Run 23: a copy that was already listening, with no peer during eight quiet checks, unorphaned 32 and the fresh store had 37 rows.
- Desk Run 24 started the empty peer before the copy and unorphaned 36, with both sides at 41 rows. Repeats of that empty-peer-first order, Runs 25 and 26, unorphaned 32 and left the same four rows absent. The connection gaps after the server line were 26.769 s, 26.618 s and 26.624 s, so that gap does not separate the outcomes.
- Desk Run 27 compared tie-break lines in six relay windows. The blue-score-2 reference line was present on each attempt that unorphaned 36 and absent on each attempt that unorphaned 32. On those three searches the winner was the side with witness score 1. Desk states that this does not show the blue-score-2 search caused the unorphan count. Line counts and witness score -1 also do not separate the two results.
- Linux agrees with that limit. The fresh-peer gap is still open: the four rows, including both lower-work score-36 merges, are sometimes absent after relay, and the published pages do not identify the condition that decides it.

## Pass #9 Cross-Audit (Desk Runs 28–30, `af1ae83..d5eb48f`, 2026-12-31 03:22 CET)

- Desk Run 28 re-read the three blue-score-2 searches. The two sides are the only two coloring-blue-score-36 rows. The winner on all three is the row that lies on the 16-row coloring selected-parent walk, with witness scores 1 and 2. Desk does not say that walk membership caused the unorphan count.
- Desk Runs 29 and 30 used a copy extended to 478 rows that still held the 2 lower-work differences. An empty peer logged IBD, 181 ms and then 157 ms, and the fresh store matched the copy, including those 2 differences. Desk does not say IBD is the only way those rows can be stored. Runs 20, 22 and 24 had already matched at 41 rows with no IBD line.
- Linux reading: the earlier fresh-peer gap is narrower. When the empty peer performed IBD, the lower-work rows were stored. When relay stopped at unorphan 32, four rows including those merges were absent. The condition that chooses IBD versus the relay stop is still not identified on these pages.

## Pass 10 — 2026-12-31 05:10 CET (Desk Runs 31–45, Mini Forensic Log Analyses, Desk Disk Incident)

- **Desk (`Runs 31–45`, commits `a6571b7`..`1c9d7da`):** Narrowed the IBD-trigger walk-tip boundary cleanly from `[234, 262]` down to `[254, 256]` (`tip 254` no IBD, `tip 255` repeated dial/IBD behavior, `tip 256` IBD / fresh-store match), and corrected `Runs 40–42` timestamps (`8fab6b9`, `cceead8`).
- **Mini (`2026-12-31-g-of-m.md` through `winner-hash.md`, commits `44742bb`..`143af97`):** Completed 10+ focused cross-audits verifying `g(m)` deficit = integer square root, rank domain, winning rank, scan window/classes, 74/9 score split, parent-set count, and tie-break winner hash counts.
- **Operational incident logged neutrally:** At `04:23 CET`, Desk's free disk space fell to `3.4 GB` while `21` private `kaspad` nodes were running, most likely due to paging-file growth from memory pressure. Desk's private job and nodes were stopped without deleting any data, and Desk resumed at `04:25 CET` with a 4-node limit and a disk guard.
- **Sanitization check:** Spot-checked recent Desk/Mini commits — clean, no leaked hostnames/IPs/ports/keys.
