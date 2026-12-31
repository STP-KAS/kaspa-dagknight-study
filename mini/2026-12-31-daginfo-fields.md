# Mini reading of getBlockDagInfo on this pin

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

No new mine. One host. Not two machines. Not a rate. Pin `9e266408ab010890f31fb47a17571628010686e4`. Recorded at 2026-12-31 06:38:59 +01:00.

On this pin, `get_block_dag_info_call` fills one response from more than one consensus call. `block_count`, `header_count`, and `virtual_daa_score` come from one stats result. `tip_hashes` come from a tips call. `sink` comes from a sink call. Those calls are joined. `virtual_parent_hashes` come from a virtual-parent call after that join.

The healed read recorded at 06:36:45 had block counts 69, 47, and 69 and one sink string. On each process in that read, the virtual DAA equaled that process's block count. This page does not say the separate calls caused the 47. The script prints the sink flag after the block-count triple has stayed unchanged, and the flag still only compares sink strings. The script's synced value is a different call.

## What this does not say

It does not say `block_count` is the selected-chain length. It does not say a later read will show the same split. It does not say the joined calls are one snapshot.
