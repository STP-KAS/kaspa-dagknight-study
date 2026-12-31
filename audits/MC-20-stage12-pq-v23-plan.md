# MC-20 — Stage 12 pre-registration draft: DAG Knight × TN14 post-quantum / rusty-kaspa v2.3 (2026-12-31, before any Stage 12 data)

> **Experimental only. [Disclaimer](../DISCLAIMER.md).** Draft pre-registration for `STP-KAS/kaspa-dagknight-study`. Closed-lab private devnets only. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Written 31 Dec 2026, around 19:30 Brussels (UTC+1), before any Stage 12 trial. Draft: it becomes binding only when it is committed and no Stage 12 data exists yet; later changes are appended as dated amendments.

## 1. Why

stp asked on 31 Dec 2026 (18:57 Brussels) to add the TN14 post-quantum question and the latest rusty-kaspa v2.3 updates to the study exercises. [MC-21](MC-21-study-order.md) places this as Stage 12, after Stage 11, and says MC-20 governs Stage 12 detail.

Stages 9 and 10 found DAG Knight (DK) "tip storms" at 300–500 ms injected delay on a private devnet, which GHOSTDAG (GD) never had, and found that CPU pressure on the node makes them much more likely. TN14 adds post-quantum signature opcodes (SPHINCS+, WOTS+C) whose verification costs far more CPU per spend than Schnorr. Stage 12 asks whether that extra validation CPU acts like the CPU pressure that raised DK storm rates, and whether the PR #1233 signature-hash cache reduces it.

## 2. Upstream state reviewed (read-only, 31 Dec 2026)

| Ref | Commit | Date | What it is |
| --- | --- | --- | --- |
| `v2.3.0` | `2607c462` | 16 Dec 2026 | Release; also the current `master` head. **`master` has no commits after `v2.3.0`.** |
| `v2.3.0-tn14.1` | `e14645cb` | 25 Dec 2026 | TN14 pre-release |
| `tn14` head | `546fd3cd` | 27 Dec 2026 | PR #1233, sighash cache |
| `pq` head | `760d7eaf` | 31 Dec 2026 | PR #1234, `OpZkPrecompile` deprecation |
| `dagknight` | `9e266408` | 30 Dec 2026 | The branch this study is pinned to |

