# Rule 15 deviation note: local proxy ports in committed files (2027-01-01, 10:40 Brussels)

> Experimental. [Disclaimer](../DISCLAIMER.md).

`runs/2027-01-01-run75-stage11-proxy-covariates.csv` was committed in `55614e8` with column headers that contained local proxy port numbers. The current file renames those headers to `maxwait_n1_to_n2`, `maxwait_n2_to_n1`, `maxwait_n2_to_n3`, `maxwait_n3_to_n2`, `maxwait_n3_to_n1` and `maxwait_n1_to_n3`. The values are unchanged. Git history still contains the old headers. History is not rewritten and nothing is force-pushed, the same handling as `b8f9e23`.

Other committed files that contained the same local port numbers:
- `stage11/proxy-stats-extension-sanity.md`
- `stage11/proxy-sanity-300-proxy-series.json`

Those current files now use neutral direction labels. `stage11/delay_proxy_stats_win.mjs` still contains its default stats port in source, because that is the program's listen default, and its stats output now writes neutral direction labels instead of port pairs.

Mapping used for the Run 75 CSV, from the symmetric harness wiring: n1 dials the link that reaches n2, n2 dials the link that reaches n3, n3 dials the link that reaches n1.
