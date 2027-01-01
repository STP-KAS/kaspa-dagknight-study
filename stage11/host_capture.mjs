// Amendment 23 host telemetry. Read-only with respect to public nodes and miners.
// Output is local evidence; review under Rule 15 before publishing.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execFile, execFileSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round = (x) => Number.isFinite(x) ? Math.round(x * 1000) / 1000 : null;
const number = (x) => x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x);
const gb = (x) => number(x) === null ? null : round(Number(x) / 1024 ** 3);
const now = () => new Date().toISOString();

function pidList(v) {
  if (v === undefined || v === null || v === "") return null;
  const a = Array.isArray(v) ? v : String(v).split(",");
  return a.map((x) => {
    const n = Number(x);
    if (!Number.isInteger(n) || n <= 0) throw new Error("Invalid configured process identifier");
    return n;
  });
}

export class SamplerDetector {
  constructor({ cadenceSec = 2, emit = () => {}, firstMaxSec = cadenceSec * 1.5 } = {}) {
    this.cadence = cadenceSec;
    this.limit = cadenceSec * 1.5;
    this.firstMax = firstMaxSec;
    this.emit = emit;
    this.count = 0;
    this.failed = 0;
    this.gaps = 0;
    this.last = null;
    this.maxInterval = 0;
    this.ended = false;
  }
  flag(type, detail = {}) {
    this.gaps++;
    this.emit("H1", type, detail);
  }
  sample(t, values = {}, durationMs = null) {
    const detail = { t_s: number(t), duration_ms: durationMs === null ? null : round(durationMs) };
    if (!Number.isFinite(t)) {
      this.failed++;
      this.flag("invalid_sample_time", detail);
      return false;
    }
    const missing = Object.entries(values).filter(([, v]) => v === null || v === undefined || v === "" || (typeof v === "number" && !Number.isFinite(v))).map(([k]) => k);
    if (missing.length) {
      this.failed++;
      this.flag("missing_sample", { ...detail, fields: missing });
      return false;
    }
    if (this.last === null) {
      if (t > this.firstMax || t < 0) this.flag("late_or_invalid_first_sample", detail);
    } else {
      const dt = round(t - this.last);
      if (dt <= 0) {
        this.flag("nonincreasing_sample_time", { ...detail, previous_s: this.last });
        return false;
      }
      this.maxInterval = Math.max(this.maxInterval, dt);
      if (dt > this.limit) {
        this.flag("sampler_gap", { ...detail, previous_s: this.last, gap_s: dt,
          estimated_missing_samples: Math.max(1, Math.round(dt / this.cadence) - 1) });
      }
    }
    this.last = t;
    this.count++;
    return true;
  }
  failure(t, type = "missing_sample") {
    this.failed++;
    this.flag(type, { t_s: round(t) });
  }
  end(activeSec) {
    if (this.ended) return;
    this.ended = true;
    if (this.last === null) this.flag("no_samples", { active_s: activeSec });
    else if (activeSec - this.last > this.limit) {
      this.flag("early_sampling_end", { last_s: this.last, active_s: activeSec, gap_s: round(activeSec - this.last) });
    }
  }
  summary() {
    return { samples: this.count, failed_samples: this.failed, events: this.gaps,
      max_interval_s: round(this.maxInterval), last_s: this.last, threshold_s: this.limit };
  }
}

