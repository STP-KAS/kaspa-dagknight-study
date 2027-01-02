#!/usr/bin/env python3
"""Pre-registered analysis for Amendment 29: A28 Parent-Set Three-Arm Run (GD, DK, DK21).
Computes exact two-sided Fisher's exact test (E1: sinks_equal at vp-quiescence),
exact two-sided Mann-Whitney U tests (E2: cpu_ms_per_blk, E3: max_tips),
Holm-Bonferroni adjustment across the 3 primary endpoints (DK21 vs DK baseline),
and descriptive summaries for all secondary & diagnostic measures.
"""
import json, math, sys, statistics
from itertools import combinations
from pathlib import Path


def exact_fisher_2x2_two_sided(a, b, c, d):
    """Exact two-sided Fisher test for 2x2 table [[a, b], [c, d]]."""
    n = a + b + c + d
    r1, r2 = a + b, c + d
    c1, c2 = a + c, b + d

    def hyper(x):
        return (math.comb(r1, x) * math.comb(r2, c1 - x)) / math.comb(n, c1)

    p_obs = hyper(a)
    lo = max(0, c1 - r2)
    hi = min(r1, c1)
    p = sum(hyper(x) for x in range(lo, hi + 1) if hyper(x) <= p_obs + 1e-12)
    return min(1.0, p)


def exact_mann_whitney_two_sided(x, y):
    """Exact two-sided Mann-Whitney U p-value via permutation over all C(nx+ny, nx) subsets."""
    nx, ny = len(x), len(y)
    if nx == 0 or ny == 0:
        return None, None
    pooled = list(x) + list(y)
    n = nx + ny
    # Assign midranks for ties
    indexed = sorted(enumerate(pooled), key=lambda t: t[1])
    ranks = [0.0] * n
    i = 0
    while i < n:
        j = i
        while j + 1 < n and indexed[j + 1][1] == indexed[i][1]:
            j += 1
        avg_rank = (i + j) / 2.0 + 1.0
        for k in range(i, j + 1):
            ranks[indexed[k][0]] = avg_rank
        i = j + 1

    obs_r1 = sum(ranks[:nx])
    obs_u1 = obs_r1 - nx * (nx + 1) / 2.0
    mean_u = nx * ny / 2.0
    obs_dev = abs(obs_u1 - mean_u)

    total = math.comb(n, nx)
    extreme = 0
    for comb in combinations(range(n), nx):
        r1 = sum(ranks[idx] for idx in comb)
        u1 = r1 - nx * (nx + 1) / 2.0
        if abs(u1 - mean_u) >= obs_dev - 1e-12:
            extreme += 1
    return obs_u1, min(1.0, extreme / total)


def holm_adjust(pvals):
    """Holm-Bonferroni step-down adjustment for a list of (name, p) pairs."""
    m = len(pvals)
    order = sorted(range(m), key=lambda i: pvals[i][1])
    adj = [0.0] * m
    running_max = 0.0
    for rank, idx in enumerate(order):
        val = min(1.0, pvals[idx][1] * (m - rank))
        running_max = max(running_max, val)
        adj[idx] = running_max
    return {pvals[i][0]: adj[i] for i in range(m)}


def med(xs):
    return round(statistics.median(xs), 3) if xs else None


def iqr(xs):
    if len(xs) < 2:
        return None
    qs = statistics.quantiles(xs, n=4)
    return round(qs[2] - qs[0], 3)


