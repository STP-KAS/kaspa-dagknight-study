# MC-17 — Stage 10 pre-registered plan (2026-12-31, before any Stage 10 data)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed-lab devnet on the Linux host, `rusty-kaspa@9e266408`. Not mainnet, not public TN14. Written before any Stage 10 trial was run.

## Why

Stage 9 left three open questions: whether the pinned DK tip storms at 500 ms come from the delay or from the two-core cap per node plus its miner; whether an unpinned control at 300 and 500 ms changes the picture; and what precedes a storm. The Stage 9 self-challenge also noted that the "laggy" threshold was chosen after seeing the data. This plan fixes the definitions and decision rules before new data.

## Definitions (reused from Stage 9, unchanged)

- **Storm:** average tips over the 300 s active window above 10. Average tips is the mean, over 2 s samples, of the mean tip count across the three nodes.
- **Laggy:** average block-count lag above 100. Block-count lag is the spread between the highest and lowest node block count at a sample, averaged over the window.
- No new threshold will be introduced to decide a hypothesis. Any additional descriptive measure will be labelled descriptive.

## Host

- Linux host, `nproc` = 8. Stage 9 pinned layout: node i and its miner on cores 2i and 2i+1 (0-1, 2-3, 4-5), proxy on core 6.
- Stage 10 **split** layout: node 1 on cores 0-1, node 2 on 2-3, node 3 on 4-5, with no miner on those cores. The three 1-thread miners and the proxy share cores 6-7. This gives each node two cores of its own instead of two cores shared with a miner that uses about one core. Four cores per node is not possible for three nodes on 8 cores.

## Hypotheses and decision rules

### H1 — core cap

- **Claim:** the DK tip storms at 500 ms in Stage 9 (5 of 5 pinned DK trials) were caused by each node sharing two cores with its miner.
- **Test:** split layout at 500 ms, 5 trials DK and 5 trials GD.
- **Supports H1:** DK storms in 0 or 1 of 5 split trials.
- **Refutes H1 (consistent with delay):** DK storms in 4 or 5 of 5 split trials.
- **Inconclusive:** DK storms in 2 or 3 of 5 split trials.
- **Caveat fixed in advance:** the split layout puts three miners on two cores, so the block rate may fall. If the median DK block rate in the split arm is below 80% of the Stage 9 pinned DK median at 500 ms (3.62 blocks/s, so below 2.90), the comparison is reported as confounded by block rate, whatever the storm count.

### H2 — unpinned control at higher delay

- **Claim:** shared-core contention increases DK storms or lag at 300 and 500 ms, as it did for lag at 150 ms.
- **Test:** unpinned arm at 500 ms and at 300 ms, DK and GD, target 5 trials per engine and delay, minimum 3.
- **Supports H2 at a delay:** unpinned DK storm count exceeds the Stage 9 pinned DK storm count at that delay (pinned: 2 of 5 at 300 ms, 5 of 5 at 500 ms), or, where storms are already 5 of 5, unpinned DK laggy count exceeds pinned DK laggy count.
- **Refutes H2 at a delay:** unpinned DK storm count is less than or equal to the pinned DK storm count, and unpinned DK laggy count is less than or equal to the pinned DK laggy count.
- At 500 ms pinned DK stormed 5 of 5, so the storm count cannot rise; there the laggy comparison decides.

### H3 — storm precursor

- **Claim:** a storm is preceded by a block-count lag rise, orphan or missing-root events, or an unorphan burst.
- **Test:** time-align the 2 s series and node logs for every storm trial in Stage 9 and Stage 10, and compare with non-storm trials.
- **Supports H3 for a precursor:** the precursor appears before the first sample with a node at 10 or more tips in every storm trial, and is absent, or clearly rarer, in non-storm trials.
- **Refutes H3 for a precursor:** at least one storm trial lacks it, or it appears about as often in non-storm trials.
- This is observational. It does not establish cause.

## Order

1. Split layout at 500 ms, 5 trials per engine.
2. Unpinned control at 500 ms, then 300 ms.
3. Precursor alignment.
4. If time allows, characterize the `invalid merkle root` IBD failures as an observation.