const WINDOWS_WORKER = String.raw`
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
while ($null -ne ($request = [Console]::In.ReadLine())) {
  try {
    $o = Get-CimInstance Win32_OperatingSystem
    $m = Get-CimInstance Win32_PerfRawData_PerfOS_Memory
    $sys = $null
    try { $sys = Get-CimInstance Win32_PerfFormattedData_PerfOS_System } catch {}
    $d = $null
    try { $d = Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk -Filter "Name='_Total'" } catch {}
    $ps = @(Get-CimInstance Win32_Process | Where-Object {
      $_.Name -like 'kaspad*' -or $_.Name -like '*miner*' -or $_.Name -like 'node*'
    } | ForEach-Object {
      [pscustomobject]@{
        pid = [int]$_.ProcessId
        name = $_.Name
        identity = [string]$_.CreationDate
        cpu_s = ([double]$_.KernelModeTime + [double]$_.UserModeTime) / 10000000
        cmd = [string]$_.CommandLine
      }
    })
    $result = [pscustomobject]@{
      free_bytes = [double]$o.FreePhysicalMemory * 1024
      total_bytes = [double]$o.TotalVisibleMemorySize * 1024
      commit_bytes = $m.CommittedBytes
      commit_limit_bytes = $m.CommitLimit
      processor_queue = if ($sys) { $sys.ProcessorQueueLength } else { $null }
      disk_queue = if ($d) { $d.CurrentDiskQueueLength } else { $null }
      processes = $ps
    }
    [Console]::Out.WriteLine((ConvertTo-Json -InputObject $result -Depth 5 -Compress))
  } catch {
    [Console]::Out.WriteLine('{"collector_error":true}')
  }
  [Console]::Out.Flush()
}
`;

function createWindowsReader() {
  let child = null, pending = null, closed = false;
  function open() {
    const encoded = Buffer.from(WINDOWS_WORKER, "utf16le").toString("base64");
    child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
      { stdio: ["pipe", "pipe", "ignore"], windowsHide: true });
    const fail = () => {
      if (pending) {
        const p = pending; pending = null; clearTimeout(p.timer);
        p.reject(new Error("Windows host collector stopped"));
      }
    };
    child.on("error", fail);
    child.on("exit", () => { fail(); child = null; });
    child.stdin.on("error", fail);
    createInterface({ input: child.stdout }).on("line", (line) => {
      if (!pending || !line.trim()) return;
      const p = pending; pending = null; clearTimeout(p.timer);
      try {
        const v = JSON.parse(line.replace(/^\uFEFF/, ""));
        if (v.collector_error) throw new Error("Windows host query failed");
        p.resolve(v);
      } catch { p.reject(new Error("Invalid Windows host query response")); }
    });
  }
  return {
    read() {
      if (closed) return Promise.reject(new Error("Windows host collector closed"));
      if (!child) open();
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending = null;
          reject(new Error("Windows host query timeout"));
          try { child?.kill(); } catch {}
          child = null;
        }, 10000);
        pending = { resolve, reject, timer };
        child.stdin.write("read\n");
      });
    },
    close() {
      closed = true;
      if (!child) return;
      const c = child;
      try { c.stdin.end(); } catch {}
      const t = setTimeout(() => { try { c.kill(); } catch {} }, 1000);
      t.unref();
      c.once("exit", () => clearTimeout(t));
    }
  };
}

function arg(args, ...names) {
  for (let i = 0; i < args.length; i++) {
    for (const n of names) {
      if (args[i] === n) return args[i + 1] ?? null;
      if (args[i].startsWith(n + "=")) return args[i].slice(n.length + 1);
    }
  }
  return null;
}
function isTn14(args) {
  if (args.includes("--devnet") || args.some((a) => a === "--simnet" || a.startsWith("--simnet="))) return false;
  if (args.includes("--testnet-14") || arg(args, "--network", "--net") === "testnet-14") return true;
  return (args.includes("--testnet") || args.includes("--testnet=true")) && arg(args, "--netsuffix") === "14";
}
let clockTicks = 100;
if (process.platform === "linux") {
  try {
    const n = Number(execFileSync("getconf", ["CLK_TCK"], { encoding: "utf8", timeout: 2000 }).trim());
    if (n > 0) clockTicks = n;
  } catch {}
}

