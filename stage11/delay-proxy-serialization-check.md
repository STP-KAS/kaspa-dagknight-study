# Stage 11 harness check: does the delay proxy serialize delivery? (read-only)

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet only. No extra nodes were started; Run 73 kept running.

## Hypothesis

The growing block-count gap at 500 ms between node 1 and nodes 2 and 3 might come from the delay proxy itself. If the proxy delayed messages serially on each connection (for example, waiting out the delay before reading the next chunk, or holding a single in-flight buffer), its throughput would be bounded by chunk size divided by delay. That would produce a gap that grows with delay and does not depend on the engine, which matches the observed pattern.

## What the proxy source does

File: the desk delay proxy used by the Stage 11 harness (SHA-256 947C5DB0F795EE632EEA5D436F6C1EF6284209231CCAE39C2A42ED7158BA5F1F). Read in full.

- Each connection has two directions, each handled by its own delayed pipe.
- On every `data` event the pipe computes `targetAt = max(lastDeliverAt, now + sampleDelay())`, stores it as `lastDeliverAt`, and schedules a `setTimeout` for `targetAt - now`. The handler returns immediately. It does not wait before reading the next chunk.
- The source socket is never paused, and there is no single in-flight buffer. Many chunks can be waiting on timers at once; the proxy counts them (`inFlight`, `maxInFlight`).
- `max(lastDeliverAt, ...)` only preserves order: a chunk is never delivered before the chunk that arrived before it. With jitter of plus or minus 15%, a later chunk can be pushed back only to the delivery time of an earlier chunk, by at most the jitter span.
- The destination write does not check backpressure, but that does not delay reading from the source.

**Conclusion from code:** the delay is applied per chunk in a pipeline (each chunk gets its own timer), not serially. There is no throughput bound of chunk size divided by delay in this design. The hypothesis is not supported.

## What the delay statistics show

The recorded wait is `targetAt - now`, the time from chunk arrival at the proxy to scheduled delivery. It includes any push-back from order preservation, but not time spent before the proxy reads the chunk.

| Setting | p50 | p95 | max |
|---|---:|---:|---:|
| 500 ms, plus or minus 15% (Run 73 500 ms trials, and earlier 500 ms runs) | about 513 to 517 ms | about 568 to 569 ms | 575 ms |
| 300 ms, plus or minus 15% (Run 73 300 ms trials) | about 305 ms | about 341 ms | 345 ms |

The maximum equals the configured delay plus 15% (575 ms and 345 ms). If chunks were queued behind earlier chunks, some waits would exceed the jitter range. They do not. This is consistent with pipelined delivery and no queue build-up inside the proxy.

Limit: the harness records only p50, p95 and max of the wait, not `maxInFlight`, chunk counts or byte counts. So in-flight depth is not directly observed.

## Status of the growing 500 ms lag

The lag remains unexplained. The proxy-serialization hypothesis does not explain it. Other candidates remain open, for example relay scheduling under delayed round trips, or how blockCount reflects blocks received through different paths. No harness artifact has been identified.

## Fixed-proxy rerun

Not pre-registered. The condition for it was a serial proxy, and the proxy is pipelined. A rerun with a changed proxy would not be justified by this check. If a later measurement shows queueing (for example `maxInFlight` or waits above the jitter range), that decision can be revisited.
