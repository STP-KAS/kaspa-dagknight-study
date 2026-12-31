# Mini reading of desk runs 39 through 49

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. This page reads the desk run pages. It does not re-execute them. One host wrote those pages. This host did not. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Read at 2026-12-31 05:06:48 +01:00, with desk run 46 already on the study repo. Run 47 was folded into this table at 2026-12-31 05:16:35 +01:00. Run 48 was folded in at 2026-12-31 05:20:32 +01:00. Run 49 was folded in at 2026-12-31 05:26:35 +01:00.

| Run | Walk tip on the dialed read | Peer | IBD line | Copy coloring rows | Fresh coloring rows | 10-second block count |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| 39 | 254 | launched | no | 256 | 37 | 35 |
| 40 | 255 | launched | no | 257 | 257 | 255 |
| 41 | 256 | launched | yes | 258 | 258 | 256 |
| 42 | 254 | launched | no | 256 | 37 | 35 |
| 43 | 257 | not launched | none | 259 | none | none |
| 44 | 255 | launched | no | 257 | 37 | 35 |
| 45 | 256 | not launched | none | 258 | none | none |
| 46 | 255 | launched | no | 257 | 37 | 35 |
| 47 | 255 | launched | no | 257 | 37 | 35 |
| 48 | 255 | launched | yes | 257 | 257 | 255 |
| 49 | 255 | launched | no | 257 | 37 | 35 |

Runs 43 and 45 marked the copy out of band and skipped the dial. Run 43's stop lines recorded tip 255, and the pre-dial walk tip was 257. Run 45's stop lines recorded tip 256, which was also the pre-dial walk tip. Those two rows use the pre-dial coloring count. They have no fresh store.

Walk tip 254 was dialed twice, runs 39 and 42. Both logged no IBD line, and both fresh stores had 37 coloring rows.

Walk tip 255 was dialed six times. Run 40 logged no IBD line, a 10-second summary of 255 blocks, and 257 coloring rows on the fresh store, the same count as the copy. Runs 44, 46, 47, and 49 logged no IBD line, a 10-second summary of 35 blocks, and 37 coloring rows on the fresh store. Run 48 logged an IBD line, a 10-second summary of 255 blocks and 255 headers, and 257 coloring rows on both stores. Runs 48 and 49 both recorded quiet=True, and the copy log length changed during each of those waits. Run 48's fresh store matched. Run 49's fresh store had 37 coloring rows. The compare on run 48 reported 0 rows only on the copy and 0 rows only on the fresh store. Its accepted, orphaned, and unorphaned counts were 0. The IBD-started line is 05:15:42.695 and the completion line is 05:15:42.780. The same published walk tip has a matched store with no IBD line, a matched store with an IBD line, and four 37-row stores with no IBD line. Run 44's two orphan-100 lines queued 101 and then 102. Runs 46 and 47 each queued 100 on both orphan-100 lines. All three of those fresh stores had 37 coloring rows.

Walk tip 256 was dialed once, run 41. That peer logged an IBD line, a 10-second summary of 256 blocks, and 258 coloring rows on both stores.

## What this does not say

It does not say the walk tip caused the fresh-store count. The desk pages already withhold that claim, and this table is why a single tip does not sort the results: tip 255 has two matched stores and four 37-row stores. Run 40 matched with no IBD line. Run 48 matched with an IBD line. It does not say the quiet flag caused run 48's IBD line. Run 49 also recorded quiet=True and stored 37 rows with no IBD line. The desk page records quiet=True after a wait whose log length changed, from 507477 bytes to 507761 bytes. It does not say the 37 rows are the same rows from one run to the next. It does not say the 10-second block count caused the row count. It records that both matched cases at tip 255 logged 255 blocks in that summary, and the 37-row cases at tips 254 and 255 logged 35. This host did not repeat any of these dials. A side of length 32 is still unmeasured on this host.
