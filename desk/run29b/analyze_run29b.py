#!/usr/bin/env python3
"""Run 29b analysis, pre-specified while the run is still in progress.

Run name: "Run 29b as launched: 10+10 symmetric 1000 ms replication on the
uninstrumented build under A28 at d7598fd". It is not the timer run.

Rules followed (A26 / A27 / A28 at d7598fd, plus the ops2 audit 133b004):
- Primaries: max tips, average block-count lag, CPU ms/block, absolute CPU.
  Two-sided exact Mann-Whitney, Holm across the four. A supported engine
  difference needs at least 3 of 4 with Holm p < 0.05 and DK higher.
- Average lag and CPU ms/block rest on blockCount, a DAA-score estimate
  (virtual DAA score minus retention-root DAA score), not stored blocks.
  Absolute CPU does not depend on it.
- Settle, as registered: equal sink and equal blockCount, held 5 s.
- Sensitivity, labelled: equal sink only, held 5 s, from the ~1 s settle series.
- Secondary settle fields: headerCount, virtual DAA score, tip-set equality.
  headerCount is also a DAA-score estimate.

Usage:
  python3 analyze_run29b.py --rows run29b_a28.jsonl --logs LOGROOT --host HOSTDIR [--out out.json]

LOGROOT holds desk4_<engine>_1000ms_t<n>/ with series.json, settle_series.json
and miner1..3.log. HOSTDIR holds desk4_<ENGINE>_t<n>-*.host.jsonl.
Prints JSON. Does not start or stop any process.
"""
import argparse
import json
import math
import re
from datetime import datetime, timezone
from itertools import combinations
from pathlib import Path
from statistics import median

HOLD_MS = 5000
CENSOR_MS = 600000
PRIMARIES = [
    ("max_tips", "max_tips"),
    ("avg_lag", "avg_lag"),
    ("cpu_ms_per_blk", "cpu_ms_per_blk"),
    ("cpu_s_per_wall_s", "absolute_cpu"),
]
DAA_DEPENDENT = {"avg_lag", "cpu_ms_per_blk"}


def parse_ts(ts):
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def exact_mw_two_sided(a, b):
    """Exact two-sided Mann-Whitney p by enumeration, mid-ranks for ties."""
    vals = [(v, 0) for v in a] + [(v, 1) for v in b]
    order = sorted(range(len(vals)), key=lambda i: vals[i][0])
    ranks = [0.0] * len(vals)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and vals[order[j + 1]][0] == vals[order[i]][0]:
            j += 1
        r = (i + j) / 2 + 1
        for k in range(i, j + 1):
            ranks[order[k]] = r
        i = j + 1
    n1 = len(a)
    obs = sum(ranks[i] for i in range(n1))
    mu = n1 * (len(vals) + 1) / 2
    dist = abs(obs - mu)
    total = 0
    extreme = 0
    idx = range(len(vals))
    for comb in combinations(idx, n1):
        s = sum(ranks[i] for i in comb)
        total += 1
        if abs(s - mu) >= dist - 1e-9:
            extreme += 1
    return extreme / total


def holm(pvals):
    m = len(pvals)
    order = sorted(range(m), key=lambda i: pvals[i])
    adj = [0.0] * m
    running = 0.0
    for rank, i in enumerate(order):
        val = min(1.0, (m - rank) * pvals[i])
        running = max(running, val)
        adj[i] = running
    return adj


def hold_time(series, pred, ended_by_agreement=False, registered_ms=None):
    """First t_ms at which pred stays true for HOLD_MS, sampled ~1 s. None if never.

    The harness stops settle when the registered hold completes, so the last
    recorded span of a condition can be under 5 s even though the 100 ms check
    held for 5 s. If the series ended by registered agreement and the condition
    is still true at the end, and its final run began no later than the
    registered agreement start (plus one sample), count that run as held.
    """
    start = None
    for s in series:
        if pred(s):
            if start is None:
                start = s["t_ms"]
            if s["t_ms"] - start >= HOLD_MS:
                return start
        else:
            start = None
    if (
        ended_by_agreement
        and series
        and pred(series[-1])
        and start is not None
        and registered_ms is not None
        and registered_ms >= 0
        and start <= registered_ms + 1500
    ):
        return start
    return None


