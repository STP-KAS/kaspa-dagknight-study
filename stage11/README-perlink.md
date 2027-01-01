# Per-link delay proxy (2027-01-01)

> Experimental. [Disclaimer](../DISCLAIMER.md). Preparation for the asymmetric-pattern run in [MC-18 Amendment 22](../audits/mc-18-stage11-preregistration.md). No kaspad trial has been run with this code.

[delay_proxy_perlink_win.mjs](delay_proxy_perlink_win.mjs) is a copy of [delay_proxy_stats_win.mjs](delay_proxy_stats_win.mjs). The original proxy is unchanged so earlier runs remain reproducible. The new proxy keeps the original command-line arguments and FIFO delay behavior, with node connections additionally using TCP no-delay so small probes are not held back.

## Configuration

Set exactly one of:

- `LINK_DELAYS_FILE=stage11/perlink-500-500-1000.json`
- `LINK_DELAYS` to a JSON object mapping each directed link label to milliseconds.

All six labels are required when per-link configuration is used: `n1_to_n2`, `n2_to_n1`, `n2_to_n3`, `n3_to_n2`, `n3_to_n1`, `n1_to_n3`. Each direction can have its own delay. The supplied [configuration](perlink-500-500-1000.json) sets both directions between n2 and n3 to 1000 ms and every other direction to 500 ms, as Amendment 22 specifies. Unknown labels, missing labels and invalid delays stop the proxy. If neither variable is set, the proxy uses its positional default delay for every direction; the per-link harness requires an explicit configuration.

The three positional proxy links remain in the order n1 to n2, n2 to n3, n3 to n1. Jitter remains the positional jitter argument (15% in Amendment 22), relative to each link's delay.

## Statistics

`/stats` reports `configured_delays_ms` and, for each neutral label in `dirs`, `configured_ms`, `measured_samples`, `p50_ms` and `p95_ms`. These percentiles use the actual time from receiving a chunk to releasing it. `preflight.dirs` separately records end-to-end one-way measurements through temporary loopback probes that use the same forwarding and delay code. No addresses or ports are included in statistics or proxy messages.

## Harness

The desk harness `run75_marker.mjs` was not available on the Linux box, and desk was not accessed during this preparation. Instead of committing a reconstructed harness, [make_run75_marker_perlink.mjs](make_run75_marker_perlink.mjs) creates a separate copy from the desk file later. Copy the new files into the same directory, then run:

```text
node make_run75_marker_perlink.mjs run75_marker.mjs run75_marker_perlink.mjs
```

The generator leaves `run75_marker.mjs` unchanged and refuses to overwrite an existing output. The generated harness starts the per-link proxy, passes the per-link configuration to it, and, after the topology check and before the active-window timers and miners, runs a 105-sample preflight on each of the six directions. If any median differs by more than ±5% from its target, or measurements are missing, it throws before starting miners, and the trial's existing error handling cleans up. The trial record includes configured delays, preflight results and final per-link statistics.

The generator has been tested only on a minimal fixture containing the known integration points. It fails without writing a file if it cannot find those points. Review the generated desk copy and run one idle preflight on Windows before starting Amendment 22. Windows timer granularity may shift measured delays; the assertion still applies unchanged.

The plan item still carries a numeric delay field. Use `667` there to label the Amendment 22 trials; the explicit per-link configuration determines the actual delays. Include the per-link fields from the JSONL when exporting the run CSV.

## Self-test

```text
node stage11/perlink_selftest.mjs stage11/perlink-selftest-output.json
```

Linux loopback TCP echo only; no kaspad or miner. 105 samples per direction, jitter ±15%. Results are in [perlink-selftest-output.json](perlink-selftest-output.json).

| Directed link | Target ms | Echo median ms | Echo p95 ms | Preflight median ms | Preflight p95 ms |
|---|---:|---:|---:|---:|---:|
| n1_to_n2 | 500 | 486.3 | 568.9 | 511 | 564.3 |
| n2_to_n1 | 500 | 500.8 | 566.7 | 500.2 | 567.5 |
| n2_to_n3 | 1000 | 1009 | 1132.4 | 992.2 | 1133.2 |
| n3_to_n2 | 1000 | 987.5 | 1142.1 | 1019 | 1140.3 |
| n3_to_n1 | 500 | 499.1 | 569.3 | 500.9 | 570 |
| n1_to_n3 | 500 | 498.3 | 569 | 499.9 | 570 |

The self-test also checks that invalid configurations and medians outside ±5% are rejected, and that a failed check in the generated fixture prevents the mocked miner from starting.

An initial self-test with 31 samples per direction failed the ±5% check on `n1_to_n3`. With ±15% jitter, 31 samples give an unstable median, so the count was raised to 105 and distributed over parallel loopback connections. The ±5% assertion itself was not relaxed.
