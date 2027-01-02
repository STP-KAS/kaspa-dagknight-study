// Amendment 30 harness (DRAFT): derived from run76_a28_v21.mjs (Amendment 29). Plan item "arm:mode:trial:delay:block:position".
// Changes for A30: fixed 900 s settle for every trial, per-second samples in active and settle,
// per-second A30PROC processed-block counter parsed from node logs, same log level for all arms,
// binary hash check against the committed A30 hashes before every trial.
// Run 30: interleaved desk4 DK 300/500 ms (copy of run27_desk.mjs). Plan item "arm:mode:trial:delay".
// Run 27: Stage 11 desk core-count test (Windows Node.js port of run25_stage10.mjs).
// Usage: node run27_desk.mjs <plan>   plan items: "<arm>:<mode>:<trial>" comma separated
//   arm = desk4 | desk6 | unpinned
import { spawn } from "node:child_process";
import { startHostCapture } from "./host_capture.mjs";
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import http from "node:http";
import readline from "node:readline";
import zlib from "node:zlib";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const PLAN = (process.argv[2] || "").split(",").filter(Boolean).map((s) => {
  const [arm, mode, trial, delay, block, position] = s.split(":");
  return { arm, mode, trial: Number(trial), delay: delay ? Number(delay) : null, block: block ? Number(block) : null, position: position ? Number(position) : null };
});
const DELAY_ENV_MS = Number(process.env.DELAY_MS || 500);
const ACTIVE_SEC = Number(process.env.ACTIVE_SEC || 300);
const SETTLE_MS = Number(process.env.SETTLE_MS || 90000);

const BASE = "C:\\Users\\<user>\\dk-devnet\\stage11";
const KASPAD = process.env.KASPAD_EXE || "C:\\Users\\<user>\\dk-devnet\\src\\rusty-kaspa\\target\\release\\kaspad.exe";
const KASPAD_V21 = process.env.KASPAD_V21_EXE || "C:\\Users\\<user>\\dk-devnet\\bin\\kaspad-v21.exe";
const MINER = "C:\\kaspa\\kaspa-miner\\kaspa-miner.exe";
// A30: relay-recording copy of delay_proxy_stats_win.mjs (same FIFO delay behaviour), placed next to this harness.
const PROXY = process.env.A30_PROXY || path.join(path.dirname(fileURLToPath(import.meta.url)), "delay_proxy_a30.mjs");
const HELPER = BASE + "\\win_proc_helper_a27.py";
const STOP_FILE = "C:\\Users\\<user>\\dk-devnet-desk-stage11.stop";
const OUT_JSONL = process.env.OUT_JSONL || (BASE + "\\run27_desk.jsonl");
const LOGROOT = process.env.LOGROOT || (BASE + "\\run27-logs");

const ADDRS = [
  "<devnet-address>",
  "<devnet-address>",
  "<devnet-address>",
];

// Bitmasks for i7-13700K (24 logical CPUs: 0..15 P-cores, 16..23 E-cores)
const LAYOUTS = {
  desk4: { node: [0x00000F, 0x0000F0, 0x000F00], miner: [0x00F000, 0x00F000, 0x00F000], proxy: 0x00F000 },
  desk6: { node: [0x00003F, 0x000FC0, 0x03F000], miner: [0xFC0000, 0xFC0000, 0xFC0000], proxy: 0xFC0000 },
};

import os from "node:os";
import { execFileSync } from "node:child_process";
// Public TN14 processes on desk: identified by command line containing testnet-suffix 14 and no --devnet. Read-only CPU sampling.
function findTn14() {
  const ps = "Get-CimInstance Win32_Process -Filter 'Name=''kaspad.exe'' or Name=''kaspa-miner.exe''' | ForEach-Object { $_.ProcessId.ToString() + '|' + $_.Name + '|' + $_.CommandLine }";
  const out = execFileSync("powershell", ["-NoProfile", "-Command", ps], { encoding: "utf8" });
  const node = [], miner = [];
  for (const line of out.split(/\r?\n/)) {
    const [pid, name, ...rest] = line.split("|");
    const cmd = rest.join("|");
    if (!pid || !cmd) continue;
    if (/--devnet/.test(cmd)) continue;
    if (!/--testnet\b/.test(cmd)) continue;
    if (name.toLowerCase() === "kaspad.exe" && !/--netsuffix[= ]14\b/.test(cmd)) continue;
    (name.toLowerCase() === "kaspad.exe" ? node : miner).push(Number(pid));
  }
  return { node, miner };
}
async function bgCpu(p) {
  const sum = async (arr) => { let t = 0; for (const pid of arr) t += ((await winHelper.getInfo(pid)).cpu_ms || 0); return t / 1000; };
  return { node: await sum(p.node), miner: await sum(p.miner) };
}
function bgDelta(a, b) { return +(b - a).toFixed(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A30 (ops2 17f1066 item 2): a failed or missing CPU read is null, never 0.
function cpuRead(x) {
  if (!x || x.ok === false) return null;
  const v = x.cpu_ms;
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}
// busy_at_fixed_time is CPU-based. true if a node is known not quiet; false only if all three are
// known quiet; otherwise unknown (null).
function busyFromQuiet(q) {
  if (!Array.isArray(q) || q.length !== 3) return null;
  if (q.some((v) => v === false)) return true;
  if (q.every((v) => v === true)) return false;
  return null;
}

function sha256File(path) {
  return crypto.createHash("sha256").update(fs.readFileSync(path)).digest("hex").toUpperCase();
}
// A30: committed binary hashes. The manifest is written by build_a30_diag.ps1 and committed before launch.
const HASH_MANIFEST = process.env.A30_HASH_MANIFEST || (BASE + "\\a30-binary-hashes.json");
const A30_PREFLIGHT = process.env.A30_PREFLIGHT === "1";
function loadManifest() {
  if (!fs.existsSync(HASH_MANIFEST)) throw new Error("A30_HASH_MANIFEST_MISSING: " + HASH_MANIFEST);
  return JSON.parse(fs.readFileSync(HASH_MANIFEST, "utf8").replace(/^\uFEFF/, ""));
}
function checkBinaryHashes(mode, when) {
  const man = loadManifest();
  const exe = mode === "DK21" ? KASPAD_V21 : KASPAD;
  const expected = String(mode === "DK21" ? man.kaspad_v21_diag_sha256 : man.kaspad_base_diag_sha256 || "").toUpperCase();
  const actual = sha256File(exe);
  const ok = expected.length === 64 && actual === expected;
  const rec = { when, mode, expected, actual, ok };
  console.log("A30_BINARY_HASH_CHECK", JSON.stringify(rec));
  if (!ok) throw new Error("A30_BINARY_HASH_MISMATCH: " + JSON.stringify(rec));
  return rec;
}

const LAUNCH_HASHES = {
  harness_sha256: sha256File(fileURLToPath(import.meta.url)),
  collector_sha256: sha256File(BASE + "\\host_capture.mjs"),
  helper_sha256: sha256File(HELPER),
  kaspad_sha256: sha256File(KASPAD),
  kaspad_v21_sha256: fs.existsSync(KASPAD_V21) ? sha256File(KASPAD_V21) : null,
  miner_sha256: sha256File(MINER),
};


class WinProcHelper {
  constructor() {
    this.proc = spawn("python", [HELPER], { stdio: ["pipe", "pipe", "inherit"] });
    this.rl = readline.createInterface({ input: this.proc.stdout });
    this.queue = [];
    this.rl.on("line", (line) => {
      const cb = this.queue.shift();
      if (cb) { try { cb(JSON.parse(line)); } catch { cb({ ok: false }); } }
    });
  }
  call(obj) {
    return new Promise((resolve) => {
      this.queue.push(resolve);
      this.proc.stdin.write(JSON.stringify(obj) + "\n");
    });
  }
  setAff(pid, mask) { return this.call({ op: "set_aff", pid, mask }); }
  getInfo(pid) { return this.call({ op: "get_info", pid }); }
  close() { try { this.proc.kill(); } catch {} }
}

const winHelper = new WinProcHelper();

function httpJson(port, requestPath = "/stats") {
  return new Promise((resolve) => {
    const req = http.get({ host: "127.0.0.1", port, path: requestPath }, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => { try { resolve(JSON.parse(d)); } catch { resolve({}); } });
    });
    req.on("error", () => resolve({}));
    req.setTimeout(3000, () => { req.destroy(); resolve({}); });
  });
}

