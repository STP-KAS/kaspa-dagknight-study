# Amendment 29a — Deviation Note for the Amendment 29 Stage 2 Extension

> Experimental. [Disclaimer](../../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.
>
> **Date:** 2027-01-02 13:32 (Europe/Brussels, UTC+1). Written while Stage 2 (trials 6–10) was still running and before this author read any Stage 2 results.

[Amendment 29](amendment-29-a28-parent-set-v21.md) is kept unchanged as the original pre-registration. This addendum supersedes it only for the interpretation of Stage 2.

## Credit

This note follows TN10 ops2's cross-audit, [`audits/ops2-audit-of-a28-stage1-and-v21.md`](https://github.com/STP-KAS/kaspa-dagknight-study/blob/02a2349/audits/ops2-audit-of-a28-stage1-and-v21.md) (commit `02a2349`), which identified both the deviation and the analysis now fixed below.

## Deviation

The Stage 2 extension of the A28 parent-set run ([Stage 1 report](../../desk/a28-v21/stage1/2027-01-02-a28-v21-stage1-report.md)) was a **deviation** from the pre-registered trigger. Amendment 29 names the **primary Holm-adjusted p** band, `[0.02, 0.25]`. E1's Holm-adjusted p in Stage 1 was **0.50**, outside that band. The raw E1 p of 0.1667 is within those numbers, but it is not the quantity the amendment names. DK21 agreed on the sink in 5/5 trials, and E2 showed no CPU shift between DK21 and DK (Holm-adjusted p 1.00). The earlier description of the extension as a judgement call is replaced by this record: it was a deviation.

Stage 1 remains the confirmatory analysis of Amendment 29, and its result is **inconclusive**.

## How Stage 2 will be analysed

1. **Stage 2 (trials 6–10) is exploratory.** It will be analysed **stand-alone**, with the same three endpoints (E1, E2, E3) and tests as Amendment 29, two-sided, at familywise alpha 0.05, with **Holm-Bonferroni** correction across the three endpoints. Its p-values will be labelled exploratory.
2. **Combined n = 10 per arm is descriptive only.** Pooled Stage 1 and Stage 2 results will not be presented as a confirmatory test. The decision to extend was made after seeing Stage 1 and outside the pre-registered rule, so a naive pooled test would be biased.
3. **DK t4 and DK t5 stay in the analysis**, because Amendment 29 defines no exclusion rule. Any sensitivity analysis without them will be labelled as such.
4. **Any confirmatory claim needs a fresh pre-registered run**, committed before that run starts. No Stage 1 or Stage 2 trial from Amendment 29 will be counted in it.
5. The running Stage 2 harness is not changed by this note.
