# Mini re-read, the tie-break picks the lower score, then the smaller hash

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. The same stdout logs as the scan-classes page, Mini runs 2 through 9, three processes each. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 04:57:38 +01:00.

On this pin the tie-break keeps the side with the lowest witness score. Equal scores keep the smaller side hash. `Hash` orders the raw bytes, and the log prints those bytes in that order, so the smaller logged hash is that comparison. The logged index is that side's place in the side list.

A gap-free stanza is the same object as on the scan-classes page: an `m =` line, then only `dk::tiebreak` lines through the winner, with a reference line, a scanned line whose second number is the horizon, and one witness score per logged side. There are 149 of those. The logged winner matches the rule on all 149. The logged index matches that side's place on all 149. None differ.

83 of the 149 have a unique minimum score. That is the full-horizon set already counted, each with one score of 1. On 80 of those 83 the winning hash is not the smallest side hash, so the score decides. On the other 3 the score-1 side is also the smallest hash.

The other 66 share one minimum. That is the stop class: both scores equal the horizon, and every one of these 66 has two sides. The hash comparison decides all 66. The winner is the first listed side on 46 of them and the second listed side on 20. List order is not the rule.

## Where the horizon cap binds

Every `m =` line in these logs also has a reference line. There are 180. On each one the logged horizon equals the smaller of F and `(ell + 2)` squared, using the logged `ell`. None differ. On 177 the horizon equals F, so the square is at least F. On 3 the square is smaller than F.

Those 3 are one process in run 4, each at `m = 1`, `ell = 1`, F of 36 blocks, horizon 9, scanned 9. The square of `ell + 2` is 9. Two list the scores as -1 then 9. One lists them as 9 then -1. The winner index is the place of the -1 score: 0, 0, and 1. A foreign line sits before each winner, so these 3 are outside the 149. The same comparison matches them. A score of -1 is what this pin logs when the reference was cut and the witness start is inside the opening window.

## The other complete lines

29 further stanzas have a reference line, a scanned line, one score per declared side, and a winner, with a foreign line before that winner. The 3 cap lines are part of those 29. The comparison matches on all 29.

Two `m =` lines are outside that set. One, run 7 at `m = 36` with 3 sides declared, has two side lines, F of 37, horizon 37, and a scanned line of 37, and the next `m =` line arrives before a third side line and before a winner. One, run 7 at `m = 0` with 2 sides declared, has one side line, score 1, then a reference of F 2 and horizon 2, then a winner whose logged index is 2. The scanned line, 2 of 2, sits after that winner. Before the next `m =` line that stretch also has two more side lines and a second winner. This page does not assign either line a result under the rule.

An independent read agreed. This sentence was written at 2026-12-31 05:16:35 +01:00. It agreed: 180 `m =` lines, 149 gap-free stanzas, 83 unique minima, 66 ties, 0 winner mismatches, 0 index mismatches, 80 of the 83 unique winners not the smallest hash, tied indexes 46 at 0 and 20 at 1, 0 horizon mismatches, and the 3 run-4 cap lines with the scores above. It placed the same two run-7 lines outside that set: the `m = 36` line with no winner, and the `m = 0` line whose first winner precedes its scanned line.

## What this does not say

It does not name a side. It does not change a stored parent. It does not say the smaller hash is the max-work parent. The one-score page left the tied side unnamed. These 66 name the rule and still do not name the parent. A side of length 32 is still unmeasured. Free physical memory at 04:56:30 was 1163 MB, so that mine stays waiting. At 04:58:39 the joiner was the same process, block count 270, virtual DAA 270, not synced, mempool 0, and the connected-peer list was empty. The other host's devnet port did not accept a connection at 04:57:38.
