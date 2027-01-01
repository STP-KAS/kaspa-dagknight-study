# Run 29b delay decision (2027-01-01, 11:40 Brussels)

> Experimental. [Disclaimer](../DISCLAIMER.md). Decision point recorded in Amendment 19 (`55614e8`). Run 29b is not started.

**Decision: Run 29b stays at 1000 ms per link on the symmetric 3-cycle.**

Why:

- Run 29b is the diagnostic timing run (Amendment 11). Its job is to attribute the extra DK node time to exclusive components. That needs a delay where the symmetric DK cascade is present in every trial.
- At symmetric 1000 ms, Run 75 DK reached onset in 5/5 trials, had route-full rejects in 5/5, and stormed in 4/5. Run 75c GD at the same delay had onset 0/5 and route-full 0/5.
- At symmetric 667 ms, Run 76 DK had route-full rejects in 5/5, but onset in only 3/5 and a storm in only 1/5. Four of the five DK trials were mild (route-full 31–216, CPU ms/block 20.63–104.31), and one trial carried most of the cascade (1153 route-full, CPU ms/block 601.29). With 3 DK trials, as Amendment 11 plans, a 667 ms Run 29b could easily contain no storm and little cascade to attribute.
- 667 ms remains the matched comparison to the star's mean pairwise delay, and Run 76 already answers that comparison on the uninstrumented build. It is a reasonable follow-up timing target after 1000 ms, not a replacement for it.

Scope: desk4 private devnet, symmetric 3-cycle. This decision does not change Amendment 11's instrument or decision rules. Amendment 11's design line says desk4, 500 ms; that line was written for the earlier star harness. Running Run 29b at symmetric 1000 ms is the delay choice recorded at 09:46 Brussels and kept here, and it should be written into the Run 29b launch record before the run starts.

## Follow-up (2027-01-01, 12:07 Brussels)

MC-18 [Amendment 21](../audits/mc-18-stage11-preregistration.md) records this decision in the pre-registration and supersedes Amendment 11's "desk4, 500 ms" design line. Run 29b runs at 1000 ms per link on the symmetric 3-cycle.
