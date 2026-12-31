# Run 30 interleaved desk4 DK 300/500 ms — fixed order

> Recorded 2026-12-31 before launch and before any Run 30 data. Pre-registration: MC-18 Amendment 7 (a0e1b72). Sanitized per Standing Rule 15.

- Generator: mulberry32, seed 20261231, Fisher-Yates shuffle of [300, 300, 300, 300, 300, 500, 500, 500, 500, 500].
- Delay order: 500, 300, 300, 500, 500, 500, 500, 300, 300, 300
- Plan string (trial numbers count within each delay): desk4:DK:1:500,desk4:DK:1:300,desk4:DK:2:300,desk4:DK:2:500,desk4:DK:3:500,desk4:DK:4:500,desk4:DK:5:500,desk4:DK:3:300,desk4:DK:4:300,desk4:DK:5:300
- Harness: desk copy of run27_desk.mjs with a per-trial delay field, plus read-only sampling of the public TN14 node and miner CPU time across each active window and desk free RAM at active-window start. Launch only after Run 28 has finished.
