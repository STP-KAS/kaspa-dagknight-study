> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# GD node-1 block-count lag: recheck of the Run 29 finding

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet only.

## Previous statement

The Run 29 note said the GD node-1 resolve_virtual difference (4-6 s on node 1 vs 29-41 s on nodes 2 and 3) was almost entirely in settle, and that nodes 2 and 3 trailed node 1 by 300-500 blocks at the end of the active window. This recheck asks whether that block-count lag exists during the active window, whether it is a proxy-topology effect, and whether uninstrumented runs show it.

## Block-count lag during the active window

Source: harness series.json, sampled about every 2 s. blockCount per node from getBlockDagInfo. Window: samples from 20 s to 300 s.

| Run (uninstrumented unless noted) | Mode, delay | Mean block-count gap node1 - node2 | Mean gap node1 - node3 |
|---|---|---:|---:|
| Run 27, 10 GD trials | GD, 500 ms | 122 to 257 | 130 to 308 |
| Run 27, 10 DK trials | DK, 500 ms | 17 to 214 | -3 to 188 |
| Run 29 (instrumented), 3 GD trials | GD, 500 ms | 116 to 248 | 201 to 285 |
| Run 29 (instrumented), 3 DK trials | DK, 500 ms | 80 to 237 | 32 to 235 |
| Run 30, 5 DK trials | DK, 500 ms | -30 to 211 | 37 to 128 |
| Run 73 so far, 2 DK trials | DK, 500 ms | 130 to 138 | 136 to 203 |
| Run 27b, 10 GD trials | GD, 300 ms | 3 to 8 | 3 to 18 |
| Run 27b, 10 DK trials | DK, 300 ms | 3 to 20 | 3 to 21 |
| Run 30, 5 DK trials | DK, 300 ms | 4 to 13 | 3 to 17 |
| Run 73 so far, 3 DK trials | DK, 300 ms | 3 to 4 | 3 to 4 |
| 400 ms bracket, 4 DK trials | DK, 400 ms | 21 to 142 | 15 to 55 |

Time course, uninstrumented Run 27 GD 500 ms t1, block counts node1/node2/node3:
- 30 s: 221/190/201
- 60 s: 456/397/429
- 150 s: 1185/1007/1077
- 300 s: 2434/2086/2103

Per 30 s increments on nodes 2 and 3 are consistently a little smaller than on node 1 (for example 207 and 228 vs 235; 189 and 185 vs 252), so the gap grows through the active window rather than staying a fixed offset.

Run 27b GD 300 ms t2 stays within a few blocks: 60 s 504/501/504, 300 s 2465/2459/2457.

## Answers

- **Active window:** yes. The lag is present from early in the active window and grows during it. It is not only a settle effect. The earlier statement that the resolve_virtual time difference was concentrated in settle remains true for the timer sums, but the block-count lag itself is an active-window phenomenon.
- **Uninstrumented runs:** yes. Run 27 GD and DK at 500 ms, Run 30 DK at 500 ms and Run 73 DK at 500 ms show the same pattern. It is not caused by the Run 29 instrumentation.
- **Delay dependence:** at 300 ms the gap is about 3-6 blocks, which is the order expected from a few hundred ms of propagation at about 8 blocks/s. At 500 ms the gap is tens to hundreds of blocks and grows. 400 ms is mixed. So the lag is tied to the 500 ms delay setting, not to GD specifically: DK at 500 ms shows it too, although more variably.
- **Topology:** node 1 has outbound peers disabled and accepts nodes 2 and 3 through the delay proxy; node 3 also dials node 2 through the proxy. Every path between node 1 and the other nodes crosses the proxy, so blocks from node 1's miner reach nodes 2 and 3 only after the delay, and blocks from their miners reach node 1 after the delay. A pure propagation delay would give a roughly constant offset of a few blocks, not a growing gap of hundreds. The proxy's recorded delay stayed near the setting (p50 about 515 ms, max about 575 ms in the 500 ms GD trials), so the proxy statistics do not show multi-second queueing.
- **Not established:** why nodes 2 and 3 fall behind progressively at 500 ms. Candidates not yet separated: relay or request scheduling under delayed round trips, orphan handling, or node 1 seeing its own and relayed blocks earlier in a way that blockCount reflects differently. Processed-block totals in the logs are lower on nodes 2 and 3 as well (uninstrumented Run 27 GD t1: 2464 vs 2210 and 2207 over the whole log), so the gap is not only an RPC counting artifact.

## Consequence for the earlier explanation

The resolve_virtual time difference between GD node 1 and nodes 2 and 3 was concentrated after the active window, which fits nodes 2 and 3 processing a backlog during settle. That does not explain the active-window lag. The lag is a separate observation: at 500 ms, nodes 2 and 3 hold fewer blocks than node 1 throughout the trial, in GD and DK, instrumented and uninstrumented. It should be treated as a property of the desk4 500 ms setup until explained.

## Consequence for measurements

- Run 29b timer summaries will be restricted to the active window, using the trial start and active_s from the harness row.
- Comparisons of node CPU or timers between nodes should not assume the three nodes hold the same blocks at 500 ms.
