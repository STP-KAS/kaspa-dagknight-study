# Closed-lab recipe

Experimental. [Disclaimer](DISCLAIMER.md). Match the commit and the override. Do not add a public peer.

## Binary

- Repository: `kaspanet/rusty-kaspa`
- Branch: `dagknight`
- Commit: `9e266408ab010890f31fb47a17571628010686e4`
- Build: `cargo build --release -p kaspad --locked`
- The transaction generator, when a later run needs it, is the in-tree `rothschild` package from the same commit. It is not a block miner.

## Network

The only network flag is `--devnet`.

Do not pass `--testnet`. Do not pass a mainnet network id. The pinned `kaspad` panics on mainnet.

Stock devnet parameters set `dagknight_activation` to never. Both nodes must load the same [override-dk.json](override-dk.json):

```json
{
  "dagknight_activation": 0
}
```

Flag: `--override-params-file` pointing at that file. In the pinned sources this file is applied for every network except mainnet. The number `0` is the `ForkActivation` value `always()`. A typo in the file makes the process exit. An omitted or null field leaves devnet off. There is no info log that the v2 sink search is on. Before any miner starts, both processes must be up on this file. The check that ordering is DAG Knight is a block whose coloring selected parent differs from its topology selected parent (max blue work). Matching sinks on an uncontested chain are what GHOSTDAG would also do. If the process exits on the override, stop and do not mine.

## Peers

- `--nodnsseed`
- `--disable-upnp`
- This pin sets `require_equals` on the value flags. Write `--listen=<address>`, `--rpclisten=<address>`, `--outpeers=0`, `--maxinpeers=<n>`, `--loglevel=info`, and `--override-params-file=<path>`. A space after those names is rejected and the process exits before it listens.
- Bind `--listen` to this host's private LAN address. On this pin an unspecified listen address makes `routable_addresses_from_net_interfaces` record every publicly routable interface address into the local store, and those records use the network's default peer port rather than the port passed to `--listen`. `--nodnsseed` and `--disable-upnp` do not stop that scan.
- The listener does not pass `--connect`. It sets `--outpeers=0` and a small `--maxinpeers` equal to the number of explicit peers.
- Also set the two wRPC listen flags to loopback, so the process does not keep the devnet default sockets on a wider interface.
- The joining node passes `--connect` to the listener only. It does not pass `--addpeer` to anyone else, and it does not use DNS seeders.
- Loopback RPC. The listen address is on the private LAN only.
- Allow the built binary through the host firewall on the Private profile only.
- A peerless node stays in IBD. The pinned `kaspad` then rejects RPC block submits with "node is not synced". The testing switch that allows those submits is `--enable-unsynced-mining`. Run 1 needed it. Do not set it on a public network.

Both machines use this commit and this override file. A second machine should build from the commit above. It should not follow a later branch tip unless this file is updated to that tip.

## What a later run compares

Header blue work is the topology (free GHOSTDAG) total. Header blue score is the fixed-width count along the DAG Knight selected parent. Both use the same `ghostdag_k`. Do not treat blue work, or a tip ordered by that work, as the DAG Knight decision.

Agreement between the two nodes means the same sink and the same selected parent. Virtual parent tails are shuffled, so the full parent vector is not the check.

On a split, record each side's topology blue work and which selected parent won. A stored rank outside `{0, 1, 2, 4, 8, …}` is the integer search in `RankSearcher`, not the dyadic bands in `protocol.md`. The extra comparison width is that rank plus one.

The 30 Sep weak-conflict cut is not in this pin. A full packet does not end Diamond search. The shortcuts that are in `run_anchor_search` are the single-parent return and the score cutoff.

## What this recipe does not include

No public peer, no DNS seeder, no mainnet, and no join of a public test network. Address, key, and transaction material stay off this repository. Ports and host addresses stay off this repository; the two machines already have the private pairing from the lab note.

## Parameter note, not yet run

The pinned devnet block-rate table is the 10-per-second table (`target_time_per_block` 100 ms, `ghostdag_k` 124, max parents 16). Finality depth and pruning depth in that table are the long 10-per-second constants. A pruning or IBD observation needs a fresh datadir and a shared shorter-depth override, logged as its own parameter set. A higher block rate is only in scope for a `Bps` value the crate already defines. This paragraph is a reading of the sources. No process has been timed.
