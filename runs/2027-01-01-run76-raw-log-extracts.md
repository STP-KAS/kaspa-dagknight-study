# Run 76 — Sanitized Raw Log Extracts

> Experimental. [Disclaimer](../DISCLAIMER.md). Sanitized per Standing Rule 15. Relay, submit and orphan counts are over the active window (trial start to start + 301 s), from node log timestamps. Per-node CPU milliseconds are summed from the 2 s series over the active window. The reported CPU ms/block equals the three-node sum divided by 3 and by realized blocks, within rounding.

| Order | Engine | Trial | n1 relay/submit | n2 relay/submit | n3 relay/submit | Active orphans n1/n2/n3 | Handshake failures n1/n2/n3 | Miner route-full lines |
|---:|---|---:|---|---|---|---|---|---:|
| 1 | DK | 5 | 1221/766 | 1308/891 | 1120/773 | 154/125/188 | 0/0/0 | 69 |
| 2 | GD | 2 | 1054/745 | 1217/769 | 1133/843 | 209/143/168 | 0/0/0 | 0 |
| 3 | GD | 5 | 1136/775 | 1184/813 | 1222/778 | 175/187/131 | 0/0/0 | 0 |
| 4 | DK | 3 | 1080/723 | 1093/794 | 1284/815 | 104/184/144 | 0/0/0 | 31 |
| 5 | DK | 2 | 654/335 | 659/330 | 650/331 | 33/46/42 | 0/0/0 | 1153 |
| 6 | DK | 1 | 1052/806 | 1293/687 | 1220/668 | 155/115/140 | 0/0/0 | 216 |
| 7 | GD | 1 | 1085/791 | 1063/846 | 1128/805 | 192/187/166 | 0/0/0 | 0 |
| 8 | GD | 3 | 1121/869 | 1191/798 | 1130/808 | 186/124/183 | 0/0/0 | 0 |
| 9 | DK | 4 | 1042/725 | 1090/777 | 1309/793 | 175/149/95 | 0/0/0 | 56 |
| 10 | GD | 4 | 1118/793 | 989/790 | 1195/817 | 184/223/153 | 0/0/0 | 0 |

Per-node CPU milliseconds, n1/n2/n3:

| Order | Engine | Trial | n1 | n2 | n3 | Sum |
|---:|---|---:|---:|---:|---:|---:|
| 1 | DK | 5 | 226691 | 131867 | 226139 | 584697 |
| 2 | GD | 2 | 8121 | 9110 | 12027 | 29258 |
| 3 | GD | 5 | 10417 | 9634 | 11104 | 31155 |
| 4 | DK | 3 | 128007 | 90217 | 90307 | 308531 |
| 5 | DK | 2 | 534212 | 526851 | 553355 | 1614418 |
| 6 | DK | 1 | 191710 | 257676 | 236848 | 686234 |
| 7 | GD | 1 | 11109 | 11010 | 12744 | 34863 |
| 8 | GD | 3 | 10605 | 10326 | 11467 | 32398 |
| 9 | DK | 4 | 59496 | 35070 | 44951 | 139517 |
| 10 | GD | 4 | 9517 | 9238 | 11887 | 30642 |

Every DK trial used more node CPU than every GD trial on every node. In the DK storm trial (order 5) the three nodes are close together (534212, 526851, 553355). In the milder DK trials the load is uneven across nodes, for example order 1 node 2 at 131867 against nodes 1 and 3 at about 226000.

Proxy, per trial: p95 758.0–759.4 ms, max 767 ms, per-direction maxWait 766.7–767 ms on all six directions. No direction stands out, which is consistent with a symmetric delay.
