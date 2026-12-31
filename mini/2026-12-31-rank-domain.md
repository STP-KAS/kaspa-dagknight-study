# Mini re-read, the tie-break keeps rank m and rank m+1 only

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. Same logs as the scan-window re-read. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Counted at 2026-12-31 03:28:44 +01:00. A complete stanza is the same shape as in the scan-window page: a scanned line, a winner line, and one score per logged side.

## What this pin does

`RankSearcher` returns the smallest width `m` at which any side qualifies. The caller then keeps the sides that qualified at that width. Sides that missed it are tried once more, at `m + 1`. A side that qualifies there is added. A side that does not qualify at `m` or at `m + 1` is not in the tie-break. This is a reading of `rank` in `protocol.rs` on this pin. It is not a new parent choice.

## Ranks on the complete max-m stanzas

| Run | m | Complete stanzas | Rank list, sorted | What that is |
| --- | ---: | ---: | --- | --- |
| 2 | 11 | 12 | 11, 12 | `m` and `m + 1` |
| 5 | 19 | 3 | 19, 19 | both at `m` |
| 5 | 19 | 12 | 19, 20 | `m` and `m + 1` |
| 6 | 29 | 12 | 29, 30 | `m` and `m + 1` |
| 9 | 33 | 12 | 33, 33, 33 | all at `m` |
| 8 | 34 | 12 | 34, 34, 34 | all at `m` |
| 7 | 36 | 9 | 36, 36, 36 | all at `m` |
| 4 | 39 | 12 | 39, 40, 40 | one at `m`, two at `m + 1` |
| 3 | 94 | 12 | 94, 94, 94 | all at `m` |

Runs 2, 5, and 6 log two sides. The third chain is outside this domain. The side-identity re-read already said that chain is the longest one on those runs. This page does not re-pair the hashes. It records that every logged rank is `m` or `m + 1`, which is the domain the function keeps.

Runs 3, 7, 8, and 9 log three sides, all at `m`. Run 4 logs three sides, and the two at `m + 1` are the ones the extra pass can add. The stored selected parent on run 4 is the max-work parent, blue score 40, which is that `m + 1` rank. The lower-work runs never log a third rank.

Run 5's split of 3 and 12 is the same 15 stanzas as the scan-window page. All 15 still have both scores at 22 and scanned 11 of 22. The run 5 page already separated the both-rank-19 copies from the rank-19-and-20 copies.

## What this does not say

It does not say why a chain first qualifies at a given width. It does not say the missing chain would have lost a wider search. Largest side 31 stored a lower-work parent with two tie-break sides. Largest side 33 stored the max-work parent with three tie-break sides, all at `m`. A side of length 32 is still unmeasured. The joiner was still the solo chain at 03:26:21. Free physical memory at 03:28:44 was 1405 MB, so that measurement stays waiting.

An independent read finished at 2026-12-31 03:34:04 +01:00. It agreed with every rank list in the table, including the run 5 split of 3 and 12.
