# DK Sink Mismatch Investigation (Run 29b)

- **Date:** 2027-01-02 (Europe/Brussels, UTC+1)
- **Mode:** Read-only investigation (no new trials launched)
- **Scope:** Run 29b anomaly in which Dagknight (DK) trials `t2`, `t4`, `t5`, `t6`, and `t9` ended 600 s of settle with unequal `sink` values across the three nodes while `tips_equal` was `true` (GHOSTDAG agreed 10/10).
- **Binary / Source:** `rusty-kaspa` commit `9e26640` (`dagknight` branch)
- **Disclaimer:** [DISCLAIMER.md](../DISCLAIMER.md)

---

## Status (redacted 2 Jan 2027)

This note originally included a code-level analysis of a candidate mechanism. That part, together with the executive summary, the code audit and the draft run spec, has been withheld pending a private disclosure decision by the repo owner.

What can be stated publicly:
- In 5 of 10 DK trials of Run 29b, the three nodes ended settle with identical tip sets but different sinks. The standard-engine (GD) trials agreed 10/10.
- Harness sampling was checked: tip sets are compared as full sorted hash sets, and the final states stayed constant for 103 to 527 s, so sampling skew is ruled out.
- Node logs show identical processed block and header counts across all three nodes in those 5 trials.
- The candidate explanation concerns the DK sink-selection path in unmerged PR code. DK activation is off by default, so there is no live-network exposure.
- A follow-up run and a private offline reproduction are in progress.

[Disclaimer](../DISCLAIMER.md)