function linuxProcesses() {
  const out = [];
  for (const name of fs.readdirSync("/proc")) {
    if (!/^\d+$/.test(name)) continue;
    try {
      const base = "/proc/" + name;
      const args = fs.readFileSync(base + "/cmdline", "utf8").split("\0").filter(Boolean);
      if (!args.length) continue;
      const exe = path.basename(args[0]);
      const script = exe === "node" || exe.startsWith("node") ? path.basename(args[1] || "") : "";
      if (!/kaspad|miner/i.test(exe + " " + script)) continue;
      const stat = fs.readFileSync(base + "/stat", "utf8");
      const f = stat.slice(stat.lastIndexOf(")") + 2).trim().split(/\s+/);
      out.push({ pid: Number(name), name: script || exe, identity: f[19],
        cpu_s: (Number(f[11]) + Number(f[12])) / clockTicks, args });
    } catch {}
  }
  return out;
}

function cpuSnapshot() {
  if (process.platform === "linux") {
    const line = fs.readFileSync("/proc/stat", "utf8").split("\n")[0];
    const v = line.trim().split(/\s+/).slice(1).map(Number);
    // user, nice, system, idle, iowait, irq, softirq, steal; exclude guest already counted in user.
    const total = v.slice(0, 8).reduce((a, b) => a + b, 0);
    return { total, idle: v[3] + v[4], steal: v[7] || 0, iowait: v[4] || 0 };
  }
  let total = 0, idle = 0;
  for (const c of os.cpus()) {
    total += Object.values(c.times).reduce((a, b) => a + b, 0);
    idle += c.times.idle;
  }
  return { total, idle, steal: null, iowait: null };
}

function runFile(cmd, args, timeout = 15000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { encoding: "utf8", timeout, maxBuffer: 4 * 1024 * 1024, windowsHide: true },
      (err, stdout) => resolve({ ok: !err, stdout: stdout || "" }));
  });
}

export async function collectOsEvents(startUtc, endUtc = now()) {
  if (!Number.isFinite(Date.parse(startUtc)) || !Number.isFinite(Date.parse(endUtc))) throw new Error("Invalid event time");
  if (process.platform === "win32") {
    const a = new Date(startUtc).toISOString(), b = new Date(endUtc).toISOString();
    const lines = [
      "$ErrorActionPreference='Stop'",
      "$out=@{status='ok';events=@();logs=@{}}",
      "@('System','Application') | ForEach-Object {",
      "  $name=$_",
      "  try {",
      "    $f=@{LogName=$name;StartTime=[datetime]::Parse('START').ToLocalTime();EndTime=[datetime]::Parse('END').ToLocalTime()}",
      "    $e=@(Get-WinEvent -FilterHashtable $f -ErrorAction Stop)",
      "    $out.logs[$name]='ok'",
      "    foreach($x in $e){",
      "      if($x.Level -in 1,2,3 -or $x.Id -in 41,6005,6006,6008,2004,1000,1002 -or $x.ProviderName -match 'Resource-Exhaustion|disk|Ntfs|storahci|WHEA'){",
      "        $out.events += @{log=$name;id=$x.Id;level=$x.Level;provider=$x.ProviderName;utc=$x.TimeCreated.ToUniversalTime().ToString('o')}",
      "      }",
      "    }",
      "  } catch {",
      "    if($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*'){$out.logs[$name]='ok'} else {$out.logs[$name]='unavailable';$out.status='partial'}",
      "  }",
      "}",
      "ConvertTo-Json -InputObject $out -Depth 5 -Compress"
    ];
    const script = lines.join("\n").replace("START", a).replace("'END'", "'" + b + "'");
    const r = await runFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand",
      Buffer.from(script, "utf16le").toString("base64")], 20000);
    if (r.ok) {
      try { return JSON.parse(r.stdout.replace(/^\uFEFF/, "")); } catch {}
    }
    return { status: "unavailable", events: null };
  }
  if (process.platform === "linux") {
    const a = (Date.parse(startUtc) / 1000).toFixed(3), b = (Date.parse(endUtc) / 1000).toFixed(3);
    const r = await runFile("journalctl", ["-k", "--no-pager", "-o", "json", "--since", "@" + a, "--until", "@" + b]);
    if (!r.ok || !r.stdout.trim()) {
      const d = await runFile("dmesg", ["--notime", "--raw"]);
      if (!d.ok) {
        // An empty successful journal query is valid only if the journal itself is readable.
        if (r.ok) {
          const check = await runFile("journalctl", ["-k", "-n", "1", "--no-pager", "-q", "-o", "json"]);
          if (check.ok && check.stdout.trim()) return { status: "ok", events: [] };
        }
        return { status: "unavailable", events: null };
      }
      // dmesg without timestamps cannot establish when an event occurred.
      return { status: "partial", events: null,
        untimed_oom_lines: d.stdout.split("\n").filter((l) => /out of memory|oom-kill|killed process/i.test(l)).length };
    }
    try {
      const events = r.stdout.trim().split("\n").map((l) => JSON.parse(l))
        .filter((e) => typeof e.MESSAGE === "string" && /out of memory|oom-kill|killed process|I\/O error|blocked for more than/i.test(e.MESSAGE))
        .map((e) => ({ utc: new Date(Number(e.__REALTIME_TIMESTAMP) / 1000).toISOString(),
          type: /out of memory|oom-kill|killed process/i.test(e.MESSAGE) ? "oom" : "kernel_io_or_stall" }));
      return { status: "ok", events };
    } catch { return { status: "unavailable", events: null }; }
  }
  return { status: "unavailable", events: null };
}

