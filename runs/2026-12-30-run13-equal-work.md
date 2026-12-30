# Run 13, topology blue score of the eight differing parents

Experimental. [Disclaimer](../DISCLAIMER.md).

Same databases as run 11. No new blocks. One host, three processes. Not a rate. Read at 2026-12-31 00:03:56 +01:00. The probe looks up each selected parent in the topology store. Blue work is the three little-endian limbs at bytes 8 through 32 of that record. No high-limb line was printed, so the upper two limbs are 0 and the work equals the first limb. No hashes are in this page.

All three processes: 668 level-0 rows, 8 selected-parent differences, 0 missing parents, 0 rows where the coloring parent's topology work is lower, 0 where it is higher, 8 where the two parents have equal topology work.

| Rows | Coloring blue-set | Coloring red-set | Topology blue-set | Topology red-set | Topology blue score of both parents | Topology blue work of both parents |
| --- | --- | --- | --- | --- | --- | --- |
| 4 | 5 | 225 | 4 | 188 | 346 | 172074796 |
| 3 | 6 | 0 | 6 | 0 | 350 | 174064100 |
| 1 | 4 | 0 | 3 | 1 | 356 | 177048056 |

4 + 3 + 1 = 8. The two selected parents are different blocks. On every one of these 8 rows they carry the same topology blue score and the same topology blue work.

## Reading

This read does not show the coloring store choosing a lower-work parent. It shows eight stored disagreements between parents that the topology store scores as equal. A separate host's run 07 page reports a stored parent with a lower blue score than another direct parent. This page is not that measurement.

Highest observed under this setup: 8 equal-work selected-parent differences, in the three groups above.
