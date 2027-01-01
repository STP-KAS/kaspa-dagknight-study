# Run 29b agreement check: instrumented vs uninstrumented nodes

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet on desk only.

Setup as for Run 29: node 1 and node 3 uninstrumented, node 2 the Run 29b build (SHA-256 4CC3CD18...45E9), no delay proxy, one 1-thread miner per node. Run after Run 73 finished.

| Mode | Final sinks equal | Final block counts | Sink DAA | Selected parent equal | Cross-known | Samples with all sinks equal | DKTIMING2 lines on node 2 | Panics / errors / bad merkle |
|---|---|---|---|---|---|---|---:|---|
| DK, 120 s | yes | 982 / 982 / 982 | 981 | yes | 9/9 | 24 / 24 | 21 | 0 / 0 / 0 |
| GD, 90 s | yes | 748 / 748 / 748 | 747 | yes | 9/9 | 18 / 18 | 14 | 0 / 0 / 0 |

**Result:** no disagreement. The instrumented node emitted DKTIMING2 summary lines; the plain nodes emitted none.

**Instrument self-check (DK agreement log, node 2, first dump):** resolve_virtual inclusive wall 83508 us minus exclusive 81935 us = 1573 us, equal to the inclusive wall of dagknight_virtual (1573 us), which is nested inside resolve_virtual. Consistent with the exclusive accounting. dagknight_other count 0, so all dagknight calls were tagged by call site.

**Limits:** quiet conditions, no delay proxy, no storm. Thread CPU times are quantized (header and virtual dagknight CPU sums 0 us in the quiet run), as noted in the build note.
