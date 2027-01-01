# DAG Knight uses more CPU than GHOSTDAG on the desk

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01)
Scope: this finding concerns the consensus engine as run on the bare-metal desk PC, in 3-node private devnet symmetric 3-cycle runs with `rusty-kaspa@9e266408`. It does not cover Linux runs, which are exploratory, superseded. Ratios below are tied to one metric and one run, and must not be compared across delays.

## Finding

On the desk, DAG Knight (DK) used more node CPU than GHOSTDAG (GD) in every symmetric desk run checked, at 300, 500, 667 and 1000 ms. The result is independent of the `blockCount` DAA estimate at every one of these delays: absolute CPU at 300-500 ms and 1000 ms, and summed per-node CPU over a fixed active window at 667 ms.

## Evidence

All values are medians, DK vs GD.

**1000 ms, A26 (interleaved, n = 5 vs 5, 4744d1a), independent of the estimate:**
- Absolute CPU (`cpu_s_per_wall_s`): 1.359 vs 0.0284, about 48x, exact MW p = 0.00794.
- CPU per found block, from miner-logged found blocks (Grok Bot cross-audit aba1b56): DK 9.37, 51.27, 180.48, 196.43 and 223.62 ms; GD 3.41-3.60 ms. Complete separation, p = 0.00794. Medians 180.5 vs 3.5 ms.
- Public TN14 miner load was not differential: `tn14_miner_cpu_s` DK 2395.83 s vs GD 2396.61 s, p = 0.103 (under 0.04% difference).

**667 ms, Run 76 (interleaved, n = 5 vs 5), estimate-independent (upgraded 2027-01-01, agreed by TN10 ops):**
- CPU ms per block (`cpu_ms_per_blk`): 81.24 vs 4.51, about 18x, exact MW p = 0.00794. This metric divides by the `blockCount` estimate.
- The Run 76 CSV has no absolute-CPU column. The Run 76 report gives a descriptive absolute CPU computed as CPU ms per block times realized BPS, which also depends on the estimate.
- Summed per-node CPU (`n1_cpu_ms + n2_cpu_ms + n3_cpu_ms`), which does not use the estimate: DK 584.7 / 308.5 / 1614.4 / 686.2 / 139.5 s, GD 29.3 / 31.2 / 34.9 / 32.4 / 30.6 s; medians 584.7 vs 31.2 s (about 18.8x, this metric and run only). Complete separation (DK min 139.5 > GD max 34.9), two-sided exact p = 0.00794.
- Caveat 1: these are total node CPU seconds over each trial's active window. The window is fixed at trial start to start + 301 s for every trial (`runs/2027-01-01-run76-raw-log-extracts.md`), so the sums are comparable; per wall second the medians are about 1.94 vs 0.104 CPU-s/s.
- Caveat 2: the DK median includes the order-5 trial (DK t2), the only storm trial (1614.4 s). Excluding it, the DK median is 446.6 s and separation is still complete.

**300-500 ms, desk Run 31 (n = 10 vs 10 per engine per arm, 7672dd2):**

| Arm (delay, mining) | Absolute CPU s/wall s DK | GD | CPU ms/block DK | GD |
| --- | --- | --- | --- | --- |
| A (300 ms, real-PoW) | 0.1105 | 0.0835 | 4.43 | 3.46 |
| B (300 ms, skip-PoW) | 0.0750 | 0.0600 | 3.355 | 2.73 |
| C (500 ms, skip-PoW) | 0.1160 | 0.0695 | 5.215 | 3.1 |

Absolute CPU Holm p (m = 3): Arm B 0.00839, Arms C and A 0.00003. CPU ms per block uses the `blockCount` estimate; absolute CPU does not. Arm A is not comparable with Arms B and C (see [the arm-comparability finding](2027-01-01-run31-arm-a-not-comparable-with-b-c.md)). Under the pre-registered 3-of-4 rule, DK and GD were not declared separated in any desk Run 31 arm.

## Effect on earlier verdicts

- The CPU difference holds independently of the `blockCount` estimate at 1000 ms (absolute CPU and CPU per found block) and at 300-500 ms (absolute CPU).
- Only the per-block form computed by the harness depends on the estimate.
- A26 stays "mixed" under its pre-registered rule.

## Still open

- Which internal DK routine dominates the CPU cost. Instrumented Run 29b is needed for that.
- Resolved 2027-01-01: TN10 ops re-derived the Run 76 per-node CPU sums and agreed to use them as the estimate-independent 667 ms measure.

## Sources

- A26: 4744d1a (`desk/2027-01-01-a26-sym-1000.csv`)
- Grok Bot cross-audit of A26: aba1b56 (`audits/grok-bot-cross-audit-a26.md`)
- Run 76: b2c061e and correction 08ae2d6 (`runs/2027-01-01-run76-stage11-sym-667ms.csv`)
- Desk Run 31: 7672dd2 (`desk/run31-desk-replicas.csv`, `desk/run31-desk-replicas.md`)
- TN10 ops2 historical sweep: a02cc0b (`audits/ops2-historical-findings-sweep-2027-01-01.md`, C13)
- TN10 ops check of the sweep (2027-01-01): direction agreed, no single multiplier, scopes per delay as above
