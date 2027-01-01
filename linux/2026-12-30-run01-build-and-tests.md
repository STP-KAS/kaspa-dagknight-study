> **[Exploratory — superseded, see Study status](../README.md#study-status-1-jan-2027)**

# Linux Run 01 — Release Build, Reference Suite & Rust Consensus Tests

> Experimental. [Disclaimer](../DISCLAIMER.md). Evidence A unless noted otherwise.

## Environment & Pins
- **Host:** Linux x86_64, 8 vCPU, 15 GB RAM; disk headroom `121 GB` free on `/` and `47 GB` free on `/workspace` (well above the 15 GB Rule 13 floor).
- **Toolchain:** `rustc 1.100.1`, `cargo 1.100.1`.
- **Spec pin:** `kaspanet/dk-applied` `2e53dd7df721ffc436ff29a03ce7f09a54504d45`.
- **Rust pin:** `kaspanet/rusty-kaspa` branch `dagknight` `9e266408ab010890f31fb47a17571628010686e4`.

## Release Build (22:20:39 – 22:27:00 CET)
- Command: `cargo build --release -j 6 --bin kaspad --bin rothschild --bin simpa`
- Exit code: `0`
- Wall time: `6m 21s`
- Artifacts: `kaspad` (`40 MB`, `kaspad 2.0.1`), `rothschild` (`8.6 MB`), `simpa` (`17 MB`).

## Test Suites (Evidence A)

| Suite | Command | Passed | Failed | Ignored | Duration | Notes |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `dk-applied/code` Python reference | `python3 -m unittest discover -v` | 52 | 0 | 0 | `8.845 s` | Anticone bitsets, concentration, reachability, versioned UMC segment tree |
| `kaspa-consensus` DK unit tests | `cargo test --release -p kaspa-consensus --lib dagknight` | 89 | 0 | 0 | `54.57 s` | Diamond coloring, reroute, tiebreak, UMC cascade, segment tree, rank search |
| `kaspa-consensus` full lib | `cargo test --release -p kaspa-consensus --lib` | 163 | 0 | 1 | `54.39 s` | Full consensus library suite |
| `kaspa-consensus-core` | `cargo test --release -p kaspa-consensus-core` | 58 + 7 | 0 | 1 | `0.00 s` | Includes `OverrideParams` serde strictness tests |
| `dagknight_test` integration | `cargo test --release -p kaspa-testing-integration dagknight_test` | 1 | 0 | 0 | `0.00 s` | **Empty stub** (`consensus_integration_tests.rs:344-346`: `// TODO[DK]`) |