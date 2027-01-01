// Shared configuration, statistics and pre-mining checks for per-link delays.
import fs from "node:fs";
import http from "node:http";

export const FORWARD = ["n1_to_n2", "n2_to_n3", "n3_to_n1"];
export const REVERSE = ["n2_to_n1", "n3_to_n2", "n1_to_n3"];
export const LABELS = ["n1_to_n2", "n2_to_n1", "n2_to_n3", "n3_to_n2", "n3_to_n1", "n1_to_n3"];

export function sanitize(value) {
  return String(value)
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?/g, "[address]")
    .replace(/\blocalhost(?::\d+)?/gi, "[address]")
    .replace(/\b(port|ports)\s*[:=]?\s*\d+/gi, "$1 [hidden]");
}

export function readLinkConfig(env = process.env, fallbackMs = 500, required = false) {
  const inline = env.LINK_DELAYS;
  const file = env.LINK_DELAYS_FILE;
  if (inline && file) throw new Error("Set only one of LINK_DELAYS or LINK_DELAYS_FILE");
  if (!inline && !file) {
    if (required) throw new Error("LINK_DELAYS or LINK_DELAYS_FILE is required");
    if (!Number.isFinite(fallbackMs) || fallbackMs < 0) throw new Error("Invalid default delay");
    return Object.fromEntries(LABELS.map((l) => [l, fallbackMs]));
  }
  let parsed;
  try {
    const raw = inline || fs.readFileSync(file, "utf8");
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Could not read per-link delay configuration as JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Per-link delay configuration must be an object");
  const delays = Object.prototype.hasOwnProperty.call(parsed, "delays_ms") ? parsed.delays_ms : parsed;
  if (!delays || typeof delays !== "object" || Array.isArray(delays)) throw new Error("delays_ms must be an object");
  for (const k of Object.keys(delays)) {
    if (!LABELS.includes(k)) throw new Error("Unknown directed link label in delay configuration");
  }
  const out = {};
  for (const l of LABELS) {
    const v = delays[l];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 60000) {
      throw new Error("Missing or invalid delay for " + l);
    }
    out[l] = v;
  }
  return out;
}

export function summarize(values) {
  const a = [...values].sort((x, y) => x - y);
  if (!a.length) return { samples: 0, p50_ms: null, p95_ms: null };
  const mid = Math.floor(a.length / 2);
  const median = a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
  const p95 = a[Math.min(a.length - 1, Math.ceil(0.95 * a.length) - 1)];
  return { samples: a.length, p50_ms: +median.toFixed(1), p95_ms: +p95.toFixed(1) };
}

export function assertLinkMedians(stats, expected, minSamples = 1) {
  const failures = [];
  const links = {};
  const dirs = stats?.preflight?.dirs;
  if (!stats?.preflight?.complete) failures.push("preflight did not complete");
  for (const l of LABELS) {
    const d = dirs?.[l];
    const target = expected[l];
    const median = d?.p50_ms;
    let ok = true;
    let reason = "";
    if (!d) { ok = false; reason = "missing measurement"; }
    else if (d.configured_ms !== target) { ok = false; reason = "configured delay differs"; }
    else if (!Number.isFinite(median) || d.samples < minSamples) { ok = false; reason = "insufficient measurements"; }
    else if (Math.abs(median - target) > Math.abs(target) * 0.05) { ok = false; reason = "median outside ±5%"; }
    links[l] = { configured_ms: target, samples: d?.samples ?? 0, measured_p50_ms: median ?? null, measured_p95_ms: d?.p95_ms ?? null, ok };
    if (!ok) failures.push(l + ": " + reason);
  }
  if (failures.length) {
    const err = new Error("LINK_DELAY_ASSERTION_FAILED " + failures.join("; "));
    err.links = links;
    throw err;
  }
  return links;
}

export function requestJson(statsPort, path = "/stats", method = "GET", timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: statsPort, path, method }, (res) => {
      let body = "";
      res.on("data", (c) => { body += c; });
      res.on("end", () => {
        if (res.statusCode !== 200) return reject(new Error("Proxy control request failed with status " + res.statusCode));
        try { resolve(JSON.parse(body)); } catch { reject(new Error("Proxy control response was not JSON")); }
      });
    });
    req.on("error", () => reject(new Error("Proxy control request failed")));
    req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error("Proxy control request timed out")); });
    req.end();
  });
}

export async function runDelayPreflight(statsPort, expected, samples = 105) {
  const maxDelay = Math.max(...Object.values(expected), 1);
  const timeout = Math.max(30000, (samples * maxDelay * 2 + 15000) * 2);
  const stats = await requestJson(statsPort, "/preflight?samples=" + samples, "POST", timeout);
  return assertLinkMedians(stats, expected, samples);
}
