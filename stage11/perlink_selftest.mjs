// Linux loopback self-test. Uses TCP echo servers only; no kaspad or miner is started.
// Usage: node stage11/perlink_selftest.mjs [output.json]
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FORWARD, REVERSE, LABELS, readLinkConfig, summarize, requestJson, runDelayPreflight, assertLinkMedians } from "./perlink_delays.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const configFile = path.join(here, "perlink-500-500-1000.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const servers = [];
const sockets = [];
let child = null;
let childOutput = "";
const arrivals = new Map();

async function listen(srv) {
  servers.push(srv);
  await new Promise((resolve, reject) => {
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", resolve);
  });
  return srv.address().port;
}
async function freePort() {
  const s = net.createServer();
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const p = s.address().port;
  await new Promise((r) => s.close(r));
  return p;
}
function expectThrow(fn, what) {
  let threw = false;
  try { fn(); } catch { threw = true; }
  if (!threw) throw new Error("Expected rejection: " + what);
}
function check(cond, what) {
  if (!cond) throw new Error(what);
}

async function main() {
  const expected = readLinkConfig({ LINK_DELAYS_FILE: configFile }, 0, true);
  const inline = readLinkConfig({ LINK_DELAYS: JSON.stringify(expected) }, 0, true);
  check(JSON.stringify(inline) === JSON.stringify(expected), "env and file configurations differ");
  expectThrow(() => readLinkConfig({ LINK_DELAYS: JSON.stringify({ ...expected, unknown: 1 }) }), "unknown label");
  expectThrow(() => readLinkConfig({ LINK_DELAYS: JSON.stringify({ n1_to_n2: 500 }) }), "missing labels");
  expectThrow(() => readLinkConfig({ LINK_DELAYS: JSON.stringify({ ...expected, n1_to_n2: -1 }) }), "negative delay");

  const samples = 105;
  const values = Object.fromEntries(LABELS.map((l) => [l, []]));
  const rtts = [[], [], []];
  const proxies = [];
  const connections = [];

  for (let i = 0; i < 3; i++) {
    const echo = net.createServer((s) => {
      sockets.push(s);
      s.setNoDelay(true);
      s.on("data", (d) => {
        // Echo includes the arrival time measured by this same test process, keyed by probe id.
        const key = d.toString().trim();
        arrivals.set(key, performance.now());
        s.write(d);
      });
      s.on("error", () => {});
    });
    proxies.push({ target: await listen(echo), listen: await freePort() });
  }
  let statsPort;
  do { statsPort = await freePort(); } while (proxies.some((p) => p.listen === statsPort));
  const env = { ...process.env, LINK_DELAYS_FILE: configFile };
  delete env.LINK_DELAYS;
  child = spawn(process.execPath, [
    path.join(here, "delay_proxy_perlink_win.mjs"), "500", "15", String(statsPort),
    ...proxies.map((p) => "127.0.0.1:" + p.listen + ":127.0.0.1:" + p.target),
  ], { env, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => { childOutput += d; });
  child.stderr.on("data", (d) => { childOutput += d; });

  let ready = false;
  for (let n = 0; n < 100; n++) {
    if (child.exitCode !== null) throw new Error("proxy exited during startup");
    try {
      await requestJson(statsPort, "/stats", "GET", 500);
      ready = true;
      break;
    } catch { await sleep(50); }
  }
  check(ready, "proxy did not become ready");
  await sleep(100);

  const parallel = 7;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < parallel; j++) {
      const c = net.connect(proxies[i].listen, "127.0.0.1");
      sockets.push(c);
      connections.push({ c, i, j });
      c.setNoDelay(true);
      await new Promise((resolve, reject) => { c.once("connect", resolve); c.once("error", reject); });
    }
  }
  await sleep(100);

  await Promise.all(connections.map(async ({ c, i, j }) => {
    const count = Math.floor(samples / parallel) + (j < samples % parallel ? 1 : 0);
    for (let n = 0; n < count; n++) {
      const key = "echo-" + i + "-" + j + "-" + n;
      const payload = Buffer.from(key + "\n");
      let received = Buffer.alloc(0);
      const done = new Promise((resolve, reject) => {
        const timer = setTimeout(() => { c.removeListener("data", onData); reject(new Error("echo timed out")); }, 10000);
        function onData(d) {
          received = Buffer.concat([received, d]);
          if (received.length >= payload.length) {
            clearTimeout(timer);
            c.removeListener("data", onData);
            resolve(performance.now());
          }
        }
        c.on("data", onData);
      });
      const start = performance.now();
      c.write(payload);
      const end = await done;
      check(received.equals(payload), "echo content mismatch");
      const arrived = arrivals.get(key);
      check(Number.isFinite(arrived), "echo arrival not recorded");
      values[FORWARD[i]].push(arrived - start);
      values[REVERSE[i]].push(end - arrived);
      rtts[i].push(end - start);
    }
  }));

  const traffic = await requestJson(statsPort);
  const preflight = await runDelayPreflight(statsPort, expected, samples);
  const stats = await requestJson(statsPort);

  const links = {};
  let pass = true;
  for (const l of LABELS) {
    const m = summarize(values[l]);
    const target = expected[l];
    const delta = (m.p50_ms - target) / target * 100;
    const proxy = traffic.dirs[l];
    const ok = Math.abs(delta) <= 5 && proxy.configured_ms === target &&
      Number.isFinite(proxy.p50_ms) && Math.abs(proxy.p50_ms - target) <= target * 0.05;
    if (!ok) pass = false;
    links[l] = {
      configured_ms: target,
      echo_samples: m.samples,
      echo_median_ms: m.p50_ms,
      echo_p95_ms: m.p95_ms,
      echo_median_delta_pct: +delta.toFixed(2),
      proxy_median_ms: proxy.p50_ms,
      proxy_p95_ms: proxy.p95_ms,
      expected_p95_ms: +(target * 1.12).toFixed(1),
      preflight_median_ms: preflight[l].measured_p50_ms,
      preflight_p95_ms: preflight[l].measured_p95_ms,
      pass: ok,
    };
  }

  // Negative check: deliberately claim a different target for one direction.
  let negativeRejected = false;
  try {
    assertLinkMedians(stats, { ...expected, n2_to_n3: 500 }, samples);
  } catch (e) {
    negativeRejected = e.message.includes("LINK_DELAY_ASSERTION_FAILED");
  }
  check(negativeRejected, "mismatched target was not rejected");
  const altered = structuredClone(stats);
  altered.preflight.dirs.n1_to_n2.p50_ms = expected.n1_to_n2 * 1.06;
  expectThrow(() => assertLinkMedians(altered, expected, samples), "median 6% above target");
  altered.preflight.dirs.n1_to_n2.p50_ms = expected.n1_to_n2 * 0.94;
  expectThrow(() => assertLinkMedians(altered, expected, samples), "median 6% below target");

  const published = JSON.stringify({ stats, childOutput });
  check(!/\b\d{1,3}(?:\.\d{1,3}){3}\b/.test(published), "address found in proxy output");
  for (const p of [statsPort, ...proxies.flatMap((x) => [x.listen, x.target])]) {
    // Check object keys and proxy console output; numeric timing fields can coincidentally equal a port.
    check(!childOutput.includes(String(p)), "port found in proxy console output");
  }
  check(Object.keys(stats.dirs).every((k) => LABELS.includes(k)), "non-neutral stats label");

  // Exercise the harness-copy generator against a minimal fixture with the known integration points.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "perlink-harness-"));
  try {
    const fixture = [
      'import fs from "node:fs";',
      'const PROXY = "delay_proxy_stats_win.mjs";',
      'async function runOne() {',
      '  const proxy = spawn("node", [',
      '    PROXY, "667", "15", String(TEST_STATS), ...LINKS,',
      '  ], { stdio: "ignore" });',
      '  const peerTopo = [];',
      '  try {',
      '    console.log("PEER_TOPO", JSON.stringify(peerTopo));',
      '    const tStart = performance.now();',
      '    for (let i = 0; i < 1; i++) {',
      '      spawn(MINER, []);',
      '    }',
      '    const proxyStats = await httpJson(TEST_STATS);',
      '    return { topology: "sym3cycle", peer_topology: peerTopo, tStart };',
      '  } catch (e) { proxy.kill(); throw e; }',
      '}',
      'export { runOne };',
      ''
    ].join("\n");
    const src = path.join(tmp, "run75_marker.mjs");
    fs.writeFileSync(src, fixture);
    execFileSync(process.execPath, [path.join(here, "make_run75_marker_perlink.mjs"), src], { stdio: "pipe" });
    const out = path.join(tmp, "run75_marker_perlink.mjs");
    const generated = fs.readFileSync(out, "utf8");
    execFileSync(process.execPath, ["--check", out], { stdio: "pipe" });
    check(fs.readFileSync(src, "utf8") === fixture, "source harness fixture changed");
    check(generated.includes("delay_proxy_perlink_win.mjs"), "generated harness does not use per-link proxy");
    check(generated.indexOf("await runDelayPreflight") > generated.indexOf('console.log("PEER_TOPO"'), "preflight precedes topology check");
    check(generated.indexOf("await runDelayPreflight") < generated.indexOf("const tStart"), "preflight is inside active window");

    // Run the generated fixture with mocked child processes against the live proxy.
    const prelude = [
      'let mining = 0; let killed = 0;',
      'const TEST_STATS = ' + statsPort + ';',
      'const LINKS = [];',
      'const MINER = "miner";',
      'const baseDir = process.env.TEST_DIR;',
      'function spawn(cmd, args, opts) {',
      '  if (cmd === MINER) { mining++; return {}; }',
      '  globalThis.__passed = JSON.parse(opts.env.LINK_DELAYS);',
      '  return { kill() { killed++; } };',
      '}',
      'async function httpJson() { return ' + JSON.stringify({ dirs: stats.dirs }) + '; }',
      'export function counts() { return { mining, killed }; }',
      ''
    ].join("\n");
    fs.writeFileSync(out, prelude + generated);
    process.env.TEST_DIR = tmp;
    delete process.env.LINK_DELAYS_FILE;
    process.env.LINK_DELAYS = JSON.stringify(expected);
    const mod = await import(pathToFileURL(out).href);
    const row = await mod.runOne();
    check(mod.counts().mining === 1, "generated harness did not start the mocked miner after passing");
    check(JSON.stringify(globalThis.__passed) === JSON.stringify(expected), "generated harness passed wrong delays");
    check(JSON.stringify(row.configured_link_delays_ms) === JSON.stringify(expected), "generated harness did not record delays");

    // Negative fixture: the helper replays a preflight result whose median is 6% off.
    const saved = path.join(tmp, "saved.json");
    const bad = structuredClone(stats);
    bad.preflight.dirs.n1_to_n2.p50_ms = expected.n1_to_n2 * 1.06;
    fs.writeFileSync(saved, JSON.stringify(bad));
    const helperUrl = pathToFileURL(path.join(here, "perlink_delays.mjs")).href;
    fs.writeFileSync(path.join(tmp, "bad_helper.mjs"), [
      'import fs from "node:fs";',
      'import { readLinkConfig, assertLinkMedians } from ' + JSON.stringify(helperUrl) + ';',
      'export { readLinkConfig };',
      'export async function runDelayPreflight(p, expected, samples) {',
      '  return assertLinkMedians(JSON.parse(fs.readFileSync(' + JSON.stringify(saved) + ', "utf8")), expected, samples);',
      '}',
      ''
    ].join("\n"));
    const badOut = path.join(tmp, "negative.mjs");
    const badLines = (prelude + generated).split("\n");
    const idx = badLines.findIndex((line) => line.startsWith("import { readLinkConfig, runDelayPreflight }"));
    check(idx >= 0, "missing helper import");
    badLines[idx] = 'import { readLinkConfig, runDelayPreflight } from "./bad_helper.mjs";';
    fs.writeFileSync(badOut, badLines.join("\n"));
    const badMod = await import(pathToFileURL(badOut).href);
    let rejected = false;
    try { await badMod.runOne(); } catch (e) { rejected = e.message.includes("LINK_DELAY_ASSERTION_FAILED"); }
    check(rejected && badMod.counts().mining === 0 && badMod.counts().killed === 1,
      "generated harness did not stop before mining on a failed delay check");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  const result = {
    test: "per-link delay proxy, Linux loopback echo",
    time_utc: new Date().toISOString(),
    os: os.platform(),
    node: process.version,
    jitter_pct: 15,
    tolerance: "each measured median within ±5% of configured delay",
    links,
    round_trips: Object.fromEntries(rtts.map((v, i) => [FORWARD[i] + "_round_trip", summarize(v)])),
    negative_checks: "unknown label, missing labels, negative delay, mismatched target, and medians ±6% off target were rejected",
    harness_fixture_check: "generated copy; source fixture unchanged; syntax valid; passed delays through and started mocked miner; failed check prevented mocked miner start and cleaned up",
    pass,
  };
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(result, null, 2) + "\n");
  console.log("link             target   echo p50   echo p95   preflight p50   preflight p95   result");
  for (const [l, d] of Object.entries(links)) {
    console.log([l.padEnd(16), String(d.configured_ms).padStart(6), String(d.echo_median_ms).padStart(10),
      String(d.echo_p95_ms).padStart(10), String(d.preflight_median_ms).padStart(15),
      String(d.preflight_p95_ms).padStart(15), d.pass ? "pass" : "FAIL"].join(" "));
  }
  if (!pass) process.exitCode = 1;
}

try {
  await main();
} catch (e) {
  console.error("SELFTEST_FAILED " + e.message);
  process.exitCode = 1;
} finally {
  for (const s of sockets) s.destroy();
  for (const s of servers) s.close();
  if (child && child.exitCode === null) {
    child.kill("SIGTERM");
    await Promise.race([new Promise((r) => child.once("exit", r)), sleep(1000)]);
    if (child.exitCode === null) child.kill("SIGKILL");
  }
}
process.exit(process.exitCode || 0);
