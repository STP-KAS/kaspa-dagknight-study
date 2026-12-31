# Which chain each tie-break side is

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. This is a re-read, on 2026-12-31 at 01:29 +01:00, of the listener logs from Mini runs 2 through 7. Free physical memory at that minute was 1689 MB. Free disk was 338.96 GB. The solo joiner and the public node were still up. Not two machines. Not a rate. No hash is written on this page.

Pin `9e266408ab010890f31fb47a17571628010686e4`. The runs themselves are already logged. This page only adds which isolated chain each logged side belongs to.

## How the pairing was done

The listener is the process that mined the longest chain. Dialer B is the first dialer. Dialer C is the second dialer. That is the same order as the run tables.

Before each run's restart, each process log has a sequence of UTXO-validated blocks. On runs 2, 4, and 5 that sequence is parent-linked, and its length equals the stop count. The first block of the sequence is that chain's first block. The last block is that chain's tip.

The merge-second tie-break on the listener names each side by an identifier and a rank and a witness score. On these six searches, each identifier equals the first block of one isolated chain. The selected-parent line immediately after that tie-break names one selected parent and two other parents. Those three hashes are the three tips. Winning rank is still the side's rank. It is not the tip's blue score. The pairing is by the blocks, not by setting those two numbers equal.

A tie-break list is the sides that qualify at the minimum rank or at the next integer. Tips that share a next-chain-ancestor are already one side before that filter. These searches have three distinct first blocks, one per chain. A chain whose first block is missing from the side list is a chain that did not enter that list. This page does not record the per-side vote bit, so it does not separate a failed qualification from any other reason the list omits that first block. It does record that the omitted chain's tip is still one of the three parents.

## Count-exact runs

Run 2, search at 00:13:39.196. Chains 13, 11, and 11. `m = 11`, `g(m) = 3`, `ell = 5`, sides 2. Logged `g(11) = 3` is `floor(sqrt(11))`. The dyadic width whose square reaches 11 is 4. Logged `ell` is 5, which is `floor(11/2)`, and `max(4, 5)` is also 5. Dialer B's first block is rank 11, score 14. Dialer C's first block is rank 12, score 14. Score 14 equals the reference length, so both sides are unwitnessed. The winner is dialer B's first block. The selected parent is dialer B's tip. The other two parents are the listener's tip and dialer C's tip. The chain of 13 is not a tie-break side.

Run 5, search at 00:35:12.664. Chains 21, 18, and 18. `m = 19`, sides 2. Dialer B's first block is rank 19, score 22. Dialer C's first block is rank 20, score 22. Both scores equal the reference length. The winner is dialer B's first block. The selected parent is dialer B's tip. The other two parents are dialer C's tip and the listener's tip. The chain of 21 is not a tie-break side.

Run 4, search at 00:22:57.541. Chains 40, 35, and 35. `m = 39`, sides 3. Dialer C's first block is rank 39, score 41. The listener's first block is rank 40, score 1. Dialer B's first block is rank 40, score 41. The winner is the listener's first block. The selected parent is the listener's tip. The other two parents are the two tips at length 35. Score 1 is the witness. The two scores of 41 equal the reference length.

## Same shape, with a count gap

Run 6, search at 00:39:27.971. Stop counts 31, 26, and 26. The listener sequence has 31 UTXO lines. Dialer C has 26. Dialer B has 25 lines against a stop count of 26. `m = 29`, sides 2. The two side identifiers are the first blocks of the dialer B sequence and the dialer C sequence, ranks 29 and 30, both scores 32. The winner is the first block of the dialer B sequence. The selected parent is the last block of that 25-line sequence. The listener's first block is not a side. The listener's last block is one of the other parents. This page does not explain the missing dialer B line.

Run 7, first search at 00:46:43.042. Stop counts 36, 32, and 32. The listener sequence has 36 UTXO lines. Dialer C has 32. Dialer B has 31 lines against a stop count of 32. `m = 36`, sides 3. All three first blocks are sides, all at rank 36. The listener's score is 1. The two dialer scores are 37. The winner is the listener's first block. The selected parent is the listener's tip. The other two parents are the two dialer tips, using the last block of dialer B's 31-line sequence. Later copies in that same second are not this row.

Run 3, search at 00:19:38.435. Stop counts 90, 80, and 80. Both dialer sequences have 80 UTXO lines. The listener sequence has 89 lines against a stop count of 90, and those 89 are parent-linked. `m = 94`, sides 3. All three first blocks are sides, all at rank 94. The listener's score is 1. Both dialer scores are 91. The winner is the listener's first block. The selected parent is the last block of the listener's 89-line sequence. The other two parents are the two dialer tips.

## What this does and does not show

On the two count-exact lower-work merges, largest side 13 and largest side 21, and on the run 6 re-read at largest side 31, the longest chain is outside the tie-break and the selected parent is a shorter chain's tip. On the count-exact max-work merge at largest side 40, and on the run 7 and run 3 re-reads at 36 and 90, every chain is in the tie-break and the score-1 side is the longest chain. A red list is still not required for either result. Run 4 and run 6 both have a red list of length 0.

The two shorter chains do not cast a joint vote that the log shows. At 13, 21, and 31 they are the only two sides, both unwitnessed, and the equal-score rule picks one of them. At 36, 40, and 90 the longest chain is in the list and a witness picks it. This page does not call that boundary a rate, and it does not move the published bracket. The change from a lower-work parent to a max-work parent, for this from-genesis shape, still sits between largest side 31 and largest side 36.
