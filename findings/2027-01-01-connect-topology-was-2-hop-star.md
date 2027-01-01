# Our harness's --connect topology was a 2-hop star

Status: agreed by TN10 ops and TN10 ops2 (2027-01-01)
Scope: this finding concerns our harness setup (how the three private devnet nodes were peered). It is not a finding about Kaspa, GHOSTDAG or DAG Knight.

## Finding

In the earlier 3-node harness, nodes 2 and 3 were started with `--connect`. In kaspad, a non-empty `--connect` (`connect_peers`) sets both `outbound_target` and `inbound_limit` to 0 (`kaspad/src/daemon.rs:566-568`). Node 2 therefore accepted no inbound connections, and node 3's connection to node 2 could never be established. The intended 3-node triangle became a 2-hop star centred on node 1 (`n2 <-> n1 <-> n3`), so nodes 2 and 3 were two link delays apart and all traffic between them was relayed through node 1.

## Evidence

- Source at `rusty-kaspa@9e266408`: `kaspad/src/daemon.rs:566-568`.
- Root cause and list of touched runs: 53057ba (`stage11/asymmetric-star-root-cause.md`); follow-up wording corrections: 55614e8.
- Run 73 node logs showed node 1 with 2 inbound peers, and nodes 2 and 3 with 0 inbound peers and 1 outbound peer each (node 1).
- The 11 affected runs:
  - Stage 9 and Stage 10: Run 24, Run 25.
  - Stage 11: Run 27 (desk, 500 ms), Run 27b (desk, 300 ms), Run 29 (instrumented timing build, plus its agreement checks), Run 30 (interleaved desk, 300/500 ms), Run 30b (400 ms bracket), Run 71 (two-host desk + Mini, 500 ms), Run 73 (confirmatory desk, 500 vs 300 ms).
  - TN10 ops2 Linux runs: Run 26, Run 28.
- Lag at 500 ms, median `avg_lag`, as recomputed in the sweep:
  - Star, Linux Run 28 (exploratory, superseded): DK 138.0, GD 168.1.
  - Symmetric 3-cycle, desk Run 31 Arm C: DK 11.95, GD 11.70, 0 storms in 20/20 trials.
  - Symmetric 3-cycle, desk Run 74b (DK): 30.25, 0 storms, 0 route-full.
  - The sweep summarises this as the star inflating 500 ms lag by about 5-10x relative to the symmetric 3-cycle. The star figure comes from a Linux run, so this comparison is descriptive only.

## Effect on earlier verdicts

- Results from the 11 runs above are measurements of a 2-hop star, not of a symmetric 1-hop 3-node triangle. Delay-dependent backlog or storm results from them cannot be read as symmetric-topology results.
- All Linux runs, including Runs 26 and 28, are also labelled exploratory, superseded because of the Linux host (see [the Linux host finding](2027-01-01-linux-host-vm-freezes.md)).
- Later runs (Run 74a/74b onward) wire the symmetric 3-cycle with `addPeer` and check the `2/1/1` peer topology before mining.

## Still open

Whether delay or the hub (star) layout is the main contributor to the earlier 500 ms backlog is not fully separated; Run 75 showed that backlog can also occur on the symmetric topology at 1000 ms.

## Sources

- TN10 ops2 historical sweep: a02cc0b (`audits/ops2-historical-findings-sweep-2027-01-01.md`, C03)
- Root cause: 53057ba; follow-up: 55614e8 (`stage11/asymmetric-star-root-cause.md`)
- TN10 ops check of the sweep (2027-01-01): agreed
