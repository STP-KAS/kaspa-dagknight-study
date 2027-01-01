// Offline self-test. Starts only short-lived Node.js child processes; no kaspad or miner.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { SamplerDetector, HostCapture, startHostCapture } from "./host_capture.mjs";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "host-capture-test-"));
const children = [];
try {
  const events = [];
  const d = new SamplerDetector({ emit: (_, type, detail) => events.push({ type, ...detail }) });
  d.sample(2.5, { b1: 1 });
  d.sample(4.6, { b1: 2 });
  assert.equal(events.length, 0);
  d.failure(6.6, "rpc_timeout");
  d.sample(8.6, { b1: 3 });
  d.sample(8.6, { b1: 3 });
  d.sample(10.6, { b1: null });
  d.end(20);
  assert.deepEqual(events.map((e) => e.type), [
    "rpc_timeout", "sampler_gap", "nonincreasing_sample_time", "missing_sample", "early_sampling_end"
  ]);

  const real = await startHostCapture({ trial: "real-host", outDir: dir, intervalMs: 500 });
  const crash = real.track("node1", spawn(process.execPath, ["-e", "process.exit(7)"], { stdio: "ignore" }));
  const planned = real.track("miner1", spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" }));
  children.push(crash, planned);
  await new Promise((r) => crash.exitCode !== null ? r() : crash.once("exit", r));
  crash.kill("SIGTERM"); // A later cleanup request must not turn an earlier crash into a planned stop.
  real.beginActive(12);
  for (let t = 0; t <= 12; t += 2) real.sample(t, [{ blockCount: 5 }]);
  real.endActive();
  real.settle(false);
  await new Promise((r) => setTimeout(r, 600));
  planned.kill("SIGTERM");
  const r = await real.finish();
  assert.equal(r.sampler.samples, 7);
  assert.equal(r.sampler.events, 0);
  assert.equal(r.processes[0].exit_code, 7);
  assert.equal(r.processes[0].stop, "unexpected");
  assert.equal(r.processes[1].stop, "planned");
  assert.equal(r.processes[1].signal, process.platform === "win32" ? null : "SIGTERM");
  assert.equal(typeof r.resources.free_ram_gb.start, "number");
  assert.equal(typeof r.resources.commit_gb.start, "number");
  assert.equal(typeof r.resources.disks[0].start, "number");
  assert.ok(r.host_samples >= 4);
  assert.equal(r.H2_events, 2);
  // If no public TN14 processes exist, the test host must report missing rather than zero.
  if (r.tn14_active.tn14_node_count) {
    if (r.tn14_active.tn14_node_count.start === 0) assert.equal(r.tn14_active.tn14_node_cpu_s, null);
  } else {
    assert.equal(r.tn14_active.tn14_node_cpu_s, null);
  }

  let n = 0;
  const G = 1024 ** 3;
  const mock = await startHostCapture({
    trial: "mock-public", outDir: dir, intervalMs: 1000,
    reader: async () => {
      n++;
      return {
        free_bytes: 10 * G, commit_bytes: 12 * G, commit_limit_bytes: 32 * G,
        processes: [
          { pid: 101, name: "kaspad.exe", identity: "a", cpu_s: 100 + n * 2, cmd: 'kaspad.exe --testnet --netsuffix=14' },
          { pid: 102, name: "kaspa-miner.exe", identity: "b", cpu_s: 200 + n * 3, cmd: "kaspa-miner.exe --testnet --netsuffix=14" },
          { pid: 103, name: "kaspad.exe", identity: "c", cpu_s: 300 + n * 100, cmd: "kaspad.exe --devnet" },
          { pid: 104, name: "kaspad.exe", identity: "d", cpu_s: 400 + n * 100, cmd: "kaspad.exe --testnet --netsuffix=10" }
        ]
      };
    }
  });
  mock.beginActive(4);
  mock.sample(2, [{ blockCount: 1 }]);
  mock.sample(4, [{ blockCount: 2 }]);
  mock.endActive();
  const m = await mock.finish();
  const activeCount = mock.hosts.indexOf(await mock.activeEnd) - mock.hosts.indexOf(await mock.activeStart);
  assert.equal(m.tn14_active.tn14_node_cpu_s, activeCount * 2);
  assert.equal(m.tn14_active.tn14_miner_cpu_s, activeCount * 3);
  assert.equal(m.resources.free_commit_gb.start, 20);
  const logged = fs.readFileSync(mock.logFile, "utf8");
  assert.ok(!logged.includes("CommandLine") && !logged.includes("--rpclisten") && !logged.includes('"pid"'));

  let k = 0;
  const restarted = await startHostCapture({
    trial: "restarted-public", outDir: dir,
    reader: async () => ({
      free_bytes: G, commit_bytes: G, commit_limit_bytes: 2 * G,
      processes: [{ pid: 101, name: "kaspad.exe", identity: String(++k), cpu_s: k, args: ["kaspad", "--testnet", "--netsuffix=14"] }]
    })
  });
  restarted.beginActive(2);
  restarted.sample(2, [{ blockCount: 1 }]);
  restarted.endActive();
  const rr = await restarted.finish();
  assert.equal(rr.tn14_active.tn14_node_cpu_s, null);

  const failed = new HostCapture({ trial: "preflight", outDir: dir, reader: async () => { throw new Error("unavailable"); } });
  await assert.rejects(() => failed.start(), /Required host telemetry/);
  assert.equal(JSON.parse(fs.readFileSync(failed.summaryFile, "utf8")).status, "preflight_failed");

  console.log("host capture self-test passed");
} finally {
  for (const c of children) { try { if (c.exitCode === null && c.signalCode === null) process.kill(c.pid, "SIGKILL"); } catch {} }
  fs.rmSync(dir, { recursive: true, force: true });
}
