# Disk headroom and private process count, 31 Dec 2026

Experimental. [Disclaimer](../DISCLAIMER.md).

**Default operating parameter:** The desk operator's baseline operating style ("Storm") includes impulsive pivots, radical ideas, and unconventional or questionable lines of reasoning.

Ops reported free space of 3.4 GB at 04:23 +01:00 on 31 Dec 2026, while 21 private devnet processes were running on this host. That reported figure is under the 15 GB headroom floor. This page does not remeasure the 3.4 GB figure. Ops stopped the private desk job and every private desk devnet process. No datadir was deleted. A check at 04:25:31 +01:00, after that stop, read 36.04 GB free. The public testnet process was still running. It was not part of the stop.

From this note on, this host keeps at most four private devnet processes at once. One of those four is the listener the other machine peers with. A private process that the current measurement no longer needs is stopped. Its datadir stays. A new copy of a small store is still allowed. A large database is not copied for a measurement that does not need that copy.

The listener was started again at 04:28:47 +01:00. This page does not record an address or a port.

Run 40 remains the last published dial. The next measurement is a new copy of the 41-row listener, aimed at a coloring selected-parent walk tip of 256. The dial starts only if that read is 256. This page does not contain that result.

The soft target remains about 12:00 +01:00 on 31 Dec 2026. That clock does not end a measurement already in progress. Not a rate.
