# Run 29b instrument build note (Amendment 11) and GD node-1 resolve_virtual check

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet only. Not mainnet, not public TN14.

## Run 29b build (built, not yet run)

- Source: a fresh copy of rusty-kaspa@9e26640 in a separate source folder, with its own target folder, so the Run 29 instrumented build and the uninstrumented build are untouched.
- Built 1 Jan 2027, finished about 04:34 Brussels, BUILD_EXIT=0, no warnings. The build ran at below-normal priority, pinned to logical CPUs 16-23 (not used by the desk4 nodes, miners or proxy), with cargo -j 6, while Run 73 was running. desk C: stayed above 24 GB free.
- Binary SHA-256 4CC3CD181546C8A7B62153FD47D0C7B48761B929D796155DFEAC1978C46545E9, 40854016 bytes.
- Diff: [stage11/run29b-instrumentation.diff](run29b-instrumentation.diff) (5 files, 298 added lines).

### What the instrument records

1. **Exclusive timers.** A thread-local stack of timed regions. Each region records inclusive wall and thread-CPU time, and exclusive time = inclusive minus the inclusive time of nested timed regions on the same thread. Regions: resolve_virtual; dagknight() tagged by call site (header processor, virtual processor, other); KColouringLockKey write-lock wait; lock hold.
2. **Thread CPU time** from Windows GetThreadTimes (kernel + user, 100 ns units converted to us), alongside wall time.
3. **Lock waits without threshold.** Every fill_zone_data write-lock acquisition is counted, with wait and hold in log2-microsecond histograms. No per-acquisition lines.
4. **Template staleness without blocking.** At build_block_template() entry, before transaction selection and before the virtual read lock, the instrument snapshots the latest committed virtual parents, the age of that commit, and whether a resolve_virtual is in progress. After the virtual read lock is acquired it records the read-lock wait and whether the parents actually used differ from the snapshot. Counters: requests, requests while resolve_virtual was active, requests whose parents changed while waiting, and both together; histograms of read-lock wait and of commit age at request.
5. **Output volume.** Cumulative summary lines (DKTIMING2) at most every 30 s per node, triggered by instrumented calls. There is no dump at shutdown, so the last partial interval can be missing if the node is killed; the last dump is a lower bound.

### Known limits before any run

- Call-site tagging uses a thread-local set just before each dagknight() call and cleared when read. A dagknight() call reached without a tag is counted as "other".
- GetThreadTimes resolution on Windows is coarse (typically about 15.6 ms per update), so per-call CPU times are quantized; sums over many calls are more reliable than single calls.
- The exclusive subtraction assumes nested regions run on the same thread. Lock hold by another thread shows up as wait on this thread, which is the intended split.
- The template measure compares committed parent sets; it does not record the parents of the block the miner finally produced.
- Not yet checked: agreement between this build and the uninstrumented build. That check comes before Run 29b trials.

## GD node-1 resolve_virtual anomaly (Run 29)

Observation: in the Run 29 GD trials, summed resolve_virtual wall time was 4-6 s on node 1 but 29-41 s on nodes 2 and 3.

Finding: the difference is almost entirely in the settle period after mining stops, not in the active window.

| GD trial | Node | resolve_virtual during active window (ms) | resolve_virtual after active window (ms) | Last log line (Brussels) |
|---|---|---:|---:|---|
| t1 | n1 | 2928 | 1224 | 03:33:06 |
| t1 | n2 | 2194 | 34306 | 03:34:14 |
| t1 | n3 | 2214 | 33111 | 03:34:14 |
| t2 | n1 | 2838 | 3147 | 03:46:45 |
| t2 | n2 | 2333 | 26260 | 03:47:53 |
| t2 | n3 | 1927 | 33202 | 03:47:53 |
| t3 | n1 | 4005 | 370 | 04:00:15 |
| t3 | n2 | 2574 | 29046 | 04:01:32 |
| t3 | n3 | 3294 | 37366 | 04:01:32 |

During the active window node 1 is similar to, or slightly above, nodes 2 and 3.

Topology: node 1 runs with outbound peers disabled and only accepts incoming peers. Nodes 2 and 3 dial node 1 through the delay proxy (node 3 also dials node 2 through the proxy). So node 1 is the hub that receives delayed inbound connections, which matches the "outbound-less hub" idea, but the role alone does not explain the sums.

Block counts show node 1 ahead during GD trials. Last active-window sample, blocks on n1, n2, n3: GD t1 2444, 2023, 2034; GD t2 2354, 2070, 1973; GD t3 2379, 1966, 1886. Nodes 2 and 3 trail node 1 by roughly 300-500 blocks at the end of the active window, so during settle they keep receiving and processing the delayed backlog. Node 1's log goes quiet about 20-25 s after mining stops, while nodes 2 and 3 keep logging until the end of the 90 s settle.

Interpretation: the GD node-1 difference is a settle/catch-up effect on the lagging nodes 2 and 3, combined with whole-log sums that included settle. It is not evidence that node 1 does less resolve_virtual work while mining. Run 29 timer comparisons should use the active window only; the Run 29 report sums covered the whole log, which is listed there as a caveat. Why individual resolve_virtual calls on the lagging nodes take about 100 ms during catch-up is not established.
