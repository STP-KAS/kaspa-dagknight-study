# A 90 s settle is too short at symmetric 1000 ms under our harness

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01)
Scope: this finding concerns our harness settle window at symmetric 1000 ms on the desk. It is not a finding about Kaspa, GHOSTDAG or DAG Knight.

## Finding

At symmetric 1000 ms, the 90 s settle window used by our harness is shorter than the time the nodes need to agree after mining stops. In Runs 75, 75c and A26, 0 of 20 trials (5 + 5 + 10) were recorded as converged within 90 s. In the A27 long-settle check, with a 600 s window, GD agreed in 3/3 trials between 255 s and 295 s. A 90 s window would have missed every agreement in that check.

The agreement rule itself required equal sinks and equal block counts, held for 5 s, and the block count is a DAA-score estimate. See [the block and header count finding](2027-01-01-blockcount-is-daa-estimate.md).

## Evidence

- `runs/2027-01-01-run75-stage11-sym-1000ms.csv`: 5/5 `converged = false`.
- `runs/2027-01-01-run75c-stage11-sym-gd-1000ms.csv`: 5/5 `converged = false`.
- `desk/2027-01-01-a26-sym-1000.csv`: 10/10 `converged = false`.
- A26 diagnostic (634d02a): in all 5 GD trials, late blocks were still arriving from the delay proxy at the end of the 90 s settle window (390.0-390.7 s), with median found-to-delivery delays of 136-178 s.
- A27 long-settle (ccdfe55, `desk/2027-01-01-a27-long-settle.md`): GD agreed at 295.3 s, 254.6 s and 282.0 s. DK agreed in 1/3 at 129 s; DK t2 and DK t3 were censored at 600 s with equal sinks but unequal block counts. All 3 DK trials reached equal sinks, at 72.3 s, 129.1 s and 314.2 s.
- Harness rule: `desk/harness/run75_marker_a27.sanitized.mjs` sets `converged = true` only when sinks are equal and block counts are equal, held for the hold time (lines 398-402).

## Effect on earlier verdicts

- The 0/20 convergence at 90 s in Runs 75, 75c and A26 is a harness-window result, not evidence of protocol divergence.
- The recorded DK censoring in the long-settle check depends on the block-count equality part of the rule.
- Supports the longer settle window (at least 600 s at 1000 ms) in Amendments 27 and 28.

## Still open

Whether the two censored DK settles reflected real differences in virtual state. Amendment 28 records virtual parents from the next run, and agreement should be defined as equal sink plus equal virtual parent set.

## Sources

- A26: 4744d1a; A26 diagnostic: 634d02a
- A27 long-settle check: ccdfe55
- TN10 ops2 cross-audit of A27: 133b004
- TN10 ops2 historical sweep: a02cc0b (`audits/ops2-historical-findings-sweep-2027-01-01.md`, C07)
- TN10 ops check of the sweep (2027-01-01): agreed with this scope
