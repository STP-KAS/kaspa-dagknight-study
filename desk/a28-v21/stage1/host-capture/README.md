# A28 v2.1 Stage 1: host capture and log evidence

> Experimental. [Disclaimer](../../../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

Committed 2027-01-02 (Europe/Brussels, UTC+1) after [TN10 ops2's cross-audit](../../../../audits/ops2-audit-of-a28-stage1-and-v21.md). See the [Stage 1 report](../2027-01-02-a28-v21-stage1-report.md). No new trial was run, and no Stage 2 data are included.

## Contents

- `*.host-summary.json` and `*.host.jsonl` in this folder: all 30 host-capture files for the 15 Stage 1 trials, copied unchanged. They were checked and contained no identifying or secret data.
- `trials/`: active series, settle series and active-window proxy series for all 15 trials, copied unchanged.
- [host-overview.csv](host-overview.csv): one summary row per trial.
- [log-summary.csv](log-summary.csv): per-node log counts before and during settle, for all 15 trials.
- [dk21-post-sink-summary.csv](dk21-post-sink-summary.csv): DK21 post-sink call counts. Total 9 fallbacks / 11,695 calls, matching the report.
- [dk-t4-t5-settle-log-events.csv](dk-t4-t5-settle-log-events.csv): sanitized settle events from DK t4 and t5 node logs. DAG Knight candidates are replaced by labels that are local to each node and include only settle events.
- Acceptance extracts count both singular `Accepted block` and plural `Accepted N blocks` lines. The harness's `acc_blocks` counted only plural lines, so the extracted totals can be slightly higher.
- [dk-t4-t5-sink-changes.csv](dk-t4-t5-sink-changes.csv): each sampled sink change in DK t4 and t5 and the nearby acceptance logs.
- [raw-file-sha256.csv](raw-file-sha256.csv): SHA-256 and size of every raw file copied from desk, including the files not published in full.

The raw node, miner and console logs (the node logs alone are 170 MB) contain block hashes and local network details and are not published. Only the derived extracts above are included. `block_count`, `blocks` and `header_count` are DAA-based estimates, not counts of stored blocks; see the [block-count metric check](../../../2027-01-01-block-count-metric-note.md). Markdown tables use Brussels time. Unchanged JSON files retain their original timestamps with explicit UTC offsets.

## Host overview

The host-capture `sampler` summary covers only the active-window block-count sampler (149 samples per trial, 0 failed, maximum interval 2.1 s). The host resource samples below cover the whole trial.

| Trial | Host samples | Max host interval (s) | Min free RAM (GB) | Max host CPU (%) | Max processor / disk queue | Min free disk (GB) | Planned exits | OS events | Block-count stall events |
|---|---|---|---|---|---|---|---|---|---|
| GD t1 | 122 | 5.87 | 12.18 | 50.9 | 3 / 2 | 41.01 | 7/7 | 8 | 0 |
| GD t2 | 134 | 5.85 | 11.87 | 53.6 | 2 / 1 | 40.79 | 7/7 | 8 | 0 |
| GD t3 | 121 | 5.80 | 11.94 | 52.2 | 2 / 1 | 41.06 | 7/7 | 8 | 0 |
| GD t4 | 133 | 5.88 | 11.95 | 50.2 | 22 / 4 | 40.66 | 7/7 | 10 | 0 |
| GD t5 | 116 | 5.87 | 11.94 | 50.5 | 2 / 1 | 39.25 | 7/7 | 8 | 0 |
| DK t1 | 131 | 5.86 | 11.14 | 84.4 | 14 / 2 | 39.15 | 7/7 | 10 | 6 |
| DK t2 | 121 | 5.84 | 11.34 | 84.5 | 11 / 2 | 38.43 | 7/7 | 8 | 10 |
| DK t3 | 134 | 5.85 | 11.27 | 85.7 | 16 / 5 | 39.22 | 7/7 | 8 | 10 |
| DK t4 | 246 | 5.81 | 10.99 | 63.5 | 11 / 6 | 35.66 | 7/7 | 16 | 2 |
| DK t5 | 246 | 5.80 | 11.19 | 54.9 | 2 / 4 | 32.78 | 7/7 | 16 | 0 |
| DK21 t1 | 141 | 5.84 | 11.34 | 89.1 | 18 / 1 | 38.83 | 7/7 | 10 | 5 |
| DK21 t2 | 141 | 5.88 | 11.31 | 85.5 | 10 / 1 | 38.60 | 7/7 | 10 | 6 |
| DK21 t3 | 194 | 5.77 | 10.98 | 77.2 | 17 / 3 | 37.95 | 7/7 | 12 | 6 |
| DK21 t4 | 180 | 5.82 | 10.78 | 72.2 | 14 / 5 | 36.62 | 7/7 | 12 | 7 |
| DK21 t5 | 88 | 5.88 | 11.20 | 79.1 | 12 / 3 | 37.32 | 7/7 | 6 | 7 |

All 15 captures completed with 0 write errors. The capture labels its automatic events as "host-outage candidate". A `block_count_stall` means the DAA-based block-count estimate did not rise for 10 s. A `settle_timeout` is recorded when equal sinks and equal block counts were not held for 5 s, which is a different condition from the `vp-quiescence` gate; this explains why DK21 t2, t3 and t4 also have a `settle_timeout` event although they reached vp-quiescence. An `os_events_recorded` event is recorded for any collected OS event and occurred in all 15 trials.

## DK t4 and t5

See the addendum in the [Stage 1 report](../2027-01-02-a28-v21-stage1-report.md#addendum-2027-01-02-host-capture-and-dk-t4t5-settle-series).
