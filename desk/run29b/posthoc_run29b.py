#!/usr/bin/env python3
"""POST-HOC supplementary checks for Run 29b. Does not modify the pre-specified analysis.

Corrects two interpretation errors in analyze_run29b.py (74b477f):
1. miner_cpu_ms is CPU used during each sampling interval, not a cumulative counter.
2. clock_wall_minus_mono_ms is already the wall-minus-monotonic difference between
   successive samples, so its absolute value is the clock step.

Also reports unrounded p-values, secondary comparisons, and settle trajectories.
Usage: python3 posthoc_run29b.py [evidence directory]
"""
import json, math, sys, importlib.util
from pathlib import Path
from statistics import median
from datetime import datetime

root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent / "evidence"
here = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("a", here / "analyze_run29b.py")
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)

def parse(ts):
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))

def load(p):
    return json.loads(Path(p).read_text())

def jl(p):
    return [json.loads(l) for l in Path(p).read_text().splitlines() if l.strip()]

rows = jl(root / "run29b_a28.jsonl")
found = {(x["engine"], x["trial"]): x["offsets"] for x in load(root / "found_offsets.json")}
trials = []
lp_sum = {e: [0.0] * 24 for e in ("DK", "GD")}
lp_n = {"DK": 0, "GD": 0}
tmpl = {"DK": [], "GD": []}
tmpl_nodes = {"DK": [[], [], []], "GD": [[], [], []]}
missing_tmpl = {"DK": 0, "GD": 0}

for r in rows:
    e, n = r["mode"], int(r["trial"])
    name = f"{e.lower()}_t{n}"
    s = load(root / "trials" / f"{name}_series.json")
    st = load(root / "trials" / f"{name}_settle_series.json")
    h = jl(root / "host-capture" / r["host_capture_summary"].replace(".host-summary.json", ".host.jsonl"))
    fo = found[(e, n)]
    active = float(r["active_s"])

    intervals = sorted((float(x["since_s"]), float(x["t_s"])) for x in h if x.get("type") == "block_count_stall")
    merged = []
    for a, b in intervals:
        if merged and a <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])

    prev = 0.0
    samples = []
    for x in s:
        dt = x["t_s"] - prev
        samples.append((prev, x["t_s"], dt, sum(x["miner_cpu_ms"]), x))
        prev = x["t_s"]
        v = x.get("logical_cpu_pct")
        if isinstance(v, list) and len(v) == 24:
            lp_n[e] += 1
            for i, y in enumerate(v):
                lp_sum[e][i] += y
        for i, y in enumerate(x.get("template_rpc_ms") or []):
            if isinstance(y, (int, float)):
                tmpl[e].append(y)
                tmpl_nodes[e][i].append(y)
            else:
                missing_tmpl[e] += 1

    def cpu(xs):
        dt = sum(x[2] for x in xs)
        return sum(x[3] for x in xs) / dt / 1000 if dt else None

    baseline = cpu([x for x in samples if x[1] <= 60])

    def inside(t, intervals_):
        return any(a <= t <= b for a, b in intervals_)

    def rate_found(a, b):
        return sum(1 for t in fo if max(0, a) <= t < min(b, active + 1e-9)) / (b - a)

    stall_time = sum(b - a for a, b in merged)
    other_time = active - stall_time
    fin = sum(1 for t in fo if 0 <= t <= active and inside(t, merged))
    fout = sum(1 for t in fo if 0 <= t <= active and not inside(t, merged))

    in_samples = [x for x in samples if inside(x[1], merged)]
    per = []
    for a, b in merged:
        xs = [x for x in samples if a <= x[1] <= b]
        lps = [sum(x[4]["logical_cpu_pct"][12:16]) / 4 for x in xs if isinstance(x[4].get("logical_cpu_pct"), list)]
        c = cpu(xs)
        f = rate_found(a, b)
        fo_ = fout / other_time
        met = bool(xs and len(lps) == len(xs) and min(lps) > 95 and c is not None and c <= .8 * baseline and f <= .8 * fo_)
        per.append({"start_s": a, "end_s": b, "miner_cpu_cores": None if c is None else round(c, 3),
                    "min_miner_lp_pct": None if not lps else round(min(lps), 2),
                    "found_bps": round(f, 3), "starvation": met})

    c_in = cpu(in_samples)
    lps_in = [sum(x[4]["logical_cpu_pct"][12:16]) / 4 for x in in_samples]
    combined = None
    starvation = None
    if merged:
        combined = bool(lps_in and min(lps_in) > 95 and c_in is not None and c_in <= .8 * baseline
                        and fin / stall_time <= .8 * (fout / other_time))
        starvation = combined

    clocks = [abs(x["clock_wall_minus_mono_ms"]) for x in s if x.get("clock_wall_minus_mono_ms") is not None]
    wallclock = []
    for x, y in zip(s, s[1:]):
        wallclock.append(abs(((parse(y["wall"]) - parse(x["wall"])).total_seconds() - (y["t_s"] - x["t_s"])) * 1000))

    last = [0, 0, 0]
    sink_changes = [0, 0, 0]
    for x, y in zip(st, st[1:]):
        for i in range(3):
            if x["sink_label"][i] != y["sink_label"][i]:
                sink_changes[i] += 1
            if x["sink_label"][i] != y["sink_label"][i] or x["virtual_daa_score"][i] != y["virtual_daa_score"][i]:
                last[i] = round(y["t_ms"] / 1000, 1)

    events = [x for x in h if x.get("kind") == "event"]
    clock_times = [x["t_s"] for x in s if x.get("clock_wall_minus_mono_ms") is not None and abs(x["clock_wall_minus_mono_ms"]) > 500]
    sm = load(root / "host-capture" / r["host_capture_summary"])
    os_events = sm["os_events"]["events"]
    start = parse(r["started"])
    os_in_stall = 0
    for x in os_events:
        dt = (parse(x["utc"]) - start).total_seconds()
        if inside(dt, merged):
            os_in_stall += 1

    cpu_ms = (r["cpu_s_n1"] + r["cpu_s_n2"] + r["cpu_s_n3"]) * 1000
    trials.append({
        "engine": e, "trial": n,
        "miner_cpu_first60_cores": round(baseline, 3),
        "stall_miner_cpu_cores": None if c_in is None else round(c_in, 3),
        "stall_miner_cpu_change_pct": None if c_in is None else round((c_in / baseline - 1) * 100, 1),
        "starvation_combined": starvation,
        "stall_intervals": per,
        "clock_max_abs_ms": max(clocks) if clocks else None,
        "clock_jumps": len(clock_times),
        "wall_series_max_abs_ms": round(max(wallclock), 1),
        "clock_samples_in_stall": sum(1 for t in clock_times if inside(t, merged)),
        "os_events": len(os_events),
        "os_events_in_stall": os_in_stall,
        "other_events": [{"tier": x.get("tier"), "type": x.get("type"), "phase": x.get("phase")} for x in events if x.get("type") not in ("block_count_stall",)],
        "late_found_bps": round(sum(1 for t in fo if 60 <= t < 300) / 240, 3),
        "cpu_ms_per_found_block_per_node": round(cpu_ms / (3 * r["blocks_found"]), 3),
        "settle_last_change_s": last,
        "settle_samples": len(st),
        "settle_samples_sinks_equal": sum(bool(x["sinks_equal"]) for x in st),
        "settle_samples_headers_equal": sum(bool(x["header_count_equal"]) for x in st),
        "settle_samples_virtual_daa_equal": sum(bool(x["virtual_daa_equal"]) for x in st),
        "settle_samples_tips_equal": sum(bool(x["tips_equal"]) for x in st),
    })

