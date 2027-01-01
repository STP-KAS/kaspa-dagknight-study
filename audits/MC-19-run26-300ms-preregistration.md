# MC-19 — Run 26 pre-registered plan: 300 ms split layout & unpinned GD fill (2026-12-31, before any Run 26 data)

> **Experimental only. [Disclaimer](../DISCLAIMER.md).** Closed-lab devnet on the Linux host, pinned to `kaspanet/rusty-kaspa@9e266408ab010890f31fb47a17571628010686e4` (`dagknight` branch). Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Written and pushed before any Run 26 trial was run.

## Topology note (2027-01-01)

**Runs 26 and 28 actually ran a star centered on n1: n2 ↔ n1 ↔ n3.** There was no direct link between n2 and n3. Traffic between n2 and n3 had to be relayed through n1, so the nominal propagation delay between them was twice the configured one-way delay (600 ms at the 300 ms setting, 1000 ms at 500 ms), plus any relay processing. See also [the root-cause note](../stage11/asymmetric-star-root-cause.md) (`89ae96c`).

Evidence:
- In `rusty-kaspa@9e26640`, `kaspad/src/daemon.rs:566-568` sets `inbound_limit = 0` whenever `--connect` is non-empty. Such a node runs in client-only mode and does not listen for inbound P2P connections.
- Both harnesses (`run26_300ms.mjs` and `run28_ratematched.mjs`) started n1 with `--outpeers=0` and no `--connect`, n2 with `--connect` to n1, and n3 with two `--connect` flags, one to n1 and one to n2. All three nodes also received `--maxinpeers=6`, which did not override the zero inbound limit on n2 and n3.
- The delay proxy did configure a route from n3 to n2, in addition to the two routes to n1. That route could not establish a connection because n2 did not accept inbound peers.
- Across all logged trials (22 in Run 26, including its two unpinned trials, and 42 in Run 28, including excluded trials), only n1 logged `P2P Server starting`. n1 logged incoming connections from the other two nodes. n2 logged outgoing connections only to n1, and n3 logged outgoing connections only to n1, including after reconnects. Neither n2 nor n3 logged any incoming peer or any direct connection between them. No explicit inbound-limit rejection appears in the n2 or n3 logs, because those nodes never started a P2P server.
- Run 28 recorded `peers_at_start = [2,1,1]` (n1, n2, n3) in 40 of 42 trials. The other two started with fewer peers: 300 ms DK trial 1 at `[0,0,0]` and 500 ms GD trial 1 at `[1,0,1]`. A full triangle would have started at `[2,2,2]`. Run 26 did not record `peers_at_start`; its node logs show the same connections.

**Effect on conclusions:** Every arm and both engines within each run shared the same star, so within-run comparisons remain like-for-like with respect to topology. Comparisons with runs that had a different topology need a caveat, because topology is then an additional difference. Any wording describing these runs as a "3-node mesh", a triangle, or "meshed" should be read with the same caveat: the results describe this star topology. Runs 24, 25 and 26 used the same launch configuration, so comparisons among Runs 24, 25, 26 and 28 do not differ in topology. The original text below is left unchanged.

## Why

Stage 10 (Run 25) tested the Stage 10 split layout at 500 ms (5 DK, 5 GD), unpinned controls at 500 ms (5 DK, 5 GD), and unpinned controls at 300 ms (3 DK, 2 scored GD). Two gaps remained on the Linux host at 300 ms:

1. No split-layout trials were run at 300 ms, so it is unknown whether moving miners off the node cores reduces DK tip storms at 300 ms (where Stage 9 pinned DK stormed in 2 of 5 trials and Run 25 unpinned DK stormed in 2 of 3 trials).
2. Unpinned GD at 300 ms had only 2 scored trials (below the MC-17 minimum of 3, because trial 3 was stopped unfinished at the time cutoff).

Run 26 fills both 300 ms gaps on the Linux host using the exact Stage 10 harness, definitions, and thresholds.

## Definitions (unchanged from Stage 9 and MC-17)

- **Storm:** average tips over the 300 s active window above 10. Average tips is the mean, over 2 s samples, of the mean tip count across the three nodes.
- **Laggy:** average block-count lag above 100. Block-count lag is the spread between the highest and lowest node block count at a sample, averaged over the window.
- No new threshold will be introduced to decide a hypothesis. Any additional descriptive metrics (medians, ranges, CPU ms/block, IBD/orphan counts) will be labelled descriptive.

## Host & Layout

- Linux host, `nproc = 8`, isolated local loopback devnet with userspace delay proxy (`300 ms` one-way delay, `15 ms` jitter), 3 `kaspad` nodes, 3 single-thread `kaspa-miner` instances, `300 s` active window per trial.
- **Split layout** (identical to Stage 10): node 1 on cores `0-1`, node 2 on cores `2-3`, node 3 on cores `4-5`; all three 1-thread miners and the delay proxy share cores `6-7`.
- **Unpinned layout** (identical to Stage 10): nodes, miners, and proxy all allowed on cores `0-7`.
- Engine toggle via override params file on the same `rusty-kaspa@9e266408` release binary: DK (`dagknight_activation = 0`) vs GD (`dagknight_activation = 18446744073709551615`).

