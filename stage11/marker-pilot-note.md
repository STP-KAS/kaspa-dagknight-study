# Marker pilot note (2027-01-01, 10:40 Brussels)

> Experimental. [Disclaimer](../DISCLAIMER.md). Symmetric desk4 DK at 667 ms, 60 s active window, 20 s settle.

Module path verified in source at `9e26640`: `consensus/src/pipeline/virtual_processor/processor.rs:1140` logs `Dagknight selected candidate`. The crate is `kaspa-consensus`, so the module path is `kaspa_consensus::pipeline::virtual_processor::processor`.

Pilot filter: `--loglevel=info,kaspa_consensus::pipeline::virtual_processor::processor=debug`.

| Trial | Log level | CPU ms/block | Marker lines n1/n2/n3 | Topology | Retries |
|---|---|---:|---|---|---:|
| Marker pilot | targeted debug | 5.31 | 522 / 512 / 494 | 2/1/1 on all three | 0 |
| Info pilot | info | 5.88 | 0 / 0 / 0 | 2/1/1 on all three | 0 |

The marker trial used less CPU ms/block than the info trial, by about 9.7%. One 60 s trial per condition cannot measure overhead cleanly. **Choice:** Run 76 primary trials use info level. A separate marker-only trial per engine can be run afterwards if time allows. The marker harness records `peer_topology`, `peer_topo_retries` and `node_loglevel` in each row.

## Host outages (2027-01-01, 15:40 Brussels)

Dated note under stp's rule relayed at 15:36 Brussels on 1 January 2027. Any gap, stall, missing sample, timeout or dropped session is first recorded as a **host-outage candidate**. No other cause is assigned unless host-side causes are ruled out with evidence.

The two 60 s pilot trials recorded 0 retries and the symmetric topology on all three nodes. No sampling series or log extract is committed.

**Host evidence.** No time series, per-trial exit codes, Windows event logs, OOM or kill logs, CPU load or steal records, memory time series, or disk records are committed for these marker trials. The absence of a recorded event in this short note does not show that no event occurred.

**Sensitivity check.** No completed marker trial has a specifically recorded incident, so no marker trial is identified for exclusion and the marker reading is unchanged. This check is limited by the missing telemetry.

[Disclaimer](../DISCLAIMER.md)
