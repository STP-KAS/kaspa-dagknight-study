# MC-18 — Stage 11 pre-registered plan (2026-12-31, before any Stage 11 data)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab private devnet on desk and Mini, `rusty-kaspa@9e266408`. Not mainnet, not public TN14. Nothing posted upstream. Written before any Stage 11 trial was run.

## Why

Stage 10 on the 8-core Linux host showed that moving the three miners off the node cores at 500 ms reduced DK tip storms from 5 of 5 pinned trials to 1 of 5 split trials, supporting H1 at the boundary. Each Linux node still had only two cores, and all three nodes shared one host. Stage 11 tests two follow-up questions on desk and Mini: whether giving each node 4 dedicated logical CPUs on faster cores eliminates DK storms at 500 ms, and whether storms still occur when the mesh spans two physically separate hosts over the LAN.

## Definitions (reused from Stage 9 and Stage 10, unchanged)

- **Storm:** average tips over the 300 s active window above 10. Average tips is the mean, over 2 s samples, of the mean tip count across the three nodes.
- **Laggy:** average block-count lag above 100. Block-count lag is the spread between the highest and lowest node block count at a sample, averaged over the window.
- No new threshold will be introduced to decide a hypothesis. Any additional descriptive measure will be labelled descriptive.

## Hosts and concurrent load

- **Desk:** 16-core / 24-thread CPU (8 performance cores / 16 threads, logical CPUs 0–15; 8 efficiency cores / 8 threads, logical CPUs 16–23), 32 GB RAM. Public TN14 node and 8-thread miner run concurrently with full-CPU affinity and are not touched. Two earlier idle private devnet nodes remain untouched. Because the public miner is not pinned away, CPU affinity collision between Stage 11 processes and the public miner is possible and will be recorded.
- **Mini:** 6-core / 12-thread CPU, 12 GB RAM (~1.5 GB free RAM at start). Public TN14 node and 4-thread miner, plus one idle private devnet node, remain untouched. Stage 11 nodes on Mini use `--ram-scale=0.25 --rocksdb-cache-size=64` to stay within RAM and pagefile limits.
- **Delay injection:** Windows has no `netem`. Stage 11 ports the Linux userspace bidirectional FIFO delaying TCP proxy (`delay_proxy_v2.mjs`, `±15%` jitter) to Node.js on desk and records measured `p50`, `p95`, and `max` delivery delay on every trial.
- **Safety:** fresh Stage 11 disk guards run on desk (20 GB floor) and Mini (18 GB floor) through 23:30 Brussels, stopping only Stage 11 private processes if triggered.

## Hypotheses and decision rules

### H4 — Desk 4-logical-CPU-per-node core-count test at 500 ms

- **Claim:** giving each of the 3 nodes 4 dedicated logical CPUs on desk performance cores (double Linux's 2 cores per node in Stage 10 split) eliminates DK tip storms at 500 ms.
- **Layout:** 3 private nodes on desk pinned to logical CPUs 0–3, 4–7, and 8–11; three 1-thread miners and the delay proxy pinned to CPUs 12–15; efficiency cores 16–23 left free of Stage 11 load.
- **Test:** 5 trials DK and 5 trials GD at 500 ms one-way delay (`±15%` jitter), 300 s active window each.
- **Supports H4:** DK storms in 0 of 5 trials at 500 ms (with GD 0 of 5).
- **Refutes H4 (consistent with delay-driven storms even with 4 logical CPUs per node):** DK storms in 2 or more of 5 trials at 500 ms.
- **Inconclusive:** DK storms in 1 of 5 trials (matching the Linux Stage 10 split boundary).
- **Confound rule fixed in advance:** if median desk DK block rate is below 80% of the Linux Stage 10 split DK median (5.00 blocks/s, so below 4.00 blocks/s), the comparison is reported as confounded by block rate, whatever the storm count.

### H5 — Two-host physical-CPU separation check (desk + Mini over LAN)

- **Claim:** placing one node and its miner on a physically separate host over the private LAN eliminates DK tip storms at 500 ms.
- **Layout:** 3-node mesh with 2 private nodes on desk (pinned to CPUs 0–3 and 4–7; their two 1-thread miners and the delay proxy on CPUs 12–15) and 1 private node on Mini (pinned to CPUs 0–3; its 1-thread miner on CPUs 4–5), all inter-node P2P links routed through the desk delay proxy at 500 ms (`±15%` jitter).
- **Test:** at least 3 trials DK and 3 trials GD at 500 ms (target 5 per engine if time allows), 300 s active window each.
- **Supports H5:** DK storms in 0 of N trials (N >= 3).
- **Refutes H5 (storms persist across physically separate CPUs):** DK storms in 1 or more of N trials (N >= 3).
- **Confound rule fixed in advance:** if median DK block rate is below 4.00 blocks/s, report as confounded by block rate.

### Optional extensions (if time and resources allow before 22:35 Brussels)

- Desk 300 ms arm (5 DK + 5 GD) or desk 6-logical-CPU-per-node arm at 500 ms (nodes on CPUs 0–5, 6–11, 12–17; miners and proxy on 18–23), or two-host 300 ms arm. Treated as descriptive unless at least 3 trials per engine complete.

## Order

1. Start Stage 11 disk guards on desk and Mini.
2. Port and verify the userspace delay proxy on desk.
3. Run H4: desk 4-logical-CPU-per-node test at 500 ms (5 DK + 5 GD).
4. Run H5: two-host desk + Mini LAN test at 500 ms (at least 3 DK + 3 GD).
5. Run optional arm if time allows; stop all Stage 11 private processes by 22:35 Brussels.
