# Experimental Prototypes (Not Upstream Code)

> Experimental. [Disclaimer](../DISCLAIMER.md). Patches in this folder are **closed-lab experimental prototypes** written for `STP-KAS/kaspa-dagknight-study` against pinned `kaspanet/rusty-kaspa@9e266408`. They are **not** upstream `kaspanet` code, are **not** submitted upstream, and are **not** intended for production or public networks.

## Patches

- **[weak-conflict-shortcut-9e266408.patch](weak-conflict-shortcut-9e266408.patch)** — Experimental prototype of the O(1)-gated weak-conflict `k = 0` early-stop shortcut and exact `m + 1` weak-side pruner (cf. `kaspanet/dk-applied/journal/2026-09-30-deep-conflict-shortcut.md`). Full consensus equivalence verification and A/B benchmarks are documented in [linux/2026-12-31-run11-weak-conflict-prototype-and-adversarial.md](../linux/2026-12-31-run11-weak-conflict-prototype-and-adversarial.md).
