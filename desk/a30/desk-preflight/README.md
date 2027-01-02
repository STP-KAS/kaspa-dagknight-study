# Amendment 30 desk builds, pre-flight checks and counter overhead (DRAFT)

> Experimental. [Disclaimer](../../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15: process identifiers replaced, no hostnames, user names, non-loopback addresses, ports, addresses or raw transaction ids. SHA-256 values are kept.

All times are Europe/Brussels (UTC+1), 2027-01-02. These are checks of the setup and code, not confirmatory results. No counted trial has been run. Public TN14 processes were not touched. `C:` free space was 36.96 GiB at takeover (18:26) and 36.51 GiB after the overhead check (18:49).

## Files

| File | Content |
|---|---|
| [a30-binary-hashes.json](a30-binary-hashes.json) | Desk build manifest written at 18:12. |
| [preflight-counter-result.json](preflight-counter-result.json) | Counter pre-flight of both diagnostic binaries. |
| [a30-launch-hash-checks.log](a30-launch-hash-checks.log) | Launcher hash checks before each earlier pre-flight trial. |
| [a30_preflight_earlier-loglevel.jsonl](a30_preflight_earlier-loglevel.jsonl) | Earlier three-arm pre-flight (18:15–18:20), run at `info,kaspa_consensus::pipeline::virtual_processor::processor=debug`. |
| [preflight-analyzer-45s-earlier-loglevel.json](preflight-analyzer-45s-earlier-loglevel.json), [preflight-attribution-earlier-loglevel.json](preflight-attribution-earlier-loglevel.json) | Analyzer (fixed time 45 s, pre-flight mark removed) and attribution output for that earlier pre-flight. |
| [a30_preflight_debug.jsonl](a30_preflight_debug.jsonl) | Three-arm pre-flight at `--loglevel=debug` (18:35–18:40). |
| [a30-preflight-loglevel-checks.log](a30-preflight-loglevel-checks.log) | Launcher log-level checks after each debug pre-flight trial. |
| [overhead-debug-trials.jsonl](overhead-debug-trials.jsonl), [overhead-debug-launch.log](overhead-debug-launch.log) | Counter-overhead check at debug (18:41–18:49). |
| [overhead-interrupted-earlier-loglevel-trials.jsonl](overhead-interrupted-earlier-loglevel-trials.jsonl) | Earlier overhead attempt at the earlier log level, interrupted during its third trial. |

## Builds and hashes

| Binary | SHA-256 | Markers |
|---|---|---|
| base + diag-0001 (DK, GD) | `853A85F8C825B643817718A5472F83A8F2224542C8651EBA9338F475DE0E65EF` | `A30PROC` present, `DK post-sink pick:` absent |
| v2.1 + diag-0001 (DK21) | `3B3059D304C0FD19F81C1C70ED10B59E390242167447B3B0EBD915485F214366` | `A30PROC` present, `DK post-sink pick:` present |

The two hashes differ, so the shared-target build trap did not occur. Source commit `9e26640`; diag-0001 patch SHA-256 `9C489DF45630226188254AA1F9939F819B4CA666E4F594EA561ED457B5040861`; v2.1 patch SHA-256 `E46CF8BD492A01EEB02E0E9E06330DA75CA8FAAA6070EE12699C972ADDB88FDB`.

## Counter pre-flight: pass

Both binaries ran alone for 30 s. base-diag: 29 `A30PROC` lines, `seq` consecutive, `body_counts` monotone, gaps 1000–1018 ms. v21-diag: 29 lines, consecutive, monotone, gaps 1003–1017 ms. This check ran at the earlier log level; `A30PROC` is an info line and also appears at debug (see below).

## Earlier three-arm pre-flight (earlier log level): pass, but not at debug

One trial per arm, 30 s active and 45 s settle, 18:15–18:20. All three completed, hashes matched before launch and on the running processes, topology was one inbound and one outbound peer per node, and the analyzer at a 45 s fixed time recomputed the rows. All arms recorded `node_loglevel` = `info,kaspa_consensus::pipeline::virtual_processor::processor=debug`, the same level for every arm but not `debug`. It is kept as evidence and superseded by the debug pre-flight. The unmarked copy of these rows on desk differs only in the `preflight` flag; the committed rows are marked `preflight`.

## Debug-log-level three-arm pre-flight: pass

`launch_a30.ps1 -Preflight` with the revised launcher and harness, 18:35–18:40.

| Arm | Binary | `node_loglevel` | Command-line check on 3 nodes | `A30PROC` lines n1/n2/n3 | `DK post-sink pick:` lines n1/n2/n3 | Relay records = decoded blocks | Agree at 45 s |
|---|---|---|---|---|---|---|---|
| GD | `853A85F8` | debug | pass | 90/90/90 | 0/0/0 | 562 = 562 | yes |
| DK | `853A85F8` | debug | pass | 90/90/90 | 0/0/0 | 465 = 465 | yes |
| DK21 | `3B3059D3` | debug | pass | 90/90/90 | 227/236/236 | 484 = 484 | yes |

The launcher's log-level check passed after each trial, and `check_a30_loglevel.ps1` passed on the three rows. The same checker fails on the earlier pre-flight rows, as it should. `A30PROC` appears on every node of every arm. `DK post-sink pick:` appears only in DK21, as a `[DEBUG]` line. Every node log line is at DEBUG or INFO level; no TRACE lines. Topology, real proof-of-work (blocks found 278, 222 and 242), zero panics and zero errors were recorded. Debug logging increased log volume: the three trial folders hold 19.6 MB, against 5.2 MB for the earlier pre-flight.

## Relay decoder status

In every desk trial checked, the decoder status is non-zero and consistent with the relay records: decoded block messages equal recorded relay blocks plus blocks still waiting in the delay queue at the end (`pending_delivery_blocks`). Earlier pre-flight: 495/537/521 decoded and recorded, 0 pending. Debug pre-flight: 562/465/484, 0 pending. Overhead trials: decoded minus recorded equals pending (1, 9, 3 and 11).

The earlier Linux dry run's DK trial (14:19) had a decoder status with all message counts at zero although 290 relay blocks were recorded, and a two-node decoder test ending at 14:18 shows the same. The proxy used then wrote its status every 5 s and on SIGTERM; its host capture shows a planned stop with exit code 0, so the status was written. The saved copy of that proxy, and the current proxy, count correctly in a synthetic loopback test (3 block messages decoded and reported, both after the periodic write and after SIGTERM). The later Linux repeat dry run and all desk trials report non-zero counts. The zero status could not be reproduced from the saved sources, so no code change was made. If it recurred, the attribution script flags the affected sink changes as incomplete relay records rather than classifying them silently.

## Counter overhead at debug

Method: DK arm, `--loglevel=debug` on both sides, 60 s active and 45 s fixed settle, same harness, proxy, pinning and topology. The no-counter side used the Amendment 29 baseline binary `4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05` (no diag-0001, no `A30PROC` lines); the counter side used base + diag-0001 `853A85F8...0E65EF`. Order ABBA: no-diag, diag, diag, no-diag. Script: [`../overhead_a30_debug.ps1`](../overhead_a30_debug.ps1). `cpu_ms_per_blk` is the active-window `kaspad` CPU summed over the three nodes divided by 3 times the block count.

| Trial | Side | CPU ms/block | BPS | Active CPU s (3 nodes) | Settle CPU s (3 nodes) |
|---|---|---|---|---|---|
| ovd_p1_no_diag_t1 | no counter | 5.50 | 6.96 | 6.97 | 29.0 |
| ovd_p1_diag_t2 | counter | 9.41 | 7.32 | 12.53 | 27.7 |
| ovd_p2_diag_t3 | counter | 15.72 | 7.17 | 20.52 | 109.7 |
| ovd_p2_no_diag_t4 | no counter | 5.61 | 7.33 | 7.47 | 38.5 |

Means: no counter 5.55 ms/block and 7.15 BPS; counter 12.57 ms/block and 7.25 BPS. Pair 1 difference +3.91 ms/block, pair 2 difference +10.11 ms/block. BPS did not drop with the counter. The counter side used more node CPU in both pairs, but the two pairs differ a lot, and diag t3 also spent far more CPU in settle (109.7 s against 27.7–38.5 s), with nodes still busy and sinks unequal at 45 s in all four trials. Host captures show all four trials completed, with planned stops, no sampler gaps and no clock jumps, so no host outage was found. With two pairs per side, this does not separate counter cost from trial-to-trial variation in DK settle work. It shows no throughput loss and a CPU increase on the counter side that is not precisely estimated. Because every A30 arm uses the same diagnostic binary, any counter cost applies to all arms equally.

The earlier overhead attempt (18:22–18:25, earlier log level) completed no-diag (8.80 ms/block, 6.65 BPS) and diag (8.72 ms/block, 7.10 BPS) and was interrupted during its third trial, which left only startup files. It is superseded by the debug measurement.
