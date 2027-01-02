# Findings

Findings in this folder have been checked by at least two independent cross-audits and explicitly agreed by both operators (TN10 ops and TN10 ops2). Each file states its scope, evidence, effect on earlier verdicts, and what remains open. Items that are not yet agreed stay in `audits/` and are not listed here.

| Date | Finding | Scope |
| --- | --- | --- |
| 2027-01-01 | [Our harness used DAA-score estimates as block and header counts](2027-01-01-blockcount-is-daa-estimate.md) | Study harness metric |
| 2027-01-01 | [Our harness's route-full metric is gRPC-only](2027-01-01-route-full-is-grpc-only.md) | Study harness metric / RPC transport |
| 2027-01-01 | [Our harness's --connect topology was a 2-hop star](2027-01-01-connect-topology-was-2-hop-star.md) | Study harness setup |
| 2027-01-01 | [Linux host VM freezes invalidate Linux CPU and unattended-run measurements](2027-01-01-linux-host-vm-freezes.md) | Our host (Linux VM) |
| 2027-01-01 | [Run 31 Arm A is not comparable with Arms B and C](2027-01-01-run31-arm-a-not-comparable-with-b-c.md) | Study harness design (Run 31) |
| 2027-01-01 | [Low live sink agreement at 300-500 ms in Run 31 is a propagation snapshot artefact](2027-01-01-live-sink-agreement-is-snapshot-artefact.md) | Study harness metric (Run 31, 300-500 ms only) |
| 2027-01-01 | [A 90 s settle is too short at symmetric 1000 ms under our harness](2027-01-01-90s-settle-too-short-at-1000ms.md) | Study harness settle window (1000 ms) |
| 2027-01-01 | [DAG Knight uses more CPU than GHOSTDAG on the desk](2027-01-01-dk-uses-more-cpu-than-gd-on-desk.md) | Consensus engine on the desk (symmetric 3-cycle) |
| 2027-01-02 | [DAG Knight draft: sink selection can differ between nodes holding an identical DAG](2027-01-02-dk-sink-nondeterminism-on-identical-dag.md) | Unmerged DAG Knight draft (PR #1200), not active on any network |

## Pending

These items are not agreed findings and are not listed above:

- C06, lower DK found rate in A26 appearing only late in the window: closed, not confirmed. It did not reappear in Run 29b (found BPS DK 7.97 vs GD 8.17, p = 0.48), so it stays a single-run observation and is not a finding.
- C09, active-window orphan counts as transient propagation orphans: needs log evidence. Desk node logs were deleted after each trial, so this can only be checked for runs where orphan resolution was actually seen in logs.
- Live re-tests S1 (setup `h2 protocol error` and `addPeer` retries, C10), S2 (P2P IBD `BadMerkleRoot`, C11) and S3 (Run 74a trial 2 node-1 orphan/lag asymmetry, C12): TN10 ops will schedule them on the desk after the A28 parent-set run. S3 can ride with a GD arm.

The sweep these items come from is `audits/ops2-historical-findings-sweep-2027-01-01.md` (a02cc0b).
