# Run 76 checkpoint — symmetric 667 ms, interleaved DK and GD (incomplete)

> Experimental. [Disclaimer](../DISCLAIMER.md). Pre-registered in Amendment 19 (`55614e8`). Order changed to a seeded interleave in Amendment 20 (`a78556c`) before launch. Info log level. Sanitized per Standing Rule 15.

Checkpoint at 10:54 Brussels, 1 Jan 2027. The batch is still running. This is not a result and the Amendment 19 reading rule is not applied yet.

Order: DK t5, GD t2, GD t5, DK t3, DK t2, DK t1, GD t1, GD t3, DK t4, GD t4. Seed 20270101.

| Order | Engine | Trial | Route-full | CPU ms/block | Found BPS | Realized BPS | Avg tips | Max tips | Storm | Onset s | Avg lag | Converged |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---|
| 1 | DK | 5 | 69 | 81.24 | 8.40 | 7.99 | 7.44 | 79 | false | 173.5 | 230.5 | no |
| 2 | GD | 2 | 0 | 4.14 | 7.89 | 7.83 | 1.89 | 3 | false | none | 87.3 | no |
| 3 | GD | 5 | 0 | 4.51 | 7.95 | 7.67 | 1.85 | 4 | false | none | 87.0 | yes |

All three passed topology with 0 retries. Proxy p95 about 759 ms, consistent with 667 ms ± 15%.

Run 29b delay decision is deferred until Run 76 finishes.
