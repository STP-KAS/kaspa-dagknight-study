# Amendment 30 desk files (DRAFT)

> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

Prepared 2027-01-02 (Europe/Brussels, UTC+1) for [Amendment 30](../../docs/amendments/amendment-30-draft-dk-confirmatory.md), which is still **DRAFT**. The desk builds, counter pre-flight, per-arm pre-flight checks and the counter-overhead check have since been run on desk; see [desk-preflight/README.md](desk-preflight/README.md). No counted trial has been run.

| File | Purpose |
|---|---|
| [diag-0001-per-second-counter.patch](diag-0001-per-second-counter.patch) | Diagnostic-only patch. The consensus monitor wakes every 1 s and logs `A30PROC seq=N uptime_ms=N body_counts=N header_counts=N`. Applies cleanly to rusty-kaspa `9e26640` and to `9e26640` + v2.1 (`0003`). SHA-256 `9C489DF45630226188254AA1F9939F819B4CA666E4F594EA561ED457B5040861`. |
| [build_a30_diag.ps1](build_a30_diag.ps1) | Builds both release binaries in separate worktrees and target directories, cleans `kaspa-consensus` first, checks that `A30PROC` is in both binaries and `DK post-sink pick:` only in the v2.1 binary, and writes `a30-binary-hashes.json`. |
| [preflight_a30_counter.ps1](preflight_a30_counter.ps1) | Starts each binary alone for 30 s and checks that `A30PROC` is per second. Loopback ports are taken from environment variables. |
| [launch_a30.ps1](launch_a30.ps1) | Runs the committed schedule one trial at a time. Before each trial it checks the binary SHA-256 against the manifest and stops on mismatch. Also checks the disk-guard stop file and free space. `-Preflight` runs one block and writes to separate pre-flight outputs. |
| [run_a30.sanitized.mjs](run_a30.sanitized.mjs) | Harness derived from the Amendment 29 harness. Fixed 900 s settle, per-second samples, primary field, quiescence and busy flags, `A30PROC` parsing, binary hash checks before launch and on the running node processes. Sanitized copy: user name, devnet addresses and ports replaced, so it is not directly runnable. Revised after fcec3c7 (relay recording, `<trial_id>/` layout). A Linux copy ran three short private-devnet trials on the Linux box, one per arm; the Windows file has not been run on desk. |
| [analyze_a30.py](analyze_a30.py) | Pre-committed analyzer. `--selftest` (or `--self-test`) uses synthetic data only. `--series-dir` is required for any analysis. |
| [attribute_sink_changes.py](attribute_sink_changes.py) | Secondary/exploratory sink-change attribution: combines the `A30PROC` counter, per-block relay arrivals and Accepted events (supporting only) per sink change in settle. Estimates backlog from the start of the trial and flags stale counters and incomplete relay records. `--selftest` uses synthetic data only. |
| [dry-run-linux/](dry-run-linux/README.md) | Sanitized artefacts from the short Linux dry run, one trial per arm, with attribution before and after the backlog revision. |
| [delay_proxy_a30.mjs](delay_proxy_a30.mjs) | Relay-recording copy of the delay proxy, same FIFO delay logic. Place it, [relay_decode_a30.mjs](relay_decode_a30.mjs) and [blake2b.mjs](blake2b.mjs) next to the harness. |
| [launch_a30.ps1](launch_a30.ps1) | Schedule launcher with binary hash checks. `-Preflight` runs one trial per arm (GD, DK, DK21), marked `preflight`, into separate pre-flight output files. |

## Linux-box verification of diag-0001

- Applied cleanly to a clean `9e26640` worktree and to `9e26640` + `0003`.
- Both release `kaspad` builds compiled.
- Each binary ran alone on a private devnet for 15–25 s. Baseline + diag: 24 `A30PROC` lines, intervals 1.001–1.002 s. v2.1 + diag: 14 lines, intervals 1.000–1.002 s. `seq` consecutive in both.
- Build note: with a shared Cargo target directory, the first v2.1 + diag build reused a stale `kaspa-consensus` library and produced a binary identical to the baseline + diag build. Touching the changed sources forced a rebuild. The desk build script therefore uses separate target directories and cleans `kaspa-consensus`, and checks binary markers and that the two hashes differ.
- Linux-box hashes are not the desk hashes and are not used for launch.

## Analyzer input

One JSON object per trial in the JSONL, with at least `mode` (`GD`, `DK`, `DK21`), `trial`, `block`, `position`, `trial_id`, and `sinks_equal_at_fixed_settle_900s`. Optional: `primary_missing_reason`, `interrupted`, `interruption_reason`, `replacement_of`, `preflight`, `cpu_ms_per_blk`, `max_tips`, `busy_at_fixed_time`, `vp_quiescent_before_fixed_time`, `time_to_stable_agreement_ms`, `stable_agreement_censored`, `sink_change_classes`, v2.1 fallback counters.

With `--series-dir DIR`, the analyzer reads `DIR/<trial_id>/settle_series.json` and, if present, `DIR/<trial_id>/a30proc_series.json`, and recomputes the primary value from the series. The harness now writes each trial to `LOGROOT/<trial_id>/`, so `--series-dir` is the harness `LOGROOT`. `--series-dir` is required; without it the analyzer exits with an error, except in self-test mode. When a completed trial's `settle_series.json` is absent or unreadable, the harness's live-computed row value is used, the trial is flagged `series_file_missing` (`series_missing`) and stays in the primary, and a sensitivity analysis excludes the flagged trials. Samples with `end: true` are ignored. The analyzer also reports disagreements at 900 s split by `busy_at_fixed_time` (CPU-based; unknown when a CPU read failed and no node is known busy) and a directional sensitivity analysis, labelled secondary/exploratory: most favourable to DK21 (DK21's busy or unknown-flag disagreements count as agreement) and least favourable to DK21 (DK's do).

Rows marked `preflight`, `interrupted`, or named by another row's `replacement_of` are not counted. If any arm has fewer than 15 counted trials, the analyzer refuses unless `--allow-incomplete` is given, and then reports best/worst sensitivity for missing slots.
| [check_a30_loglevel.ps1](check_a30_loglevel.ps1) | Pre-flight check that fails if any arm is missing, any row's `node_loglevel` is not `debug`, the arms' log levels differ, or a row lacks a passed harness command-line check. |
| [overhead_a30_debug.ps1](overhead_a30_debug.ps1) | Counter-overhead check at log level debug: four short DK trials in alternating order (no-diag, diag, diag, no-diag). |
| [desk-preflight/](desk-preflight/README.md) | Sanitized desk build hashes, counter pre-flight, earlier and debug-log-level per-arm pre-flight rows, log-level checks and overhead results. |

Since 2027-01-02 (revision after ops2 audit 11988b2), every arm runs at `--loglevel=debug`, enforced by the launcher and the harness, and the schedule has 20 blocks (n = 20 per arm).
