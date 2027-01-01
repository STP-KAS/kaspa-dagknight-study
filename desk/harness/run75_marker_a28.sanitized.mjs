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

const PLAN = (process.argv[2] || "").split(",").filter(Boolean).map((s) => {
  const [arm, mode, trial, delay] = s.split(":");
  return { arm, mode, trial: Number(trial), delay: delay ? Number(delay) : null };
});
const DELAY_ENV_MS = Number(process.env.DELAY_MS || 500);
const ACTIVE_SEC = Number(process.env.ACTIVE_SEC || 300);
const SETTLE_MS = Number(process.env.SETTLE_MS || 90000);

const BASE = "C:\\Users\\<user>\\dk-devnet\\stage11";
const KASPAD = process.env.KASPAD_EXE || "C:\\Users\\<user>\\dk-devnet\\src\\rusty-kaspa\\target\\release\\kaspad.exe";
const MINER = "C:\\kaspa\\kaspa-miner\\kaspa-miner.exe";
const PROXY = BASE + "\\delay_proxy_stats_win.mjs";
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

function sha256File(path) {
  return crypto.createHash("sha256").update(fs.readFileSync(path)).digest("hex").toUpperCase();
}
const LAUNCH_HASHES = {
  harness_sha256: sha256File(fileURLToPath(import.meta.url)),
  collector_sha256: sha256File(BASE + "\\host_capture.mjs"),
  helper_sha256: sha256File(HELPER),
  kaspad_sha256: sha256File(KASPAD),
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

function httpJson(port) {
  return new Promise((resolve) => {
    const req = http.get({ host: "127.0.0.1", port, path: "/stats" }, (res) => {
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
  const override = mode === "DK"
    ? "C:\\Users\\<user>\\dk-devnet\\override-dk.json"
    : BASE + "\\override-gd.json";
  const tag = arm + "_" + mode.toLowerCase() + "_" + DELAY_MS + "ms_t" + trial;
  const baseDir = LOGROOT + "\\" + tag;
  fs.rmSync(baseDir, { recursive: true, force: true });
  for (const n of ["n1", "n2", "n3"]) fs.mkdirSync(baseDir + "\\" + n, { recursive: true });

  const layout = LAYOUTS[arm];
  const proxy = spawn("node", [
    PROXY, String(DELAY_MS), "15", "<port>",
    "127.0.0.1:<port>:127.0.0.1:<port>",
    "127.0.0.1:<port>:127.0.0.1:<port>",
    "127.0.0.1:<port>:127.0.0.1:<port>",
  ], { stdio: "ignore" });
  hostCapture.track("proxy", proxy);
  if (layout) await winHelper.setAff(proxy.pid, layout.proxy);

  const logFds = [1, 2, 3].map((i) => fs.openSync(baseDir + "\\n" + i + ".log", "w"));
  const nodeArgs = [
    ["--listen=127.0.0.1:<port>", "--rpclisten=127.0.0.1:<port>", "--rpclisten-borsh=127.0.0.1:<port>", "--rpclisten-json=127.0.0.1:<port>", "--appdir", baseDir + "\\n1", "--outpeers=1"],
    ["--listen=127.0.0.1:<port>", "--rpclisten=127.0.0.1:<port>", "--rpclisten-borsh=127.0.0.1:<port>", "--rpclisten-json=127.0.0.1:<port>", "--appdir", baseDir + "\\n2", "--outpeers=1"],
    ["--listen=127.0.0.1:<port>", "--rpclisten=127.0.0.1:<port>", "--rpclisten-borsh=127.0.0.1:<port>", "--rpclisten-json=127.0.0.1:<port>", "--appdir", baseDir + "\\n3", "--outpeers=1"],
  ];
  const nodes = nodeArgs.map((extra, i) => {
    const child = spawn(KASPAD, [
      "--devnet", "--override-params-file=" + override, "--nodnsseed", "--disable-upnp", "--enable-unsynced-mining",
      "--ram-scale=0.5", "--rocksdb-cache-size=64",
      ...extra, "--maxinpeers=6", "--unsaferpc", "--loglevel=" + (process.env.NODE_LOGLEVEL || "info"),
    ], { stdio: ["ignore", logFds[i], logFds[i]] });
    return hostCapture.track("node" + (i + 1), child);
  });
  if (layout) {
    for (let i = 0; i < 3; i++) await winHelper.setAff(nodes[i].pid, layout.node[i]);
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

    while (performance.now() < endAt) {
      await sleep(2000);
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
      try { const psx = await httpJson(26199); proxySeries.push({ t_s: +((performance.now() - tStart) / 1000).toFixed(1), inFlight: psx.inFlight, maxInFlight: psx.maxInFlight, totalChunks: psx.totalChunks, totalBytes: psx.totalBytes, dirs: psx.dirs }); } catch {}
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
    let converged = false, settleMs = -1;
    let agreeStart = null;
    let censored = true;
    const settleSeries = [];
    const sinkLabels = new Map();
    let sinkSeq = 0;
    function sameTips(infos) {
      const keys = infos.map((x) => [...(x.tipHashes || [])].sort().join(","));
      return keys[0] === keys[1] && keys[1] === keys[2];
    }
    function sinkLabel(h) {
      if (!sinkLabels.has(h)) sinkLabels.set(h, ++sinkSeq);
      return sinkLabels.get(h);
    }
    let finalInfos = await Promise.all(rpcs.map((r) => r.call("getBlockDagInfo")));
    let lastRecord = -1e9;
    while (performance.now() - tSettle0 < SETTLE_MS) {
      finalInfos = await Promise.all(rpcs.map((r) => r.call("getBlockDagInfo")));
      const elapsed = performance.now() - tSettle0;
      const sinksEqual = finalInfos[0].sink === finalInfos[1].sink && finalInfos[1].sink === finalInfos[2].sink;
      const countsEqual = finalInfos[0].blockCount === finalInfos[1].blockCount && finalInfos[1].blockCount === finalInfos[2].blockCount;
      if (elapsed - lastRecord >= 1000 || settleSeries.length === 0) {
        settleSeries.push({
          t_ms: Math.round(elapsed),
          block_count: finalInfos.map((x) => x.blockCount),
          sink_label: finalInfos.map((x) => sinkLabel(x.sink)),
          sinks_equal: sinksEqual,
          counts_equal: countsEqual,
          header_count: finalInfos.map((x) => x.headerCount),
          virtual_daa_score: finalInfos.map((x) => x.virtualDaaScore),
          tip_count: finalInfos.map((x) => (x.tipHashes || []).length),
          tips_equal: sameTips(finalInfos),
          virtual_daa_equal: finalInfos[0].virtualDaaScore === finalInfos[1].virtualDaaScore && finalInfos[1].virtualDaaScore === finalInfos[2].virtualDaaScore,
          header_count_equal: finalInfos[0].headerCount === finalInfos[1].headerCount && finalInfos[1].headerCount === finalInfos[2].headerCount,
        });
        lastRecord = elapsed;
      }
      if (sinksEqual && countsEqual) {
        if (agreeStart === null) agreeStart = elapsed;
        if (elapsed - agreeStart >= HOLD_MS) {
          converged = true;
          settleMs = Math.round(agreeStart);
          censored = false;
          break;
        }
      } else {
        agreeStart = null;
      }
      await sleep(100);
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
      end: true,
    });
    fs.writeFileSync(baseDir + "\\settle_series.json", JSON.stringify(settleSeries));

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
    for (const n of nodes) { try { n.kill(); } catch {} }
    try { proxy.kill(); } catch {}
    await sleep(1500);
    for (const fd of [...logFds, ...minerFds]) { try { fs.closeSync(fd); } catch {} }

    let panics = 0, errors = 0, ibdLines = 0, orphanLines = 0;
    const dkMarkers = [0, 0, 0];
    let blocksFound = 0, blocksSubmitted = 0, routeFullRejects = 0;
    for (const i of [1, 2, 3]) { const mt = fs.readFileSync(baseDir + "\\miner" + i + ".log", "utf8"); blocksFound += (mt.match(/Found a block:/g)?.length || 0); blocksSubmitted += (mt.match(/Block submitted successfully!/g)?.length || 0); routeFullRejects += (mt.match(/route is full/g)?.length || 0); }
    for (const i of [1, 2, 3]) {
      const txt = fs.readFileSync(baseDir + "\\n" + i + ".log", "utf8");
      panics += (txt.match(/panic/gi)?.length || 0);
      errors += (txt.match(/\[ERROR/g)?.length || 0);
      ibdLines += (txt.match(/IBD/g)?.length || 0);
      orphanLines += (txt.match(/orphan/gi)?.length || 0);
      dkMarkers[i - 1] = (txt.match(/Dagknight selected candidate/g) || []).length;
    }
    const transport = [];
    for (const i of [1, 2, 3]) {
      const txt = fs.readFileSync(baseDir + "\\n" + i + ".log", "utf8");
      transport.push({
        node: "n" + i,
        grpc_server_starting: (txt.match(/GRPC Server starting/g) || []).length,
        grpc_incoming_connections: (txt.match(/GRPC, new incoming connection/g) || []).length,
      });
    }
    fs.writeFileSync(baseDir + "\\series.json", JSON.stringify(series));
    fs.writeFileSync(baseDir + "\\proxy_series.json", JSON.stringify(proxySeries));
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
      topology: "sym3cycle", peer_topology: peerTopo, peer_topo_retries: peerTopoRetries, node_loglevel: (process.env.NODE_LOGLEVEL || "info"),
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
      peer_topology_end: peerTopoEnd, peer_topo_end_ok: peerTopoEndOk, dk_marker_n1: dkMarkers[0], dk_marker_n2: dkMarkers[1], dk_marker_n3: dkMarkers[2], dk_marker_total: dkMarkers[0] + dkMarkers[1] + dkMarkers[2], cpu_s_per_wall_s: +(totalCpuActiveMs / 1000 / activeWallS / 3).toFixed(4), cpu_s_n1: +((cpuEnd[0] - cpuStart[0]) / 1000).toFixed(3), cpu_s_n2: +((cpuEnd[1] - cpuStart[1]) / 1000).toFixed(3), cpu_s_n3: +((cpuEnd[2] - cpuStart[2]) / 1000).toFixed(3),
    };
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
    await runOne(p.arm, p.mode, p.trial, d);
  }
  console.log("RUN27_BATCH_DONE");
} finally {
  winHelper.close();
}