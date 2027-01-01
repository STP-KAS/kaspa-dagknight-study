// Create a separate host-capture copy of a Windows desk harness derived from run27_desk.mjs.
// Usage: node make_host_capture_desk.mjs <source.mjs> [output.mjs]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function makeHostCaptureHarness(source) {
  const crlf = (source.match(/\r\n/g) || []).length > source.split("\n").length / 2;
  let s = source.replace(/\r\n/g, "\n");
  if (s.includes("host_capture.mjs")) throw new Error("Source already contains host capture; no copy written");
  const missing = [];
  function edit(name, re, fn) {
    const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
    const ms = [...s.matchAll(new RegExp(re.source, flags))];
    if (ms.length !== 1) { missing.push(name + " (" + ms.length + " matches)"); return; }
    const m = ms[0];
    s = s.slice(0, m.index) + fn(m) + s.slice(m.index + m[0].length);
  }

  edit("child_process import", /^import \{ spawn \} from ["']node:child_process["'];?$/m,
    (m) => m[0] + '\nimport { startHostCapture } from "./host_capture.mjs";');

  edit("runOne function", /^async function runOne\(arm, mode, trial(?:, delayArg)?\) \{\n/m,
    (m) => {
      const args = m[0].includes("delayArg") ? "arm, mode, trial, delayArg" : "arm, mode, trial";
      return [
        "let hostCapture = null;",
        m[0].trimEnd(),
        '  fs.mkdirSync(LOGROOT, { recursive: true });',
        '  hostCapture = await startHostCapture({',
        '    trial: String(arm + "_" + mode + "_t" + trial),',
        '    outDir: process.env.HOST_CAPTURE_DIR || LOGROOT + "-host-capture",',
        '    diskPaths: [LOGROOT],',
        '  });',
        '  let hostStatus = "failed";',
        '  try {',
        '    const hostResult = await runOneWithHostCapture(' + args + ');',
        '    hostStatus = hostResult && hostResult.ok === false ? "failed" : "completed";',
        '    return hostResult;',
        '  } catch (error) {',
        '    hostCapture.event("H1", hostCapture.detector ? "trial_exception" : "setup_or_trial_exception");',
        '    throw error;',
        '  } finally {',
        '    await hostCapture.finish(hostStatus);',
        '    hostCapture = null;',
        '  }',
        '}',
        '',
        m[0].replace("function runOne(", "function runOneWithHostCapture(").trimEnd(),
        ''
      ].join("\n");
    });

  edit("proxy registration", /^([ \t]*)if \(layout\) await winHelper\.setAff\(proxy\.pid, layout\.proxy\);$/m,
    (m) => m[1] + 'hostCapture.track("proxy", proxy);\n' + m[0]);
  edit("node registration", /^([ \t]*)return child;$/m,
    (m) => m[1] + 'return hostCapture.track("node" + (i + 1), child);');
  edit("miner registration", /^([ \t]*)miners\.push\(m\);$/m,
    (m) => m[1] + 'miners.push(hostCapture.track("miner" + (i + 1), m));');

  edit("active start", /^([ \t]*)const series = \[\];$/m,
    (m) => m[1] + 'hostCapture.beginActive(ACTIVE_SEC);\n' + m[0]);

  edit("RPC sample", /try \{ infos = await Promise\.all\(rpcs\.map\(\(r\) => r\.call\("getBlockDagInfo"\)\)\); \} catch \{ continue; \}/,
    () => 'try { infos = await Promise.all(rpcs.map((r) => r.call("getBlockDagInfo"))); } catch (error) { hostCapture.sampleError((performance.now() - tStart) / 1000, error); continue; }');

  edit("recorded sample", /^([ \t]*)series\.push\(\{\n([ \t]*)t_s: \+\(\(performance\.now\(\) - tStart\) \/ 1000\)\.toFixed\(1\),/m,
    (m) => m[1] + "hostCapture.sample(+((performance.now() - tStart) / 1000).toFixed(1), infos);\n" + m[0]);

  edit("active end", /^([ \t]*)for \(const m of miners\) \{ try \{ m\.kill\([^)]*\); \} catch \{\} \}\n(?=[ \t]*const bgEnd =)/m,
    (m) => m[1] + 'hostCapture.endActive();\n' + m[0]);

  edit("settle result", /^([ \t]*)const totalBlocks = finalInfos\[0\]\.blockCount;$/m,
    (m) => m[1] + 'hostCapture.settle(converged);\n' + m[0]);

  edit("trial row", /^([ \t]*)const row = \{[ \t]*$/m,
    (m) => m[0] + '\n' + m[1] + '  host_capture_summary: hostCapture.summaryFile.split(/[\\\\/]/).pop(),');

  if (missing.length) throw new Error("Integration points missing or ambiguous; no copy written: " + missing.join(", "));
  return crlf ? s.replace(/\n/g, "\r\n") : s;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const input = process.argv[2];
    if (!input) throw new Error("Usage: node make_host_capture_desk.mjs <source.mjs> [output.mjs]");
    const parsed = path.parse(path.resolve(input));
    const output = path.resolve(process.argv[3] || path.join(parsed.dir, parsed.name + "_host" + parsed.ext));
    if (path.dirname(output) !== parsed.dir) throw new Error("Output must be in the same directory as the source harness");
    const result = makeHostCaptureHarness(fs.readFileSync(input, "utf8"));
    fs.writeFileSync(output, result, { flag: "wx" });
    console.log("Host-capture harness copy written.");
  } catch (e) {
    console.error(e.code ? "Could not read or write harness: " + e.code : e.message);
    process.exitCode = 1;
  }
}