## Arms, Trial Counts & Execution Order

| Arm | Engine | Delay | Target trials | Trial IDs in Run 26 | Notes |
| --- | --- | ---: | ---: | --- | --- |
| `split` | DK | 300 ms | 5 | 1–5 | Interleaved 1:1 with split GD |
| `split` | GD | 300 ms | 5 | 1–5 | Interleaved 1:1 with split DK |
| `unpinned` | GD | 300 ms | 2 | 3–4 | Extends Run 25 scored trials 1–2 to combined `n = 4` |

**Execution order:** Interleave split DK and split GD (`split:DK:1`, `split:GD:1`, `split:DK:2`, `split:GD:2`, ..., `split:DK:5`, `split:GD:5`) so time-of-evening drift does not bias either engine, followed by `unpinned:GD:3` and `unpinned:GD:4`.

## Hypotheses & What Counts as a Difference

### H1-300 — Split layout at 300 ms (DK vs GD, and vs Stage 9 pinned DK 300 ms)

- **Reference baselines:** Stage 9 pinned DK 300 ms had 2 of 5 storms and 0 of 5 laggy (median `7.23` blocks/s); Stage 9 pinned GD 300 ms had 0 of 5 storms and 0 of 5 laggy (median `7.69` blocks/s); Run 25 unpinned DK 300 ms had 2 of 3 storms and 2 of 3 laggy (median `5.95` blocks/s).
- **Consistent with core-sharing removal eliminating 300 ms storms:** split DK storms in 0 of 5 trials (matching split GD if GD is 0 of 5).
- **Consistent with 300 ms delay still triggering DK storms despite split layout:** split DK storms in 2 or more of 5 trials.
- **Intermediate / inconclusive at `n = 5`:** split DK storms in 1 of 5 trials.
- **Engine difference within split 300 ms:** a gap of at least 2 storm trials (or at least 3 laggy trials) between split DK and split GD at `n = 5` per arm is treated as a clear directional difference for this small-sample closed-lab run; smaller gaps are noted as noisy/inconclusive.
- **Block-rate confound line (fixed in advance):** if median split DK block rate falls below 80% of the Stage 9 pinned DK 300 ms median (`0.80 × 7.23 = 5.78` blocks/s), the split-vs-pinned comparison is reported as confounded by block rate, whatever the storm count.

### H2-300-GD — Unpinned GD control completion at 300 ms

- **Goal:** bring unpinned GD at 300 ms from `n = 2` (Run 25: 0 of 2 storms, 1 of 2 laggy) to combined `n = 4`, above the MC-17 minimum of 3.
- **Expected control check:** GD remains at 0 of 4 storms; laggy fraction is reported across all 4 combined trials.

## Stop Rules & Operational Constraints

- **Hard time stop:** all devnet processes (nodes, miners, proxy) must be stopped by `22:30` Europe/Brussels on 2026-12-31. If time runs short before all 12 trials finish, keep split DK and split GD counts balanced and report any shortfall honestly.
- **Disk floor:** keep free space on `/workspace` above `15 GB`. Check before starting each batch/trial; trial node datadirs are pruned immediately after each trial completes.
- **Isolation:** local loopback devnet on the Linux host only; no public network connections, no edits to other runs or host results.

---

## Amendment 1 (2026-12-31 18:58 CET — before any trial completed or any data was inspected)

- **Scope expansion (per operator update):** The `22:30 CET` hard time stop has been lifted. To increase statistical power at 300 ms, the target trial count for the `split` layout at 300 ms is raised from `5 + 5` to **`10 + 10`** (10 trials DK + 10 trials GD, interleaved 1:1 as `split:DK:1, split:GD:1, ..., split:DK:10, split:GD:10`), plus the 2 `unpinned` GD 300 ms trials (trials 3–4, combined `n = 4` with Run 25). Total planned trials: **22**.
- **Unchanged:** Storm (`avg_tips > 10`) and laggy (`avg_lag > 100`) definitions, Stage 10 split layout (`0-1`, `2-3`, `4-5` for nodes; `6-7` for miners + proxy), `300 s` active windows, block-rate confound line (`< 5.78 blocks/s`), 15 GB disk floor, isolated local devnet, and clean shutdown of all devnet processes upon completion.
- **Scaled decision bands for `n = 10` split trials per engine:**
  - **Consistent with core-sharing removal eliminating 300 ms storms:** split DK storms in `0` or `1` of 10 trials (while split GD is `0` of 10).
  - **Consistent with 300 ms delay still triggering DK storms despite split layout:** split DK storms in `4` or more of 10 trials.
  - **Intermediate / partial reduction:** split DK storms in `2` or `3` of 10 trials.
  - **Engine difference within split 300 ms (`n = 10` vs `n = 10`):** a gap of at least 4 storm trials (two-sided Fisher exact `p < 0.05` when GD is 0/10 is `>= 5/10`; we report exact Fisher `p` descriptively alongside counts).
- **Timestamp proof:** Committed before trial 1 of Batch 1 completed (`run26_300ms.jsonl` had 0 rows at commit time).
