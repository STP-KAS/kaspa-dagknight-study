# Applied DAG Knight study

> Experimental. [Disclaimer](DISCLAIMER.md). Closed-lab reading of a development branch. Not a network launch and not a wallet.

## What

A sourced pin of [kaspanet/dk-applied](https://github.com/kaspanet/dk-applied) and the [rusty-kaspa `dagknight` branch](https://github.com/kaspanet/rusty-kaspa/tree/dagknight), plus the logs of a private lab. Run counts live in [runs/](runs/README.md).

## Why

On 30 Dec 2026 at 21:02:24 UTC, Michael Sutton published the applied specification and linked the Rust branch that was written toward a test network that is not public. He names the delta from the 2022 paper: Diamond coloring, rerouting, an incremental UMC algorithm, a weak-conflict shortcut, a pruning design, and integration with rewards and difficulty adjustment.

- Post: <https://x.com/michaelsuttonil/status/2138380205916103077>
- Reply with both repositories: <https://x.com/michaelsuttonil/status/2138380208923378005>
- Paper: <https://eprint.iacr.org/2022/1494>
- Spec README: the repository is intended to become the reference specification for DAG Knight in Kaspa.

## How

1. Pin both commits in the table below. The spec commit is newer than the branch tip.
2. Build `kaspad` in release from the Rust pin, with `--locked`.
3. Run only `--devnet`. Stock devnet parameters leave the feature off. Both nodes share [override-dk.json](override-dk.json). In the pinned sources, `ForkActivation` stores a `u64`, and `0` is the value `always()` uses, meaning active at every DAA score. That sentence is a reading of `params.rs`. It is not a line from a running process.
4. DNS seeding off. No public peer list. The listener does not pass `--connect` (that flag clears the inbound allowance). The other node passes `--connect` to the listener only.
5. A process that exits on the override is not mined. A process that stays up has parsed the file. That is not the ordering check. The check is a block whose coloring selected parent differs from its topology selected parent. Run 1 mined a linear chain and recorded that the check was not met.
6. Later run logs go in `runs/`, with the timestamp to the second, the parameter file, and the raw counts. A count is reported only after the run, and only for that setup.

The branch panics if started with a mainnet network id (`Experimental. Don't run on mainnet`). This study does not start mainnet.

## Pins

| Source | Commit | Commit time (UTC) | Subject |
| --- | --- | --- | --- |
| `kaspanet/dk-applied` `master` | `2e53dd7df721ffc436ff29a03ce7f09a54504d45` | 2026-12-30 20:13:43 | `initial publication` (only commit) |
| `kaspanet/rusty-kaspa` branch `dagknight` | `9e266408ab010890f31fb47a17571628010686e4` | 2026-12-30 01:38:17 | `DAGKnight reroute logic (#1200)` |

`master...dagknight` at that tip: 134 commits ahead, 25 behind, 90 files, status diverged. Local shallow clones of those two SHAs are what the desk read.

## Status at this commit

An independent pass of the source reading is folded into [CROSS-AUDIT.md](CROSS-AUDIT.md). One draft claim failed and is corrected there: a full packet does not stop Diamond search in this pin. The closed-lab recipe is [NODE-RECIPE.md](NODE-RECIPE.md). [Run 1](runs/2026-12-30-run1-linear.md) is one node, one CPU thread, no peer, 129 accepted coinbase blocks, every processed window at 1.00 parents. [Run 2](runs/2026-12-30-run2-partition.md) is one host and two processes: sides of 49 and 66, then one merge block with mergeset size 50. [Run 3](runs/2026-12-30-run3-weave.md) mined on both processes while they were peered: 159 blocks processed by each, three mergeset-size-2 blocks. [Run 4](runs/2026-12-30-run4-reds.md) split the same host into sides of 215 and 144, then a merge mine of 35: three blocks stored a red-set of length 144. [Run 5](runs/2026-12-30-run5-skew.md) kept the peer up and mined with one thread against four: 1,364 blocks processed by each process, 34 new mergeset-size-2 blocks. [Run 6](runs/2026-12-30-run6-tx.md) had each key spend only its own outputs: 247 blocks processed by each process, 394 transactions in those blocks. [Run 7](runs/2026-12-30-run7-debug.md) restarted the joiner at debug: 584 `dagknight` calls and 24 tie-breaks during a 146-block mine, and the stored selected parents still matched. [Run 8](runs/2026-12-30-run8-ibd.md) downloaded that chain into an empty datadir: 1.696 seconds from the IBD-started line to the IBD-completed line, and the fresh store matched on all 2,579 rows. None of the eight runs shows a coloring selected parent different from the topology selected parent.
