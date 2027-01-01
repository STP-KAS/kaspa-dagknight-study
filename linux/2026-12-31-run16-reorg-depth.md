> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 16 — Two-Node Loopback Partition and Rejoin, by Side Length

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab run on the Linux host against `rusty-kaspa@9e266408`, `--devnet` with `dagknight_activation = 0`. Evidence A. Not mainnet, not TN14.

## What was measured

Two loopback nodes shared a short common base, then the second node was restarted with no peers and both sides mined separately for a fixed wall time. The second node was then restarted and pointed back at the first. Twelve trials, three at each of four mining durations.

An earlier attempt of this sweep is not included. Its stop condition did not stop the miners, so the sides grew well past the intended length. That attempt was stopped and the nodes were cleaned up.

## Results

`side1` and `side2` are block-count increases on each node while they were partitioned. `heal_s` is seconds from restarting the second node until both nodes reported the same block count and the same sink. `orphaned` and `unorphaned` are sums of those log counts on the rejoining node.

| Label | Trial | Base | Side 1 | Side 2 | Heal s | Final blocks | Same sink | Orphaned | Unorphaned | Panics |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- | ---: | ---: | ---: |
| short | 1 | 7 | 1 | 3 | 10.645 | 11 / 11 | yes | 0 | 0 | 0 |
| short | 2 | 2 | 2 | 3 | 10.658 | 7 / 7 | yes | 1 | 0 | 0 |
| short | 3 | 5 | 4 | 2 | 10.660 | 11 / 11 | yes | 3 | 3 | 0 |
| mid | 1 | 4 | 3 | 7 | 10.697 | 14 / 14 | yes | 2 | 2 | 0 |
| mid | 2 | 4 | 8 | 6 | 10.648 | 18 / 18 | yes | 7 | 7 | 0 |
| mid | 3 | 3 | 10 | 10 | 10.660 | 23 / 23 | yes | 9 | 9 | 0 |
| long | 1 | 5 | 20 | 11 | 10.665 | 36 / 36 | yes | 19 | 19 | 0 |
| long | 2 | 5 | 14 | 20 | 10.671 | 39 / 39 | yes | 13 | 13 | 0 |
| long | 3 | 4 | 14 | 13 | 10.644 | 31 / 31 | yes | 13 | 13 | 0 |
| deep | 1 | 2 | 30 | 28 | 10.649 | 60 / 60 | yes | 29 | 29 | 0 |
| deep | 2 | 6 | 20 | 26 | 10.667 | 52 / 52 | yes | 19 | 19 | 0 |
| deep | 3 | 4 | 20 | 30 | 10.644 | 54 / 54 | yes | 19 | 19 | 0 |

## Reading

- All 12 trials ended with equal block counts and the same sink on both nodes. No panic line was counted.
- `heal_s` stayed between 10.644 and 10.697 across side lengths from about 1–4 blocks up to about 28–30 blocks. That narrow band is consistent with node restart and startup dominating the clock. It is **not** a measurement of DAGKnight reorg time, and it does not show that reorg time is independent of depth.
- In 10 of 12 trials the orphaned and unorphaned sums were equal. Short trial 2 logged orphaned 1 and unorphaned 0, while the final counts still matched. Short trial 1 logged neither. This page does not identify which blocks those counters refer to.
- The sides are two-way partitions, not the three-way from-genesis splits used by desk and Mini. These trials do not test the fresh-peer four-row gap from desk Runs 17–27.

## Scope

Loopback only, two nodes, coinbase blocks, this host. The useful result is convergence after rejoin across the side lengths above. Timing needs a method that does not restart the node if reorg latency itself is the question.
