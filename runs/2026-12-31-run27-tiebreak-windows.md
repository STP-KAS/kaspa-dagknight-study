# Run 27, tiebreak lines inside six relay windows

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

A re-read of the empty-peer log from runs 20 and 22 through 26. No new process. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

The empty-peer log contains 237 `dk::tiebreak` lines. Every one of them falls inside one of the six windows below. A window starts at that attempt's outgoing connection line and ends at its unorphan line, both inclusive. The copy log contains no `dk::tiebreak` line.

| Run | Window | Unorphaned | Lines |
| --- | --- | ---: | ---: |
| 20 | 02:33:37.600–02:33:38.610 | 36 | 72 |
| 22 | 02:37:25.551–02:37:26.568 | 36 | 18 |
| 23 | 02:41:47.302–02:41:48.310 | 32 | 18 |
| 24 | 02:44:57.906–02:44:58.919 | 36 | 57 |
| 25 | 02:47:35.866–02:47:36.881 | 32 | 54 |
| 26 | 02:49:42.216–02:49:43.234 | 32 | 18 |

72 + 18 + 18 + 57 + 54 + 18 = 237.

On this pin, `consensus/src/processes/dagknight/tie_breaking.rs` logs `m`, then `g(m)` as the integer square root of `m`, then `ell` as the maximum of `g(m)` and `m` divided by 2 in integer arithmetic, then the side count. The next log line is the virtual coloring's blue score and the horizon. The horizon is the minimum of that blue score and `(ell + 2)` squared. The log text calls the blue score a block count.

Every window logged the search `m = 11`, `g(m) = 3`, `ell = 5`, `sides = 2`. Each of those searches logged blue score 14 and horizon 14, a scan of 7 of 14 positions across 2 sides, witness score 14 at ranks 11 and 12, and winner index 0. The counts of that search are 5, 2, 3, 2, 3, and 3. The paired lines match those counts on every row.

The `m = 0`, `g(m) = 0`, `ell = 0`, `sides = 2` searches logged these reference lines:

| Run | Unorphaned | Blue score 6, horizon 4 | Blue score 4, horizon 4 | Blue score 2, horizon 2 |
| --- | ---: | ---: | ---: | ---: |
| 20 | 36 | 3 | 0 | 1 |
| 22 | 36 | 0 | 0 | 1 |
| 23 | 32 | 0 | 0 | 0 |
| 24 | 36 | 3 | 0 | 1 |
| 25 | 32 | 0 | 3 | 0 |
| 26 | 32 | 0 | 0 | 0 |

Each of those reference lines is the next `dk::tiebreak` line after the `m = 0` line. Runs 23 and 26 logged no `m = 0` line. In these six windows, the blue-score-2 reference line is present on each attempt that unorphaned 36 and absent on each attempt that unorphaned 32.

On each of those three blue-score-2 searches, the next lines are a scan of 2 of 2 positions across 2 sides, then two rank-0 sides with witness scores 1 and 2, then the winner. The code logs the sides in index order and the winner is an index into that same order. On runs 20 and 22, index 0 has score 1, index 1 has score 2, and the winner is index 0. On run 24, index 0 has score 2, index 1 has score 1, and the winner is index 1. On all three, the winner is the side with witness score 1.

The line count does not separate those two results. Run 22 logged 18 lines and unorphaned 36. Runs 23 and 26 logged 18 lines and unorphaned 32. Run 25 logged 54 lines and unorphaned 32.

Witness score -1 is the value this code logs when a truncated search is still live at the horizon. Run 20 logged it 6 times. Run 24 logged it 3 times. Runs 22, 23, 25, and 26 logged it 0 times. Run 22 unorphaned 36 with none.

Winner index was 0 on every search in runs 22, 23, and 26. Run 20 had three winners at index 1. Run 24 had one winner at index 2 and two at index 1. Run 25 had one winner at index 1 and unorphaned 32.

Run 20 also logged `m = 1`, `g(m) = 1`, `ell = 1`, `sides = 2`, three times. Run 24 also logged `m = 9`, `g(m) = 3`, `ell = 4`, `sides = 3`, three times. Run 25 also logged `m = 4`, `g(m) = 2`, `ell = 2`, `sides = 2`, three times.

This page does not say the blue-score-2 search caused the unorphan count.
