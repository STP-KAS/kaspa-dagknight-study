# Proposed Fixes

> Experimental. [Disclaimer](../DISCLAIMER.md). Draft DAG Knight study work only. Not mainnet, not public TN10/TN14, and not upstream PRs. Sanitized per Standing Rule 15.

This folder holds proposed local fixes and patches for draft DAG Knight issues reproduced in this study. Each entry links to its corresponding finding in [`findings/`](../findings/), includes a clean patch against the tested `rusty-kaspa` commit, and reports offline verification results and remaining risks. Nothing here is merged upstream or deployed on any live network.

| Date | Proposed Fix | Target Commit | Related Finding |
| --- | --- | --- | --- |
| 2027-01-02 | [Deterministic DAG Knight sink search](2027-01-02-dk-sink-determinism/README.md) | `9e266408` (PR #1200) | [DK sink nondeterminism on identical DAG](../findings/2027-01-02-dk-sink-nondeterminism-on-identical-dag.md) |
