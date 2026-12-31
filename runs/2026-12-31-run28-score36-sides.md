# Run 28, the two sides of the blue-score-2 searches

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

A read-only open of the same 41-row store, joined to the three blue-score-2 searches from run 27. No new process. No new mine. Not a rate. One host. Loopback only. Pin `9e266408ab010890f31fb47a17571628010686e4`.

At 03:05:14.188 +01:00 the open reported 41 coloring rows and 41 topology rows. Exactly 2 rows have coloring blue score 36. Exactly 2 rows have a coloring blue-set length of 25. The coloring selected-parent walk is the walk defined in run 19: start at the unique row that no other row names as a coloring selected parent and that has the highest coloring blue score, then follow coloring selected parents. This open found 4 rows that no other row names as a coloring selected parent, one of them at blue score 39, and a walk of 16 rows. This walk is not the consensus virtual selected chain.

At 03:05:38.627 +01:00 a second open of the same store reported `selected_parent_equal=39` and `selected_parent_differ=2`. Both differing rows have coloring blue-set length 25, coloring red-set length 0, and topology blue-set length 23. On both, the coloring parent's topology blue score is 11 and the topology parent's topology blue score is 13. The coloring parent's blue work is lower. No higher work limb was set. The listener was not mining between the two opens.

The three searches are the one blue-score-2 line in each of runs 20, 22, and 24. Each names two rank-0 sides. This read assigned labels 1 and 2 in the order the first search logged them. The labels are not protocol fields. No hash is written down. All three searches name the same two rows, and those rows are the only two coloring-blue-score-36 rows in the store.

| Label | Witness score | On the walk | Coloring blue score | Coloring blues | Coloring reds | Topology blue score | Direct parents | Parent coloring blue scores | Selected parents |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| 1 | 1 | yes | 36 | 25 | 0 | 36 | 3 | 11, 11, 13 | both present, and they differ |
| 2 | 2 | no | 36 | 25 | 0 | 36 | 3 | 11, 11, 13 | both present, and they differ |

The witness score does not change across the three searches. Label 1 is always score 1. Label 2 is always score 2. Runs 20 and 22 log label 1 at index 0 and label 2 at index 1. Run 24 logs label 2 at index 0 and label 1 at index 1. Run 27 recorded the winner as an index into that same order: index 0 on runs 20 and 22, index 1 on run 24. Joined here, that index is label 1 on all three. Label 1 is the row on the walk.

Both rows have the same parent coloring blue scores, so those scores do not separate the two sides. Walk membership does.

Run 19 counted two absent rows of this shape, one on the 16-row walk and one off it. This store has exactly two rows of this shape. This run did not open a fresh peer.

On this pin the winner is the minimum witness score, then the smaller side hash if the scores are equal. These three searches logged scores 1 and 2, so the score decided. This page does not say the blue-score-2 search, the witness score, or the walk membership caused the unorphan count.
