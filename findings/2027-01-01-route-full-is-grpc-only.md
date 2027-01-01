# Our harness's route-full metric is gRPC-only

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01)
Scope: this finding concerns our harness metric and the RPC transport it reads. It is not a finding about Kaspa consensus, GHOSTDAG or DAG Knight.

## Finding

The "route is full" submit-block reject is produced only by the gRPC server. On gRPC, `SubmitBlock` is registered with `KaspadRoutingPolicy::DropIfFull`, with handlers = `network_bps` and queue = `10.max(network_bps * 2)`, which is 10 handlers and a queue of 20 at 10 BPS (`rpc/grpc/server/src/request_handler/factory.rs:143-151`). The reject reason is rendered as `route is full` (`rpc/core/src/model/message.rs:68`).

wRPC has no equivalent. A search of `rpc/wrpc/` finds no `RouteIsFull`, `route is full` or `DropIfFull`, and `DropIfFull` appears only under `rpc/grpc/server`. A wRPC `submitBlock` therefore cannot return this reject, and the harness counter, which looks for `RouteIsFull` or `route is full` in the response, cannot fire in wRPC runs. A recorded 0 there means "not measured", not "no route-full rejects".

## Evidence

- Source at `rusty-kaspa@9e266408`: `rpc/grpc/server/src/request_handler/factory.rs:143-151`, `rpc/core/src/model/message.rs:68`; 0 matches in `rpc/wrpc/`.
- MC-23 Amendment 3 (977e1f2, `audits/MC-23-run31-symmetric-preregistration.md`) reached the same conclusion from source and labelled Arms B and C `route_full_rejects` as "not measured (wRPC)".
- `desk/run31-desk-replicas.csv`: Arm A (real-PoW `kaspa-miner` over gRPC) is marked `measured (gRPC)`; Arms B and C (Poisson submitter over wRPC) are marked `not measured (wRPC)` on all trials. All recorded values are 0.
- wRPC runs where route-full is not measured: Linux Run 28, and Run 31 Arms B and C on Linux and on the desk.
- Stage 11 Runs 74a-76, A26 and A27 used `kaspa-miner` over gRPC, so route-full was measured there, as a gRPC admission-queue drop rather than a consensus state.

## Effect on earlier verdicts

- A `route_full = 0` in the wRPC runs (Linux Run 28, Run 31 Arms B and C on Linux and desk) is not evidence that no route-full condition occurred, and those runs cannot be compared on route-full.
- Where route-full was measured over gRPC, it measures saturation of the gRPC SubmitBlock admission queue, not a consensus state.
- MC-23 Amendment 3 already replaced route-full in the Arms B and C primary family, and later confirmatory phases demoted it from a primary endpoint in favour of node-state endpoints.

## Still open

Route-full over wRPC has not been measured by any other means. No overload test was run to confirm the source conclusion directly.

## Sources

- TN10 ops2 historical sweep: a02cc0b (`audits/ops2-historical-findings-sweep-2027-01-01.md`, C02)
- MC-23 Amendment 3: 977e1f2
- TN10 ops check of the sweep (2027-01-01): agreed
