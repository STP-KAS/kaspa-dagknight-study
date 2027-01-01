# Reading guide

> Experimental. [Disclaimer](DISCLAIMER.md). Closed-lab private devnet and simpa only. Not mainnet, not public TN14. Prepared 1 Jan 2027 for review around Sunday 3 Jan 2027.

Read [SUMMARY.md](SUMMARY.md) after this guide for the longer synthesis. Commits below are in this repository unless noted.

## Stages and runs, in reading order

| Order | Stage / run | What it found | Report commit | Audit commit | Correction notes |
|---:|---|---|---|---|---|
| 1 | Linux Runs 01–19, build, simpa, loopback | Build and unit tests passed. simpa DK slows sharply at high delay. Loopback DK and GD match within noise. | see [SUMMARY.md](SUMMARY.md) | [linux-crossaudit.md](audits/linux-crossaudit.md) | — |
| 2 | Linux Runs 20 and 22, live latency | Run 20's single-trial 18.2x at 150 ms was not stable. Run 22 ratio of medians at 150 ms was 3.88x. | `9eac555` (Run 22) | [linux-crossaudit.md](audits/linux-crossaudit.md) | — |
| 3 | Stage 9, Linux Run 24 | With dedicated cores, DK tip storms still occurred: 2 of 5 at 300 ms and 5 of 5 at 500 ms. | `c86037e` | [grok-bot-cross-audit-stage9-10.md](audits/grok-bot-cross-audit-stage9-10.md) | Star-topology note and 09:55 follow-up |
| 4 | Stage 10, Linux Run 25 | Split layout at 500 ms: DK storms 1 of 5. H2 refuted at 500 ms. BadMerkleRoot observed, cause not established. | `b6849bd` | [grok-bot-cross-audit-stage9-10.md](audits/grok-bot-cross-audit-stage9-10.md) | Star-topology note and 09:55 follow-up |
| 5 | Stage 11, Run 27, desk4 500 ms | DK storms 7 of 10, GD 0 of 10. H4 refuted. | `354000c` | [grok-bot-cross-audit-h6-run27.md](audits/grok-bot-cross-audit-h6-run27.md) | Star-topology note and 09:55 follow-up |
| 6 | Stage 11, Run 27b, desk4 300 ms | DK storms 0 of 10, GD 0 of 10. | `51f9ac5` | — | Star-topology note and 09:55 follow-up |
| 7 | Stage 11, Run 30 and 400 ms bracket | Interleaved DK: storms 2 of 5 at 500 ms, 0 of 5 at 300 ms. 400 ms bracket: 0 of 4 storms. | `56b22d7`, `f45b7b2` | — | Star-topology note and 09:55 follow-up |
| 8 | Stage 11, Run 71, two-host 500 ms | DK storms 2 of 10, GD 0 of 10. Did not confirm the desk4 storm rate across hosts. | `1d39440` | — | Star-topology note and 09:55 follow-up |
| 9 | Stage 11, Run 29, instrumented timing | DK storms 2 of 3, GD 0 of 3. Timers overlapped, so H6 stayed fits, not established. | `421ab32` | — | Star-topology note and 09:55 follow-up |
| 10 | Stage 11, Run 73, confirmatory 500 vs 300 ms | All four primary endpoints higher at 500 ms, Holm p = 4.33e-5. Onset 10/10 vs 0/10. | `bc59c1e` | [grok-bot-cross-audit-run73.md](audits/grok-bot-cross-audit-run73.md) | Star-topology note and 09:55 follow-up |
| 11 | Root cause, `--connect` star | `--connect` sets `inbound_limit = 0`, so the earlier 3-node harness was a 2-hop star. | `53057ba` | [grok-bot-cross-audit-run74.md](audits/grok-bot-cross-audit-run74.md) | — |
| 12 | Run 74a, symmetric GD 500 ms | Symmetric harness passed the three Amendment 15 checks. | `2f75146` | [grok-bot-cross-audit-run74.md](audits/grok-bot-cross-audit-run74.md) | Trial 3 table corrected to the CSV in `9352695` |
| 13 | Run 74b, symmetric DK 500 vs 300 ms | Amendment 9 rule not met. Among the four primary endpoints, only CPU ms/block differed. No storms, but lag and settle time were higher at 500 ms. | `bcb7ba2` | [grok-bot-cross-audit-run74.md](audits/grok-bot-cross-audit-run74.md) | 09:55 follow-up |
| 14 | Run 75, symmetric DK 1000 ms | Onset 5/5, route-full 5/5, storms 4/5, converged 0/5. A hub is not necessary for backlog at 1000 ms. | `4ea85ae` | [grok-bot-cross-audit-run75.md](audits/grok-bot-cross-audit-run75.md) | 09:55 follow-up |
| 15 | Run 75c, symmetric GD 1000 ms | GD onset 0/5, route-full 0/5, max tips 4. DK vs GD differs on route-full, CPU ms/block and max tips (Holm 0.0317), not on found-minus-realized BPS. GD still lagged and did not converge. | `d1b4cd7` | not yet audited | — |

## Star-topology correction

The earlier 3-node harness started nodes 2 and 3 with `--connect`, which sets `inbound_limit = 0`. The nodes formed a star centered on node 1, and the node 2 to node 3 pair had an effective delay of about twice the link delay. The earlier backlog and storm results were obtained on that star. Run 74b did not reproduce the 500 ms backlog on the symmetric 3-cycle. Run 75 shows backlog also occurs symmetrically at 1000 ms per link. Run 75 does not separate hub from delay at 500 ms. See [stage11/asymmetric-star-root-cause.md](stage11/asymmetric-star-root-cause.md) and the dated follow-up corrections of 1 Jan 2027, 09:55 Brussels.

## Open questions

- **Run 76, symmetric 667 ms:** pre-registered in Amendment 19 (`55614e8`) to match the 500 ms star's mean pairwise delay. Not yet run.
- **GD 1000 ms control:** Run 75c (`d1b4cd7`) is committed and not yet independently audited.
- **h2 handshake:** inbound `h2 protocol error: error reading a body from connection` during setup remains an open harness issue (Amendment 17).
- **BadMerkleRoot:** observed in Stage 10 and later unpinned or delayed trials. Cause not established. Not a vulnerability claim.
- **Run 29b and Run 72:** not yet run. Run 29b delay is a decision point after Run 76.
