# MC-21 — Study order and living plan (2026-12-31)

> **Experimental only. [Disclaimer](../DISCLAIMER.md).** Planning document for `STP-KAS/kaspa-dagknight-study`. Closed-lab private devnets unless a stage says otherwise. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream. Written 31 Dec 2026, around 19:10 Brussels (UTC+1), after stp asked us to add the external review below to the study and to choose the planning and order.

This is the **living plan**. Each stage keeps its own pre-registration; this file only fixes the order, the reasons, and the shared rules. Changes are appended as dated amendments at the bottom, never by silently rewriting an earlier decision. Target-oriented, no time lock (Standing Rule 26): a stage ends when its exit condition is verified and cross-audited, not at a clock time.

## Inputs read before writing this plan

- stp, 31 Dec 2026 18:52–18:59 Brussels: full authority, share the load across tools as in tn-master last week, no time lock, and add the TN14 post-quantum question and the latest rusty-kaspa v2.3 updates.
- stp, 31 Dec 2026 19:00 Brussels: add the external review by Claude (family), 30 Dec 2026, and choose the planning and order of the study.
- External review: [audits/external/claude-brother-tn-security-advisories-review-2026-12-30.pdf](external/claude-brother-tn-security-advisories-review-2026-12-30.pdf) and its [text extract](external/claude-brother-tn-security-advisories-review-2026-12-30.txt).
- Stage 11 pre-registration: [MC-18](mc-18-stage11-preregistration.md) and its Rule 26 amendment (`e66ca05`).
- Linux 300 ms fill: [MC-19](MC-19-run26-300ms-preregistration.md) and its Amendment 1 (`e4bc6a9`, split 300 ms raised to 10 + 10 before any data).
- Independent cross-audit: [Grok Bot cross-audit of Stage 9 and 10](grok-bot-cross-audit-stage9-10.md) (`8d5f51d`).
- [tn-master Standing Rules](https://github.com/STP-KAS/tn-master/blob/main/docs/STANDING-RULES.md), checked first (Rule 25).

## "Satisfied" target

The study is satisfied when all of the following hold:

1. **DAG Knight tip-storm cause** is traced into the `rusty-kaspa` code, not only correlated with CPU layout or delay, and GHOSTDAG's lack of storms is explained by the same analysis.
2. That result holds with **at least 10 trials per decisive setup**, on **two physically separate hosts**, and **survives an independent audit**.
3. **Stock versus patched** behaviour for the four advisories is confirmed on a **closed network we fully own**, with dual-node Evidence A.
4. Anything that might go upstream, or any public-TN14 step, is **emailed to stp first** (Rule 21) and waits for his explicit go-ahead. Routine progress does not need an email.

## Ordered stages

| Order | Stage | Status at writing | Owner / host (as planned) | Exit condition |
| --- | --- | --- | --- | --- |
| 1 | **Stage 11** — DAG Knight tip-storm cause, 4 logical CPUs per node on desk, and desk + Mini two-host LAN | Running | Desk and Mini (Stage 11 lead); Linux fills the 300 ms gap (MC-19, Run 26); Grok Bot independent audit | MC-18 criteria (a)–(d) met and cross-audited |
| 2 | **Stage 12** — DAG Knight × post-quantum / v2.3 | Pre-registration in preparation (MC-20, another agent) | To be set in MC-20; hosts only after Stage 11 releases them | Stage 12 hypotheses decided under MC-20's own rules, cross-audited |
| 3 | **Stage 13** — closed multi-node stock-versus-patched validation of the four advisories | Planned | Closed owned network only | Stock-versus-patched result recorded per advisory, dual-node Evidence A, cross-audited |
| 4 | **Stage 14** — optional clean, non-triggering public-TN14 load | Optional, not scheduled | Only with stp's explicit go-ahead | stp decides; never includes the four trigger classes |

### Why this order

- **Stage 11 first** because it is already running under a pre-registration written before its data, and it answers the open question from Stages 9 and 10 (does giving each node more cores, or separating hosts, remove DAG Knight storms). Stopping or reshaping it now would waste trials and blur the pre-registration.
- **Stage 12 before Stage 13** because Stage 12 builds directly on Stage 11: it reuses the Stage 11 storm definitions, layouts and host setup, and asks whether heavier post-quantum verification acts as extra CPU pressure on DAG Knight. It also covers stp's request to bring in the TN14 post-quantum question and the v2.3 updates. Stage 13 is a different question (advisory fixes) and does not depend on Stage 12, but it needs the same closed hosts, so it follows rather than competes.
- **Stage 13 after 11 and 12** because it is the brother's recommended next step for the advisories, and because its stock-versus-patched runs need dedicated closed nodes and disk headroom that Stage 11 is using on desk and Mini.
- **Stage 14 last and optional**, because the external review and our own standing position agree that public TN14 is only for clean, non-triggering load, and only by stp's deliberate decision.

Parallel work that does not disturb a running stage is allowed: reading code, writing pre-registrations, building experimental branches, and auditing committed data. Running nodes for a later stage on a host that an earlier stage is using is not.

## Stage 11 (running) — DAG Knight tip-storm cause

Plan: [MC-18](mc-18-stage11-preregistration.md). Linux 300 ms fill: [MC-19](MC-19-run26-300ms-preregistration.md).

Incorporated from the [Grok Bot cross-audit (`8d5f51d`)](grok-bot-cross-audit-stage9-10.md):

- **At least 10 trials per engine** on decisive arms (MC-18 amendment `e66ca05`; MC-19 Amendment 1). Close calls in Stage 10 rested on 1 or 2 trials.
- **Sensitivity cuts.** Report storm and laggy counts at several cuts (the audit swept storm cuts 5, 8, 10, 12, 15, 20 and laggy cuts 50, 75, 100, 125, 150, 200), alongside the fixed pre-registered cuts (storm: average tips above 10; laggy: average lag above 100). The fixed cut still decides; the sweep shows whether a verdict depends on it.
- **Continuous measures**, not only counts: distribution of average tips, and the fraction of the window with a node at 10 or more tips, so marginal trials are visible.
- **Block-rate confound checks anchored to a non-storm baseline**, such as the GHOSTDAG control in the same layout, not to a baseline where every trial was a storm.
- **Rate comparisons, with a minimum n** below which a hypothesis is reported as undecided, when arms have unequal trial counts.
- **Commit the 2 s series and per-trial log counts**, including merkle-root lines, so onset and IBD observations can be recomputed by an independent auditor.
- **Define `sink_agree_pct`** in run reports.
- **Two-host confirmation** (MC-18 H5, desk + Mini over the private LAN) before any storm-cause claim is treated as settled.
- Exact tests and intervals reported with the counts; a non-significant result at small n is not evidence of no difference.

Stage 11 results are not changed or re-scored by this plan.

## Stage 12 — DAG Knight × post-quantum / v2.3

Scope, as proposed on 31 Dec 2026:

- An **experimental merge of the `dagknight` branch onto the post-quantum / TN14 line**, built by us and **labelled as our own experimental build**, not an upstream configuration. Pin every commit used.
- **Post-quantum-heavy load as CPU pressure:** test whether heavier signature verification makes DAG Knight tip storms more likely, using the Stage 11 definitions and layouts.
- **Re-check `OpSigHash` pricing and PR #1233 after GHSA-c8wc**, because PR #1233 caches the signature hash but, per the advisories repo and the external review (§7), does not change the 32-unit push price. Record the exact branch commits, including any post-quantum branch change after 29 Dec 2026.
- Tie results to [STP-KAS/tn14-quhash-pq-testing](https://github.com/STP-KAS/tn14-quhash-pq-testing), and note there which earlier post-quantum results need re-checking.

The Stage 12 pre-registration draft (**MC-20**) may already be in flight from another agent. This plan does not overwrite it. If MC-20 exists, it is at `audits/` under an MC-20 name; link it here by amendment once its commit is known. Where MC-20 and this file differ on Stage 12 detail, MC-20 governs Stage 12, and the difference is recorded here.

Stage 12 stays on closed devnets. It does not fire any advisory trigger class on public TN14.

## Stage 13 — closed multi-node stock-versus-patched validation of the four advisories

### Adopted constraint (external review, "Read this first")

We adopt the external review's opening constraint. In its words: the advisories repo is explicit "that these four bugs were never tested on public TN14, and that unpatched crash/DoS triggers must stay off public TN14 unless the operator explicitly decides otherwise", and "'No limits' against infrastructure you don't own is an attack on other operators, even on a testnet." Its §10 adds that firing crash or DoS conditions at public nodes "is an attack, not a test — testnet or not".

So Stage 13 runs **only on a closed, multi-node network that we fully own**, and **unpatched crash/DoS triggers stay off public TN14**. Source: [external review by Claude (family), 30 Dec 2026](external/claude-brother-tn-security-advisories-review-2026-12-30.pdf). This matches Standing Rule 14 and stp's 26 Dec 2026 position that unpatched private advisory triggers stay off public TN14.

### Method (external review §10, followed as written)

- **Topology (§10.1):** an isolated network on the TN14 build, peered only with itself: at least 2 unmodified stock "victim" nodes so the dual-node Evidence A cross-check is possible; at least 1 load node that generators submit to, so traffic reaches the victims over P2P relay; optional patched nodes of the same build run side by side. Closed flags (`--devnet --nodnsseed --disable-upnp`), and isolation verified before each run by checking that there are no connections to anything outside our own nodes. "Include all public nodes" is replaced by running enough of our own nodes.
- **Harnesses (§10.2):** reuse the closed-environment harnesses that already exist in the advisories repo. Scaling means more of our own nodes, more generators and longer windows, not aiming anything outward. This plan does not restate trigger construction.
- **Measurement discipline (§10.3):**
  - Dual-node Evidence A: accepted transactions counted on two nodes, with 0 divergence required before a number is trusted.
  - Separate **submitted** from **mined**. Submitted counts are not throughput. Attribute mined transactions to our own worker lanes and exclude external traffic (Rules 12 and 22).
  - **Stock versus patched side by side is the actual result.** "The condition appears on stock and not on patched" is the finding; a raw throughput number is not.
  - Guardrails: 15 GB disk floor (Rule 13), RAM pause guards, and UTXO pool top-up so runs do not stall (Rule 19). Size disk headroom before multi-hour runs.
  - "No limits" means no artificial rate cap on our own closed network, bounded only by hardware.

### Order inside Stage 13 (external review §9 fix plan)

| Step | Advisory and fix | Why this position | Note |
| --- | --- | --- | --- |
| (a) | **GHSA-hgp8** mempool byte-cap panic, with **PR #1150** | Highest leverage; non-consensus; PR #1150 is open upstream and the advisory reports it also closes the byte-cap path | First because a fix already exists upstream |
| (b) | **GHSA-gfj4** orphan stale-UTXO ghost injection, unified patch plus its two siblings | High severity, broadly reachable; non-consensus | Include the sibling checks the advisory describes |
| (c) | **GHSA-f7g8** self/ancestor-RBF ghost transaction | Medium severity; non-consensus | Related public issue **#1215** (txrelay throttling) is noted as related, not one of the four |
| (d) | **GHSA-c8wc** `OpSigHash` pricing | Consensus-breaking pricing change: only behind a consensus activation gate or a TN14 reset, **never a live hotfix** | Re-check against PR #1233 and Stage 12 results before scoring |

Before Stage 13 starts, write its own pre-registration (hypotheses, signals, trial counts, decision rules) and re-read the live advisory states, since the external review's status snapshot is from 29 Dec 2026.

## Stage 14 (only after 11–13 hold) — optional public-TN14 clean load

Only if Stages 11–13 hold, and only with **stp's explicit go-ahead**. The only defensible public-TN14 run, per the external review §10.3, is **clean, non-triggering load** to study throughput, **never the four trigger classes**. Anything important, and anything meant for upstream, is emailed to stp first (Rule 21). Default remains the closed network.

## Shared rules for every stage

- Standing Rules gate before starting, claiming, changing plan or publishing (Rule 25).
- Pre-register hypotheses, definitions and decision rules before data; commit raw series.
- Public-repo sanitization (Rule 15): no IPs, hostnames, usernames, ports, wallet addresses, raw txids, secrets or public-node operator names.
- Disclaimer on every report (Rule 24). Rule 8 vocabulary.
- Disk floor 15 GB. Do not delete other agents' data or processes.
- Challenge the method, not only the result (stp, 30 Dec 2026).

## Amendments

- **A1 (31 Dec 2026, 19:18 Brussels):** Stage 12 is governed by [MC-20](MC-20-stage12-pq-v23-plan.md) (pre-registration draft, commit 871cfc7). Scratch merges of `dagknight` onto `v2.3.0-tn14.1` and onto the `pq` head needed manual resolution of 17 files and 40 hunks before `cargo check --workspace` passed. They are our own experimental builds, not pushed, and the hand-resolved merge must itself be reviewed before any Stage 12 result is trusted.
