// Per-link copy of delay_proxy_stats_win.mjs. The original proxy is unchanged.
// Usage: node delay_proxy_perlink_win.mjs <delay_ms> <jitter_pct> <statsPort> <listenHost:listenPort:targetHost:targetPort> [...]
// LINK_DELAYS: JSON object of directed link labels to delays in ms.
// LINK_DELAYS_FILE: path to a JSON file with the same object, or { "delays_ms": { ... } }.
import net from "node:net";
import http from "node:http";
import { FORWARD, REVERSE, LABELS, readLinkConfig, summarize, sanitize } from "./perlink_delays.mjs";

function fatal(message) {
  console.error("PERLINK_PROXY_ERROR " + sanitize(message));
  process.exit(1);
}
process.on("uncaughtException", (e) => fatal(e?.code || e?.message || "unexpected error"));

let configured;
let baseDelayMs, jitterPct, statsPort;
try {
  baseDelayMs = Number(process.argv[2] || 500);
  jitterPct = Number(process.argv[3] || 15);
  if (process.argv[3] === "0") jitterPct = 0;
  statsPort = Number(process.argv[4]); if (!process.argv[4] || !Number.isInteger(statsPort) || statsPort < 1) throw new Error("A valid stats listener setting is required");
  if (!Number.isFinite(jitterPct) || jitterPct < 0 || jitterPct > 100) throw new Error("Invalid jitter percentage");
  configured = readLinkConfig(process.env, baseDelayMs, false);
} catch (e) {
  fatal(e.message);
}

const links = process.argv.slice(5).map((s) => {
  const parts = s.split(":");
  if (parts.length === 2) {
    return { listenHost: "127.0.0.1", listenPort: Number(parts[0]), targetHost: "127.0.0.1", targetPort: Number(parts[1]) };
  }
  return { listenHost: parts[0], listenPort: Number(parts[1]), targetHost: parts[2], targetPort: parts[3] === undefined ? Number(parts[1]) : Number(parts[3]) };
});
if (links.length !== FORWARD.length) fatal("Exactly three proxy links are required, in order n1 to n2, n2 to n3, n3 to n1");

const waitSamples = [];
let totalChunks = 0, totalBytes = 0, inFlight = 0, maxInFlight = 0;
let preflight = { complete: false, running: false, dirs: {} };

function newEntry(key) {
  return { chunks: 0, bytes: 0, inFlight: 0, maxInFlight: 0, maxWait: 0, configured_ms: configured[key], measured: [] };
}
const dirStats = new Map(LABELS.map((k) => [k, newEntry(k)]));

function sampleDelay(key) {
  const base = configured[key];
  if (base <= 0) return 0;
  const span = base * (jitterPct / 100);
  return Math.max(0, base + (Math.random() * 2 - 1) * span);
}

function pipeDelayed(src, dst, key, probe = false) {
  const ds = probe ? preflightEntries.get(key) : dirStats.get(key);
  let lastDeliverAt = 0;
  const timers = new Set();
  src.on("data", (chunk) => {
    const now = performance.now();
    const targetAt = Math.max(lastDeliverAt, now + sampleDelay(key));
    lastDeliverAt = targetAt;
    const waitMs = Math.max(0, targetAt - now);
    if (!probe) {
      totalChunks++;
      totalBytes += chunk.length;
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      if (waitSamples.length < 200000) waitSamples.push(waitMs);
    }
    ds.chunks++;
    ds.bytes += chunk.length;
    ds.inFlight++;
    ds.maxInFlight = Math.max(ds.maxInFlight, ds.inFlight);
    ds.maxWait = Math.max(ds.maxWait, +waitMs.toFixed(1));
    const t = setTimeout(() => {
      timers.delete(t);
      if (!probe) inFlight--;
      ds.inFlight--;
      if (ds.measured.length < 200000) ds.measured.push(performance.now() - now);
      if (!dst.destroyed && dst.writable) dst.write(chunk);
    }, waitMs);
    timers.add(t);
  });
  // TCP can deliver an end before a delayed chunk; delay the end as the original proxy does.
  const cleanup = () => {
    for (const t of timers) {
      clearTimeout(t);
      if (!probe) inFlight--;
      ds.inFlight--;
    }
    timers.clear();
  };
  src.on("end", () => {
    const waitMs = Math.max(0, lastDeliverAt - performance.now() + 1);
    setTimeout(() => { if (!dst.destroyed) dst.end(); }, waitMs);
  });
  src.on("error", cleanup);
  src.on("close", cleanup);
}

let preflightEntries = new Map();

function attach(client, keyIndex, targetHost, targetPort, probe = false) {
  client.setNoDelay(true);
  const upstream = net.connect(targetPort, targetHost);
  upstream.setNoDelay(true);
  // Buffer client data until the upstream connection exists, chiefly for the initial connection.
  pipeDelayed(client, upstream, FORWARD[keyIndex], probe);
  pipeDelayed(upstream, client, REVERSE[keyIndex], probe);
  const kill = () => { client.destroy(); upstream.destroy(); };
  client.on("error", kill);
  upstream.on("error", kill);
  client.on("close", () => { if (probe) upstream.destroy(); });
  return upstream;
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve(server.address().port);
    });
  });
}

for (let i = 0; i < links.length; i++) {
  const l = links[i];
  const srv = net.createServer((client) => attach(client, i, l.targetHost, l.targetPort, false));
  srv.on("error", (e) => fatal("listener failed for link " + FORWARD[i] + " (" + (e.code || "error") + ")"));
  srv.listen(l.listenPort, l.listenHost);
}

