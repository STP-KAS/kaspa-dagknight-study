# Proxy per-direction stats extension and 300 ms sanity check

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet on desk only.

Amendment 13 asks the delay proxy stats endpoint to report, per link and per direction, chunk count, byte count, current in-flight chunks, max in-flight chunks and the maximum scheduled wait, and asks the harness to sample it every 2 s. It also says the delay logic must stay as is.

## Change

`delay_proxy_stats_win.mjs` is a copy of `delay_proxy_win.mjs` with counters added. The scheduling lines are unchanged: each chunk gets `targetAt = max(lastDeliverAt, now + sampleDelay())`, the same FIFO rule and the same `setTimeout` delivery. Added:

- a per-direction map keyed by `listenPort->targetPort` (dialer toward listener) and `targetPort->listenPort` (listener toward dialer);
- counters for chunks, bytes, current in-flight, max in-flight and max scheduled wait;
- `inFlight`, `t_ms` and `dirs` in the `/stats` JSON. The existing `p50_ms`, `p95_ms`, `p99_ms`, `max_ms`, `totalChunks`, `totalBytes` and `maxInFlight` fields are kept.

One incidental edit: the 4-part link parser now falls back if the target port is missing. The harness passes 4-part links, so this does not apply.

`run29b_timing.mjs` is a copy of `run29_timing.mjs` that starts the stats proxy and writes `proxy_series.json` with one sample about every 2 s during the active window. The harness file is not committed because it contains local paths.

Direction keys on desk4:

| Key | Meaning |
|---|---|
| 26115->26111 | node 2 toward node 1 |
| 26111->26115 | node 1 toward node 2 |
| 26116->26111 | node 3 toward node 1 |
| 26111->26116 | node 1 toward node 3 |
| 26215->26211 | node 3 toward node 2 |
| 26211->26215 | node 2 toward node 3 |

## Sanity run

One short desk4 DK trial at 300 ms with the uninstrumented binary, 60 s active (active_s 61), 30 s settle, started 06:23 Brussels on 1 Jan 2027. It is a harness check, not a result, and is not added to any count.

| | p50 ms | p95 ms | max ms |
|---|---:|---:|---:|
| Sanity, stats proxy, 300 ms | 304.3 | 340.1 | 345 |
| Run 73, original proxy, 300 ms, 10 trials | 304.8 to 305.6 | 340.6 to 341.2 | 345 |

The maximum is identical. p50 and p95 are 0.5 to 1.3 ms below the Run 73 range. With 15% jitter the scheduled delay is uniform from 255 to 345 ms, so the expected p50 is 300 ms and the expected p95 is 340.5 ms; a 60 s sample sits slightly low by sampling variation. Nothing moved toward a larger delay, which is what a queueing change would produce. The trial converged in 1641 ms, with 0 panics and 0 errors.

Per-direction samples: 30 samples over the active window. At t = 60.8 s, bytes node 1 toward node 2 were 254014 and node 2 toward node 1 were 169167; node 1 toward node 3 were 268022 and node 3 toward node 1 were 137837. The direct node 2 to node 3 link carried almost nothing (2 chunks one way, 0 the other), so on desk4 traffic between nodes 2 and 3 goes through node 1. Current in-flight chunks per direction stayed between 0 and 3 at the end, and max in-flight per direction was 9 to 12.

**Reading:** the stats extension did not change the delay distribution in any way this short check can see. Run 29b uses the stats proxy.