function deltaPublic(a, b) {
  const result = {};
  if (!a || !b) return { window_start_utc: a?.utc ?? null, window_end_utc: b?.utc ?? null,
    tn14_node_cpu_s: null, tn14_miner_cpu_s: null, status: "missing" };
  let status = "ok";
  for (const role of ["node", "miner"]) {
    const x = a.public?.[role] ?? [], y = b.public?.[role] ?? [];
    let value = null;
    if (x.length && x.length === y.length) {
      let sum = 0, valid = true;
      for (const p of x) {
        const q = y.find((v) => v.pid === p.pid && v.identity === p.identity);
        if (!q || number(p.cpu_s) === null || number(q.cpu_s) === null || q.cpu_s < p.cpu_s) { valid = false; break; }
        sum += q.cpu_s - p.cpu_s;
      }
      if (valid) value = round(sum);
    }
    if (value === null) status = "partial";
    result["tn14_" + role + "_cpu_s"] = value;
    result["tn14_" + role + "_count"] = { start: x.length, end: y.length };
  }
  return { window_start_utc: a.utc, window_end_utc: b.utc, ...result, status };
}

export class HostCapture {
  constructor(options = {}) {
    this.trial = String(options.trial ?? "trial").replace(/[^A-Za-z0-9_.-]/g, "_");
    this.outDir = path.resolve(options.outDir ?? "host-capture");
    fs.mkdirSync(this.outDir, { recursive: true });
    this.diskPaths = options.diskPaths?.length ? options.diskPaths : [this.outDir];
    this.intervalMs = options.intervalMs ?? 5000;
    this.strict = options.strict ?? true;
    this.nodePids = pidList(options.tn14NodePids ?? process.env.HOST_TN14_NODE_PIDS);
    this.minerPids = pidList(options.tn14MinerPids ?? process.env.HOST_TN14_MINER_PIDS);
    this.windows = process.platform === "win32" ? createWindowsReader() : null;
    this.reader = options.reader ?? null;
    this.prefix = path.join(this.outDir, this.trial + "-" + Date.now() + "-" + process.pid);
    let suffix = 0;
    while (fs.existsSync(this.prefix + ".host.jsonl")) {
      this.prefix = path.join(this.outDir, this.trial + "-" + Date.now() + "-" + process.pid + "-" + (++suffix));
    }
    this.logFile = this.prefix + ".host.jsonl";
    this.summaryFile = this.prefix + ".host-summary.json";
    this.startedUtc = now();
    this.phase = "setup";
    this.events = [];
    this.hosts = [];
    this.procs = [];
    this.queue = Promise.resolve();
    this.finished = false;
    this.writeErrors = 0;
    this.detector = null;
    this.lastHost = null;
    this.samplerCadence = options.cadenceSec ?? 2;
  }

