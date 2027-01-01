// Create a separate per-link copy of the desk harness. The source harness is never modified.
// Usage: node make_run75_marker_perlink.mjs <path-to-run75_marker.mjs> [output-path]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Find the closing bracket matching the opening bracket at start, ignoring strings and comments.
function closing(s, start) {
  const pairs = { "(": ")", "[": "]", "{": "}" };
  const stack = [];
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'" || c === "`") {
      const q = c;
      for (i++; i < s.length; i++) {
        if (s[i] === "\\") { i++; continue; }
        if (s[i] === q) break;
      }
      continue;
    }
    if (c === "/" && s[i + 1] === "/") {
      const e = s.indexOf("\n", i);
      if (e < 0) break;
      i = e;
      continue;
    }
    if (c === "/" && s[i + 1] === "*") {
      const e = s.indexOf("*/", i + 2);
      if (e < 0) break;
      i = e + 1;
      continue;
    }
    if (pairs[c]) stack.push(pairs[c]);
    else if (c === ")" || c === "]" || c === "}") {
      if (stack.pop() !== c) throw new Error("Unbalanced source while locating harness integration point");
      if (!stack.length) return i;
    }
  }
  throw new Error("Unterminated expression in harness");
}

function only(s, regex, what) {
  const ms = [...s.matchAll(regex)];
  if (ms.length !== 1) throw new Error("Expected one " + what + ", found " + ms.length + "; no copy written");
  return ms[0];
}

