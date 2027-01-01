# Amendment 26 evidence bundle

> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

Committed 1 January 2027, evening (Brussels, UTC+1), after the Amendment 26 report (`4744d1a`) and the two cross-audits (`aba1b56`, `708afcf`). No new trial was run. These files were copied from the desk Amendment 26 logs and host capture.

## Contents

| Path | What it is |
|---|---|
| `host-summaries/` | The 10 per-trial host summaries named in the Amendment 26 CSV. |
| `host-capture/` | The 10 per-trial host-capture JSONL files: host samples, 2 s sampler block counts, phases, events and process exits. |
| `series/` | The 10 series files in the format Amendment 26 wrote: a JSON array of samples with `t_s`, `wall`, `blocks` (3 nodes), `tips` (3 nodes), `lag`, `node_cpu_ms` (3 nodes) and `miner_cpu_ms` (3 miners). File names start with the run order. |
| `per-node-cpu-and-affinity.csv` | Per-node CPU seconds and the affinity masks recorded in each trial row. |
| `log-evidence-counts.csv` | Per-node counts of gRPC server starts, gRPC incoming connections, debug lines, virtual-processor debug lines, DK marker lines and split-point lines. |
| `diagnostic/found_offsets.csv` | Miner "Found a block" times as seconds from the trial start. Block hashes are not included. |
| `diagnostic/settle_derived.csv` | Derived settle facts from the node logs. Split-point hashes are not included. |
| `diagnostic/a26_diagnostic.py` | Recomputes the diagnostic numbers in the Amendment 27 draft (`634d02a`). |
| `diagnostic/a26_diagnostic_output.txt` | Output of that script on this bundle. |
| `setup-evidence.md` | Hashes, loaded engine configuration, miner transport and the GD debug-filter check. |

## What is not in this bundle

- Per-logical-processor CPU was not recorded by the Amendment 26 host capture. Only whole-host CPU percent and processor queue length are present.
- The final per-node sink and block count at the end of settle were not saved by the harness.
- Raw node logs and miner logs are not committed, because they contain block hashes. The derived counts above are taken from those logs, which were still present on desk.
- The harness source is not committed here. Its SHA-256 is recorded in `setup-evidence.md`.