  write(record) {
    try { fs.appendFileSync(this.logFile, JSON.stringify({ trial: this.trial, utc: now(), phase: this.phase, ...record }) + "\n"); }
    catch {
      this.writeErrors++;
      if (this.writeErrors === 1) console.error("HOST_CAPTURE_WRITE_FAILED");
    }
  }

  event(tier, type, detail = {}) {
    if (this.finished) return;
    const e = { tier, type, classification: "host-outage candidate", utc: now(), phase: this.phase, ...detail };
    this.events.push(e);
    this.write({ kind: "event", ...e });
  }

  async start() {
    const baseline = await this.capture();
    const missing = !baseline || baseline.free_ram_gb === null || baseline.commit_gb === null ||
      baseline.disks.some((d) => d.free_gb === null);
    if (missing && this.strict) {
      this.event("H1", "host_collector_preflight_failed");
      await this.finish("preflight_failed");
      throw new Error("Required host telemetry is unavailable; trial not started");
    }
    this.timer = setInterval(() => {
      if (!this.inFlight) this.capture().catch(() => {});
    }, this.intervalMs);
    this.timer.unref();
    return this;
  }

  track(label, child) {
    const p = { label, child, started_utc: now(), exited: false, exit_code: null, signal: null,
      exited_utc: null, planned: false, stop_requested_utc: null };
    this.procs.push(p);
    const mark = (code, signal) => {
      if (p.exited) return;
      p.exited = true; p.exit_code = code ?? null; p.signal = signal ?? null; p.exited_utc = now();
      this.write({ kind: "process_exit", ...this.procRecord(p) });
      if (!p.planned) this.event("H1", "unexpected_process_exit", this.procRecord(p));
    };
    p.done = new Promise((resolve) => {
      child.once("exit", (code, signal) => { mark(code, signal); resolve(); });
      child.once("error", () => {
        this.event("H1", "process_error", { label });
        if (!child.pid) { mark(null, null); resolve(); }
      });
    });
    if (child.exitCode !== null && child.exitCode !== undefined || child.signalCode) {
      mark(child.exitCode, child.signalCode);
    }
    const original = child.kill.bind(child);
    child.kill = (...args) => {
      if (!p.exited && !p.planned) {
        p.planned = true;
        p.stop_requested_utc = now();
      }
      return original(...args);
    };
    return child;
  }

  procRecord(p) {
    return { label: p.label, started_utc: p.started_utc, exited_utc: p.exited_utc,
      exit_code: p.exit_code, signal: p.signal,
      stop: !p.exited ? "exit_not_recorded" : p.planned ? "planned" : "unexpected",
      stop_requested_utc: p.stop_requested_utc };
  }

