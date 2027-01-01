# Run 75 — Sanitized Raw Log Extracts

> Experimental. [Disclaimer](../DISCLAIMER.md). Sanitized per Standing Rule 15. Counts are over the active window, except handshake failures, which are counted over the whole node log because they occur during setup.

| Trial | n1 relay/submit | n2 relay/submit | n3 relay/submit | Active orphans n1/n2/n3 | Handshake failures n1/n2/n3 | Miner route-full lines | Row route-full |
|---:|---|---|---|---|---|---:|---:|
| 1 | 766/836 | 842/751 | 833/584 | 77/54/41 | 0/0/0 | 179 | 179 |
| 2 | 498/457 | 477/358 | 547/534 | 62/26/37 | 1/0/0 | 855 | 855 |
| 3 | 722/764 | 532/421 | 679/590 | 84/59/48 | 0/0/0 | 516 | 516 |
| 4 | 630/404 | 668/528 | 577/473 | 50/70/48 | 0/0/0 | 827 | 827 |
| 5 | 856/786 | 559/419 | 755/548 | 52/57/39 | 0/0/0 | 450 | 450 |

Miner route-full line counts match the row route-full counts.

Proxy p95/max, per-direction maxWait, TN14 miner CPU seconds, retries and per-node onset are in [runs/2027-01-01-run75-stage11-proxy-covariates.csv](2027-01-01-run75-stage11-proxy-covariates.csv). All six directions had maxWait 1149.7–1150 ms in every trial.
