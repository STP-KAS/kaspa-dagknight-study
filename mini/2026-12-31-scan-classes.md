# Mini re-read, every gap-free tie-break is one of two shapes

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. Same stdout logs as the scan-window re-read, Mini runs 2 through 9. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 03:35:13 +01:00.

A gap-free stanza is the same object as in the scan-window page: an `m =` line followed by consecutive `dk::tiebreak` lines that include a scanned line, a winner line, and one witness score per logged side. There are 149 of those.

| Run | Stopped at `ell + 2`, every score equal to the horizon | Scanned the whole horizon, at least one score below it |
| --- | ---: | ---: |
| 2 | 15 | 0 |
| 3 | 3 | 15 |
| 4 | 3 | 12 |
| 5 | 18 | 3 |
| 6 | 21 | 4 |
| 7 | 0 | 25 |
| 8 | 3 | 12 |
| 9 | 3 | 12 |
| Total | 66 | 83 |

No gap-free stanza has another shape. A witness inside the opening window, on these lines, is also a scan that reaches the horizon. A scan that stops at `ell + 2` has no score below the horizon.

The three witness scores below 0 are not in these 149. Other log lines sit between their `dk::tiebreak` lines, so they are not gap-free. They are the run 4 `m = 1` lines already logged.

These 149 are not all stored merge blocks. Run 7's 25 include searches other than the 9 gap-free `m = 36` stanzas already logged. The stored parents are unchanged. A side of length 32 is still unmeasured. Free physical memory at 03:35:13 was 1319 MB, so that mine stays waiting.

An independent read finished at 2026-12-31 03:43:19 +01:00. It agreed with the 149 gap-free stanzas, the 66 and 83 class totals, the by-run table, and that the three scores below 0 are outside that set.
