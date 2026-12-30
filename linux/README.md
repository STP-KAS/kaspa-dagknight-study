# Linux Independent Lab Logs (Grok Bot Box)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed loopback tests and in-tree simulations on Linux (8 vCPU, 15 GB RAM). No public peers, no DNS seeders, no mainnet.

| Run | Date / Time (CET) | Scope | Key Evidence A Result | Log |
| --- | --- | --- | --- | --- |
| **Linux Run 01** | 2026-12-30 22:20–22:35 | Release build + Python reference + Rust unit & integration tests | `dk-applied/code` 52/52 pass (`8.845 s`); `kaspa-consensus --lib dagknight` 89/89 pass (`54.57 s`); `dagknight_test` is an empty stub | [2026-12-30-run01-build-and-tests.md](2026-12-30-run01-build-and-tests.md) |
| **Linux Run 02** | 2026-12-30 22:36–23:10 | Closed 3-node loopback `--devnet` + `override-dk.json`: baseline sync, 3:1 partition-heal, fresh IBD, `SIGKILL` recovery, live DK-vs-GD divergence | 430-blk IBD `16.274 s`; `SIGKILL` recovery `6.081 s`; live DK tiebreak at `m = 42` selected lower-`blueWork` tip (`blueScore 62` vs `72`) | [2026-12-30-run02-loopback-devnet.md](2026-12-30-run02-loopback-devnet.md) |
| **Linux Run 03** | 2026-12-30 23:11–23:26 | Criterion `dagknight_benches` (`k = 4..36`) + `simpa` 10-BPS latency cliff sweep (`D = 0.2..2.0 s`) + `simpa --test-pruning` (1 BPS vs 10 BPS) | `k = 4 -> 36`: `15.81 ms -> ~125.2 s`; `simpa` 10 BPS: `1,733 b/s` (`0.2 s`) -> `22.9 b/s` (`0.8 s`) -> `< 1.5 b/s` (`2.0 s`); 1-BPS pruning pass, 10-BPS panic | [2026-12-30-run03-simpa-and-benches.md](2026-12-30-run03-simpa-and-benches.md) |