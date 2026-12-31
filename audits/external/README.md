# External reviews

> **Experimental only. [Disclaimer](../../DISCLAIMER.md).** Closed-lab study material. Not mainnet, not public TN14, not an audit sign-off, and nothing was posted upstream.

## External review by Claude (family), 30 Dec 2026

A review of the public repository [STP-KAS/tn-security-advisories](https://github.com/STP-KAS/tn-security-advisories): the four node-level advisories, their proposed fixes, and a method for validating them at scale safely. stp shared it with the team on 31 Dec 2026 and asked us to add it to the study.

- [claude-brother-tn-security-advisories-review-2026-12-30.pdf](claude-brother-tn-security-advisories-review-2026-12-30.pdf) — original PDF, 7 pages, copied unchanged (SHA-256 `703ce0f5e4245b0b6bb70045952512d4a6eb2613bbed6212d42f415c2e80e15d`).
- [claude-brother-tn-security-advisories-review-2026-12-30.txt](claude-brother-tn-security-advisories-review-2026-12-30.txt) — text extract of the same review, copied unchanged (SHA-256 `a1756a4009453e49178dd470e7227a6b862430fb2a1cc5ea445f3a41ad9c4ed6`).

How it is used: the study order in [audits/MC-21-study-order.md](../MC-21-study-order.md) adopts its "Read this first" constraint and its section 10 method (closed, owned multi-node network; dual-node Evidence A; stock versus patched as the result) for the planned Stage 13.

Notes on the review itself, so readers know its limits:

- It says its severities, measurements and fix claims are as stated by the advisory author and were not independently re-measured by the reviewer.
- Its status snapshot is as of the advisories repo's 29 Dec 2026 re-check. Live advisory state can change; see the advisories repo for the current table.
- It describes trigger paths at the same high level as the public advisories repo. Nothing here adds reproduction detail.
