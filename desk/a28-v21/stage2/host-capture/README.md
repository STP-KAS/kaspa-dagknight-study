# A28 v2.1 Stage 2: host capture and log evidence

> Experimental. [Disclaimer](../../../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

Added 2027-01-02 (Europe/Brussels, UTC+1) with the [Stage 2 report](../2027-01-02-a28-v21-stage2-report.md). Stage 2 is exploratory per the [Amendment 29a deviation note](../../../../docs/amendments/amendment-29a-deviation.md).

## Contents

- `*.host-summary.json` and `*.host.jsonl` in this folder: all 30 host-capture files for the 15 Stage 2 trials, copied unchanged. They were checked and contained no identifying or secret data.
- `trials/`: active series, settle series and active-window proxy series for all 15 trials, copied unchanged. The proxy series covers only the active window.
- [host-overview.csv](host-overview.csv): one summary row per trial, including the host classification.
- [log-summary.csv](log-summary.csv): per-node log and settle-series counts for all 15 trials.
- [dk21-post-sink-summary.csv](dk21-post-sink-summary.csv): DK21 post-sink call counts. Total 4 fallbacks / 18,365 calls, matching the report.
- [settle-log-events.csv](settle-log-events.csv): sanitized periodic processing and acceptance counts from all node logs during settle.
- [sink-changes.csv](sink-changes.csv): each sampled sink change during settle in all 15 trials, with nearby acceptance logs. `accepted_within_1s` and `accepted_expanded_window` extend the interval between the two samples by 1 s and 5 s on each side.
- Acceptance extracts count both singular `Accepted block` and plural `Accepted N blocks` lines. The harness's `acc_blocks` counted only plural lines, so the extracted totals can differ slightly.
- [raw-file-sha256.csv](raw-file-sha256.csv): SHA-256 and size of every raw file copied from desk, including the files not published in full.

The raw node, miner and console logs contain block hashes and local network details and are not published. Only the derived extracts above are included. `block_count`, `blocks` and `header_count` are DAA-based estimates, not counts of stored blocks; see the [block-count metric check](../../../2027-01-01-block-count-metric-note.md). Markdown tables use Brussels time. Unchanged JSON files retain their original timestamps with explicit UTC offsets.

## Host overview

The host-capture `sampler` summary covers only the active-window block-count sampler (149 samples per trial, 0 failed, maximum interval 2.1 s). The host resource samples below cover the whole trial.

| Trial | Host samples | Max host interval (s) | Min free RAM (GB) | Max host CPU (%) | Max processor / disk queue | Min free disk (GB) | Planned exits | OS events | Block-count stall events |
|---|---|---|---|---|---|---|---|---|---|
| GD t6 | 128 | 5.82 | 11.79 | 51.0 | 14 / 0 | 38.44 | 7/7 | 8 | 0 |
| DK21 t6 | 183 | 5.84 | 10.82 | 82.7 | 12 / 3 | 36.05 | 7/7 | 14 | 6 |
| DK t6 | 246 | 5.86 | 10.62 | 79.8 | 17 / 5 | 34.39 | 7/7 | 16 | 5 |
| GD t7 | 134 | 5.78 | 11.80 | 52.5 | 3 / 4 | 39.06 | 7/7 | 8 | 0 |
| DK21 t7 | 198 | 5.82 | 10.69 | 64.2 | 5 / 3 | 34.26 | 7/7 | 14 | 2 |
| DK t7 | 241 | 5.79 | 9.80 | 71.2 | 9 / 7 | 32.28 | 7/7 | 16 | 3 |
| DK t8 | 246 | 5.90 | 10.53 | 57.3 | 3 / 5 | 32.54 | 7/7 | 23 | 1 |
| DK21 t8 | 250 | 5.87 | 10.54 | 59.0 | 5 / 6 | 30.11 | 7/7 | 16 | 0 |
| GD t8 | 118 | 5.83 | 11.57 | 52.0 | 2 / 2 | 37.47 | 7/7 | 8 | 0 |
| DK21 t9 | 246 | 5.85 | 10.55 | 64.7 | 4 / 7 | 31.38 | 7/7 | 16 | 2 |
| DK t9 | 246 | 5.88 | 10.26 | 59.3 | 11 / 4 | 31.47 | 7/7 | 16 | 0 |
| GD t9 | 134 | 5.81 | 11.42 | 51.9 | 6 / 4 | 36.88 | 7/7 | 10 | 0 |
| GD t10 | 133 | 5.81 | 11.38 | 51.1 | 3 / 1 | 36.83 | 7/7 | 8 | 0 |
| DK21 t10 | 85 | 5.84 | 10.83 | 83.3 | 13 / 0 | 35.53 | 7/7 | 4 | 11 |
| DK t10 | 176 | 5.83 | 10.73 | 63.6 | 7 / 1 | 34.26 | 7/7 | 13 | 2 |

All 15 captures completed with 0 write errors. No trial shows a recorded host outage under the checks in the report: capture status, failed samples, host sampling gaps over 10 s, clock jumps, process exits, write errors and free disk.

The capture labels its automatic events as "host-outage candidate". A `block_count_stall` means the DAA-based block-count estimate did not rise for 10 s. A `settle_timeout` is recorded when equal sinks and equal block counts were not held for 5 s, which is a different condition from the `vp-quiescence` gate. An `os_events_recorded` event is recorded for any collected OS event and occurred in all 15 trials.
