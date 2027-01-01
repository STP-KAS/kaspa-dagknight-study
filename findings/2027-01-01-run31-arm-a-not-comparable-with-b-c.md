# Run 31 Arm A is not comparable with Arms B and C

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01)
Scope: this finding concerns our harness design in Run 31 (Linux and desk). It is not a finding about Kaspa, GHOSTDAG or DAG Knight.

## Finding

Run 31 Arm A used real proof-of-work `kaspa-miner` miners submitting over gRPC. Arms B and C used Poisson skip-PoW submitters over wRPC at a fixed offered rate. The arms differ in block source, submission transport and block rate, so Arm A cannot be compared with Arms B or C on any metric. Engine comparisons are valid only as DK vs GD within an arm.

## Evidence

- Desk Run 31 CSV (`desk/run31-desk-replicas.csv`): Arm A `miner_kind = pow` at 300 ms; Arm B `poisson` at 300 ms; Arm C `poisson` at 500 ms. Linux Run 31 has the same split.
- At the same 300 ms delay on the desk, Arm A used more absolute node CPU than Arm B: DK 0.1105 vs 0.0750 CPU s per wall s (about 47% more), GD 0.0835 vs 0.0600 (about 39% more).
- Arm A route-full is measured over gRPC, while Arms B and C route-full is not measured over wRPC (see [the route-full finding](2027-01-01-route-full-is-grpc-only.md)).
- Already documented in fe80b2c (`linux/run31-symmetric.md`) and 7672dd2 (`desk/run31-desk-replicas.md`): "Engine comparisons are valid only as DK vs GD within an arm."

## Effect on earlier verdicts

- No cross-arm causal comparison is made in the Run 31 reports. Within-arm DK vs GD results are unaffected.
- Arm A and Arms B/C results must not be pooled.

## Still open

Nothing specific to this finding.

## Sources

- Linux Run 31 follow-up: fe80b2c
- Desk Run 31 report: 7672dd2
- TN10 ops2 historical sweep: a02cc0b (`audits/ops2-historical-findings-sweep-2027-01-01.md`, C15)
- TN10 ops check of the sweep (2027-01-01): agreed
