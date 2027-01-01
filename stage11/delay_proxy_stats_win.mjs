// Bidirectional FIFO delaying TCP proxy with HTTP /stats telemetry (Windows/Linux Node.js).
// Run 29b stats extension (Amendment 13): adds per-link, per-direction chunk/byte/in-flight counters.
// Delay logic is unchanged from delay_proxy_win.mjs.
// Usage: node delay_proxy_stats_win.mjs <delay_ms> <jitter_pct> <statsPort> <listenHost:listenPort:targetHost:targetPort> [...]
import net from "node:net";
import http from "node:http";

const baseDelayMs = Number(process.argv[2] || 500);
const jitterPct = Number(process.argv[3] || 15);
const statsPort = Number(process.argv[4] || 26199);
const links = process.argv.slice(5).map((s) => {
  const parts = s.split(":");
  if (parts.length === 2) {
    return { listenHost: "127.0.0.1", listenPort: Number(parts[0]), targetHost: "127.0.0.1", targetPort: Number(parts[1]) };
  }
  return { listenHost: parts[0], listenPort: Number(parts[1]), targetHost: parts[2], targetPort: parts[3] === undefined ? Number(parts[1]) : Number(parts[3]) };
});

const waitSamples = [];
let totalChunks = 0, totalBytes = 0, inFlight = 0, maxInFlight = 0;
const dirStats = new Map(); // key -> {chunks, bytes, inFlight, maxInFlight, maxWait}
// Rule 15: stats output uses neutral link labels, never local port numbers.
// Link order is the proxy argument order. In the symmetric harness that is n1->n2, n2->n3, n3->n1.
const neutralForward = ["n1_to_n2", "n2_to_n3", "n3_to_n1"];
const neutralReverse = ["n2_to_n1", "n3_to_n2", "n1_to_n3"];

function dirEntry(key) {
  if (!dirStats.has(key)) dirStats.set(key, { chunks: 0, bytes: 0, inFlight: 0, maxInFlight: 0, maxWait: 0 });
  return dirStats.get(key);
}

function sampleDelay() {
  if (baseDelayMs <= 0) return 0;
  const span = baseDelayMs * (jitterPct / 100);
  return Math.max(0, baseDelayMs + (Math.random() * 2 - 1) * span);
}

function pipeDelayed(src, dst, key) {
  const ds = dirEntry(key);
  let lastDeliverAt = 0;
  const timers = new Set();
  src.on("data", (chunk) => {
    const now = performance.now();
    const targetAt = Math.max(lastDeliverAt, now + sampleDelay());
    lastDeliverAt = targetAt;
    const waitMs = Math.max(0, targetAt - now);
    totalChunks++;
    totalBytes += chunk.length;
    inFlight++;
    if (inFlight > maxInFlight) maxInFlight = inFlight;
    ds.chunks++;
    ds.bytes += chunk.length;
    ds.inFlight++;
    if (ds.inFlight > ds.maxInFlight) ds.maxInFlight = ds.inFlight;
    if (waitMs > ds.maxWait) ds.maxWait = waitMs;
    if (waitSamples.length < 200000) waitSamples.push(waitMs);
    const t = setTimeout(() => {
      timers.delete(t);
      inFlight--;
      ds.inFlight--;
      if (!dst.destroyed && dst.writable) dst.write(chunk);
    }, waitMs);
    timers.add(t);
  });
  const cleanup = () => {
    for (const t of timers) { clearTimeout(t); inFlight--; ds.inFlight--; }
    timers.clear();
  };
  src.on("end", () => {
    const waitMs = Math.max(0, lastDeliverAt - performance.now() + 1);
    const t = setTimeout(() => { timers.delete(t); if (!dst.destroyed) dst.end(); }, waitMs);
    timers.add(t);
  });
  src.on("error", cleanup);
  dst.on("error", cleanup);
  dst.on("close", cleanup);
}

links.forEach(({ listenHost, listenPort, targetHost, targetPort }, linkIdx) => {
  const srv = net.createServer((client) => {
    const upstream = net.connect(targetPort, targetHost);
    pipeDelayed(client, upstream, neutralForward[linkIdx] || ("link_" + linkIdx + "_forward"));
    pipeDelayed(upstream, client, neutralReverse[linkIdx] || ("link_" + linkIdx + "_reverse"));
    const kill = () => { client.destroy(); upstream.destroy(); };
    client.on("error", kill);
    upstream.on("error", kill);
  });
  srv.listen(listenPort, listenHost);
});

http.createServer((req, res) => {
  const sorted = [...waitSamples].sort((a, b) => a - b);
  const q = (p) => sorted.length ? +sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))].toFixed(1) : 0;
  const dirs = {};
  for (const [k, v] of dirStats) dirs[k] = { ...v, maxWait: +v.maxWait.toFixed(1) };
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({
    baseDelayMs, jitterPct, totalChunks, totalBytes, inFlight, maxInFlight,
    p50_ms: q(0.5), p95_ms: q(0.95), p99_ms: q(0.99), max_ms: q(1.0),
    t_ms: Date.now(), dirs,
  }));
}).listen(statsPort, "127.0.0.1");
