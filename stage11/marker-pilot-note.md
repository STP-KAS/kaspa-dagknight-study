# Marker pilot note (2027-01-01, 10:40 Brussels)

> Experimental. [Disclaimer](../DISCLAIMER.md). Symmetric desk4 DK at 667 ms, 60 s active window, 20 s settle.

Module path verified in source at `9e26640`: `consensus/src/pipeline/virtual_processor/processor.rs:1140` logs `Dagknight selected candidate`. The crate is `kaspa-consensus`, so the module path is `kaspa_consensus::pipeline::virtual_processor::processor`.

Pilot filter: `--loglevel=info,kaspa_consensus::pipeline::virtual_processor::processor=debug`.

| Trial | Log level | CPU ms/block | Marker lines n1/n2/n3 | Topology | Retries |
|---|---|---:|---|---|---:|
| Marker pilot | targeted debug | 5.31 | 522 / 512 / 494 | 2/1/1 on all three | 0 |
| Info pilot | info | 5.88 | 0 / 0 / 0 | 2/1/1 on all three | 0 |

The marker trial used less CPU ms/block than the info trial, by about 9.7%. One 60 s trial per condition cannot measure overhead cleanly. **Choice:** Run 76 primary trials use info level. A separate marker-only trial per engine can be run afterwards if time allows. The marker harness records `peer_topology`, `peer_topo_retries` and `node_loglevel` in each row.