def vals(e, k):
    return [t[k] for t in trials if t["engine"] == e]

secondary = {}
for k in ("late_found_bps", "cpu_ms_per_found_block_per_node"):
    dk, gd = vals("DK", k), vals("GD", k)
    secondary[k] = {"dk_median": median(dk), "gd_median": median(gd), "p": A.exact_mw_two_sided(dk, gd)}

primary = {}
rawp = []
for field in ("max_tips", "avg_lag", "cpu_ms_per_blk", "cpu_s_per_wall_s"):
    p = A.exact_mw_two_sided([r[field] for r in rows if r["mode"] == "DK"], [r[field] for r in rows if r["mode"] == "GD"])
    rawp.append(p)
for (field, _), p, adj in zip(A.PRIMARIES, rawp, A.holm(rawp)):
    primary[field] = {"raw_p": p, "holm_p": adj}

result = {
    "label": "POST-HOC supplementary checks; pre-specified analysis and its output are unchanged",
    "primary_unrounded": primary,
    "secondary": secondary,
    "logical_cpu_mean_pct": {e: [round(v / lp_n[e], 1) for v in lp_sum[e]] for e in lp_sum},
    "template_pooled": {e: {
        "n": len(tmpl[e]), "missing": missing_tmpl[e],
        "median_ms": median(tmpl[e]), "p95_ms": A.pct(tmpl[e], .95), "p99_ms": A.pct(tmpl[e], .99),
        "max_ms": max(tmpl[e]),
        "median_by_node_ms": [median(x) for x in tmpl_nodes[e]],
    } for e in tmpl},
    "trials": trials,
}
out = root / "posthoc_analysis.json"
out.write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps({k: v for k, v in result.items() if k != "trials"}, indent=2))
for t in trials:
    print({k: v for k, v in t.items() if k not in ("stall_intervals",)}, "individual starvation", sum(x["starvation"] for x in t["stall_intervals"]))