def summarize_arm(rows):
    n = len(rows)
    if n == 0:
        return {"n": 0}
    sinks_eq = sum(1 for r in rows if r.get("settle_end_sinks_equal"))
    tips_eq = sum(1 for r in rows if r.get("settle_end_tips_equal"))
    vp_eq = sum(1 for r in rows if r.get("settle_end_virtual_parents_equal"))
    vchain_eq = sum(1 for r in rows if r.get("vchain_equal"))
    pp_eq = sum(1 for r in rows if r.get("settle_end_pruning_points_equal"))
    vp_q = sum(1 for r in rows if r.get("vp_quiescent"))
    v21_calls = sum(r.get("v21_post_sink_calls_total", 0) for r in rows)
    v21_fb = sum(r.get("v21_post_sink_fallbacks_total", 0) for r in rows)
    v21_att_hist = {}
    for r in rows:
        for k, v in (r.get("v21_attempts_hist") or {}).items():
            v21_att_hist[str(k)] = v21_att_hist.get(str(k), 0) + v
    return {
        "n": n,
        "vp_quiescent": f"{vp_q}/{n}",
        "sinks_equal": f"{sinks_eq}/{n}",
        "sinks_equal_n": sinks_eq,
        "tips_equal": f"{tips_eq}/{n}",
        "virtual_parents_equal": f"{vp_eq}/{n}",
        "vchain_equal": f"{vchain_eq}/{n}",
        "pruning_points_equal": f"{pp_eq}/{n}",
        "cpu_ms_per_blk_med": med([r["cpu_ms_per_blk"] for r in rows]),
        "cpu_ms_per_blk_iqr": iqr([r["cpu_ms_per_blk"] for r in rows]),
        "max_tips_med": med([r["max_tips"] for r in rows]),
        "max_tips_iqr": iqr([r["max_tips"] for r in rows]),
        "avg_lag_med": med([r["avg_lag"] for r in rows]),
        "settle_cpu_s_total_med": med([r.get("settle_cpu_ms_total", 0) / 1000.0 for r in rows]),
        "vp_quiescent_s_med": med([r["vp_quiescent_ms"] / 1000.0 for r in rows if r.get("vp_quiescent_ms", -1) >= 0]),
        "dk_retries_total_med": med([r.get("dk_retries_total", 0) for r in rows]),
        "dk_cycle_guards_sum": sum(sum(r.get("dk_cycle_guards", [0, 0, 0])) for r in rows),
        "v21_post_sink_calls_sum": v21_calls,
        "v21_post_sink_fallbacks_sum": v21_fb,
        "v21_post_sink_fallback_rate": round(v21_fb / v21_calls, 6) if v21_calls > 0 else None,
        "v21_attempts_hist": v21_att_hist,
        "panics_sum": sum(r.get("panics", 0) for r in rows),
        "errors_sum": sum(r.get("errors", 0) for r in rows),
    }


def main():
    path = Path(sys.argv[1])
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    by_mode = {"GD": [], "DK": [], "DK21": []}
    for r in rows:
        m = r.get("mode")
        if m in by_mode:
            by_mode[m].append(r)

    summary = {m: summarize_arm(by_mode[m]) for m in ["GD", "DK", "DK21"]}

    dk, dk21, gd = by_mode["DK"], by_mode["DK21"], by_mode["GD"]
    primary = {}
    if dk and dk21:
        a = sum(1 for r in dk21 if r.get("settle_end_sinks_equal"))
        b = len(dk21) - a
        c = sum(1 for r in dk if r.get("settle_end_sinks_equal"))
        d = len(dk) - c
        p_e1 = exact_fisher_2x2_two_sided(a, b, c, d)
        u_e2, p_e2 = exact_mann_whitney_two_sided([r["cpu_ms_per_blk"] for r in dk21], [r["cpu_ms_per_blk"] for r in dk])
        u_e3, p_e3 = exact_mann_whitney_two_sided([r["max_tips"] for r in dk21], [r["max_tips"] for r in dk])
        holm = holm_adjust([("E1_sinks_equal", p_e1), ("E2_cpu_ms_per_blk", p_e2), ("E3_max_tips", p_e3)])
        primary = {
            "E1_sinks_equal_DK21_vs_DK": {"table": [[a, b], [c, d]], "p_raw": round(p_e1, 6), "p_holm": round(holm["E1_sinks_equal"], 6)},
            "E2_cpu_ms_per_blk_DK21_vs_DK": {"U": u_e2, "p_raw": round(p_e2, 6), "p_holm": round(holm["E2_cpu_ms_per_blk"], 6)},
            "E3_max_tips_DK21_vs_DK": {"U": u_e3, "p_raw": round(p_e3, 6), "p_holm": round(holm["E3_max_tips"], 6)},
        }

    secondary = {}
    if gd and dk21:
        u_cpu, p_cpu = exact_mann_whitney_two_sided([r["cpu_ms_per_blk"] for r in dk21], [r["cpu_ms_per_blk"] for r in gd])
        u_tips, p_tips = exact_mann_whitney_two_sided([r["max_tips"] for r in dk21], [r["max_tips"] for r in gd])
        secondary = {
            "DK21_vs_GD_cpu_ms_per_blk": {"U": u_cpu, "p_raw": round(p_cpu, 6)},
            "DK21_vs_GD_max_tips": {"U": u_tips, "p_raw": round(p_tips, 6)},
        }

    print(json.dumps({"total_rows": len(rows), "arms": summary, "primary_holm": primary, "secondary": secondary}, indent=2))


if __name__ == "__main__":
    main()
