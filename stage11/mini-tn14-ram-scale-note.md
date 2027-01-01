# Operational Note: Mini Public TN14 `--ram-scale=0.5` Restart (2026-12-31)

> Sanitized operational log per Standing Rule 15. [Disclaimer](../DISCLAIMER.md).

## Reason
Before Run 28 (H5, now Run 71; two-host desk + Mini LAN test), Mini (11.89 GB physical RAM) had only **424 MB Available RAM** and **1.80 GB free virtual commit** (92.6% committed). Public TN14 `kaspad` held 5,899 MB working set / 14,994 MB private commit, and an older idle private devnet node (`node-b`) held 158 MB WS / 1,041 MB commit.

## Controlled Procedure (Europe/Brussels, UTC+1)
- **21:06:30:** Stopped idle private devnet `node-b` (data preserved). Mini Available RAM moved to 538 MB, free commit 2.83 GB (88.4% committed).
- **21:07:21–21:07:23:** Recorded exact public TN14 `kaspad` and 4-thread miner command lines; stopped public TN14 `kaspad` gracefully (clean exit in 2 s).
- **21:07:23:** Restarted public TN14 `kaspad` detached with the exact original arguments plus `--ram-scale=0.5` (same appdir, ports, and outpeers).
- **21:08:04:** Verified `isSynced: true`, 5 connected peers, DAA score advancing (`5493048`). Because the 4-thread public TN14 miner exited on RPC disconnect, restarted it detached with its exact original command line.
- **21:08:19:** Verified `isSynced: true`, 5 connected peers, DAA score `5493200` (+152 in 15 s), and miner actively hashing (~4.0 full CPU threads, 59.94 CPU-s in 15 s).

## Result (At Rest After Restart)
- **Available physical RAM:** **6,721 MB (6.56 GB)** (target `>= 1.5 GB` — PASS)
- **Free virtual commit:** **15.87 GB** (32.16% committed; target `>= 3.0 GB` — PASS)
- **Public TN14 `kaspad` footprint:** 245 MB WS / 456 MB private commit.
- **Stage 11 Mini RAM guard:** Active inside `mini_agent.mjs` — stops **only** Mini's Stage 11 private `kaspad` and `miner` if Available RAM drops below **500 MB** or free virtual commit drops below **1.0 GB** (never touches public TN14).
