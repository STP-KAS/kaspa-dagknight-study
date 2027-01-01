> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Run 29 agreement check: instrumented vs uninstrumented nodes (Stage 11)

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet on desk only. Not mainnet, not public TN14.

**Setup:** three private devnet nodes on desk with no delay proxy: node 1 and node 3 uninstrumented (9e266408 release), node 2 instrumented (Run 29 build, SHA-256 9E44CEF2...F564). Each node had one 1-thread miner. Checked for DK (120 s) and GD (90 s). Sinks sampled every 5 s, then 15 s settle after miners stopped.

| Mode | Final sinks equal | Final block counts | Sink DAA score | Sink selected parent equal | Each node knows every sink | Samples with all sinks equal | DKTIMING lines on instrumented node | Panics / errors |
|---|---|---|---|---|---|---|---:|---|
| DK | yes | 997 / 997 / 997 | 996 | yes | yes (9/9) | 24 / 24 | 2991 | 0 / 0 |
| GD | yes | 758 / 758 / 758 | 757 | yes | yes (9/9) | 16 / 18 | 1515 | 0 / 0 |

The two GD samples where sinks differed were transient while blocks were arriving; the final state agreed.

**Result:** no disagreement found. The instrumented node emitted DKTIMING lines (resolve_virtual, header_dagknight, template); the uninstrumented nodes emitted none. No KColouringLockKey lines appeared, consistent with the log threshold (wait >= 1 ms or hold >= 5 ms) in a quiet run.

**Limits:** this check ran without proxy delay and without a storm, at about 8 BPS on one host. It shows the instrumentation did not change consensus results under quiet conditions. It does not prove agreement under storm conditions; Run 29 trials compare DK and GD on the same instrumented binary.