  publicProcesses(processes) {
    if (!Array.isArray(processes)) processes = processes ? [processes] : [];
    const privatePids = new Set(this.procs.map((p) => p.child.pid).filter(Boolean));
    const ps = processes.filter((p) => !privatePids.has(p.pid)).map((p) => ({
      ...p, args: p.args ?? ((String(p.cmd || "").match(/"[^"]*"|[^\s]+/g) || []).map((x) => x.replace(/^"|"$/g, "")))
    }));
    const isNode = (p) => /^kaspad(?:\.exe)?$/i.test(p.name || "");
    const nodes = this.nodePids ? ps.filter((p) => this.nodePids.includes(p.pid)) :
      ps.filter((p) => isNode(p) && isTn14(p.args));
    const endpoints = new Set();
    for (const n of nodes) {
      for (const k of ["--rpclisten", "--rpclisten-borsh", "--rpclisten-json"]) {
        const v = arg(n.args, k);
        if (v) endpoints.add(v.split(":").at(-1));
      }
    }
    const miners = this.minerPids ? ps.filter((p) => this.minerPids.includes(p.pid)) :
      ps.filter((p) => !isNode(p) && /miner/i.test(p.name || "") && !p.args.includes("--devnet") &&
        (isTn14(p.args) ||
          // The existing desk harness identifies public miners by --testnet.
          ((process.platform === "win32" || this.reader) && nodes.length > 0 && p.args.includes("--testnet") &&
            (arg(p.args, "--netsuffix") === null || arg(p.args, "--netsuffix") === "14")) ||
          (!p.args.includes("--testnet") && endpoints.has(String(arg(p.args, "-p", "--port", "--mining-port") ?? "")) )));
    const clean = (a) => a.map(({ pid, identity, cpu_s }) => ({ pid, identity, cpu_s: number(cpu_s) }));
    return { node: clean(nodes), miner: clean(miners) };
  }

  async readHost() {
    let h;
    if (this.reader) h = await this.reader();
    else if (this.windows) h = await this.windows.read();
    else if (process.platform === "linux") {
      const mem = {};
      for (const l of fs.readFileSync("/proc/meminfo", "utf8").split("\n")) {
        const m = l.match(/^(\w+):\s+(\d+)/);
        if (m) mem[m[1]] = Number(m[2]) * 1024;
      }
      let commit = number(mem.Committed_AS), commitLimit = number(mem.CommitLimit);
      let diskQueue = null;
      try {
        // Sum of disk I/O currently in progress on whole block devices.
        let q = 0, found = false;
        for (const l of fs.readFileSync("/proc/diskstats", "utf8").trim().split("\n")) {
          const f = l.trim().split(/\s+/);
          if (/^(loop|ram|zram)/.test(f[2])) continue;
          if (fs.existsSync("/sys/block/" + f[2])) { q += Number(f[11]); found = true; }
        }
        if (found) diskQueue = q;
      } catch {}
      h = { free_bytes: mem.MemFree, available_bytes: mem.MemAvailable, total_bytes: mem.MemTotal,
        commit_bytes: commit, commit_limit_bytes: commitLimit,
        processor_queue: number(fs.readFileSync("/proc/loadavg", "utf8").split(/\s+/)[3]?.split("/")[0]),
        disk_queue: diskQueue, processes: linuxProcesses() };
    } else throw new Error("Unsupported host platform");
    return h;
  }

  capture() {
    const task = this.queue.then(async () => {
      this.inFlight = true;
      try {
        const h = await this.readHost();
        const cpu = cpuSnapshot();
        let cpuPct = null, steal = null, io = null;
        if (this.prevCpu) {
          const dt = cpu.total - this.prevCpu.total;
          if (dt > 0) {
            cpuPct = round(100 * (dt - (cpu.idle - this.prevCpu.idle)) / dt);
            if (cpu.steal !== null) {
              steal = round(100 * (cpu.steal - this.prevCpu.steal) / dt);
              io = round(100 * (cpu.iowait - this.prevCpu.iowait) / dt);
            }
          }
        }
        this.prevCpu = cpu;
        const disks = this.diskPaths.map((p, i) => {
          try {
            const s = fs.statfsSync(p);
            return { location: "disk" + (i + 1), free_gb: gb(s.bavail * s.bsize) };
          } catch { return { location: "disk" + (i + 1), free_gb: null }; }
        });
        const t = performance.now();
        if (this.lastCaptureMono !== undefined && t - this.lastCaptureMono > this.intervalMs * 1.5 + 1000) {
          this.event("H1", "host_collector_gap", { gap_s: round((t - this.lastCaptureMono) / 1000) });
        }
        this.lastCaptureMono = t;
        const commit = number(h.commit_bytes), limit = number(h.commit_limit_bytes);
        const s = {
          utc: now(), phase: this.phase,
          free_ram_gb: gb(h.free_bytes),
          available_ram_gb: h.available_bytes === undefined ? null : gb(h.available_bytes),
          commit_gb: gb(commit), commit_limit_gb: gb(limit),
          free_commit_gb: commit !== null && limit !== null ? gb(limit - commit) : null,
          cpu_pct: cpuPct, cpu_steal_pct: steal, cpu_iowait_pct: io,
          processor_queue: number(h.processor_queue), disk_queue: number(h.disk_queue),
          disks, public: this.publicProcesses(h.processes || [])
        };
        this.hosts.push(s);
        this.lastHost = s;
        const pub = { node_count: s.public.node.length, miner_count: s.public.miner.length,
          node_cumulative_cpu_s: s.public.node.length ? round(s.public.node.reduce((a, p) => a + (p.cpu_s ?? 0), 0)) : null,
          miner_cumulative_cpu_s: s.public.miner.length ? round(s.public.miner.reduce((a, p) => a + (p.cpu_s ?? 0), 0)) : null };
        this.write({ kind: "host", ...s, public: pub });
        return s;
      } catch {
        this.event("H1", "host_collector_error");
        return null;
      } finally { this.inFlight = false; }
    });
    this.queue = task.catch(() => null);
    return task;
  }

  beginActive(activeSec = 300) {
    this.setPhase("active");
    this.activeSec = activeSec;
    this.activeStartMono = performance.now();
    this.detector = new SamplerDetector({ cadenceSec: this.samplerCadence, emit: (tier, type, d) => this.event(tier, type, d) });
    // Capture asynchronously so the RPC sampler is not delayed by a host query.
    this.activeStart = this.capture();
  }

  setPhase(phase) {
    this.phase = phase;
    this.write({ kind: "phase" });
    this.flat = {};
  }

  sample(t, infos, durationMs = null) {
    if (!this.detector) return false;
    const values = {};
    (infos || []).forEach((x, i) => {
      values["b" + (i + 1)] = x && x.blockCount !== undefined && x.blockCount !== null && x.blockCount !== "" ? number(x.blockCount) : null;
    });
    if (!infos || !infos.length) values.sample = null;
    this.write({ kind: "sampler", t_s: round(t), duration_ms: durationMs === null ? null : round(durationMs), ...values });
    const ok = this.detector.sample(t, values, durationMs);
    if (!ok) return false;
    for (const [k, v] of Object.entries(values)) {
      const prev = this.flat[k];
      if (!prev || v > prev.value) this.flat[k] = { value: v, since: t, reported: false };
      else {
        prev.value = v;
        if (!prev.reported && t - prev.since >= 10) {
          prev.reported = true;
          this.event("H2", "block_count_stall", { node: k, since_s: prev.since, t_s: t });
        }
      }
    }
    return true;
  }

  sampleError(t, error) {
    if (!this.detector) return;
    const msg = String(error?.message ?? "");
    const type = /timeout|timed out|deadline/i.test(msg) ? "rpc_timeout" : "rpc_sample_error";
    this.detector.failure(t, type);
  }

  endActive() {
    if (!this.detector || this.phase !== "active") return;
    this.detector.end(this.activeSec);
    this.activeEnd = this.capture();
    this.setPhase("settle");
  }

  settle(converged) {
    if (!converged) this.event("H2", "settle_timeout");
  }

  async finish(status = "completed") {
    if (this.finishPromise) return this.finishPromise;
    this.finishPromise = this.finishInner(status);
    return this.finishPromise;
  }

  async finishInner(status) {
    clearInterval(this.timer);
    if (this.detector && this.phase === "active") {
      if (status === "completed") this.endActive();
      else {
        this.detector.end(Math.min(this.activeSec, (performance.now() - this.activeStartMono) / 1000));
        this.activeEnd = this.capture();
        this.setPhase("shutdown");
      }
    }
    this.setPhase("shutdown");
    await Promise.race([Promise.all(this.procs.map((p) => p.exited ? null : p.done)), sleep(1500)]);
    const end = await this.capture();
    const activeA = this.activeStart ? await this.activeStart : null;
    const activeB = this.activeEnd ? await this.activeEnd : null;
    const endedUtc = now();
    const osEvents = await collectOsEvents(this.startedUtc, endedUtc);
    const values = (fn) => this.hosts.map(fn).filter((v) => v !== null && v !== undefined && Number.isFinite(v));
    const stat = (fn) => {
      const v = values(fn);
      return { start: this.hosts.length ? fn(this.hosts[0]) ?? null : null,
        min: v.length ? Math.min(...v) : null, max: v.length ? Math.max(...v) : null,
        end: end ? fn(end) ?? null : null };
    };
    const resources = {
      free_ram_gb: stat((h) => h.free_ram_gb),
      commit_gb: stat((h) => h.commit_gb),
      commit_limit_gb: stat((h) => h.commit_limit_gb),
      free_commit_gb: stat((h) => h.free_commit_gb),
      cpu_pct: stat((h) => h.cpu_pct),
      cpu_steal_pct: process.platform === "linux" ? stat((h) => h.cpu_steal_pct) : null,
      processor_queue: stat((h) => h.processor_queue),
      disk_queue: stat((h) => h.disk_queue),
      disks: this.diskPaths.map((_, i) => stat((h) => h.disks[i]?.free_gb))
    };
    if (osEvents.status === "ok" && osEvents.events?.length) {
      this.event("H1", "os_events_recorded", { count: osEvents.events.length });
    }
    const summary = {
      trial: this.trial, status, platform: process.platform, started_utc: this.startedUtc, ended_utc: endedUtc,
      sampler: this.detector ? this.detector.summary() : null,
      processes: this.procs.map((p) => this.procRecord(p)),
      host_samples: this.hosts.length, resources,
      tn14_active: deltaPublic(activeA, activeB),
      tn14_whole_trial: deltaPublic(this.hosts[0] ?? null, end),
      os_events: osEvents,
      H1_events: this.events.filter((e) => e.tier === "H1").length,
      H2_events: this.events.filter((e) => e.tier === "H2").length,
      write_errors: this.writeErrors
    };
    try { fs.writeFileSync(this.summaryFile, JSON.stringify(summary, null, 2) + "\n"); }
    catch { summary.write_errors++; console.error("HOST_CAPTURE_SUMMARY_WRITE_FAILED"); }
    this.finished = true;
    this.windows?.close();
    return summary;
  }
}

export async function startHostCapture(options) {
  return await new HostCapture(options).start();
}

// Standalone use: node host_capture.mjs --trial ID --out DIR [--disk DIR ...] [--stop-file FILE]
// Use when a sidecar is needed on Mini or before a desk harness has been instrumented.
async function cli() {
  const a = process.argv.slice(2);
  const get = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const disks = a.flatMap((v, i) => v === "--disk" && a[i + 1] ? [a[i + 1]] : []);
  if (!get("--trial") || !get("--out")) {
    console.error("Usage: node host_capture.mjs --trial ID --out DIR [--disk DIR ...] [--stop-file FILE]");
    process.exitCode = 2;
    return;
  }
  const h = await startHostCapture({ trial: get("--trial"), outDir: get("--out"), diskPaths: disks });
  await new Promise((resolve) => {
    let done = false;
    const stop = () => { if (!done) { done = true; clearInterval(timer); resolve(); } };
    const stopFile = get("--stop-file");
    const timer = setInterval(() => { if (stopFile && fs.existsSync(stopFile)) stop(); }, 200);
    for (const s of ["SIGINT", "SIGTERM"]) process.once(s, stop);
    console.log("HOST_CAPTURE_READY");
  });
  // The standalone collector only measures host resources; its own shutdown is not a process-exit record for the harness.
  await h.finish("sidecar_stopped");
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  cli().catch(() => { console.error("HOST_CAPTURE_FAILED"); process.exitCode = 1; });
}
