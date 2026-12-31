# Mini reading of the selected-parent function on this pin

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. This page reads the pinned source. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Read at 2026-12-31 07:27:09 +01:00.

`dagknight` takes the parents of one block and returns one selected parent. While more than one parent remains, it groups them by chain ancestor. If every parent falls in one group, it does not rank that level. If more than one group shares the best rank, it calls `tie_break`. If one group is best, it keeps that group. The returned parent is the last remaining one.

`tie_break` scores each side by the start of its suffix-witness chain. The lowest score wins. A side that is still live at the cut is scored below every measured start. Equal scores are ordered by the side's chain-ancestor hash, ascending. The witness window in this text is `ell + 2`. The scan length is the smaller of `(ell + 2)` squared and the reference length.

That order is the tie-break among rank groups. It is not the hash flag on the later block in the equal-short heals. Those heals already recorded a coloring selected parent whose blue work was below another parent's blue work, at equal shorts 26 and at equal shorts 27. This page does not say which branch of `dagknight` ran for those blocks. It does not attach an `m =` line to them.

## What this does not say

It does not say the chain-ancestor hash order is the hash flag measured on those later blocks. It does not say a later build of this function has the same comparisons.
