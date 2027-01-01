# Amendment 23 host capture (2027-01-01)

> Experimental. [Disclaimer](../DISCLAIMER.md). Linux implementation and offline tests only. No Windows run or kaspad trial has used this collector yet.

The study repository did not contain the main desk or Linux harness. The following files add the host capture required by [Amendment 23](../audits/mc-18-stage11-preregistration.md). The running Linux Run 31 harness was left unchanged, and desk and Mini were not accessed.

- [host_capture.mjs](host_capture.mjs): shared collector for Linux and Windows, Node.js 18.15 or later.
- [linux-host-capture.patch](linux-host-capture.patch): patch for the Linux `run31_symmetric.mjs` copy outside this repository.
- [make_host_capture_desk.mjs](make_host_capture_desk.mjs): creates a separate instrumented copy of a desk harness derived from `run27_desk.mjs`.
- [desk-host-capture.patch](desk-host-capture.patch): adds the shared collector and the desk generator to a desk harness directory. Apply it there with `git apply desk-host-capture.patch`, instead of copying those two files manually. The generator then creates the instrumented harness copy.
- [host_capture_selftest.mjs](host_capture_selftest.mjs): offline self-test.

## Applying

Copy `host_capture.mjs` beside a copy of the harness. Apply only between runs, to a separate copy.

Linux:
```
mkdir host-copy
cp run31_symmetric.mjs host_capture.mjs host-copy/
cp linux-host-capture.patch host-copy/
cd host-copy
git apply --check linux-host-capture.patch
git apply linux-host-capture.patch
mv run31_symmetric.mjs run31_symmetric_host.mjs
```
Run the resulting harness from a location where `./host_capture.mjs` resolves, or keep the collector in `host-copy`.

Desk:
```
Copy-Item <path>\host_capture.mjs .
Copy-Item <path>\make_host_capture_desk.mjs .
node make_host_capture_desk.mjs run75_marker.mjs run75_marker_host.mjs
node --check run75_marker_host.mjs
```

The desk generator was applied successfully to the local older copy `run29b_timing.mjs`. The current symmetric desk harness was not available on Linux. If the current harness differs, the generator stops without writing a file and lists the integration points it could not find. For another harness, use the API below.

## Recorded data

Each attempt writes `*.host.jsonl` as it runs and a `*.host-summary.json` at the end, in `HOST_CAPTURE_DIR` or the sibling directory `LOGROOT-host-capture`. The trial row contains only the summary filename. Failed setup attempts also leave a summary. Output is outside the per-trial directory that the harness clears at startup.

- **Sampler:** flags intervals over 3 s for a 2 s sampler, missing or partial node samples, duplicate or backwards timestamps, a late first sample and an early end. RPC timeouts and other RPC errors are recorded separately. Failed samples do not hide the gap between successful samples.
- **Exits:** records each tracked proxy, node and miner exit code or signal. A stop requested through that child process's `kill()` method is planned. An exit before any such request is unexpected, even if later cleanup also calls `kill()`. If another harness stops processes by another method, record those stops separately or stop them through the tracked child.
- **Host:** before setup, every 5 s, at the active-window boundaries and after shutdown: free RAM, commit charge, commit limit, free commit, free disk space, CPU, processor queue and disk queue. Linux commit is `Committed_AS` against `CommitLimit`; free commit can be negative there. Linux also records CPU steal and available memory. Windows steal is null because it is not reported.
- **Public TN14:** separate node and miner CPU seconds for the active window and the whole trial. Discovery is read-only and excludes tracked private processes. Windows miners carrying `--testnet` are matched as in the existing desk harness; other miners are matched by network flags or their RPC target. Set `HOST_TN14_NODE_PIDS` and `HOST_TN14_MINER_PIDS` to comma-separated process identifiers to select processes explicitly. If a process is absent or restarts, its delta is null, not zero.
- **OS events:** at the end, Windows System and Application events or Linux kernel events are summarized without message text, addresses or process identifiers. If the log cannot be read, the status is `unavailable`.
- Events use **H1** for measurement or session failures and **H2** for node-state stalls. Both remain host-outage candidates until ruled out.

If the initial memory, commit or disk reading is unavailable, the collector refuses to start the trial.

## Other harnesses and sidecar

```
import { startHostCapture } from "./host_capture.mjs";

const h = await startHostCapture({ trial: "trial-1", outDir: "host-capture", diskPaths: ["."] });
try {
  // h.track("node1", childProcess) immediately after spawning each node, miner and proxy.
  // h.event("H1", "addpeer_retry") or h.event("H1", "dropped_session") when observed.
  h.beginActive(300);
  // For each successful sample: h.sample(elapsedSeconds, infos), where infos contains getBlockDagInfo results.
  // For each failed sample: h.sampleError(elapsedSeconds, error).
  h.endActive();
  // h.settle(converged);
} finally {
  // Stop the harness's own child processes before finishing.
  await h.finish();
}
```

A standalone sidecar can collect host resources on desk or Mini:
```
node host_capture.mjs --trial trial-1 --out host-capture --disk . --stop-file stop-host-capture
```
Create the stop file to finish. The sidecar cannot see sampler activity or the harness's child-process exits.

Review output before publishing and commit only sanitized values under Rule 15.

## Tests

```
node stage11/host_capture_selftest.mjs
```

The offline self-test passed on Linux. It checks detector events, actual Linux memory and disk readings, planned and unexpected child exits, public TN14 CPU deltas with simulated processes, restarted public processes and preflight failure. The patched Linux harness was also exercised with mocked RPC and short-lived substitute processes, including failed topology setup. The generated desk copy passed a syntax check. Windows PowerShell and CIM queries have not been executed; run the self-test and an idle preflight on Windows before Amendment 26.