export function makePerlinkHarness(source, outputDir, helperPath) {
  const nl = source.includes("\r\n") ? "\r\n" : "\n";
  let s = source.replace(/\r\n/g, "\n");
  if (s.includes("perlink_delays.mjs")) throw new Error("Source already contains the per-link change");

  only(s, /delay_proxy_stats_win\.mjs/g, "reference to the original stats proxy");
  s = s.replace("delay_proxy_stats_win.mjs", "delay_proxy_perlink_win.mjs");

  only(s, /topology:\s*"sym3cycle",\s*peer_topology:\s*peerTopo,/g, "symmetric topology record");
  s = s.replace(/topology:\s*"sym3cycle",\s*peer_topology:\s*peerTopo,/,
    'topology: "sym3cycle", peer_topology: peerTopo, configured_link_delays_ms: perlinkDelays, preflight_link_delays: perlinkPreflight, final_link_delays: perlinkFinal,');

  // Pass the same configuration to the proxy process.
  const spawnMatch = only(s, /const\s+proxy\s*=\s*spawn\s*\(/g, "proxy spawn");
  const sp = s.indexOf("(", spawnMatch.index);
  const se = closing(s, sp);
  let call = s.slice(sp + 1, se);
  const firstOpen = call.indexOf("[");
  if (firstOpen < 0) throw new Error("Proxy spawn has no argument array; no copy written");
  const firstClose = closing(call, firstOpen);
  // Third argument to the proxy is the stats port.
  const argItems = splitTop(call.slice(firstOpen + 1, firstClose));
  if (argItems.length < 4) throw new Error("Unexpected proxy arguments; no copy written");
  const statsExpr = argItems[3].trim().replace(/^(String)\((.*)\)$/, "$2").replace(/^["'](\d+)["']$/, "$1");
  if (!/^(?:[0-9]+|[A-Za-z_$][\w.$]*)$/.test(statsExpr)) throw new Error("Could not identify proxy stats endpoint; no copy written");

  const after = call.slice(firstClose + 1);
  const optOffset = after.indexOf("{");
  if (optOffset < 0) throw new Error("Proxy spawn has no options object; no copy written");
  const optStart = firstClose + 1 + optOffset;
  const optEnd = closing(call, optStart);
  const opts = call.slice(optStart + 1, optEnd);
  if (/\benv\s*[:,]/.test(opts)) throw new Error("Proxy spawn already sets env; no copy written");
  call = call.slice(0, optEnd) + (opts.trim() ? (opts.trim().endsWith(",") ? " " : ", ") : "") +
    "env: { ...process.env, LINK_DELAYS: JSON.stringify(perlinkDelays), LINK_DELAYS_FILE: \"\" }" +
    call.slice(optEnd);
  s = s.slice(0, sp + 1) + call + s.slice(se);

  const lineStart = s.lastIndexOf("\n", spawnMatch.index) + 1;
  const indent = s.slice(lineStart, spawnMatch.index);
  s = s.slice(0, lineStart) +
    indent + "const perlinkDelays = readLinkConfig(process.env, 0, true);" + "\n" +
    indent + "let perlinkPreflight = null;" + "\n" +
    indent + "let perlinkFinal = null;" + "\n" +
    s.slice(lineStart);

  // Insert immediately before the baseline counters if present, otherwise before the miner loop.
  const miner = only(s, /spawn\s*\(\s*MINER\s*,/g, "miner start");
  const beforeMiner = s.slice(0, miner.index);
  const loops = [...beforeMiner.matchAll(/^[ \t]*for\s*\([^\n]*\)\s*\{\s*$/gm)];
  const loop = loops.at(-1);
  if (!loop) throw new Error("Could not find miner start loop; no copy written");
  const loopOpen = s.indexOf("{", loop.index);
  if (closing(s, loopOpen) < miner.index) throw new Error("Miner start is not inside the expected loop; no copy written");

  let insertAt = loop.index;
  // Keep the preflight outside the measured active window.
  const searchFrom = s.indexOf("const perlinkDelays =");
  const base = [...s.slice(searchFrom, loop.index).matchAll(/^[ \t]*const\s+(?:bgPids|bgStart|freeRamStartGb|cpuStart|tStart|wallStart)\s*=/gm)];
  if (base.length) insertAt = searchFrom + base[0].index;

  const topologies = [...s.slice(searchFrom, insertAt).matchAll(/PEER_TOPO/g)];
  if (!topologies.length) throw new Error("No topology assertion found before miner start; no copy written");

  // The insertion point must be inside a try block so a failed assertion cleans up.
  let inTry = false;
  for (const m of s.slice(0, insertAt).matchAll(/\btry\s*\{/g)) {
    const open = s.indexOf("{", m.index);
    try { if (closing(s, open) > insertAt) inTry = true; } catch {}
  }
  if (!inTry) throw new Error("Miner start is not inside a try block; no copy written");

  const li = s.slice(insertAt, s.indexOf("\n", insertAt)).match(/^[ \t]*/)[0];
  const check =
    li + "// Per-link delay check: fail closed before any miner starts." + "\n" +
    li + "perlinkPreflight = await runDelayPreflight(Number(" + statsExpr + "), perlinkDelays, 105);" + "\n" +
    li + 'console.log("LINK_DELAYS_OK", JSON.stringify(perlinkPreflight));' + "\n" +
    li + 'fs.writeFileSync(baseDir + (process.platform === "win32" ? "\\\\" : "/") + "perlink_preflight.json", JSON.stringify(perlinkPreflight, null, 2));' + "\n" +
    s.slice(insertAt);
  s = s.slice(0, insertAt) + check;

  // Record final measured delays when the harness collects final proxy stats.
  const finals = [...s.matchAll(/const\s+proxyStats\s*=\s*await\s+httpJson\s*\(([^;]+)\)\s*;/g)];
  if (finals.length !== 1) throw new Error("Expected one final proxy stats read; no copy written");
  const f = finals[0];
  const end = f.index + f[0].length;
  s = s.slice(0, end) +
    "\n    perlinkFinal = Object.fromEntries(Object.entries(proxyStats.dirs || {}).map(([label, d]) => [label, { configured_ms: d.configured_ms, samples: d.measured_samples, measured_p50_ms: d.p50_ms, measured_p95_ms: d.p95_ms }]));" +
    s.slice(end);

  let rel = path.relative(outputDir, helperPath).split(path.sep).join("/");
  if (!rel.startsWith(".")) rel = "./" + rel;
  const imp = 'import { readLinkConfig, runDelayPreflight } from ' + JSON.stringify(rel) + ";\n";
  s = imp + s;
  return nl === "\n" ? s : s.replace(/\n/g, nl);
}

function splitTop(s) {
  const out = [];
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(" || c === "[" || c === "{") { i = closing(s, i); continue; }
    if (c === '"' || c === "'" || c === "`") {
      const q = c;
      for (i++; i < s.length; i++) {
        if (s[i] === "\\") { i++; continue; }
        if (s[i] === q) break;
      }
      continue;
    }
    if (c === ",") {
      if (s.slice(start, i).trim()) out.push(s.slice(start, i));
      start = i + 1;
    }
  }
  if (s.slice(start).trim()) out.push(s.slice(start));
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const input = process.argv[2];
    if (!input) throw new Error("Usage: node make_run75_marker_perlink.mjs <run75_marker.mjs> [output]");
    const src = path.resolve(input);
    const out = path.resolve(process.argv[3] || path.join(path.dirname(src), "run75_marker_perlink.mjs"));
    if (src === out) throw new Error("Refusing to overwrite the source harness");
    if (fs.existsSync(out)) throw new Error("Output already exists; refusing to overwrite it");
    const here = path.dirname(fileURLToPath(import.meta.url));
    const result = makePerlinkHarness(fs.readFileSync(src, "utf8"), path.dirname(out), path.join(here, "perlink_delays.mjs"));
    fs.writeFileSync(out, result, { flag: "wx" });
    console.log("Created " + path.basename(out) + "; source harness unchanged");
  } catch (e) {
    console.error("HARNESS_COPY_ERROR " + e.message);
    process.exit(1);
  }
}
