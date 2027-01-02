// Amendment 30 relay-recording copy of delay_proxy_stats_win.mjs (DRAFT).
// The FIFO delay behaviour is unchanged: same delay sampling, same per-chunk scheduling, same writes.
// Added, only when A30_RELAY_LOG_DIR is set:
// - relay_chunks.jsonl: every delivered chunk with direction, proxy receive time, forward (write) time and size.
// - relay_blocks_proxy.jsonl: every full block message decoded from the P2P stream, with the direction,
//   the time the proxy finished receiving it and the time the proxy finished forwarding it.
// - relay_proxy_decode_status.json: per-direction decode status and message counts.
// Times are Unix epoch milliseconds from Date.now() on the proxy host, the same clock the harness uses
// for wall times. Output uses neutral direction labels only, never addresses or ports.
// Usage: node delay_proxy_a30.mjs <delay_ms> <jitter_pct> <statsPort> <listenHost:listenPort:targetHost:targetPort> [...]
import net from "node:net";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { DirectionDecoder } from "./relay_decode_a30.mjs";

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

// ---- A30 recording ----
const LOG_DIR = process.env.A30_RELAY_LOG_DIR || null;
let chunkStream = null, blockStream = null;
const decodeStatus = {};
const liveDecoders = [];
if (LOG_DIR) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  chunkStream = { write: (s) => fs.appendFileSync(path.join(LOG_DIR, "relay_chunks.jsonl"), s) };
  blockStream = { write: (s) => fs.appendFileSync(path.join(LOG_DIR, "relay_blocks_proxy.jsonl"), s) };
}
const dirEnds = (key) => { const [a, , b] = key.split("_"); return { sender: a, receiver: b }; };
function writeStatus() {
  if (!LOG_DIR) return;
  for (const k of Object.keys(decodeStatus)) delete decodeStatus[k];
  for (const { key, decoder } of liveDecoders) {
    const st = decodeStatus[key] || (decodeStatus[key] = { connections: 0, messages: 0, block_messages: 0, gzip_messages: 0, errors: 0, undecoded_connections: 0 });
    st.connections++;
    st.messages += decoder.messages; st.block_messages += decoder.blocks; st.gzip_messages += decoder.gzipMessages; st.errors += decoder.errors;
    st.pending_delivery_blocks = (st.pending_delivery_blocks || 0) + (decoder.waitingBlocks ? decoder.waitingBlocks.length : 0);
    if (decoder.state !== "frames") st.undecoded_connections++;
  }
  try { fs.writeFileSync(path.join(LOG_DIR, "relay_proxy_decode_status.json"), JSON.stringify(decodeStatus, null, 1)); } catch {}
}

function pipeDelayed(src, dst, key, connId) {
  const ds = dirEntry(key);
  let lastDeliverAt = 0;
  const timers = new Set();
  // recording state for this direction of this connection
  let recvBytes = 0, fwdBytes = 0;
  const pending = []; // chunks not yet forwarded: {end, recvWall, fwdWall|null}
  const waitingBlocks = []; // decoded blocks whose last byte is not yet forwarded
  let decoder = null;
  if (LOG_DIR) {
    decoder = new DirectionDecoder((m) => {
      if (!m.blocks.length) return;
      for (const h of m.blocks) {
        const rec = { dir: key, ...dirEnds(key), conn: connId, hash: h, proxy_recv_wall_ms: Date.now(), recv_end_byte: recvBytes, proxy_fwd_wall_ms: null };
        // already forwarded? (delivery happens after delay, so normally not)
        const done = pending.length === 0 || fwdBytes >= recvBytes;
        if (done) { rec.proxy_fwd_wall_ms = Date.now(); blockStream.write(JSON.stringify(rec) + "\n"); }
        else waitingBlocks.push(rec);
      }
    });
  }
  src.on("data", (chunk) => {
    const now = performance.now();
    const recvWall = Date.now();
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
    let entry = null;
    if (LOG_DIR) {
      recvBytes += chunk.length;
      entry = { end: recvBytes, recvWall, size: chunk.length, fwdWall: null };
      pending.push(entry);
      decoder.feed(chunk);
    }
    const t = setTimeout(() => {
      timers.delete(t);
      inFlight--;
      ds.inFlight--;
      if (!dst.destroyed && dst.writable) dst.write(chunk);
      if (LOG_DIR && entry) {
        const fwdWall = Date.now();
        entry.fwdWall = fwdWall;
        fwdBytes = Math.max(fwdBytes, entry.end);
        while (pending.length && pending[0].fwdWall !== null) pending.shift();
        chunkStream.write(JSON.stringify({ dir: key, ...dirEnds(key), conn: connId, bytes: entry.size,
          proxy_recv_wall_ms: entry.recvWall, proxy_fwd_wall_ms: fwdWall }) + "\n");
        for (let i = waitingBlocks.length - 1; i >= 0; i--) {
          if (waitingBlocks[i].recv_end_byte <= fwdBytes) {
            const rec = waitingBlocks.splice(i, 1)[0];
            rec.proxy_fwd_wall_ms = fwdWall;
            blockStream.write(JSON.stringify(rec) + "\n");
          }
        }
      }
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
  if (LOG_DIR) { decoder.waitingBlocks = waitingBlocks; liveDecoders.push({ key, decoder }); }
}

let connSeq = 0;
links.forEach(({ listenHost, listenPort, targetHost, targetPort }, linkIdx) => {
  const srv = net.createServer((client) => {
    const connId = ++connSeq;
    const upstream = net.connect(targetPort, targetHost);
    pipeDelayed(client, upstream, neutralForward[linkIdx] || ("link_" + linkIdx + "_forward"), connId);
    pipeDelayed(upstream, client, neutralReverse[linkIdx] || ("link_" + linkIdx + "_reverse"), connId);
    const kill = () => { client.destroy(); upstream.destroy(); };
    client.on("error", kill);
    upstream.on("error", kill);
  });
  srv.listen(listenPort, listenHost);
});

http.createServer((req, res) => {
  // Flush decoder status over loopback; Windows terminates the proxy without running signal handlers.
  if (req.url === "/a30-flush-status") {
    writeStatus();
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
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

if (LOG_DIR) {
  const flushAndExit = () => { writeStatus(); process.exit(0); };
  process.on("SIGTERM", flushAndExit);
  process.on("SIGINT", flushAndExit);
  setInterval(writeStatus, 5000).unref();
}
