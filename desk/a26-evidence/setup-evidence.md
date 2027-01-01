# Amendment 26 setup evidence

> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Sanitized per Standing Rule 15. Read from the desk files on 1 January 2027, evening (Brussels, UTC+1). No trial was run.

## Binary and harness SHA-256

These are file hashes, not transaction ids.

| File | SHA-256 | Last write (Brussels) |
|---|---|---|
| desk kaspad release binary | `4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05` | 30 Dec 2026 22:26:05 |
| kaspa-miner binary | `6C999E3158D745F09C1FBBFACBB7D8F299B0C20B1BC73529C7EE92E9D44C05BE` | 1 Oct 2026 18:51:23 |
| symmetric harness before host capture | `41252F065D0C42D9D34B6FEA339FF5ABEEEFC95D77F92DB5CC6AF10E4CBE7ADD` | |
| host-capture harness before the marker and end-topology additions, as recorded in `4ad7fa2` | `7EA8324CA0C46CB8D5678DE20A517865722EB7D019EC0A14426D901D513E26F6` | |
| host-capture harness now on desk, after those additions | `C59C0F8A3B7EFB956F304837229A312407C6DF7BAD3FE55E93BE550D2E137592` | 1 Jan 2027 17:43:54 |
| host collector | `0ADD77A6B19A5977B421ABB333453E63440E76444875BA1FA70705659688EB5A` | |
| Amendment 26 launcher | `D82F13D6E421894BF26FD08EB49E208F012BC3874B07865D9503A28CA27E7B99` | 1 Jan 2027 17:44:27 |
| DK override file | `925B50B8FCEDCD7622EDD4935D37FC953EA2170DEC15A2C0AD7F6389F150EC5C` | 30 Dec 2026 22:18:48 |
| GD override file | `DC5FCDD9CE8033ED77ADDADBCD4181EF0001855EA1E7143FC5B077F3970366F9` | 31 Dec 2026 18:56:11 |

The harness file time, 17:43:54, is before the first Amendment 26 trial at 17:44:43. The hash above is the file as it stands now. No earlier hash of the extended harness was recorded at launch, so this is the current file, not a hash captured during the run.

Every node log starts with `kaspad v2.0.1-9e26640`.

## Loaded engine configuration

The harness chooses the override file by engine:

- DK: `dagknight_activation` = 0
- GD: `dagknight_activation` = 18446744073709551615

Both override files were last written before 1 January 2027. The node logs do not print the override file or the activation value. The runtime marker is the available check that the engine differed: every DK node logged `Dagknight selected candidate`, and every GD node logged it 0 times. See `log-evidence-counts.csv`.

The launcher set `NODE_LOGLEVEL=info,kaspa_consensus::pipeline::virtual_processor::processor=debug`, `ACTIVE_SEC=300` and `SETTLE_MS=90000`. Every trial row records that log level.

## Affinity

Recorded in every trial, identical in all 10:

- nodes: `0xf`, `0xf0`, `0xf00` (logical processors 0-11)
- miners: `0xf000`, `0xf000`, `0xf000` (logical processors 12-15)
- proxy: `0xf000`
- harness: `0xffffff`

See `per-node-cpu-and-affinity.csv`.

## Per-node CPU

CPU seconds per node are in `per-node-cpu-and-affinity.csv`. DK t3 is uneven across nodes: 206.031, 121.375 and 34.141 s. The other DK stall trials are close across the three nodes.

## Miner transport

The miner logs from all 10 trials are still on desk. They do not name the transport.

The node logs do. In every trial, each of the three nodes logged `GRPC Server starting` once and `GRPC, new incoming connection` once, from loopback. The harness starts each miner against that node's gRPC listener. Port numbers are omitted here under Rule 15.

| Order | Engine | Trial | gRPC server starts, n1/n2/n3 | gRPC incoming connections, n1/n2/n3 |
|---:|---|---:|---|---|
| 1 | GD | 1 | 1/1/1 | 1/1/1 |
| 2 | DK | 1 | 1/1/1 | 1/1/1 |
| 3 | GD | 2 | 1/1/1 | 1/1/1 |
| 4 | DK | 2 | 1/1/1 | 1/1/1 |
| 5 | DK | 3 | 1/1/1 | 1/1/1 |
| 6 | GD | 3 | 1/1/1 | 1/1/1 |
| 7 | GD | 4 | 1/1/1 | 1/1/1 |
| 8 | DK | 4 | 1/1/1 | 1/1/1 |
| 9 | DK | 5 | 1/1/1 | 1/1/1 |
| 10 | GD | 5 | 1/1/1 | 1/1/1 |

## GD debug filter

GD ran with the same targeted debug filter, and its marker count was 0. Every GD node wrote debug lines, and all of those debug lines are virtual-processor lines, including split-point lines. The zero marker count is therefore not a missing debug log.

| Order | Engine | Debug lines n1/n2/n3 | Virtual-processor debug lines n1/n2/n3 | DK marker n1/n2/n3 |
|---:|---|---|---|---|
| 1 | GD | 2674/2808/2771 | 2674/2808/2771 | 0/0/0 |
| 3 | GD | 2706/2765/2785 | 2706/2765/2785 | 0/0/0 |
| 6 | GD | 2816/2679/2712 | 2816/2679/2712 | 0/0/0 |
| 7 | GD | 2707/2703/2709 | 2707/2703/2709 | 0/0/0 |
| 10 | GD | 2765/2793/2648 | 2765/2793/2648 | 0/0/0 |

## Not recorded

- Per-logical-processor CPU.
- Per-node sink and block count during and at the end of settle.
