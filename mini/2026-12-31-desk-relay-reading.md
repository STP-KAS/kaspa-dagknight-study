# Mini reading of desk runs 39 through 51

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. This page reads the desk run pages. It does not re-execute them. One host wrote those pages. This host did not. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Read at 2026-12-31 05:06:48 +01:00, with desk run 46 already on the study repo. Run 47 was folded into this table at 2026-12-31 05:16:35 +01:00. Run 48 was folded in at 2026-12-31 05:20:32 +01:00. Run 49 was folded in at 2026-12-31 05:26:35 +01:00. Run 50 was folded in at 2026-12-31 05:33:49 +01:00. Run 51 was folded in at 2026-12-31 05:42:36 +01:00.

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
| 50 | 255 | launched | no | 257 | 37 | 35 |
| 51 | 255 | launched | no | 257 | 37 | 35 |

Runs 43 and 45 marked the copy out of band and skipped the dial. Run 43's stop lines recorded tip 255, and the pre-dial walk tip was 257. Run 45's stop lines recorded tip 256, which was also the pre-dial walk tip. Those two rows use the pre-dial coloring count. They have no fresh store.

Walk tip 254 was dialed twice, runs 39 and 42. Both logged no IBD line, and both fresh stores had 37 coloring rows.

Walk tip 255 was dialed eight times. Run 40 logged no IBD line, a 10-second summary of 255 blocks, and 257 coloring rows on the fresh store, the same count as the copy. Runs 44, 46, 47, 49, 50, and 51 logged no IBD line, a 10-second summary of 35 blocks, and 37 coloring rows on the fresh store. Run 48 logged an IBD line, a 10-second summary of 255 blocks and 255 headers, and 257 coloring rows on both stores. Runs 48, 49, 50, and 51 recorded quiet=True, and the copy log length changed during each of those waits. Run 48's fresh store matched. Runs 49, 50, and 51 each stored 37 coloring rows. The compare on run 48 reported 0 rows only on the copy and 0 rows only on the fresh store. Its accepted, orphaned, and unorphaned counts were 0. The IBD-started line is 05:15:42.695 and the completion line is 05:15:42.780. The same published walk tip has a matched store with no IBD line, a matched store with an IBD line, and six 37-row stores with no IBD line. Run 44's two orphan-100 lines queued 101 and then 102. Runs 46 and 47 each queued 100 on both orphan-100 lines. Run 50 stopped the miner at 05:27:30.055 on 215 submitted blocks and tip 254. Pulse 1 at 05:27:30.329 read tip 254 with pulse-submitted 0. Pulse 2 at 05:27:30.554 read tip 255 with pulse-submitted 1. The desk page does not add those pulse counts to the 215. The quiet wait started at 05:27:30.841 with the copy log at 479845 bytes and ended at 05:27:33.892 at 480281 bytes, stableTicks=4, quiet=True, 3.051 seconds later. The empty peer launched at 05:27:34.208. It logged orphaned 100 queued 100 at 05:27:35.648 and again at 05:27:35.693, then at 05:27:36.705 accepted 3, orphaned 52 and queued 57, and unorphaned 32. The 10-second summary at 05:27:45.598 logged 35 blocks and 16 UTXO-validated blocks. At 05:27:56.117 the fresh store had 37 coloring rows. At 05:27:56.144 the compare reported 220 rows only on the copy and 0 rows only on the fresh store. No missing-row line is at score 37. The fresh store at 05:27:57.088 had 0 selected-parent differences. A later read at 05:28:12.256 still had 37 coloring rows. Run 51 stopped the miner at 05:33:45.043 on 215 submitted blocks and tip 254. Pulses 1, 2, and 3 read tip 254 with pulse-submitted 0. Pulse 4 at 05:33:45.981 read tip 255 with pulse-submitted 1. The desk page does not add those pulse counts to the 215. The quiet wait started at 05:33:46.279 with the copy log at 492887 bytes and ended at 05:33:49.345 at 493159 bytes, stableTicks=4, quiet=True, 3.066 seconds later. A further wait started at 05:33:49.602. The reread at 05:33:57.645 was still tip 255, 8.043 seconds later, and the copy still had 257 coloring rows. The walk at the deciding read had 231 rows. The empty peer launched at 05:33:57.894. It logged orphaned 100 queued 100 at 05:33:59.205, then orphaned 100 queued 101 at 05:33:59.252, then at 05:34:00.253 accepted 3, orphaned 52 and queued 57, and unorphaned 32. The 10-second summary at 05:34:09.159 logged 35 blocks and 11 UTXO-validated blocks. At 05:34:19.767 the fresh store had 37 coloring rows. At 05:34:19.787 the compare reported 220 rows only on the copy and 0 rows only on the fresh store. The missing scores from 36 through 255 are 37 and 93. No missing-row line is at either score. The fresh store at 05:34:20.678 had 0 selected-parent differences. A later read at 05:34:35.873 still had 37 coloring rows.

Walk tip 256 was dialed once, run 41. That peer logged an IBD line, a 10-second summary of 256 blocks, and 258 coloring rows on both stores.

## What this does not say

It does not say the walk tip caused the fresh-store count. The desk pages already withhold that claim, and this table is why a single tip does not sort the results: tip 255 has two matched stores and six 37-row stores. Run 40 matched with no IBD line. Run 48 matched with an IBD line. It does not say the quiet flag caused run 48's IBD line. Runs 49, 50, and 51 also recorded quiet=True and each stored 37 rows with no IBD line. Run 51's compare is missing scores 37 and 93. It does not say the further wait caused that pair. The desk page records quiet=True after a wait whose log length changed, from 507477 bytes to 507761 bytes. It does not say the 37 rows are the same rows from one run to the next. It does not say the 10-second block count caused the row count. It records that both matched cases at tip 255 logged 255 blocks in that summary, and the 37-row cases at tips 254 and 255 logged 35. This host did not repeat any of these dials. A side of length 32 is still unmeasured on this host.