class RpcClient {
  constructor(url) { this.url = url; this.id = 1; this.pending = new Map(); }
  async connect() {
    for (let i = 0; i < 60; i++) {
      try {
        await new Promise((resolve, reject) => {
          const ws = new WebSocket(this.url);
          this.ws = ws;
          ws.onopen = () => resolve();
          ws.onerror = (e) => reject(e);
          ws.onmessage = (ev) => {
            const msg = JSON.parse(ev.data.toString());
            const p = this.pending.get(msg.id);
            if (p) {
              this.pending.delete(msg.id);
              if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
              else p.resolve(msg.params);
            }
          };
        });
        return;
      } catch { await sleep(250); }
    }
    throw new Error("RPC timeout: " + this.url);
  }
  call(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { try { this.ws?.close(); } catch {} }
}

// A30: relay and node-side block records, written with trial-local block labels only (no hashes).
// Sources:
// - relay_blocks_proxy.jsonl from delay_proxy_a30.mjs: full block messages seen on each proxy direction,
//   with proxy receive and forward wall times. Forward time is when the block reached the receiving node
//   (loopback), i.e. the relay arrival time at that node.
// - relay_chunks.jsonl: every delivered TCP chunk with direction, receive and forward times, size.
// - node stdout logs: "Accepted ... <hash> via relay|submit block" lines. These are written by the node's
//   block event logger after relay/submit processing; they are batched, and a batched line names only one
//   representative block, so per-block acceptance is partial. They are labelled as acceptance events.
// - node stdout logs: "Dagknight selected candidate: <hash>" debug lines (DK arms), a node-side record of
//   sink-search candidates with the log timestamp.
// Node JSON wRPC did not deliver blockAdded notifications in a local check (subscribe requests got no
// reply), so node-side processing times come from these log lines and the per-second A30PROC counter.
function writeRelayRecords(baseDir, wallSettle0, wallStart) {
  const labels = new Map();
  let seq = 0;
  const label = (h) => { h = String(h).toLowerCase(); if (!labels.has(h)) labels.set(h, ++seq); return labels.get(h); };
  const malformed = {};
  const readJsonl = (f, kind) => {
    if (!fs.existsSync(f)) return null;
    malformed[kind] = 0;
    const out = [];
    for (const l of fs.readFileSync(f, "utf8").split("\n").filter((l) => l.trim())) {
      try {
        const v = JSON.parse(l);
        if (v && typeof v === "object" && !Array.isArray(v)) out.push(v);
        else malformed[kind]++;
      } catch { malformed[kind]++; }
    }
    return out;
  };
  const phaseOf = (w) => (w < wallStart ? "setup" : w < wallSettle0 ? "active" : "settle");
  const summary = { proxy_block_records: 0, proxy_chunk_records: 0, node_acceptance_events: 0, node_dk_candidate_events: 0,
    proxy_block_records_settle: 0, decode_status: null, missing: [] };
  const pb = readJsonl(baseDir + "\\relay_blocks_proxy.jsonl", "blocks");
  const blockOut = [];
  if (pb === null) summary.missing.push("relay_blocks_proxy.jsonl");
  for (const x of pb || []) {
    const fwd = x.proxy_fwd_wall_ms;
    blockOut.push({ block_label: label(x.hash), dir: x.dir, sender: x.sender, receiver: x.receiver, conn: x.conn,
      proxy_recv_wall_ms: x.proxy_recv_wall_ms, proxy_fwd_wall_ms: fwd,
      proxy_delay_ms: fwd !== null && fwd !== undefined ? fwd - x.proxy_recv_wall_ms : null,
      arrival_t_ms_from_settle_start: fwd !== null && fwd !== undefined ? fwd - wallSettle0 : null,
      phase: phaseOf(fwd ?? x.proxy_recv_wall_ms) });
  }
  summary.proxy_block_records = blockOut.length;
  summary.proxy_block_records_settle = blockOut.filter((x) => x.phase === "settle").length;
  const pc = readJsonl(baseDir + "\\relay_chunks.jsonl", "chunks");
  if (pc === null) summary.missing.push("relay_chunks.jsonl");
  const chunkOut = (pc || []).map((x) => ({ ...x, phase: phaseOf(x.proxy_fwd_wall_ms ?? x.proxy_recv_wall_ms),
    t_ms_from_settle_start: (x.proxy_fwd_wall_ms ?? x.proxy_recv_wall_ms) - wallSettle0 }));
  summary.proxy_chunk_records = chunkOut.length;
  try { summary.decode_status = JSON.parse(fs.readFileSync(baseDir + "\\relay_proxy_decode_status.json", "utf8")); } catch { summary.missing.push("relay_proxy_decode_status.json"); }

  const nodeEvents = [];
  const candEvents = [];
  const reAcc = /^(\S+ \S+) .*Accepted (?:block ([0-9a-f]{64})|(\d+) blocks \.\.\.([0-9a-f]{64})(?:, (\d+) via relay and (\d+) via submit block| via (relay|submit block)))/;
  const reCand = /^(\S+ \S+) .*Dagknight selected candidate: ([0-9a-f]{64})/;
  for (const i of [1, 2, 3]) {
    let txt = "";
    for (const f of [baseDir + "\\n" + i + ".log", baseDir + "\\n" + i + ".log.gz"]) {
      if (fs.existsSync(f)) { txt = f.endsWith(".gz") ? zlib.gunzipSync(fs.readFileSync(f)).toString("utf8") : fs.readFileSync(f, "utf8"); break; }
    }
    for (const line of txt.split("\n")) {
      let m = reAcc.exec(line);
      if (m) {
        const wall = Date.parse(m[1].replace(" ", "T"));
        const single = Boolean(m[2]);
        const h = m[2] || m[4];
        let via = null, relayCount = null, submitCount = null;
        if (m[5] !== undefined) { relayCount = Number(m[5]); submitCount = Number(m[6]); via = "relay_and_submit"; }
        else if (single) { via = / via relay/.test(line) ? "relay" : "submit"; }
        else { via = m[7] === "relay" ? "relay" : "submit"; }
        const count = single ? 1 : Number(m[3]);
        nodeEvents.push({ node: "n" + i, wall_ms: wall, t_ms_from_settle_start: wall - wallSettle0, phase: phaseOf(wall),
          blocks_in_line: count, batched: !single, representative_block_label: label(h), via,
          relay_count: relayCount ?? (via === "relay" ? count : via === "submit" ? 0 : null),
          submit_count: submitCount ?? (via === "submit" ? count : via === "relay" ? 0 : null) });
        continue;
      }
      m = reCand.exec(line);
      if (m) {
        const wall = Date.parse(m[1].replace(" ", "T"));
        candEvents.push({ node: "n" + i, wall_ms: wall, t_ms_from_settle_start: wall - wallSettle0, phase: phaseOf(wall), candidate_label: label(m[2]) });
      }
    }
  }
  summary.malformed_proxy_block_lines = malformed.blocks || 0;
  summary.malformed_proxy_chunk_lines = malformed.chunks || 0;
  summary.node_acceptance_events = nodeEvents.length;
  summary.node_dk_candidate_events = candEvents.length;
  // candidate changes per node: consecutive candidate lines with a different candidate
  let candChanges = 0;
  for (const i of [1, 2, 3]) {
    const ev = candEvents.filter((e) => e.node === "n" + i);
    for (let j = 1; j < ev.length; j++) if (ev[j].candidate_label !== ev[j - 1].candidate_label) { ev[j].changed = true; candChanges++; }
  }
  summary.node_dk_candidate_changes = candChanges;
  fs.writeFileSync(baseDir + "\\relay_blocks.jsonl", blockOut.map((x) => JSON.stringify(x)).join("\n") + (blockOut.length ? "\n" : ""));
  fs.writeFileSync(baseDir + "\\relay_chunks_labelled.jsonl", chunkOut.map((x) => JSON.stringify(x)).join("\n") + (chunkOut.length ? "\n" : ""));
  fs.writeFileSync(baseDir + "\\node_block_events.jsonl", nodeEvents.map((x) => JSON.stringify(x)).join("\n") + (nodeEvents.length ? "\n" : ""));
  fs.writeFileSync(baseDir + "\\node_dk_candidates.jsonl", candEvents.map((x) => JSON.stringify(x)).join("\n") + (candEvents.length ? "\n" : ""));
  // raw proxy block log holds block hashes; remove it after labelling (chunks hold no hashes)
  try { fs.rmSync(baseDir + "\\relay_blocks_proxy.jsonl", { force: true }); } catch {}
  fs.writeFileSync(baseDir + "\\relay_records_summary.json", JSON.stringify(summary, null, 1));
  return summary;
}

let hostCapture = null;
async function runOne(arm, mode, trial, delayArg) {
  fs.mkdirSync(LOGROOT, { recursive: true });
  hostCapture = await startHostCapture({
    trial: String(arm + "_" + mode + "_t" + trial),
    outDir: process.env.HOST_CAPTURE_DIR || LOGROOT + "-host-capture",
    diskPaths: [LOGROOT],
  });
  let hostStatus = "failed";
  try {
    const hostResult = await runOneWithHostCapture(arm, mode, trial, delayArg);
    hostStatus = hostResult && hostResult.ok === false ? "failed" : "completed";
    return hostResult;
  } catch (error) {
    hostCapture.event("H1", hostCapture.detector ? "trial_exception" : "setup_or_trial_exception");
    throw error;
  } finally {
    await hostCapture.finish(hostStatus);
    hostCapture = null;
  }
}

async function runOneWithHostCapture(arm, mode, trial, delayArg) {
  const DELAY_MS = delayArg || DELAY_ENV_MS;
  if (fs.existsSync(STOP_FILE)) {
    throw new Error("Disk guard stop file present: " + STOP_FILE);
  }
  const isDk = (mode === "DK" || mode === "DK21");
  const override = isDk
    ? "C:\\Users\\<user>\\dk-devnet\\override-dk.json"
    : BASE + "\\override-gd.json";
  const nodeExe = mode === "DK21" ? KASPAD_V21 : KASPAD;
  // A30: identical node log level in every arm, fixed to debug (ops2 audit 11988b2).
  const A30_REQUIRED_LOGLEVEL = "debug";
  if (process.env.NODE_LOGLEVEL && process.env.NODE_LOGLEVEL !== A30_REQUIRED_LOGLEVEL) {
    throw new Error("A30_LOGLEVEL_MISMATCH: NODE_LOGLEVEL=" + process.env.NODE_LOGLEVEL + " but every arm must run at " + A30_REQUIRED_LOGLEVEL);
  }
  if (process.env.V21_LOGLEVEL) {
    throw new Error("A30_LOGLEVEL_MISMATCH: V21_LOGLEVEL is set; every arm must use one log level");
  }
  const nodeLogLevel = A30_REQUIRED_LOGLEVEL;
  const trialId = process.env.A30_TRIAL_ID || (mode + "_t" + trial);
  const hashChecks = [checkBinaryHashes(mode, "before_launch")];
  const tag = arm + "_" + mode.toLowerCase() + "_" + DELAY_MS + "ms_t" + trial;
  // A30: one directory per trial_id, so LOGROOT is exactly the analyzer's --series-dir
  // (LOGROOT/<trial_id>/settle_series.json and LOGROOT/<trial_id>/a30proc_series.json).
  if (!/^[A-Za-z0-9_.-]+$/.test(trialId)) throw new Error("A30_TRIAL_ID_INVALID: " + trialId);
  const baseDir = LOGROOT + "\\" + trialId;
  const seriesDir = baseDir;
  fs.rmSync(baseDir, { recursive: true, force: true });
  for (const n of ["n1", "n2", "n3"]) fs.mkdirSync(baseDir + "\\" + n, { recursive: true });

  const layout = LAYOUTS[arm];
  const proxy = spawn("node", [
    PROXY, String(DELAY_MS), "15", "26199",
    "127.0.0.1:<port>:127.0.0.1:<port>",
    "127.0.0.1:<port>:127.0.0.1:<port>",
    "127.0.0.1:<port>:127.0.0.1:<port>",
  ], { stdio: "ignore", env: { ...process.env, A30_RELAY_LOG_DIR: baseDir } });
  hostCapture.track("proxy", proxy);
  if (layout) await winHelper.setAff(proxy.pid, layout.proxy);

  const logFds = [1, 2, 3].map((i) => fs.openSync(baseDir + "\\n" + i + ".log", "w"));
  const nodeArgs = [
    ["--listen=127.0.0.1:<port>", "--rpclisten=127.0.0.1:<port>", "--rpclisten-borsh=127.0.0.1:<port>", "--rpclisten-json=127.0.0.1:<port>", "--appdir", baseDir + "\\n1", "--outpeers=1"],
    ["--listen=127.0.0.1:<port>", "--rpclisten=127.0.0.1:<port>", "--rpclisten-borsh=127.0.0.1:<port>", "--rpclisten-json=127.0.0.1:<port>", "--appdir", baseDir + "\\n2", "--outpeers=1"],
    ["--listen=127.0.0.1:<port>", "--rpclisten=127.0.0.1:<port>", "--rpclisten-borsh=127.0.0.1:<port>", "--rpclisten-json=127.0.0.1:<port>", "--appdir", baseDir + "\\n3", "--outpeers=1"],
  ];
  const nodes = nodeArgs.map((extra, i) => {
    const child = spawn(nodeExe, [
      "--devnet", "--override-params-file=" + override, "--nodnsseed", "--disable-upnp", "--enable-unsynced-mining",
      "--ram-scale=0.5", "--rocksdb-cache-size=64",
      ...extra, "--maxinpeers=6", "--unsaferpc", "--loglevel=" + nodeLogLevel,
    ], { stdio: ["ignore", logFds[i], logFds[i]] });
    return hostCapture.track("node" + (i + 1), child);
  });
  if (layout) {
    for (let i = 0; i < 3; i++) await winHelper.setAff(nodes[i].pid, layout.node[i]);
  }
  // A30: check the hash of the executable image of each running node process.
  const runningHashes = [];
  for (const n of nodes) {
    let exePath = null;
    try {
      exePath = execFileSync("powershell", ["-NoProfile", "-Command", "(Get-Process -Id " + n.pid + ").Path"], { encoding: "utf8" }).trim();
    } catch (e) { exePath = null; }
    const man = loadManifest();
    const expected = String(mode === "DK21" ? man.kaspad_v21_diag_sha256 : man.kaspad_base_diag_sha256 || "").toUpperCase();
    const actual = exePath && fs.existsSync(exePath) ? sha256File(exePath) : null;
    const ok = actual !== null && actual === expected;
    runningHashes.push({ pid: n.pid, actual, expected, ok });
  }
  console.log("A30_RUNNING_BINARY_HASH_CHECK", JSON.stringify(runningHashes));
  if (!runningHashes.every((x) => x.ok)) {
    for (const n of nodes) { try { n.kill(); } catch {} }
    try { proxy.kill(); } catch {}
    throw new Error("A30_RUNNING_BINARY_HASH_MISMATCH: " + JSON.stringify(runningHashes));
  }
  hashChecks.push({ when: "running_processes", nodes: runningHashes, ok: true });
  // A30: read the command line of each running node process and require --loglevel=debug on all three.
  const logLevelNodes = [];
  for (const n of nodes) {
    let cmd = null;
    try {
      cmd = execFileSync("powershell", ["-NoProfile", "-Command", "(Get-CimInstance Win32_Process -Filter 'ProcessId=" + n.pid + "').CommandLine"], { encoding: "utf8" }).trim();
    } catch (e) { cmd = null; }
    const m = cmd ? /--loglevel=(\S+)/.exec(cmd) : null;
    const lvl = m ? m[1].replace(/^"|"$/g, "") : null;
    logLevelNodes.push({ pid: n.pid, loglevel: lvl, ok: lvl === A30_REQUIRED_LOGLEVEL });
  }
  const logLevelCheck = { required: A30_REQUIRED_LOGLEVEL, harness_loglevel: nodeLogLevel, nodes: logLevelNodes,
    ok: nodeLogLevel === A30_REQUIRED_LOGLEVEL && logLevelNodes.length === 3 && logLevelNodes.every((x) => x.ok) };
  console.log("A30_LOGLEVEL_CHECK", JSON.stringify(logLevelCheck));
  if (!logLevelCheck.ok) {
    for (const n of nodes) { try { n.kill(); } catch {} }
    try { proxy.kill(); } catch {}
    throw new Error("A30_LOGLEVEL_CHECK_FAILED: " + JSON.stringify(logLevelCheck));
  }

  const rpcs = [26113, 26213, 26313].map((p) => new RpcClient("ws://127.0.0.1:" + p));
  const miners = [];
  const minerFds = [];

  try {
    await sleep(3000 + DELAY_MS * 4);
    await Promise.all(rpcs.map((r) => r.connect()));
    const symPeers = [{ ip: "127.0.0.1", port: 26215 }, { ip: "127.0.0.1", port: 26315 }, { ip: "127.0.0.1", port: 26115 }];
    for (let idx = 0; idx < 3; idx++) {
      try {
        await rpcs[idx].call("addPeer", { peerAddress: symPeers[idx], isPermanent: true });
        console.log("ADD_PEER_OK", idx + 1, symPeers[idx]);
      } catch (e) {
        console.log("ADD_PEER_ERR", idx + 1, String(e));
        throw e;
      }
    }
    let peerTopo = [];
    let peerTopoRetries = 0;
    for (let i = 0; i < 60; i++) {
      const pis = await Promise.all(rpcs.map((r) => r.call("getConnectedPeerInfo")));
      peerTopo = pis.map((p) => {
        const arr = p.peerInfo || [];
        return {
          total: arr.length,
          out: arr.filter((x) => Boolean(x.isOutbound ?? x.is_outbound)).length,
          in: arr.filter((x) => !Boolean(x.isOutbound ?? x.is_outbound)).length,
        };
      });
      if (peerTopo.every((x) => x.total === 2 && x.out === 1 && x.in === 1)) break;
      await sleep(250);
    }
    console.log("PEER_TOPO:", JSON.stringify(peerTopo));
    for (let attempt = 1; attempt <= 4 && !peerTopo.every((x) => x.total === 2 && x.out === 1 && x.in === 1); attempt++) {
      peerTopoRetries = attempt;
      console.log("PEER_TOPO_RETRY", attempt, JSON.stringify(peerTopo));
      for (let idx = 0; idx < 3; idx++) {
        try { await rpcs[idx].call("addPeer", { peerAddress: symPeers[idx], isPermanent: true }); console.log("ADD_PEER_RETRY_OK", attempt, idx + 1); }
        catch (e) { console.log("ADD_PEER_RETRY_ERR", attempt, idx + 1, String(e)); }
      }
      for (let i = 0; i < 80; i++) {
        const pis = await Promise.all(rpcs.map((r) => r.call("getConnectedPeerInfo")));
        peerTopo = pis.map((p) => {
          const arr = p.peerInfo || [];
          return {
            total: arr.length,
            out: arr.filter((x) => Boolean(x.isOutbound ?? x.is_outbound)).length,
            in: arr.filter((x) => !Boolean(x.isOutbound ?? x.is_outbound)).length,
          };
        });
        if (peerTopo.every((x) => x.total === 2 && x.out === 1 && x.in === 1)) break;
        await sleep(250);
      }
      console.log("PEER_TOPO:", JSON.stringify(peerTopo));
    }
    if (!peerTopo.every((x) => x.total === 2 && x.out === 1 && x.in === 1)) {
      throw new Error("SYMMETRIC_TOPO_FAILED: " + JSON.stringify(peerTopo));
    }

    const bgPids = await findTn14();
    const bgStart = await bgCpu(bgPids);
    const freeRamStartGb = +(os.freemem() / 2 ** 30).toFixed(2);
    const cpuStart = (await Promise.all(nodes.map((n) => winHelper.getInfo(n.pid)))).map((x) => x.cpu_ms || 0);
    const tStart = performance.now();
    const wallStart = Date.now();
    const rpcPorts = [26110, 26210, 26310];
    for (let i = 0; i < 3; i++) {
      const fd = fs.openSync(baseDir + "\\miner" + (i + 1) + ".log", "w");
      minerFds.push(fd);
      const m = spawn(MINER, [
        "-s", "127.0.0.1", "-p", String(rpcPorts[i]), "-a", ADDRS[i], "-t", "1", "--mine-when-not-synced",
      ], { stdio: ["ignore", fd, fd] });
      if (layout) await winHelper.setAff(m.pid, layout.miner[i]);
      miners.push(hostCapture.track("miner" + (i + 1), m));
    }
    await sleep(500);
    const aff = {
      nodes: (await Promise.all(nodes.map((n) => winHelper.getInfo(n.pid)))).map((x) => x.aff),
      miners: (await Promise.all(miners.map((m) => winHelper.getInfo(m.pid)))).map((x) => x.aff),
      proxy: (await winHelper.getInfo(proxy.pid)).aff,
      harness: (await winHelper.getInfo(process.pid)).aff,
    };

    hostCapture.beginActive(ACTIVE_SEC);
    const series = [];
    const proxySeries = [];
    let samples = 0, sinkAgree = 0, tipSum = 0, maxTips = 0, maxLag = 0, lagSum = 0;
    const endAt = tStart + ACTIVE_SEC * 1000;
    let prevNodeCpu = (await Promise.all(nodes.map((n) => winHelper.getInfo(n.pid)))).map((x) => x.cpu_ms || 0);
    let prevClock = null;
    let clockJumps = 0;
    await winHelper.call({ op: "cpu_pct" });
    let prevMinerCpu = (await Promise.all(miners.map((m) => winHelper.getInfo(m.pid)))).map((x) => x.cpu_ms || 0);

    const activeSinkLabels = new Map();
    let activeSinkSeq = 0;
    const activeSinkLabel = (h) => { if (!activeSinkLabels.has(h)) activeSinkLabels.set(h, ++activeSinkSeq); return activeSinkLabels.get(h); };
    while (performance.now() < endAt) {
      await sleep(1000); // A30: per-second samples
      let infos;
      try { infos = await Promise.all(rpcs.map((r) => r.call("getBlockDagInfo"))); } catch (error) { hostCapture.sampleError((performance.now() - tStart) / 1000, error); continue; }
      const blks = infos.map((x) => x.blockCount);
      const lag = Math.max(...blks) - Math.min(...blks);
      if (lag > maxLag) maxLag = lag;
      lagSum += lag;
      if (infos[0].sink === infos[1].sink && infos[1].sink === infos[2].sink) sinkAgree++;
      const tipsArr = infos.map((x) => x.tipHashes?.length ?? 0);
      const avgTipsNow = tipsArr.reduce((a, b) => a + b, 0) / 3;
      const maxTipsNow = Math.max(...tipsArr);
      if (maxTipsNow > maxTips) maxTips = maxTipsNow;
      tipSum += avgTipsNow;
      samples++;
      const nc = (await Promise.all(nodes.map((n) => winHelper.getInfo(n.pid)))).map((x) => x.cpu_ms || 0);
      const mc = (await Promise.all(miners.map((m) => winHelper.getInfo(m.pid)))).map((x) => x.cpu_ms || 0);
      hostCapture.sample(+((performance.now() - tStart) / 1000).toFixed(1), infos);
      const cpuSample = await winHelper.call({ op: "cpu_pct" });
      const monoNow = performance.now();
      const wallNow = Date.now();
      let clockDeltaMs = null;
      if (prevClock) {
        clockDeltaMs = +((wallNow - prevClock.wall) - (monoNow - prevClock.mono)).toFixed(1);
        if (Math.abs(clockDeltaMs) > 500) clockJumps++;
      }
      prevClock = { wall: wallNow, mono: monoNow };
      const templateMs = [];
      for (let ti = 0; ti < 3; ti++) {
        const t0 = performance.now();
        try {
          await rpcs[ti].call("getBlockTemplate", { payAddress: ADDRS[ti], extraData: [] });
          templateMs.push(+((performance.now() - t0).toFixed(1)));
        } catch {
          templateMs.push(null);
        }
      }
      series.push({
        t_s: +((monoNow - tStart) / 1000).toFixed(1),
        wall: new Date(wallNow).toISOString(),
        sink_label: infos.map((x) => activeSinkLabel(x.sink)),
        sinks_equal: infos[0].sink === infos[1].sink && infos[1].sink === infos[2].sink,
        blocks: blks,
        tips: tipsArr,
        lag,
        node_cpu_ms: nc.map((v, i) => Math.round(v - prevNodeCpu[i])),
        miner_cpu_ms: mc.map((v, i) => Math.round(v - prevMinerCpu[i])),
        logical_cpu_pct: cpuSample && cpuSample.ok ? cpuSample.pct : null,
        clock_wall_minus_mono_ms: clockDeltaMs,
        template_rpc_ms: templateMs,
      });
      prevNodeCpu = nc; prevMinerCpu = mc;
      try { const psx = await httpJson(26199); proxySeries.push({ t_s: +((performance.now() - tStart) / 1000).toFixed(1), phase: "active", wall_ms: Date.now(), inFlight: psx.inFlight, maxInFlight: psx.maxInFlight, totalChunks: psx.totalChunks, totalBytes: psx.totalBytes, dirs: psx.dirs }); } catch {}
    }

    hostCapture.endActive();
    for (const m of miners) { try { m.kill(); } catch {} }
    const bgEnd = await bgCpu(bgPids);
    await sleep(300);

    const activeWallS = (performance.now() - tStart) / 1000;
    const cpuEnd = (await Promise.all(nodes.map((n) => winHelper.getInfo(n.pid)))).map((x) => x.cpu_ms || 0);
    const totalCpuActiveMs = cpuEnd.reduce((acc, v, i) => acc + Math.max(0, v - cpuStart[i]), 0);
    const proxyStats = await httpJson(26199);

    const tSettle0 = performance.now();
    const HOLD_MS = Number(process.env.SETTLE_HOLD_MS || 5000);
    const QUIET_HOLD_MS = Number(process.env.QUIET_HOLD_MS || 15000);
    const QUIET_FALLBACK_MS = Number(process.env.QUIET_FALLBACK_MS || 30000);
    const QUIET_CPU_THRESH_MS = Number(process.env.QUIET_CPU_THRESH_MS || 50);

    let converged = false, settleMs = -1, censored = true;
    let agreeStart = null;
    let sinkAgreeStart = null, sinkAgreeMs = -1;
    let quietTipsStart = null, quietAnyStart = null;
    let vpQuiescent = false, vpQuiescentMs = -1;

    const settleSeries = [];
    // A30: relay proxy recording continues through settle (per-second aggregates, per direction).
    const proxySettleSeries = [];
    const proxySettleStart = await httpJson(26199);
    const sinkLabels = new Map();
    let sinkSeq = 0;
    const ppLabels = new Map();
    let ppSeq = 0;
    function sameTips(infos) {
      const keys = infos.map((x) => [...(x.tipHashes || [])].sort().join(","));
      return keys[0] === keys[1] && keys[1] === keys[2];
    }
    function vpStats(infos) {
      const sets = infos.map((x) => new Set(x.virtualParentHashes || []));
      const keys = sets.map((s) => [...s].sort().join(","));
      const equal = keys[0] === keys[1] && keys[1] === keys[2];
      const union = new Set([...sets[0], ...sets[1], ...sets[2]]);
      let inter3 = 0;
      for (const h of sets[0]) if (sets[1].has(h) && sets[2].has(h)) inter3++;
      return { counts: sets.map((s) => s.size), equal, inter3, union3: union.size };
    }
    function sinkLabel(h) {
      if (!sinkLabels.has(h)) sinkLabels.set(h, ++sinkSeq);
      return sinkLabels.get(h);
    }
    function ppLabel(h) {
      if (!ppLabels.has(h)) ppLabels.set(h, ++ppSeq);
      return ppLabels.get(h);
    }

    // A30: settle always runs to the fixed time (900 s). Quiescence is recorded, never ends settle.
    const FIXED_SETTLE_MS = Number(process.env.A30_FIXED_SETTLE_MS || 900000);
    const wallSettle0 = Date.now();
    let vpQuiescentSampleMs = -1;
    let prevSettleCpu = (await Promise.all(nodes.map((n) => winHelper.getInfo(n.pid)))).map(cpuRead);
    const settleCpuStart = [...prevSettleCpu];
    let finalInfos = await Promise.all(rpcs.map((r) => r.call("getBlockDagInfo")));
    let lastCpuDelta = [null, null, null];
    let lastQuietNodes = [null, null, null];

    while (performance.now() - tSettle0 < FIXED_SETTLE_MS) {
      await sleep(1000);
      // A30: a failed read (for example a crashed node) is recorded as a missing sink, not thrown away.
      let settleReadError = null;
      try {
        finalInfos = await Promise.all(rpcs.map((r) => r.call("getBlockDagInfo")));
      } catch (e) {
        settleReadError = String(e).slice(0, 160);
        const partial = [];
        for (const r of rpcs) { try { partial.push(await r.call("getBlockDagInfo")); } catch { partial.push(null); } }
        if (partial.some((x) => x === null)) {
          settleSeries.push({ t_ms: Math.round(performance.now() - tSettle0), wall: new Date().toISOString(),
            sink_label: partial.map((x) => (x ? sinkLabel(x.sink) : null)), read_error: settleReadError,
            vp_quiescent_reached: vpQuiescent, vp_quiescent_ms: vpQuiescentMs });
          continue;
        }
        finalInfos = partial;
      }
      const curCpu = (await Promise.all(nodes.map((n) => winHelper.getInfo(n.pid)))).map(cpuRead);
      // A failed read at either end, or a negative delta, gives null (missing), not 0.
      lastCpuDelta = curCpu.map((v, i) => {
        const p = prevSettleCpu[i];
        if (v === null || p === null || p === undefined) return null;
        const d = Math.round(v - p);
        return d < 0 ? null : d;
      });
      // a failed reading also makes the next interval's delta unknown (null), rather than a delta over 2 s
      prevSettleCpu = curCpu;
      lastQuietNodes = lastCpuDelta.map((d) => (d === null ? null : d < QUIET_CPU_THRESH_MS));
      const elapsed = performance.now() - tSettle0;

      const sinksEqual = finalInfos[0].sink === finalInfos[1].sink && finalInfos[1].sink === finalInfos[2].sink;
      const countsEqual = finalInfos[0].blockCount === finalInfos[1].blockCount && finalInfos[1].blockCount === finalInfos[2].blockCount;
      const tipsEq = sameTips(finalInfos);
      const vps = vpStats(finalInfos);
      const ppEq = finalInfos[0].pruningPointHash === finalInfos[1].pruningPointHash && finalInfos[1].pruningPointHash === finalInfos[2].pruningPointHash;

      settleSeries.push({
        t_ms: Math.round(elapsed),
        wall: new Date().toISOString(),
        block_count: finalInfos.map((x) => x.blockCount),
        sink_label: finalInfos.map((x) => sinkLabel(x.sink)),
        sinks_equal: sinksEqual,
        counts_equal: countsEqual,
        header_count: finalInfos.map((x) => x.headerCount),
        virtual_daa_score: finalInfos.map((x) => x.virtualDaaScore),
        tip_count: finalInfos.map((x) => (x.tipHashes || []).length),
        tips_equal: tipsEq,
        virtual_daa_equal: finalInfos[0].virtualDaaScore === finalInfos[1].virtualDaaScore && finalInfos[1].virtualDaaScore === finalInfos[2].virtualDaaScore,
        header_count_equal: finalInfos[0].headerCount === finalInfos[1].headerCount && finalInfos[1].headerCount === finalInfos[2].headerCount,
        virtual_parent_count: vps.counts,
        virtual_parents_equal: vps.equal,
        virtual_parents_inter3: vps.inter3,
        virtual_parents_union3: vps.union3,
        pruning_point_label: finalInfos.map((x) => ppLabel(x.pruningPointHash)),
        pruning_points_equal: ppEq,
        node_cpu_delta_ms: lastCpuDelta,
        vp_quiet_nodes: lastQuietNodes,
        vp_quiescent_reached: vpQuiescent,
        vp_quiescent_ms: vpQuiescentMs,
      });

      try {
        const psx = await httpJson(26199);
        proxySettleSeries.push({ t_ms: Math.round(performance.now() - tSettle0), phase: "settle", wall_ms: Date.now(),
          inFlight: psx.inFlight, maxInFlight: psx.maxInFlight, totalChunks: psx.totalChunks, totalBytes: psx.totalBytes, dirs: psx.dirs });
      } catch {}

      if (sinksEqual) {
        if (sinkAgreeStart === null) sinkAgreeStart = elapsed;
        if (sinkAgreeMs < 0 && elapsed - sinkAgreeStart >= HOLD_MS) sinkAgreeMs = Math.round(sinkAgreeStart);
      } else {
        sinkAgreeStart = null;
      }
      if (sinksEqual && countsEqual) {
        if (agreeStart === null) agreeStart = elapsed;
        if (!converged && elapsed - agreeStart >= HOLD_MS) {
          converged = true;
          settleMs = Math.round(agreeStart);
          censored = false;
        }
      } else {
        agreeStart = null;
      }

      const allQuiet = lastQuietNodes.every(Boolean);
      if (allQuiet) {
        if (quietAnyStart === null) quietAnyStart = elapsed;
        if (tipsEq) {
          if (quietTipsStart === null) quietTipsStart = elapsed;
          if (elapsed - quietTipsStart >= QUIET_HOLD_MS) {
            if (!vpQuiescent) vpQuiescentSampleMs = Math.round(elapsed);
            vpQuiescent = true;
            if (vpQuiescentMs < 0) vpQuiescentMs = Math.round(quietTipsStart);
            if (settleSeries.length) { settleSeries[settleSeries.length - 1].vp_quiescent_reached = true; settleSeries[settleSeries.length - 1].vp_quiescent_ms = vpQuiescentMs; }
            // A30: no break; settle continues to the fixed time.
          }
        } else {
          quietTipsStart = null;
          if (elapsed - quietAnyStart >= QUIET_FALLBACK_MS) {
            if (!vpQuiescent) vpQuiescentSampleMs = Math.round(elapsed);
            vpQuiescent = true;
            if (vpQuiescentMs < 0) vpQuiescentMs = Math.round(quietAnyStart);
            if (settleSeries.length) { settleSeries[settleSeries.length - 1].vp_quiescent_reached = true; settleSeries[settleSeries.length - 1].vp_quiescent_ms = vpQuiescentMs; }
            // A30: no break; settle continues to the fixed time.
          }
        }
      } else {
        quietTipsStart = null;
        quietAnyStart = null;
      }
    }

    const settleCpuEnd = (await Promise.all(nodes.map((n) => winHelper.getInfo(n.pid)))).map(cpuRead);
    const settleCpuMsPerNode = settleCpuEnd.map((v, i) => {
      const p = settleCpuStart[i];
      if (v === null || p === null || p === undefined) return null;
      const d = Math.round(v - p);
      return d < 0 ? null : d;
    });
    const finalVps = vpStats(finalInfos);
    const finalPpEq = finalInfos[0].pruningPointHash === finalInfos[1].pruningPointHash && finalInfos[1].pruningPointHash === finalInfos[2].pruningPointHash;

    // Post-quiescence sink verification via getBlock (sanitized: no raw 64-hex hashes)
    const sinkBlocks = [];
    for (let i = 0; i < 3; i++) {
      try {
        const resp = await rpcs[i].call("getBlock", { hash: finalInfos[i].sink, includeTransactions: false });
        const b = resp.block || resp;
        sinkBlocks.push({
          node: "n" + (i + 1),
          ok: true,
          sink_label: sinkLabel(finalInfos[i].sink),
          daa_score: b?.header?.daaScore ?? null,
          blue_score: b?.header?.blueScore ?? null,
          blue_work: b?.header?.blueWork ?? null,
          parents_count: b?.header?.parentsByLevel?.[0]?.length ?? null,
          mergeset_blues: b?.verboseData?.mergeSetBluesHashes?.length ?? null,
          mergeset_reds: b?.verboseData?.mergeSetRedsHashes?.length ?? null,
          is_chain_block: b?.verboseData?.isChainBlock ?? null,
        });
      } catch (e) {
        sinkBlocks.push({ node: "n" + (i + 1), ok: false, sink_label: sinkLabel(finalInfos[i].sink), err: String(e).slice(0, 120) });
      }
    }

    // Virtual-chain divergence index via getVirtualChainFromBlock (from pruningPointHash)
    let vchainInfo = { ok: false, lens: [], common_prefix: -1, div_index: -1, equal: false };
    try {
      const vcs = await Promise.all(rpcs.map((r, i) =>
        r.call("getVirtualChainFromBlock", { startHash: finalInfos[i].pruningPointHash, includeAcceptedTransactionIds: false })
      ));
      const chains = vcs.map((v) => v.addedChainBlockHashes || []);
      const minLen = Math.min(chains[0].length, chains[1].length, chains[2].length);
      let prefix = 0;
      while (prefix < minLen && chains[0][prefix] === chains[1][prefix] && chains[1][prefix] === chains[2][prefix]) prefix++;
      const allEq = prefix === chains[0].length && chains[0].length === chains[1].length && chains[1].length === chains[2].length;
      vchainInfo = {
        ok: true,
        lens: chains.map((c) => c.length),
        common_prefix: prefix,
        div_index: allEq ? -1 : prefix,
        equal: allEq,
      };
    } catch (e) {
      vchainInfo = { ok: false, err: String(e).slice(0, 120), lens: [], common_prefix: -1, div_index: -1, equal: false };
    }

    settleSeries.push({
      t_ms: Math.round(performance.now() - tSettle0),
      block_count: finalInfos.map((x) => x.blockCount),
      sink_label: finalInfos.map((x) => sinkLabel(x.sink)),
      sinks_equal: finalInfos[0].sink === finalInfos[1].sink && finalInfos[1].sink === finalInfos[2].sink,
      counts_equal: finalInfos[0].blockCount === finalInfos[1].blockCount && finalInfos[1].blockCount === finalInfos[2].blockCount,
      header_count: finalInfos.map((x) => x.headerCount),
      virtual_daa_score: finalInfos.map((x) => x.virtualDaaScore),
      tip_count: finalInfos.map((x) => (x.tipHashes || []).length),
      tips_equal: sameTips(finalInfos),
      virtual_daa_equal: finalInfos[0].virtualDaaScore === finalInfos[1].virtualDaaScore && finalInfos[1].virtualDaaScore === finalInfos[2].virtualDaaScore,
      header_count_equal: finalInfos[0].headerCount === finalInfos[1].headerCount && finalInfos[1].headerCount === finalInfos[2].headerCount,
      virtual_parent_count: finalVps.counts,
      virtual_parents_equal: finalVps.equal,
      virtual_parents_inter3: finalVps.inter3,
      virtual_parents_union3: finalVps.union3,
      pruning_point_label: finalInfos.map((x) => ppLabel(x.pruningPointHash)),
      pruning_points_equal: finalPpEq,
      node_cpu_delta_ms: lastCpuDelta,
      vp_quiet_nodes: lastQuietNodes,
      end: true,
    });
    fs.writeFileSync(baseDir + "\\settle_series.json", JSON.stringify(settleSeries));

    // A30 primary: last settle sample with t_ms <= 900000, within 1500 ms of it.
    const primaryCandidates = settleSeries.filter((x) => !x.end && x.t_ms <= FIXED_SETTLE_MS);
    const primarySample = primaryCandidates.length ? primaryCandidates[primaryCandidates.length - 1] : null;
    let primaryEqual = null, primaryReason = null, primaryT = null, busyAtFixed = null;
    if (!primarySample) {
      primaryReason = "no_sample_before_fixed_time";
    } else {
      primaryT = primarySample.t_ms;
      if (FIXED_SETTLE_MS - primarySample.t_ms > 1500) {
        primaryReason = "no_sample_within_tolerance";
      } else {
        const lab = primarySample.sink_label || [];
        if (lab.length !== 3 || lab.some((v) => v === null || v === undefined)) {
          primaryEqual = false;
          primaryReason = "crash_missing_sink";
        } else {
          primaryEqual = lab[0] === lab[1] && lab[1] === lab[2];
        }
        busyAtFixed = busyFromQuiet(primarySample.vp_quiet_nodes);
      }
    }
    let timeToStable = null, stableCensored = true;
    if (primaryEqual === true) {
      const idx = settleSeries.indexOf(primarySample);
      let start = primarySample.t_ms;
      for (let j = idx - 1; j >= 0; j--) {
        const lab = settleSeries[j].sink_label || [];
        if (lab.length === 3 && lab[0] === lab[1] && lab[1] === lab[2]) start = settleSeries[j].t_ms; else break;
      }
      timeToStable = start;
      stableCensored = false;
    }
    const settleEndMs = Math.round(performance.now() - tSettle0);

    hostCapture.settle(converged);
    const totalBlocks = finalInfos[0].blockCount;
    const avgBps = totalBlocks / activeWallS;
    const cpuPctNode = (totalCpuActiveMs / (activeWallS * 1000) / 3) * 100;
    const cpuMsPerBlk = totalBlocks > 0 ? totalCpuActiveMs / (3 * totalBlocks) : -1;

    let avgParents = -1, avgMergeset = -1, sampledBlks = 0, parentsHist = {};
    try {
      const gb = await rpcs[0].call("getBlocks", { lowHash: finalInfos[0].pruningPointHash, includeBlocks: true, includeTransactions: false });
      const blks = (gb.blocks || []).filter((b) => b.verboseData && b.header?.daaScore > 5);
      sampledBlks = blks.length;
      if (sampledBlks > 0) {
        let sumP = 0, sumM = 0;
        for (const b of blks) {
          const p = b.header?.parentsByLevel?.[0]?.length ?? 0;
          sumP += p;
          parentsHist[p] = (parentsHist[p] || 0) + 1;
          sumM += (b.verboseData.mergeSetBluesHashes?.length ?? 0) + (b.verboseData.mergeSetRedsHashes?.length ?? 0);
        }
        avgParents = +(sumP / sampledBlks).toFixed(2);
        avgMergeset = +(sumM / sampledBlks).toFixed(2);
      }
    } catch {}

    let peerTopoEnd = [];
    let peerTopoEndOk = false;
    try {
      const pisEnd = await Promise.all(rpcs.map((r) => r.call("getConnectedPeerInfo")));
      peerTopoEnd = pisEnd.map((p) => {
        const arr = p.peerInfo || [];
        return {
          total: arr.length,
          out: arr.filter((x) => Boolean(x.isOutbound ?? x.is_outbound)).length,
          in: arr.filter((x) => !Boolean(x.isOutbound ?? x.is_outbound)).length,
        };
      });
      peerTopoEndOk = peerTopoEnd.length === 3 && peerTopoEnd.every((x) => x.total === 2 && x.out === 1 && x.in === 1);
    } catch (e) {
      peerTopoEnd = [];
      peerTopoEndOk = false;
      hostCapture.event("H1", "post_topology_query_failed");
    }
    console.log("PEER_TOPO_END:", JSON.stringify(peerTopoEnd), "ok=" + peerTopoEndOk);
    for (const r of rpcs) r.close();
    // A30: read final proxy counters while the proxy is still running, then stop it.
    const proxySettleEnd = await httpJson(26199);
    for (const n of nodes) { try { n.kill(); } catch {} }
    await httpJson(26199, "/a30-flush-status");
    try { proxy.kill(); } catch {}
    await sleep(1500);
    for (const fd of [...logFds, ...minerFds]) { try { fs.closeSync(fd); } catch {} }

    let panics = 0, errors = 0, ibdLines = 0, orphanLines = 0;
    const dkMarkers = [0, 0, 0];
    const dkRetries = [0, 0, 0];
    const dkCycleGuards = [0, 0, 0];
    const v21Calls = [0, 0, 0], v21AttemptsSum = [0, 0, 0], v21Fallbacks = [0, 0, 0];
    const v21AttemptsHist = {};
    const procBlocks = [0, 0, 0], procHeaders = [0, 0, 0], accBlocks = [0, 0, 0];
    const transport = [];
    let blocksFound = 0, blocksSubmitted = 0, routeFullRejects = 0;
    for (const i of [1, 2, 3]) {
      const mt = fs.readFileSync(baseDir + "\\miner" + i + ".log", "utf8");
      blocksFound += (mt.match(/Found a block:/g)?.length || 0);
      blocksSubmitted += (mt.match(/Block submitted successfully!/g)?.length || 0);
      routeFullRejects += (mt.match(/route is full/g)?.length || 0);
    }
    const reProc = /Processed (\d+) blocks? and (\d+) headers?/;
    const reAcc = /Accepted (\d+) blocks?/;
    const rePostSink = /DK post-sink pick: attempts=(\d+) fallback=(true|false)/;
    const reA30 = /^(\S+ \S+) .*A30PROC seq=(\d+) uptime_ms=(\d+) body_counts=(\d+) header_counts=(\d+)/;
    const a30proc = [[], [], []];
    for (const i of [1, 2, 3]) {
      const logPath = baseDir + "\\n" + i + ".log";
      let grpcStart = 0, grpcIn = 0;
      const postSinkLines = [];
      const rl = readline.createInterface({ input: fs.createReadStream(logPath, { encoding: "utf8" }), crlfDelay: Infinity });
      for await (const line of rl) {
        if (/panic/i.test(line)) panics++;
        if (line.includes("[ERROR")) errors++;
        if (line.includes("IBD")) ibdLines++;
        if (/orphan/i.test(line)) orphanLines++;
        if (line.includes("Dagknight selected candidate")) dkMarkers[i - 1]++;
        if (line.includes("retrying Dagknight")) dkRetries[i - 1]++;
        if (line.includes("cycle guard")) dkCycleGuards[i - 1]++;
        if (line.includes("GRPC Server starting")) grpcStart++;
        if (line.includes("GRPC, new incoming connection")) grpcIn++;
        const mp = reProc.exec(line);
        if (mp) { procBlocks[i - 1] += Number(mp[1]); procHeaders[i - 1] += Number(mp[2]); }
        const ma = reAcc.exec(line);
        if (ma) { accBlocks[i - 1] += Number(ma[1]); }
        const m30 = reA30.exec(line);
        if (m30) {
          const wall = Date.parse(m30[1].replace(" ", "T"));
          a30proc[i - 1].push({ wall_ms: wall, seq: Number(m30[2]), uptime_ms: Number(m30[3]), body_counts: Number(m30[4]), header_counts: Number(m30[5]) });
        }
        const ms = rePostSink.exec(line);
        if (ms) {
          const att = Number(ms[1]);
          const fb = ms[2] === "true";
          v21Calls[i - 1]++;
          v21AttemptsSum[i - 1] += att;
          if (fb) v21Fallbacks[i - 1]++;
          v21AttemptsHist[att] = (v21AttemptsHist[att] || 0) + 1;
          postSinkLines.push(line);
        }
      }
      transport.push({ node: "n" + i, grpc_server_starting: grpcStart, grpc_incoming_connections: grpcIn });
      if (postSinkLines.length > 0) {
        fs.writeFileSync(baseDir + "\\n" + i + "_post_sink.log", postSinkLines.join("\n") + "\n");
      }
      // Compress large debug logs (>25 MB) to protect C: disk space
      try {
        const st = fs.statSync(logPath);
        if (st.size > 25 * 1024 * 1024) {
          await pipeline(fs.createReadStream(logPath), zlib.createGzip({ level: 6 }), fs.createWriteStream(logPath + ".gz"));
          fs.unlinkSync(logPath);
        }
      } catch {}
    }
    const v21TotalCalls = v21Calls[0] + v21Calls[1] + v21Calls[2];
    const v21TotalAttempts = v21AttemptsSum[0] + v21AttemptsSum[1] + v21AttemptsSum[2];
    const v21TotalFallbacks = v21Fallbacks[0] + v21Fallbacks[1] + v21Fallbacks[2];
    fs.writeFileSync(baseDir + "\\series.json", JSON.stringify(series));
    // A30: per-second processed-block counter, aligned to active start and settle start by wall clock.
    const a30Summary = [];
    for (let i = 0; i < 3; i++) {
      const arr = a30proc[i];
      const gaps = [];
      for (let j = 1; j < arr.length; j++) gaps.push(arr[j].uptime_ms - arr[j - 1].uptime_ms);
      const seqOk = arr.every((x, j) => j === 0 || x.seq === arr[j - 1].seq + 1);
      a30Summary.push({ node: "n" + (i + 1), lines: arr.length, seq_consecutive: seqOk,
        max_gap_ms: gaps.length ? Math.max(...gaps) : null, min_gap_ms: gaps.length ? Math.min(...gaps) : null,
        final_body_counts: arr.length ? arr[arr.length - 1].body_counts : null });
    }
    const aligned = [];
    {
      const idx = [0, 0, 0];
      const all = a30proc.map((a) => a);
      const tEnd = wallSettle0 + FIXED_SETTLE_MS + 5000;
      for (let t = wallStart; t <= tEnd; t += 1000) {
        const vals = [0, 1, 2].map((i) => {
          while (idx[i] + 1 < all[i].length && all[i][idx[i] + 1].wall_ms <= t) idx[i]++;
          return all[i].length && all[i][idx[i]].wall_ms <= t ? all[i][idx[i]].body_counts : null;
        });
        aligned.push({ t_ms: t - wallSettle0, phase: t < wallSettle0 ? "active_or_setup" : "settle", body_counts: vals });
      }
    }
    fs.writeFileSync(baseDir + "\\a30proc_raw.json", JSON.stringify(a30proc));
    fs.writeFileSync(baseDir + "\\a30proc_series.json", JSON.stringify(aligned));
    fs.writeFileSync(baseDir + "\\proxy_series.json", JSON.stringify(proxySeries));
    fs.writeFileSync(baseDir + "\\proxy_settle_series.json", JSON.stringify(proxySettleSeries));
    const relaySummary = writeRelayRecords(baseDir, wallSettle0, wallStart);
    // A30: per-direction proxy totals over settle = end-of-settle counters minus counters at settle start.
    const dirDelta = {};
    {
      const a = (proxySettleStart && proxySettleStart.dirs) || {}, b = (proxySettleEnd && proxySettleEnd.dirs) || {};
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        dirDelta[k] = { chunks: ((b[k] && b[k].chunks) || 0) - ((a[k] && a[k].chunks) || 0),
          bytes: ((b[k] && b[k].bytes) || 0) - ((a[k] && a[k].bytes) || 0) };
      }
    }
    const proxySettleTotals = {
      settle_start: { wall_ms: wallSettle0, totalChunks: proxySettleStart.totalChunks ?? null, totalBytes: proxySettleStart.totalBytes ?? null, dirs: proxySettleStart.dirs ?? null },
      settle_end: { totalChunks: proxySettleEnd.totalChunks ?? null, totalBytes: proxySettleEnd.totalBytes ?? null, dirs: proxySettleEnd.dirs ?? null },
      settle_delta_by_direction: dirDelta,
      settle_samples: proxySettleSeries.length,
    };
    fs.writeFileSync(baseDir + "\\proxy_settle_totals.json", JSON.stringify(proxySettleTotals, null, 1));
    // remove node RocksDB datadirs to keep disk light (keep logs & series.json)
    for (const n of ["n1", "n2", "n3"]) {
      for (const sub of fs.readdirSync(baseDir + "\\" + n)) {
        if (sub.endsWith(".log")) continue;
        try { fs.rmSync(baseDir + "\\" + n + "\\" + sub, { recursive: true, force: true }); } catch {}
      }
    }

    function findOnset(vals, times) {
      let runStart = -1;
      for (let i = 0; i < vals.length; i++) {
        if (vals[i] >= 10) {
          if (runStart < 0) runStart = i;
          if (times[i] - times[runStart] >= 10 - 1e-6 || (i - runStart + 1) >= 5) return { t: times[runStart], idx: runStart };
        } else {
          runStart = -1;
        }
      }
      return { t: null, idx: -1 };
    }
    function medArr(a) {
      if (!a.length) return 0;
      const s = [...a].sort((x, y) => x - y);
      const m = Math.floor(s.length / 2);
      return +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(1);
    }
    const timesArr = series.map((x) => x.t_s);
    const combOnset = findOnset(series.map((x) => (x.tips[0] + x.tips[1] + x.tips[2]) / 3), timesArr);
    const nodeOnsets = [0, 1, 2].map((ni) => findOnset(series.map((x) => x.tips[ni]), timesArr).t);
    const nodesGe10AtOnset = combOnset.idx >= 0 ? series[combOnset.idx].tips.filter((t) => t >= 10).length : 0;
    const medianBlkDiffs = {
      n1_n2: medArr(series.map((x) => x.blocks[0] - x.blocks[1])),
      n1_n3: medArr(series.map((x) => x.blocks[0] - x.blocks[2])),
      n2_n3: medArr(series.map((x) => x.blocks[1] - x.blocks[2])),
    };
    const avgTips = tipSum / Math.max(1, samples);
    const row = {
      host_capture_summary: hostCapture.summaryFile.split(/[\\/]/).pop(),
      topology: "sym3cycle", peer_topology: peerTopo, peer_topo_retries: peerTopoRetries, node_loglevel: nodeLogLevel, node_bin_sha256: mode === "DK21" ? LAUNCH_HASHES.kaspad_v21_sha256 : LAUNCH_HASHES.kaspad_sha256,
      onset_s: combOnset.t, onset_per_node_s: nodeOnsets, nodes_ge10_at_onset: nodesGe10AtOnset,
      median_blk_diffs: medianBlkDiffs,
      arm, mode, delay_ms: DELAY_MS, trial, active_s: Math.round(activeWallS),
      started: new Date(wallStart).toISOString(),
      blocks: totalBlocks, bps: +avgBps.toFixed(2),
      cpu_pct_node: +cpuPctNode.toFixed(1),
      cpu_ms_per_blk: +cpuMsPerBlk.toFixed(2),
      avg_tips: +avgTips.toFixed(2), max_tips: maxTips,
      storm: avgTips > 10,
      avg_lag: +(lagSum / Math.max(1, samples)).toFixed(1), max_lag: maxLag,
      sink_agree_pct: Math.round((sinkAgree / Math.max(1, samples)) * 100),
      avg_parents: avgParents, avg_mergeset: avgMergeset, parents_hist: parentsHist, sampled_blks: sampledBlks,
      proxy_p50_ms: proxyStats.p50_ms ?? -1, proxy_p95_ms: proxyStats.p95_ms ?? -1, proxy_max_ms: proxyStats.max_ms ?? -1,
      ibd_lines: ibdLines, orphan_lines: orphanLines,
      blocks_found: blocksFound, found_bps: +(blocksFound / activeWallS).toFixed(2), blocks_submitted: blocksSubmitted, submitted_bps: +(blocksSubmitted / activeWallS).toFixed(2), route_full_rejects: routeFullRejects, converged, settle_ms: settleMs, panics, errors, affinity: aff,
      smoke: process.env.SMOKE_NOTE || null,
      launch_hashes: LAUNCH_HASHES,
      transport_evidence: transport,
      miner_settings: { threads: 1, mine_when_not_synced: true, transport: "grpc" },
      clock_jumps_over_500ms: clockJumps,
      settle_hold_ms: HOLD_MS,
      settle_censored: censored,
      settle_time_to_agreement_ms: settleMs,
      settle_samples: settleSeries.length,
      settle_end_block_count: finalInfos.map((x) => x.blockCount),
      settle_end_sinks_equal: finalInfos[0].sink === finalInfos[1].sink && finalInfos[1].sink === finalInfos[2].sink,
      settle_end_counts_equal: finalInfos[0].blockCount === finalInfos[1].blockCount && finalInfos[1].blockCount === finalInfos[2].blockCount,
      settle_end_header_count: finalInfos.map((x) => x.headerCount),
      settle_end_virtual_daa_score: finalInfos.map((x) => x.virtualDaaScore),
      settle_end_tip_count: finalInfos.map((x) => (x.tipHashes || []).length),
      settle_end_tips_equal: sameTips(finalInfos),
      settle_end_virtual_daa_equal: finalInfos[0].virtualDaaScore === finalInfos[1].virtualDaaScore && finalInfos[1].virtualDaaScore === finalInfos[2].virtualDaaScore,
      settle_secondary_tips_and_daa_agree_samples: settleSeries.filter((x) => x.sinks_equal && x.tips_equal && x.virtual_daa_equal).length,
      logical_cpu_samples: series.filter((x) => Array.isArray(x.logical_cpu_pct)).length,
      template_rpc_samples: series.filter((x) => Array.isArray(x.template_rpc_ms) && x.template_rpc_ms.every((v) => typeof v === "number")).length,
      tn14_node_cpu_s: bgDelta(bgStart.node, bgEnd.node), tn14_miner_cpu_s: bgDelta(bgStart.miner, bgEnd.miner), tn14_pids_found: bgPids.node.length + "+" + bgPids.miner.length, desk_free_ram_gb_start: freeRamStartGb,
      peer_topology_end: peerTopoEnd, peer_topo_end_ok: peerTopoEndOk, dk_marker_n1: dkMarkers[0], dk_marker_n2: dkMarkers[1], dk_marker_n3: dkMarkers[2], dk_marker_total: dkMarkers[0] + dkMarkers[1] + dkMarkers[2],
      dk_retries: dkRetries, dk_retries_total: dkRetries[0] + dkRetries[1] + dkRetries[2],
      dk_cycle_guards: dkCycleGuards,
      v21_post_sink_calls: v21Calls, v21_post_sink_calls_total: v21TotalCalls,
      v21_post_sink_attempts_sum: v21AttemptsSum, v21_post_sink_attempts_mean: v21TotalCalls > 0 ? +(v21TotalAttempts / v21TotalCalls).toFixed(4) : null,
      v21_post_sink_fallbacks: v21Fallbacks, v21_post_sink_fallbacks_total: v21TotalFallbacks,
      v21_post_sink_fallback_rate: v21TotalCalls > 0 ? +(v21TotalFallbacks / v21TotalCalls).toFixed(6) : null,
      v21_attempts_hist: v21AttemptsHist,
      vp_quiescent: vpQuiescent, vp_quiescent_ms: vpQuiescentMs, vp_quiescent_nodes_end: lastQuietNodes,
      sink_agree_ms: sinkAgreeMs,
      settle_cpu_ms_per_node: settleCpuMsPerNode, settle_cpu_ms_total: settleCpuMsPerNode.some((v) => v === null) ? null : settleCpuMsPerNode[0] + settleCpuMsPerNode[1] + settleCpuMsPerNode[2],
      settle_end_virtual_parent_count: finalVps.counts,
      settle_end_virtual_parents_equal: finalVps.equal,
      settle_end_virtual_parents_inter3: finalVps.inter3,
      settle_end_virtual_parents_union3: finalVps.union3,
      settle_end_pruning_points_equal: finalPpEq,
      sink_blocks: sinkBlocks,
      vchain_div_index: vchainInfo.div_index, vchain_common_prefix: vchainInfo.common_prefix, vchain_lens: vchainInfo.lens, vchain_equal: vchainInfo.equal, vchain_ok: vchainInfo.ok,
      proc_blocks: procBlocks, proc_headers: procHeaders, acc_blocks: accBlocks, cpu_s_per_wall_s: +(totalCpuActiveMs / 1000 / activeWallS / 3).toFixed(4), cpu_s_n1: +((cpuEnd[0] - cpuStart[0]) / 1000).toFixed(3), cpu_s_n2: +((cpuEnd[1] - cpuStart[1]) / 1000).toFixed(3), cpu_s_n3: +((cpuEnd[2] - cpuStart[2]) / 1000).toFixed(3),
    };
    Object.assign(row, {
      amendment: "A30",
      trial_id: trialId,
      block: PLAN.find((p) => p.mode === mode && p.trial === trial)?.block ?? null,
      position: PLAN.find((p) => p.mode === mode && p.trial === trial)?.position ?? null,
      preflight: A30_PREFLIGHT,
      fixed_settle_ms: FIXED_SETTLE_MS,
      settle_ran_ms: settleEndMs,
      sinks_equal_at_fixed_settle_900s: primaryEqual,
      primary_sample_t_ms: primaryT,
      primary_missing_reason: primaryReason,
      busy_at_fixed_time: busyAtFixed,
      vp_quiescent_before_fixed_time: vpQuiescent && vpQuiescentSampleMs >= 0 && vpQuiescentSampleMs <= FIXED_SETTLE_MS,
      vp_quiescent_sample_ms: vpQuiescentSampleMs,
      time_to_stable_agreement_ms: timeToStable,
      stable_agreement_censored: stableCensored,
      legacy_settle_censored_note: "settle_censored is the legacy flag: false only if equal sinks and equal block counts were held 5 s; not quiescence",
      a30_binary_hash_checks: hashChecks,
      a30proc_summary: a30Summary,
      series_dir_layout: "<LOGROOT>/<trial_id>/",
      a30_loglevel_check: logLevelCheck,
      proxy_settle_delta_by_direction: dirDelta,
      relay_records_summary: relaySummary,
    });
    console.log("RUN27_ROW:", JSON.stringify(row));
    fs.appendFileSync(OUT_JSONL, JSON.stringify(row) + "\n");
    return row;
  } catch (err) {
    for (const m of miners) { try { m.kill(); } catch {} }
    for (const n of nodes) { try { n.kill(); } catch {} }
    try { proxy.kill(); } catch {}
    throw err;
  }
}

const done = new Set();
if (fs.existsSync(OUT_JSONL)) {
  for (const line of fs.readFileSync(OUT_JSONL, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try { const r = JSON.parse(line); done.add(r.arm + ":" + r.mode + ":" + r.trial + ":" + r.delay_ms); } catch {}
  }
}
try {
  for (const p of PLAN) {
    const d = p.delay || DELAY_ENV_MS;
    if (done.has(p.arm + ":" + p.mode + ":" + p.trial + ":" + d)) { console.log("SKIP", p); continue; }
    checkBinaryHashes(p.mode, "before_trial_" + p.mode + "_t" + p.trial);
    await runOne(p.arm, p.mode, p.trial, d);
  }
  console.log("RUN27_BATCH_DONE");
} finally {
  winHelper.close();
}