def kaplan_meier(times):
    """times: list of (t_ms, event). Returns curve and median if reached."""
    pts = sorted(times)
    n = len(pts)
    at_risk = n
    surv = 1.0
    curve = []
    med = None
    i = 0
    while i < len(pts):
        t = pts[i][0]
        d = 0
        c = 0
        while i < len(pts) and pts[i][0] == t:
            if pts[i][1]:
                d += 1
            else:
                c += 1
            i += 1
        if d:
            surv *= 1 - d / at_risk
            curve.append({"t_ms": t, "survival": round(surv, 4), "at_risk": at_risk, "events": d})
            if med is None and surv <= 0.5:
                med = t
        at_risk -= d + c
    return {"median_ms": med, "curve": curve}


def logrank(g1, g2):
    """Two-sample log-rank. g: list of (t_ms, event). Chi-square 1 df, survival via erfc."""
    all_t = sorted({t for t, e in g1 + g2 if e})
    o1 = e1 = v = 0.0
    for t in all_t:
        n1 = sum(1 for x, _ in g1 if x >= t)
        n2 = sum(1 for x, _ in g2 if x >= t)
        d1 = sum(1 for x, e in g1 if x == t and e)
        d2 = sum(1 for x, e in g2 if x == t and e)
        n = n1 + n2
        d = d1 + d2
        if n <= 1 or d == 0:
            continue
        o1 += d1
        e1 += d * n1 / n
        v += (d * (n1 / n) * (1 - n1 / n) * (n - d) / (n - 1))
    if v == 0:
        return {"chi2": None, "p": None, "note": "no variance"}
    chi = (o1 - e1) ** 2 / v
    p = math.erfc(math.sqrt(chi / 2))
    return {"chi2": round(chi, 4), "p": round(p, 5), "observed_group1": o1, "expected_group1": round(e1, 3)}


def found_offsets(trial_dir, started):
    t0 = parse_ts(started)
    offs = []
    for m in (1, 2, 3):
        p = trial_dir / f"miner{m}.log"
        if not p.exists():
            continue
        for line in p.read_text(errors="replace").splitlines():
            if "Found a block" not in line:
                continue
            mm = re.match(r"\[(\S+)", line)
            if not mm:
                continue
            offs.append((parse_ts(mm.group(1)) - t0).total_seconds())
    return offs


