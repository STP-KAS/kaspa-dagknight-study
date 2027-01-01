# Run 73 — Sanitized Raw Log Extracts

> Experimental. [Disclaimer](../DISCLAIMER.md). Sanitized per Standing Rule 15 (no local paths, usernames, hostnames, IPs, ports, addresses, or 64-hex hashes).

Per-trial node and miner log summaries extracted from desk `run73-logs` (whole log including settle window), committed per MC-18 Amendment 14 to address Grok Bot cross-audit (`5dd7694`) finding (3).

## Run 73 (desk4 DK, 500 ms vs 300 ms, 20 trials)

| Trial | n1 relay/submit | n2 relay/submit | n3 relay/submit | n1/n2/n3 orphans | IBD | Panics/Errors | Miner route-full (m1/m2/m3) |
|---|---:|---:|---:|---:|---:|---:|---:|
| desk4_dk_300ms_t1 | 2506/3 | 2502/4 | 2505/3 | 4/4/4 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t10 | 2488/6 | 2489/0 | 2491/0 | 4/6/4 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t2 | 2287/0 | 2274/4 | 2271/7 | 0/8/4 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t3 | 2344/5 | 2342/4 | 2335/6 | 3/3/7 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t4 | 2553/4 | 2551/0 | 2538/5 | 3/7/11 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t5 | 2408/0 | 2398/8 | 2401/4 | 2/2/3 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t6 | 2505/0 | 2496/0 | 2501/1 | 6/11/8 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t7 | 2573/0 | 2568/3 | 2565/0 | 2/5/10 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t8 | 2548/0 | 2544/0 | 2527/4 | 1/5/14 | 0 | 0/0 | 0/0/0 |
| desk4_dk_300ms_t9 | 2502/0 | 2495/9 | 2503/5 | 10/7/3 | 0 | 0/0 | 0/0/0 |
| desk4_dk_500ms_t1 | 2300/0 | 2325/3 | 2323/3 | 36/8/10 | 0 | 0/0 | 0/0/79 |
| desk4_dk_500ms_t10 | 2057/4 | 2045/2 | 2066/3 | 19/27/9 | 0 | 0/0 | 183/60/0 |
| desk4_dk_500ms_t2 | 2093/0 | 2130/4 | 2126/12 | 49/16/12 | 0 | 0/0 | 58/52/0 |
| desk4_dk_500ms_t3 | 2151/6 | 2114/58 | 2067/5 | 28/16/19 | 0 | 0/0 | 27/0/226 |
| desk4_dk_500ms_t4 | 1837/8 | 1853/10 | 1857/4 | 25/10/13 | 0 | 0/0 | 145/87/196 |
| desk4_dk_500ms_t5 | 1996/8 | 1813/182 | 1301/348 | 67/25/17 | 11 | 0/0 | 97/0/0 |
| desk4_dk_500ms_t6 | 2018/3 | 2056/43 | 2084/5 | 83/12/18 | 0 | 0/0 | 194/0/122 |
| desk4_dk_500ms_t7 | 1455/4 | 1447/15 | 1456/2 | 11/9/10 | 0 | 0/0 | 357/216/210 |
| desk4_dk_500ms_t8 | 2005/8 | 2029/12 | 1808/4 | 40/14/15 | 0 | 0/0 | 142/0/106 |
| desk4_dk_500ms_t9 | 1853/6 | 1849/9 | 1795/98 | 34/16/13 | 0 | 0/0 | 175/243/0 |

Representative sanitized route-full miner warning:

```
[2027-01-01T03:17:55Z WARN  kaspa_miner::client] Failed submitting block: RpcError { message: "Block was not submitted: route is full" }
```