- `dagknight` branched at `c338d495` (24 Aug 2026). It is 134 commits ahead and 36 behind `v2.3.0-tn14.1`, and 134 ahead and 40 behind `pq` head. It contains **none** of the TN14, QuHash or post-quantum changes, and none of the `master` changes between August and `v2.3.0`.
- `pq` is `tn14` plus one commit (#1234).

### 2.1 Changes from `v2.3.0` to `v2.3.0-tn14.1` (11 commits, 259 files)

| Commit | Change | Consensus | Validation CPU | Relevance to our earlier PQ tests |
| --- | --- | --- | --- | --- |
| `39d6584f` | Testnet 14 network | New network parameters and genesis | — | Base of the tested binary |
| `bf27e4f2` | Post-quantum fork activation parameters (`pq_activation`) | Adds the activation switch | — | TN14 is active from genesis |
| `db206130` (#1199) | `OpSphincs` (12 FIPS 205 sets) and `OpSigHash` | New opcodes, only when PQ is active | SPHINCS+ verification is the expensive new path | Tested |
| `e5fdb3e5` (#1201) | `OpWotsC`, priced at 139,000 script units; PQ opcodes counted by the P2SH signature scanner | New opcode | WOTS+C verification | Tested |
| `045eb46a` (#1214) | `OpSphincs` priced per parameter set, from 661,000 (`Sha2_128s`) to 8,910,000 (`Shake256f`) script units | Pricing only | Price tracks measured verify time | Our catalog script units match these prices |
| `ecc77c8b`, `b8461100`, `09e0976b`, `08c68625` | QuHash 1, 2, 2a, 3: queue commitment replaces MuHash on PQ networks, persisted storage, database v8, outpoint bucket in the event tag, pruning-point sync over P2P v12 | Yes, commitment scheme and headers version 3 | Extra per-block commitment work, not measured by us | QuHash checks in the earlier tests ran on this code |
| `2833a3dd` (#1207) | Field tower and hash opcodes (`OpBlake2s`, `OpMerkleFold`, field arithmetic) | New opcodes | Cheap relative to SPHINCS+ | Tested |
| `e14645cb` (#1217) | TN14 DNS seed, unsynced Stratum mining, version bump | No | No | — |

### 2.2 `v2.3.0-tn14.1` to `tn14` head

- `423664c5` (#1218) TN14 guide and `650f712c` (#1222) second DNS seeder: documentation and network discovery only.
- `546fd3cd` (#1233) **Cache signature hashes per input and sighash type.** The script engine keeps the final signature hash for each sighash type until the next script starts. The cache is shared by `OpSigHash` and Schnorr `OpCheckSig`. Transaction-wide reused values and the consensus hashing functions are unchanged, so the digest an opcode returns is the same. It adds block-sized `OpSigHash` benchmarks. Upstream's own benchmark notes report the slowest cached density workload at a 36.83 ms median and the slowest cached standard workload at 11.45 ms median, on one logical CPU of the upstream author's machine. They do not give an uncached comparison, so we do not claim a speed-up size.

Important for hypothesis (c): `OpSphincs` and `OpWotsC` take the message hash **from the stack**. They do not compute a signature hash. A normal PQ spend runs `OpSigHash` once and then the PQ verify. The cache only saves work when the same input and sighash type are hashed again inside one script, or when `OpSigHash` and Schnorr checks share a digest. So #1233 is expected to matter for repeated-`OpSigHash` scripts, not for ordinary PQ spends. Also, per the external review in [MC-21](MC-21-study-order.md), #1233 does not change the 32-unit push price of `OpSigHash` (GHSA-c8wc). Stage 12 does not build or run any GHSA-c8wc trigger workload; that belongs to Stage 13 on a closed owned network.

### 2.3 `tn14` head to `pq` head

- `760d7eaf` (#1234) **Deprecate `OpZkPrecompile` to `OpTrue`.** When PQ opcodes are enabled, `OpZkPrecompile` (`0xa6`) still parses the tag, but it no longer verifies the proof and no longer charges the tag cost. It drops exactly the tag's arguments (Groth16: verifying key, proof, input count and public inputs; RISC Zero succinct: 8 items) and pushes true. Invalid tag encodings, missing arguments and invalid counts still fail. When PQ opcodes are disabled, the old verification path is unchanged. This is a consensus change for any script that uses `0xa6` on a PQ-active network.

### 2.4 Do earlier `tn14-quhash-pq-testing` results go stale?

- The earlier runs used the `kaspad 2.3.0-tn14.1` release binary, with a signer built against `tn14` at `546fd3cd`.
- **#1233:** no recorded result depends on sighash timing. The spends verify the same hash, as that repo already noted. Acceptance, script-unit, mass and fee results stay valid. Nothing there measured sighash CPU, so there is nothing to invalidate, but any future CPU comparison must say which commit it ran on.
- **#1234:** the recorded spends are finite-field, Blake2s, Merkle-fold, WOTS+C and SPHINCS+ families. None of the repo pages mentions `OpZkPrecompile`, Groth16 or RISC Zero. So the recorded results are not affected, as far as those pages show. Any statement about `OpZkPrecompile` behaviour on TN14 made before `760d7eaf` would need re-checking; we found none in that repo.
- QuHash results are unaffected: neither #1233 nor #1234 touches QuHash.

## 3. Merge and build check (local scratch only, not pushed)

Scratch clone under the Linux workspace, `nice -n 19`, `cargo check --workspace --locked -j2`. No node was started.

| Merge | Conflicts | Resolution | `cargo check --workspace` |
| --- | --- | --- | --- |
| `dagknight` `9e266408` + `pq` `760d7eaf` | 17 files, 40 conflict hunks | Manual, see below | **Passed** (dev profile) |
| `dagknight` `9e266408` + `v2.3.0-tn14.1` `e14645cb` | Same 17 files, 40 hunks | Same resolution; only the TN14 DNS-seeder list differs in `params.rs` | **Passed** (dev profile) |

Conflicted files: `consensus/core/src/config/{genesis,params}.rs`, `consensus/core/src/network.rs`, `consensus/src/consensus/{mod,storage}.rs`, `consensus/src/model/stores/virtual_state.rs`, `consensus/src/pipeline/virtual_processor/{processor,test_block_builder}.rs`, `consensus/src/processes/ghostdag/protocol.rs`, `consensus/src/processes/pruning_proof/apply.rs`, `database/src/registry.rs`, `kaspad/src/daemon.rs`, `math/Cargo.toml`, `math/src/uint.rs`, `protocol/p2p/src/convert/model/trusted.rs`, `rpc/service/src/service.rs`, `wallet/core/src/utxo/settings.rs`.

What made the merge non-trivial:

- **Database prefix collision:** DK stores and QuHash stores both used registry prefixes 80–82. The scratch merge moved the QuHash prefixes to 90–94. This changes the on-disk prefix layout relative to upstream `pq`, which is fine for fresh devnets but means a database written by upstream `pq` is not assumed compatible.
- **Virtual state:** DK keeps two GHOSTDAG data sets (topology and coloring); `pq` keeps one and stores a `UtxoCommitment` (MuHash or QuHash) instead of a MuHash multiset. The merge keeps DK's two data sets and `pq`'s commitment type and `VirtualDiff` (UTXO diff plus QuHash queue diff).
- **Network guards:** DK refuses mainnet; `pq` allows only devnet, simnet and testnet-14. The merge keeps both checks.
- **Parameters:** both `dagknight_activation` and `pq_activation` are kept. Testnet-13 (DK) and testnet-14 parameters are both kept.
- Later compile fixes: restored DK's `num_traits::Zero` impl for uint types, used `hashbrown` entry types in a DK test module, mapped renamed `ghostdag` fields to DK's topology/coloring fields, and changed DK's `sink_search_algorithm_v2` to take `VirtualDiff`.

Limits of this check: `cargo check` only. No release build, no unit tests, no node start, no consensus comparison. **This merged tree is our own experimental build, not an upstream configuration.** Upstream has not combined DAG Knight with TN14/PQ. Local scratch commits: `4dd00fa4` (DK + `pq`) and `f0b086b1` (DK + `v2.3.0-tn14.1`), kept only on the Linux workspace.

## 4. Builds and networks for Stage 12

| Label | Source | Role |
| --- | --- | --- |
| `DK-old` | `dagknight` `9e266408`, unmodified | Earlier baseline (Stages 9–11) |
| `PQ-base` | `pq` `760d7eaf`, unmodified | Current upstream GD with TN14/PQ code |
| `X-pq` | Our experimental merge DK + `pq` `760d7eaf` | DK and GD on the same merged code, with #1233 and #1234 |
| `X-tn14.1` | Our experimental merge DK + `v2.3.0-tn14.1` `e14645cb` | Same, without the #1233 cache (and without #1234) |

- Engine selection on merged builds: DK with `dagknight_activation = 0`; GD with `dagknight_activation = never`.
- PQ opcodes and QuHash on devnet: devnet defaults `pq_activation` to never. PQ arms set `pq_activation` to always in the override file. The override accepts only always or never for PQ, because scheduled activation is rejected.
- Before any scored trial, a merged build must pass: release build, `cargo test` for `kaspa-consensus` and `kaspa-txscript`, a 10-minute no-delay smoke run in DK and in GD mode with PQ on, and one accepted SPHINCS+ `Sha2_128s` spend and one WOTS+C spend on the closed devnet. If any gate fails, Stage 12 stops and reports the failure.
- Every build commit and binary hash prefix is recorded in the run report.

## 5. Definitions (unchanged from Stages 9–11)

- **Storm:** average tips over the 300 s active window above 10. Average tips is the mean, over 2 s samples, of the mean tip count across the three nodes.
- **Laggy:** average block-count lag above 100. Block-count lag is the spread between the highest and lowest node block count at a sample, averaged over the window.
- No new threshold decides a hypothesis. Extra measures are labelled descriptive, including the sensitivity cuts and continuous measures listed in MC-21.
- **Validation CPU (descriptive):** node process CPU time over the window divided by blocks processed, plus, where available, per-block script-execution timing. It is used to confirm that an arm really added validation CPU, not to decide storm status.

## 6. Layout and load

- Layout: the Stage 11 layout in which DK storms are still observed, chosen **after Stage 11 ends and before any Stage 12 trial**, and recorded by amendment. Default if Stage 11 is inconclusive: the Linux split layout at 500 ms (miners off the node cores), one-way delay with ±15% jitter, 3 nodes, 300 s windows.
- Hosts: only after Stage 11 releases them. Disk floor 15 GB. Public TN14 nodes and miners are not touched.
- Load types, each with its own isolated sender addresses (Rule 22):
  - **Empty:** coinbase only, as in Stages 9–11.
  - **Schnorr:** ordinary Schnorr P2PK spends at a fixed offered rate.
  - **PQ:** SPHINCS+ `Sha2_128s` P2SH spends at the same offered rate and similar transaction count as Schnorr.
  - **PQ-heavy:** SPHINCS+ `Shake256f` spends (highest script-unit price, 8,910,000) at the same offered rate.
  - **SigHash-repeat:** standard P2SH spends whose redeem script repeats `OpSigHash` with the same flag, modelled on the upstream `sighash_standard` repeated-ALL workload, staying within mempool standardness.
- The offered rate is fixed before trials at a level that fills blocks well below the mass limits in the Empty arm's block rate, and is recorded by amendment. Submitted and mined counts are logged separately; only mined transactions from our own senders count.
- Transaction generation and submission run off the node cores.

## 7. Hypotheses and decision rules

Each decisive arm has **at least 10 trials per engine**. Arms are interleaved (round-robin across arms) so slow host drift does not line up with one arm.

### H7a — GD baseline on current v2.3 TN14/PQ code behaves like our older GD baseline

- Arms: GD `PQ-base` Empty; GD `X-pq` Empty; reference GD `DK-old` Empty in the same layout (reuse Stage 11 GD trials only if layout, delay and host match exactly; otherwise rerun 10).
- **Supports H7a:** GD storms in 0 of 10 in both new-code arms, and median GD block rate within 80–125% of the reference GD median.
- **Refutes H7a:** GD storms in 2 or more of 10 in either new-code arm.
- **Inconclusive:** GD storms in exactly 1 of 10, or block rate outside the band (reported as confounded by block rate).

### H7b — PQ-heavy blocks raise DK storm rates

- Arms on `X-pq`, PQ on: DK Empty, DK Schnorr, DK PQ, DK PQ-heavy; matching GD PQ and GD PQ-heavy arms (10 each) as controls.
- Precondition: if DK Empty storms in 9 or 10 of 10, storm counts are saturated, and H7b is reported as undecided on counts and described only with the descriptive measures. DK Empty at 0 of 10 is allowed, because a rise from zero is observable.
- **Supports H7b:** DK PQ-heavy storms exceed DK Empty storms by at least 3 trials out of 10, and measured validation CPU per block is higher in DK PQ-heavy than in DK Empty.
- **Refutes H7b:** DK PQ-heavy storms are less than or equal to DK Empty storms, and DK PQ storms are less than or equal to DK Empty storms.
- **Inconclusive:** any other outcome, including an increase of 1 or 2 trials.
- **Specificity check:** if DK Schnorr storms rise as much as DK PQ-heavy storms, the effect is attributed to transaction load in general, not to PQ verification cost, and H7b is reported as not specific to PQ.
- If any GD PQ or GD PQ-heavy trial storms, that is reported separately as a new observation about GD under PQ load.

### H7c — #1233 sighash caching reduces that validation cost

- Arms: DK PQ-heavy and DK SigHash-repeat on `X-tn14.1` versus the same on `X-pq`, 10 trials each.
- Primary measure: median validation CPU per block.
- **Supports H7c:** on SigHash-repeat, `X-pq` median validation CPU per block is at least 10% lower than `X-tn14.1`.
- **Refutes H7c:** on SigHash-repeat, the difference is under 10% or in the other direction.
- **PQ-spend check (expected null):** on PQ-heavy, a difference under 10% is the expected result, because each spend hashes once. A difference of 10% or more there is reported as unexplained and investigated before any claim.
- Storm counts in these arms are reported, but H7c is decided on CPU, not on storm counts, unless both arms have at least 10 trials and the storm-count difference is at least 3.

### Method checks fixed in advance

- Merged-build sanity: DK Empty and GD Empty on `X-pq` are compared with `DK-old` in the same layout. A large difference is reported as a merge or version effect before H7b or H7c is interpreted.
- Block-rate confound: if an arm's median DK block rate is below 80% of the DK Empty median on the same build, that arm is reported as confounded by block rate.
- Challenge the method: record whether offered load, sender CPU, or mempool behaviour differs between Schnorr and PQ arms in ways other than verification cost (transaction size, mass limits, relay).

## 8. Scope and safety

- Closed private devnets only. No public TN14 transactions, no upstream contact.
- No advisory trigger workloads (including GHSA-c8wc) in Stage 12.
- Results describe only the builds, layouts, delays and loads actually run.
- The merged DK + PQ builds are our own experimental builds, not an upstream configuration.
- Anything that might go upstream is emailed to stp first and waits for his explicit go-ahead.

## 9. Order

1. Finish Stage 11 and pick the Stage 12 layout; record it by amendment.
2. Make release builds of `PQ-base`, `X-pq` and `X-tn14.1`; run the gates in section 4.
3. Run H7a, then H7b, then H7c, committing every few trials with the 2 s series.
4. Self-audit, independent cross-audit, and sync to `tn-master`.

---

> **Standard disclaimer.** See [DISCLAIMER.md](../DISCLAIMER.md).