def pct(xs, q):
    if not xs:
        return None
    ys = sorted(xs)
    k = (len(ys) - 1) * q
    f = math.floor(k)
    c = min(f + 1, len(ys) - 1)
    return ys[f] + (ys[c] - ys[f]) * (k - f)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rows", required=True)
    ap.add_argument("--logs", required=True)
    ap.add_argument("--host", required=True)
    ap.add_argument("--out")
    args = ap.parse_args()
    rows = [json.loads(l) for l in Path(args.rows).read_text().splitlines() if l.strip()]
    logs = Path(args.logs)
    host = Path(args.host)
    trials = []
    for r in rows:
        eng = r["mode"]
        n = int(r["trial"])
        tdir = logs / f"desk4_{eng.lower()}_1000ms_t{n}"
        series = json.loads((tdir / "series.json").read_text()) if (tdir / "series.json").exists() else []
        settle = json.loads((tdir / "settle_series.json").read_text()) if (tdir / "settle_series.json").exists() else []
        hfiles = sorted(host.glob(f"desk4_{eng}_t{n}-*.host.jsonl"))
        hevents = []
        if len(hfiles) == 1:
            for line in hfiles[0].read_text().splitlines():
                if line.strip():
                    hevents.append(json.loads(line))
        offs = found_offsets(tdir, r["started"]) if tdir.exists() else []
        active = float(r.get("active_s") or 300)
        first60 = sum(1 for o in offs if 0 <= o < 60) / 60
        whole = sum(1 for o in offs if 0 <= o <= active) / active if active else None

        ended = not bool(r.get("settle_censored"))
        reg_ms = r.get("settle_time_to_agreement_ms")
        sink_only = hold_time(settle, lambda s: s.get("sinks_equal"), ended, reg_ms)
        registered_recomputed = hold_time(settle, lambda s: s.get("sinks_equal") and s.get("counts_equal"), ended, reg_ms)
        tips_daa = hold_time(settle, lambda s: s.get("sinks_equal") and s.get("tips_equal") and s.get("virtual_daa_equal"), ended, reg_ms)

        drops = 0
        drops_same_sink = 0
        for a, b in zip(settle, settle[1:]):
            for i in range(3):
                if b["block_count"][i] < a["block_count"][i]:
                    drops += 1
                    if b["sink_label"][i] == a["sink_label"][i]:
                        drops_same_sink += 1

        lp = []
        for s in series:
            v = s.get("logical_cpu_pct")
            if isinstance(v, list) and len(v) >= 16:
                lp.append(sum(v[12:16]) / 4)
        clock = [s.get("clock_wall_minus_mono_ms") for s in series if s.get("clock_wall_minus_mono_ms") is not None]
        clock_steps = [abs(b - a) for a, b in zip(clock, clock[1:])]
        tmpl = []
        for s in series:
            v = s.get("template_rpc_ms")
            if isinstance(v, list):
                tmpl.extend(x for x in v if isinstance(x, (int, float)))

        stalls = [e for e in hevents if e.get("type") == "block_count_stall"]
        intervals = sorted((float(e["since_s"]), float(e["t_s"])) for e in stalls)
        merged = []
        for a, b in intervals:
            if merged and a <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], b)
            else:
                merged.append([a, b])

        def in_stall(t):
            return any(a <= t <= b for a, b in merged)

        miner_cpu = []
        for s in series:
            v = s.get("miner_cpu_ms")
            if isinstance(v, list):
                miner_cpu.append((s["t_s"], sum(v)))
        # miner CPU rate over first 60 s and inside stalls, from cumulative ms
        def rate(points):
            if len(points) < 2:
                return None
            dt = points[-1][0] - points[0][0]
            if dt <= 0:
                return None
            return (points[-1][1] - points[0][1]) / dt / 1000

        first_pts = [p for p in miner_cpu if p[0] <= 60]
        stall_pts = [p for p in miner_cpu if in_stall(p[0])]
        base_rate = rate(first_pts)
        stall_rate = rate(stall_pts) if len(stall_pts) >= 2 else None
        stall_time = sum(b - a for a, b in merged)
        inside = sum(1 for o in offs if 0 <= o <= active and in_stall(o))
        outside_time = max(active - stall_time, 1e-9)
        outside = sum(1 for o in offs if 0 <= o <= active and not in_stall(o))
        found_in = inside / stall_time if stall_time else None
        found_out = outside / outside_time
        lp_in = []
        for s in series:
            v = s.get("logical_cpu_pct")
            if isinstance(v, list) and len(v) >= 16 and in_stall(s["t_s"]):
                lp_in.append(sum(v[12:16]) / 4)
        starvation = None
        if merged:
            lp_ok = bool(lp_in) and min(lp_in) > 95
            cpu_ok = base_rate is not None and stall_rate is not None and stall_rate <= 0.8 * base_rate
            found_ok = found_in is not None and found_out and found_in <= 0.8 * found_out
            starvation = bool(lp_ok and cpu_ok and found_ok)

        tiers = {}
        for e in hevents:
            if e.get("kind") == "event":
                key = f"{e.get('tier')}:{e.get('type')}"
                tiers[key] = tiers.get(key, 0) + 1

        end = settle[-1] if settle else {}
        trials.append({
            "engine": eng,
            "trial": n,
            "started": r["started"],
            "max_tips": r.get("max_tips"),
            "avg_lag": r.get("avg_lag"),
            "cpu_ms_per_blk": r.get("cpu_ms_per_blk"),
            "absolute_cpu": r.get("cpu_s_per_wall_s"),
            "found_bps_row": r.get("found_bps"),
            "found_bps_first60": round(first60, 3),
            "found_bps_whole": None if whole is None else round(whole, 3),
            "found_count_logs": len(offs),
            "settle_registered_ms": r.get("settle_time_to_agreement_ms"),
            "settle_registered_censored": r.get("settle_censored"),
            "settle_registered_recomputed_1s_ms": registered_recomputed,
            "settle_end_sinks_equal": r.get("settle_end_sinks_equal"),
            "settle_end_counts_equal": r.get("settle_end_counts_equal"),
            "settle_sink_only_ms": sink_only,
            "settle_sink_only_censored": sink_only is None,
            "censored_only_by_blockcount": bool(r.get("settle_censored")) and sink_only is not None,
            "settle_sink_tips_daa_ms": tips_daa,
            "settle_end_header_count": r.get("settle_end_header_count"),
            "settle_end_virtual_daa_score": r.get("settle_end_virtual_daa_score"),
            "settle_end_tip_count": r.get("settle_end_tip_count"),
            "settle_end_tips_equal": r.get("settle_end_tips_equal"),
            "settle_end_virtual_daa_equal": r.get("settle_end_virtual_daa_equal"),
            "settle_secondary_tips_and_daa_agree_samples": r.get("settle_secondary_tips_and_daa_agree_samples"),
            "settle_end_block_count": r.get("settle_end_block_count"),
            "settle_blockcount_drops": drops,
            "settle_blockcount_drops_sink_unchanged": drops_same_sink,
            "template_rpc_median_ms": None if not tmpl else round(median(tmpl), 3),
            "template_rpc_p95_ms": None if not tmpl else round(pct(tmpl, 0.95), 3),
            "template_rpc_max_ms": None if not tmpl else max(tmpl),
            "miner_lp_median_pct": None if not lp else round(median(lp), 2),
            "miner_lp_max_pct": None if not lp else round(max(lp), 2),
            "miner_lp_samples_over_95": sum(1 for x in lp if x > 95),
            "logical_cpu_samples": len(lp),
            "stall_events": len(stalls),
            "stall_merged_intervals": len(merged),
            "stall_miner_lp_min_pct": None if not lp_in else round(min(lp_in), 2),
            "stall_found_bps_inside": None if found_in is None else round(found_in, 3),
            "stall_found_bps_outside": round(found_out, 3),
            "stall_miner_cpu_rate_first60": None if base_rate is None else round(base_rate, 3),
            "stall_miner_cpu_rate_inside": None if stall_rate is None else round(stall_rate, 3),
            "starvation_rule_met": starvation,
            "clock_jumps_over_500ms_row": r.get("clock_jumps_over_500ms"),
            "clock_max_step_ms": None if not clock_steps else round(max(clock_steps), 3),
            "host_event_tiers": tiers,
            "host_files": len(hfiles),
            "dk_marker_total": r.get("dk_marker_total"),
            "dk_marker_nodes": [r.get("dk_marker_n1"), r.get("dk_marker_n2"), r.get("dk_marker_n3")],
            "tn14_node_cpu_s": r.get("tn14_node_cpu_s"),
            "tn14_miner_cpu_s": r.get("tn14_miner_cpu_s"),
            "launch_hashes": r.get("launch_hashes"),
            "panics": r.get("panics"),
            "errors": r.get("errors"),
            "peer_topo_end_ok": r.get("peer_topo_end_ok"),
        })

    by = {"DK": [t for t in trials if t["engine"] == "DK"], "GD": [t for t in trials if t["engine"] == "GD"]}
    prim = []
    raw = []
    for key, name in PRIMARIES:
        dk = [t[name if name != "absolute_cpu" else "absolute_cpu"] for t in by["DK"]]
        gd = [t["absolute_cpu" if key == "cpu_s_per_wall_s" else key] for t in by["GD"]]
        # map names
        field = {"max_tips": "max_tips", "avg_lag": "avg_lag", "cpu_ms_per_blk": "cpu_ms_per_blk", "absolute_cpu": "absolute_cpu"}[name]
        dk = [t[field] for t in by["DK"]]
        gd = [t[field] for t in by["GD"]]
        p = exact_mw_two_sided(dk, gd) if dk and gd else None
        raw.append(p)
        prim.append({
            "endpoint": name,
            "rests_on_daa_estimate": key in DAA_DEPENDENT,
            "dk": dk,
            "gd": gd,
            "dk_median": median(dk) if dk else None,
            "gd_median": median(gd) if gd else None,
            "raw_p": None if p is None else round(p, 5),
        })
    if all(p is not None for p in raw):
        adj = holm(raw)
        for item, a in zip(prim, adj):
            item["holm_p"] = round(a, 5)
            item["holm_lt_0_05_and_dk_higher"] = a < 0.05 and item["dk_median"] > item["gd_median"]
        passed = sum(1 for item in prim if item.get("holm_lt_0_05_and_dk_higher"))
    else:
        passed = None

    def surv(engine, field_ms, cens_field):
        out = []
        for t in by[engine]:
            if t[cens_field] or t[field_ms] in (None, -1):
                out.append((CENSOR_MS, False))
            else:
                out.append((t[field_ms], True))
        return out

    settle_summary = {}
    for label, field, cens in (
        ("registered_equal_sink_and_blockcount", "settle_registered_ms", "settle_registered_censored"),
        ("sensitivity_equal_sink_only", "settle_sink_only_ms", "settle_sink_only_censored"),
    ):
        settle_summary[label] = {}
        groups = {}
        for eng in ("DK", "GD"):
            g = surv(eng, field, cens)
            groups[eng] = g
            settle_summary[label][eng] = {
                "n": len(g),
                "agreed": sum(1 for _, e in g if e),
                "censored": sum(1 for _, e in g if not e),
                "km": kaplan_meier(g) if g else None,
            }
        if groups["DK"] and groups["GD"]:
            settle_summary[label]["logrank_dk_vs_gd"] = logrank(groups["DK"], groups["GD"])

    result = {
        "run_name": "Run 29b as launched: 10+10 symmetric 1000 ms replication on the uninstrumented build under A28 at d7598fd",
        "rows": len(rows),
        "n_dk": len(by["DK"]),
        "n_gd": len(by["GD"]),
        "primaries": prim,
        "primaries_passing_holm_and_dk_higher": passed,
        "three_of_four_rule_met": None if passed is None else passed >= 3,
        "settle": settle_summary,
        "censored_only_by_unequal_blockcount": [
            f"{t['engine']} t{t['trial']}" for t in trials if t["censored_only_by_blockcount"]
        ],
        "trials": trials,
        "notes": [
            "Average lag and CPU ms/block rest on blockCount, a DAA-score estimate, not stored blocks. Absolute CPU does not.",
            "headerCount is also a DAA-score estimate.",
            "Sink-only settle is a sensitivity recomputed from the ~1 s settle series, not the registered 100 ms check.",
            "Virtual parent sets are not recorded in this run.",
            "Timer attribution is not part of this run.",
        ],
    }
    text = json.dumps(result, indent=2)
    if args.out:
        Path(args.out).write_text(text)
    print(text)


if __name__ == "__main__":
    main()