function connect(port) {
  return new Promise((resolve, reject) => {
    const s = net.connect(port, "127.0.0.1");
    s.setNoDelay(true);
    s.once("connect", () => resolve(s));
    s.once("error", () => reject(new Error("preflight connection failed")));
  });
}

function nextData(socket, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => done(new Error("preflight probe timed out")), timeoutMs);
    function done(err, data) {
      clearTimeout(timer);
      socket.removeListener("data", onData);
      socket.removeListener("close", onClose);
      if (err) reject(err); else resolve(data);
    }
    const onData = (data) => done(null, data);
    const onClose = () => done(new Error("preflight connection closed"));
    socket.on("data", onData);
    socket.on("close", onClose);
  });
}

async function probeDirection(i, reverse, samples) {
  const label = reverse ? REVERSE[i] : FORWARD[i];
  const sockets = new Set();
  let acceptPeer;
  const peerReady = new Promise((r) => { acceptPeer = r; });
  const target = net.createServer((s) => {
    s.setNoDelay(true);
    sockets.add(s);
    s.on("error", () => {});
    acceptPeer(s);
  });
  const relay = net.createServer((client) => {
    sockets.add(client);
    const up = attach(client, i, "127.0.0.1", target.address().port, true);
    sockets.add(up);
  });
  const values = [];
  try {
    await listen(target, 0);
    const relayPort = await listen(relay, 0);
    const client = await connect(relayPort);
    sockets.add(client);
    client.on("error", () => {});
    // Send one unmeasured handshake to know both connections are established.
    // The upstream connection is opened when the relay accepts the client.
    let peerTimer;
    const peer = await Promise.race([
      peerReady,
      new Promise((_, reject) => { peerTimer = setTimeout(() => reject(new Error("preflight connection timed out")), 5000); }),
    ]).finally(() => clearTimeout(peerTimer));
    // Wait until the relay's own connection to the target is writable.
    await new Promise((r) => setTimeout(r, 50));
    const sender = reverse ? peer : client;
    const receiver = reverse ? client : peer;
    const timeoutMs = Math.max(5000, configured[label] * 3 + 2000);
    for (let n = 0; n < samples; n++) {
      const payload = Buffer.from("probe-" + n + "\n");
      const got = nextData(receiver, timeoutMs);
      const start = performance.now();
      sender.write(payload);
      let data = await got;
      // Small probes should arrive as one chunk; collect the rest if the stream splits.
      let chunks = [data];
      while (Buffer.concat(chunks).length < payload.length) {
        data = await nextData(receiver, timeoutMs);
        chunks.push(data);
      }
      const elapsed = performance.now() - start;
      if (!Buffer.concat(chunks).equals(payload)) throw new Error("preflight probe content mismatch on " + label);
      chunks = [];
      values.push(elapsed);
    }
    return values;
  } finally {
    for (const s of sockets) s.destroy();
    await Promise.all([relay, target].map((s) => new Promise((r) => s.close(() => r()))));
  }
}

async function runPreflight(samples) {
  if (preflight.running) throw new Error("preflight already running");
  preflight = { complete: false, running: true, dirs: {} };
  preflightEntries = new Map(LABELS.map((k) => [k, newEntry(k)]));
  const jobs = [];
  for (let i = 0; i < links.length; i++) {
    for (const reverse of [false, true]) {
      const label = reverse ? REVERSE[i] : FORWARD[i];
      // Parallel connections shorten the check while keeping enough samples for a stable median
      // under ±15% jitter. Each connection sends one probe at a time.
      const connections = Math.min(7, samples);
      const parts = Array.from({ length: connections }, (_, j) =>
        probeDirection(i, reverse, Math.floor(samples / connections) + (j < samples % connections ? 1 : 0)));
      jobs.push(Promise.all(parts).then((r) => {
        preflight.dirs[label] = { configured_ms: configured[label], ...summarize(r.flat()) };
      }));
    }
  }
  const results = await Promise.allSettled(jobs);
  preflight.running = false;
  if (results.some((r) => r.status === "rejected")) {
    throw new Error("preflight failed: " + results.filter((r) => r.status === "rejected").map((r) => sanitize(r.reason?.message)).join("; "));
  }
  preflight.complete = true;
  return snapshot();
}

function snapshot() {
  const dirs = {};
  for (const [k, d] of dirStats) {
    const m = summarize(d.measured);
    const { measured, ...rest } = d;
    dirs[k] = { ...rest, measured_samples: m.samples, p50_ms: m.p50_ms, p95_ms: m.p95_ms };
  }
  const all = summarize(waitSamples);
  return {
    baseDelayMs, jitterPct, configured_delays_ms: { ...configured },
    inFlight, maxInFlight, totalChunks, totalBytes,
    p50_ms: all.p50_ms ?? -1, p95_ms: all.p95_ms ?? -1,
    max_ms: waitSamples.length ? +waitSamples.reduce((a, b) => Math.max(a, b), 0).toFixed(1) : -1,
    t_ms: Date.now(), dirs, preflight,
  };
}

const statsServer = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://127.0.0.1");
    let body;
    if (req.method === "GET" && u.pathname === "/stats") {
      body = snapshot();
    } else if (req.method === "POST" && u.pathname === "/preflight") {
      const samples = Number(u.searchParams.get("samples") || 31);
      if (!Number.isInteger(samples) || samples < 1 || samples > 200) throw new Error("Invalid preflight sample count");
      body = await runPreflight(samples);
    } else {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "not found" }));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  } catch (e) {
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: sanitize(e.message) }));
  }
});
statsServer.on("error", (e) => fatal("stats listener failed (" + (e.code || "error") + ")"));
statsServer.listen(statsPort, "127.0.0.1");
