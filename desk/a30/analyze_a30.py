#!/usr/bin/env python3
"""Pre-committed analyzer for Amendment 30 (fresh confirmatory run, DK baseline vs DK v2.1, GD control).

Experimental. See DISCLAIMER.md in the repository root.

Primary endpoint (E1): `sinks_equal_at_fixed_settle_900s`, sink agreement of all three nodes at the
fixed settle time of 900 s after mining stops. One two-sided Fisher exact test, DK21 vs DK, alpha 0.05.
GD is descriptive only. E2 (cpu_ms_per_blk) and E3 (max_tips) are secondary/exploratory, Mann-Whitney
with Holm across those two only.

Usage:
  analyze_a30.py TRIALS.jsonl [--series-dir DIR] [--allow-incomplete] [--expect-schedule]
  analyze_a30.py --selftest

TRIALS.jsonl: one JSON object per trial (see desk/a30/README.md for the field list).
--series-dir: optional directory holding <trial_id>/settle_series.json and <trial_id>/a30proc_series.json.
"""
import json
import math
import random
import statistics
import sys
from itertools import combinations
from pathlib import Path

FIXED_SETTLE_MS = 900_000
SAMPLE_TOLERANCE_MS = 1_500
QUIET_CPU_THRESH_MS = 50
ALPHA = 0.05
SCHEDULE_SEED = 2027010230
MW_MC_SEED = 2027010231
MW_MC_ITERATIONS = 100_000
MW_EXACT_LIMIT = 2_000_000
ARMS = ("GD", "DK", "DK21")
PRIMARY_FIELD = "sinks_equal_at_fixed_settle_900s"


# ---------------------------------------------------------------- schedule
def a30_schedule():
    """Regenerate the Amendment 30 block schedule (balanced blocks of three)."""
    from itertools import permutations
    rng = random.Random(SCHEDULE_SEED)
    perms = list(permutations(("GD", "DK", "DK21")))
    blocks = perms + perms
    blocks += [("GD", "DK", "DK21"), ("DK", "DK21", "GD"), ("DK21", "GD", "DK")]
    rng.shuffle(blocks)
    return [list(b) for b in blocks]


# ---------------------------------------------------------------- statistics
def fisher_two_sided(a, b, c, d):
    n = a + b + c + d
    r1, r2, c1 = a + b, c + d, a + c
    if n == 0 or r1 == 0 or r2 == 0 or c1 == 0 or c1 == n:
        return 1.0

    def hyper(x):
        return math.comb(r1, x) * math.comb(r2, c1 - x) / math.comb(n, c1)

    p_obs = hyper(a)
    lo, hi = max(0, c1 - r2), min(r1, c1)
    return min(1.0, sum(hyper(x) for x in range(lo, hi + 1) if hyper(x) <= p_obs * (1 + 1e-9)))


def wilson(k, n, z=1.959963984540054):
    if n == 0:
        return (0.0, 1.0)
    p = k / n
    den = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / den
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return (max(0.0, centre - half), min(1.0, centre + half))


def newcombe_diff(k1, n1, k2, n2):
    """95% Newcombe hybrid-score CI for p1 - p2 (method 10)."""
    if n1 == 0 or n2 == 0:
        return None
    l1, u1 = wilson(k1, n1)
    l2, u2 = wilson(k2, n2)
    p1, p2 = k1 / n1, k2 / n2
    lo = (p1 - p2) - math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2)
    hi = (p1 - p2) + math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2)
    return [round(lo, 4), round(hi, 4)]


def _ranks(values):
    indexed = sorted(range(len(values)), key=lambda i: values[i])
    ranks = [0.0] * len(values)
    i = 0
    while i < len(indexed):
        j = i
        while j + 1 < len(indexed) and values[indexed[j + 1]] == values[indexed[i]]:
            j += 1
        avg = (i + j) / 2.0 + 1.0
        for k in range(i, j + 1):
            ranks[indexed[k]] = avg
        i = j + 1
    return ranks


def mann_whitney_two_sided(x, y):
    nx, ny = len(x), len(y)
    if nx == 0 or ny == 0:
        return {"U": None, "p": None, "method": None}
    ranks = _ranks(list(x) + list(y))
    u = sum(ranks[:nx]) - nx * (nx + 1) / 2.0
    mean_u = nx * ny / 2.0
    dev = abs(u - mean_u)
    total = math.comb(nx + ny, nx)
    if total <= MW_EXACT_LIMIT:
        extreme = 0
        for comb in combinations(range(nx + ny), nx):
            u_c = sum(ranks[i] for i in comb) - nx * (nx + 1) / 2.0
            if abs(u_c - mean_u) >= dev - 1e-9:
                extreme += 1
        return {"U": u, "p": min(1.0, extreme / total), "method": "exact"}
    rng = random.Random(MW_MC_SEED)
    pooled = list(x) + list(y)
    extreme = 0
    for _ in range(MW_MC_ITERATIONS):
        rng.shuffle(pooled)
        r = _ranks(pooled)
        u_c = sum(r[:nx]) - nx * (nx + 1) / 2.0
        if abs(u_c - mean_u) >= dev - 1e-9:
            extreme += 1
    p = (extreme + 1) / (MW_MC_ITERATIONS + 1)
    return {"U": u, "p": min(1.0, p), "method": f"monte_carlo_{MW_MC_ITERATIONS}_seed_{MW_MC_SEED}"}


def holm(pairs):
    m = len(pairs)
    order = sorted(range(m), key=lambda i: pairs[i][1])
    adj, run = {}, 0.0
    for rank, idx in enumerate(order):
        run = max(run, min(1.0, pairs[idx][1] * (m - rank)))
        adj[pairs[idx][0]] = run
    return adj


def med(xs):
    return round(statistics.median(xs), 3) if xs else None


# ---------------------------------------------------------------- primary derivation
def sinks_equal(labels):
    return (isinstance(labels, list) and len(labels) == 3
            and all(v is not None for v in labels) and labels[0] == labels[1] == labels[2])


def derive_from_series(series):
    """Primary sample = settle sample with the largest t_ms <= 900000, ignoring end: true samples.
    Returns dict with value, sample time, busy flag, quiescence and stable-agreement diagnostics."""
    # Samples with end: true (the extra snapshot written after the settle loop) are never used,
    # as the amendment's primary-sample rule says.
    s = sorted((x for x in series if x.get("end") is not True), key=lambda x: x["t_ms"])
    before = [x for x in s if x["t_ms"] <= FIXED_SETTLE_MS]
    out = {"primary_sample_t_ms": None, PRIMARY_FIELD: None, "primary_missing_reason": None}
    if not before:
        out["primary_missing_reason"] = "no_sample_before_fixed_time"
        return out
    smp = before[-1]
    out["primary_sample_t_ms"] = smp["t_ms"]
    if FIXED_SETTLE_MS - smp["t_ms"] > SAMPLE_TOLERANCE_MS:
        out["primary_missing_reason"] = "no_sample_within_tolerance"
        return out
    labels = smp.get("sink_label")
    if not isinstance(labels, list) or len(labels) != 3 or any(v is None for v in labels):
        out[PRIMARY_FIELD] = False
        out["primary_missing_reason"] = "crash_missing_sink"
    else:
        out[PRIMARY_FIELD] = sinks_equal(labels)
    quiet = smp.get("vp_quiet_nodes")
    out["busy_at_fixed_time"] = (not all(quiet)) if isinstance(quiet, list) and len(quiet) == 3 else None
    out["vp_quiet_nodes_at_fixed_time"] = quiet
    # vp-quiescence reached at or before the fixed time (recorded, never ends settle in A30)
    q = [x for x in before if x.get("vp_quiescent_reached") is True]
    out["vp_quiescent_before_fixed_time"] = bool(q)
    out["vp_quiescent_ms"] = q[0].get("vp_quiescent_ms", q[0]["t_ms"]) if q else -1
    # exploratory: time to stable agreement = start of the final uninterrupted run of equal sinks
    # that lasts through the primary sample
    if out[PRIMARY_FIELD] is True:
        start = smp["t_ms"]
        for x in reversed(before[:-1]):
            if sinks_equal(x.get("sink_label")):
                start = x["t_ms"]
            else:
                break
        out["time_to_stable_agreement_ms"] = start
        out["stable_agreement_censored"] = False
    else:
        out["time_to_stable_agreement_ms"] = None
        out["stable_agreement_censored"] = True
    return out


def classify_sink_changes(settle_series, proc_series):
    """Per-node sink-change classification using the per-second A30PROC counter.
    proc_series: list of {t_ms, body_counts:[3]} aligned to settle time (t_ms since mining stop)."""
    res = {"after_new_block": 0, "no_new_block": 0, "unknown": 0, "events": []}
    if not proc_series:
        return None
    ps = sorted(proc_series, key=lambda x: x["t_ms"])

    def count_at(t, node):
        c = [p for p in ps if p["t_ms"] <= t]
        if not c:
            return None
        v = c[-1]["body_counts"][node]
        return v

    s = sorted(settle_series, key=lambda x: x["t_ms"])
    for i in range(1, len(s)):
        for k in range(3):
            a, b = s[i - 1].get("sink_label"), s[i].get("sink_label")
            if not a or not b or a[k] is None or b[k] is None or a[k] == b[k]:
                continue
            c0, c1 = count_at(s[i - 1]["t_ms"], k), count_at(s[i]["t_ms"], k)
            cls = "unknown" if c0 is None or c1 is None else ("after_new_block" if c1 > c0 else "no_new_block")
            res[cls] += 1
            res["events"].append({"node": k + 1, "t_ms": s[i]["t_ms"], "class": cls})
    return res


# ---------------------------------------------------------------- trial handling
def load_rows(path):
    return [json.loads(l) for l in Path(path).read_text(encoding="utf-8").splitlines() if l.strip()]


SERIES_MISSING = "series_file_missing"


def prepare(rows, series_dir):
    """Attach series-derived values.

    Missing series rule (amendment, 'Series files'): when --series-dir is given and a trial's
    <trial_id>/settle_series.json is absent or unreadable, the row value is NOT used. The trial is
    flagged series_file_missing, its primary becomes null, and it is treated as a missing slot
    (the analyzer refuses unless --allow-incomplete; then it is left out of the denominator and
    enters the best/worst missing-slot sensitivity). The same applies when the series-derived
    primary is itself missing (no usable sample).
    """
    notes = []
    prepared = []
    for r in rows:
        r = dict(r)
        tid = r.get("trial_id") or f"{r.get('mode')}_t{r.get('trial')}"
        r["_id"] = tid
        if series_dir:
            sp = Path(series_dir) / tid / "settle_series.json"
            series = None
            problem = None
            if not sp.exists():
                problem = "absent"
            else:
                try:
                    series = json.loads(sp.read_text(encoding="utf-8"))
                    if not isinstance(series, list):
                        problem = "not a list"
                except (OSError, ValueError) as e:
                    problem = "unreadable: " + type(e).__name__
            if problem is not None:
                notes.append(f"{tid}: series file {sp.parent.name}/settle_series.json {problem}; row value "
                             f"{PRIMARY_FIELD}={r.get(PRIMARY_FIELD)} not used; trial flagged {SERIES_MISSING} "
                             "and treated as a missing slot")
                r["_series_status"] = SERIES_MISSING
                r["_row_primary_unused"] = r.get(PRIMARY_FIELD)
                r[PRIMARY_FIELD] = None
                r["primary_missing_reason"] = SERIES_MISSING
                prepared.append(r)
                continue
            r["_series_status"] = "ok"
            d = derive_from_series(series)
            for k, v in d.items():
                if k in r and r[k] != v and k in (PRIMARY_FIELD, "primary_sample_t_ms"):
                    notes.append(f"{tid}: row {k}={r[k]} differs from series-derived {v}; series value used")
                r[k] = v
            pp = Path(series_dir) / tid / "a30proc_series.json"
            if pp.exists():
                r["_sink_change_classes"] = classify_sink_changes(series, json.loads(pp.read_text(encoding="utf-8")))
        prepared.append(r)
    return prepared, notes


def primary_value(r):
    """Return (value, crash_missing) for a counted trial."""
    if r.get("primary_missing_reason") == "crash_missing_sink":
        return False, True
    v = r.get(PRIMARY_FIELD)
    if isinstance(v, bool):
        return v, False
    return None, False


def analyze(rows, series_dir=None, allow_incomplete=False, expect_schedule=False):
    rows, notes = prepare(rows, series_dir)
    replaced_ids = {r.get("replacement_of") for r in rows if r.get("replacement_of")}
    counted, excluded = [], []
    for r in rows:
        if r.get("preflight"):
            excluded.append((r["_id"], "preflight"))
        elif r.get("interrupted"):
            excluded.append((r["_id"], "interrupted: " + str(r.get("interruption_reason"))))
        elif r["_id"] in replaced_ids:
            excluded.append((r["_id"], "replaced"))
        else:
            counted.append(r)
    by = {a: [r for r in counted if r.get("mode") == a] for a in ARMS}
    problems = []
    for a in ARMS:
        if len(by[a]) > 15:
            problems.append(f"{a}: {len(by[a])} counted trials, more than 15")
        if len(by[a]) < 15:
            problems.append(f"{a}: {len(by[a])} counted trials, fewer than 15")
    if expect_schedule:
        sched = a30_schedule()
        for r in counted:
            b, p = r.get("block"), r.get("position")
            if isinstance(b, int) and isinstance(p, int) and 1 <= b <= 15 and 1 <= p <= 3:
                if sched[b - 1][p - 1] != r.get("mode") and not r.get("replacement_of"):
                    problems.append(f"{r['_id']}: arm does not match schedule block {b} position {p}")
    missing_primary = [r["_id"] for r in counted if primary_value(r)[0] is None]
    if missing_primary:
        problems.append("counted trials without a primary value: " + ", ".join(
            f"{r['_id']} ({r.get('primary_missing_reason')})" for r in counted if primary_value(r)[0] is None))
    if problems and not allow_incomplete:
        return {"status": "not_analyzed", "problems": problems, "notes": notes}

    def counts(arm):
        vals = [primary_value(r) for r in by[arm]]
        agree = sum(1 for v, _ in vals if v is True)
        crash = sum(1 for _, c in vals if c)
        n = sum(1 for v, _ in vals if v is not None)
        return agree, n, crash

    a21, n21, c21 = counts("DK21")
    adk, ndk, cdk = counts("DK")
    agd, ngd, cgd = counts("GD")
    result = {"status": "analyzed", "problems": problems, "notes": notes,
              "primary_field": PRIMARY_FIELD, "fixed_settle_ms": FIXED_SETTLE_MS}
    if n21 and ndk:
        p = fisher_two_sided(a21, n21 - a21, adk, ndk - adk)
        result["E1_primary_DK21_vs_DK"] = {
            "DK21": f"{a21}/{n21}", "DK": f"{adk}/{ndk}",
            "risk_difference": round(a21 / n21 - adk / ndk, 4),
            "newcombe_95ci": newcombe_diff(a21, n21, adk, ndk),
            "fisher_two_sided_p": round(p, 6),
            "confirmatory_improvement": bool(p <= ALPHA and a21 / n21 > adk / ndk),
            "significant_opposite_direction": bool(p <= ALPHA and a21 / n21 < adk / ndk),
        }
    result["crash_missing_sink_trials"] = {
        a: [r["_id"] for r in by[a] if primary_value(r)[1]] for a in ARMS}
    # sensitivity: crash-missing trials dropped instead of counted as disagreement
    def drop_crash(arm):
        vals = [primary_value(r) for r in by[arm] if not primary_value(r)[1]]
        return sum(1 for v, _ in vals if v is True), len(vals)
    if c21 or cdk:
        x1, m1 = drop_crash("DK21")
        x0, m0 = drop_crash("DK")
        result["sensitivity_excluding_crash_missing"] = {
            "DK21": f"{x1}/{m1}", "DK": f"{x0}/{m0}",
            "fisher_two_sided_p": round(fisher_two_sided(x1, m1 - x1, x0, m0 - x0), 6) if m1 and m0 else None}
    # missing slots: best/worst assignment of missing binary outcomes
    if n21 < 15 or ndk < 15:
        miss21, missdk = 15 - n21, 15 - ndk
        best = fisher_two_sided(a21 + miss21, 15 - a21 - miss21, adk, 15 - adk)
        worst = fisher_two_sided(a21, 15 - a21, adk + missdk, 15 - adk - missdk)
        result["sensitivity_missing_slots"] = {
            "missing_DK21": miss21, "missing_DK": missdk,
            "best_for_DK21_p": round(best, 6), "worst_for_DK21_p": round(worst, 6)}
    # disagreements at 900 s split by busy_at_fixed_time, per arm
    def is_disagree(r):
        return primary_value(r)[0] is False

    split = {}
    for a in ARMS:
        dis = [r for r in by[a] if is_disagree(r)]
        split[a] = {
            "disagreements": len(dis),
            "busy": [r["_id"] for r in dis if r.get("busy_at_fixed_time") is True],
            "not_busy": [r["_id"] for r in dis if r.get("busy_at_fixed_time") is False],
            "busy_unknown": [r["_id"] for r in dis if not isinstance(r.get("busy_at_fixed_time"), bool)],
            "crash_missing_among_disagreements": [r["_id"] for r in dis if primary_value(r)[1]],
        }
        for k in ("busy", "not_busy", "busy_unknown"):
            split[a][k + "_count"] = len(split[a][k])
    result["disagreements_at_900s_by_busy"] = split

    # sensitivity: disagreements with busy_at_fixed_time true are treated as unknown.
    # best: every such disagreement counts as agree; worst: every such disagreement counts as disagree
    # (identical to the primary). Crash-missing trials stay disagreements. Disagreements whose busy
    # flag is unknown are left as disagreements and listed.
    def sens_counts(arm, best):
        agree = n = 0
        for r in by[arm]:
            v, crash = primary_value(r)
            if v is None:
                continue
            n += 1
            if v is True:
                agree += 1
            elif best and not crash and r.get("busy_at_fixed_time") is True:
                agree += 1
        return agree, n

    sens = {"rule": "busy disagreements treated as unknown: best = agree, worst = disagree",
            "busy_flag_unknown_disagreements": {a: split[a]["busy_unknown"] for a in ARMS}}
    for label, best in (("best", True), ("worst", False)):
        x1, m1 = sens_counts("DK21", best)
        x0, m0 = sens_counts("DK", best)
        if m1 and m0:
            p = fisher_two_sided(x1, m1 - x1, x0, m0 - x0)
            sens[label] = {"DK21": f"{x1}/{m1}", "DK": f"{x0}/{m0}",
                           "risk_difference": round(x1 / m1 - x0 / m0, 4),
                           "newcombe_95ci": newcombe_diff(x1, m1, x0, m0),
                           "fisher_two_sided_p": round(p, 6),
                           "improvement_at_alpha": bool(p <= ALPHA and x1 / m1 > x0 / m0)}
    if "best" in sens and "worst" in sens:
        sens["conclusion_differs_between_best_and_worst"] = (
            sens["best"]["improvement_at_alpha"] != sens["worst"]["improvement_at_alpha"])
    sens["GD_descriptive"] = {label: "{}/{}".format(*sens_counts("GD", best)) for label, best in (("best", True), ("worst", False))}
    result["sensitivity_busy_disagreements"] = sens
    if series_dir:
        result["series_files"] = {
            "series_dir_given": True,
            "missing": [r["_id"] for r in counted if r.get("_series_status") == SERIES_MISSING],
            "rule": "missing or unreadable settle_series.json: row value not used; trial is a missing slot",
        }
    else:
        result["series_files"] = {"series_dir_given": False,
                                 "note": "row values used; the series check was not run"}

    # secondary/exploratory
    sec = {}
    pairs = []
    for name, field in (("E2_cpu_ms_per_blk", "cpu_ms_per_blk"), ("E3_max_tips", "max_tips")):
        x = [r[field] for r in by["DK21"] if isinstance(r.get(field), (int, float))]
        y = [r[field] for r in by["DK"] if isinstance(r.get(field), (int, float))]
        mw = mann_whitney_two_sided(x, y)
        sec[name] = {"label": "secondary/exploratory", "DK21_median": med(x), "DK_median": med(y), **mw}
        if mw["p"] is not None:
            pairs.append((name, mw["p"]))
    if len(pairs) == 2:
        adj = holm(pairs)
        for name in adj:
            sec[name]["p_holm"] = round(adj[name], 6)
    result["secondary_exploratory"] = sec
    # descriptive per arm
    desc = {}
    for a in ARMS:
        rs = by[a]
        agree, n, crash = counts(a)
        tts = [r["time_to_stable_agreement_ms"] for r in rs if r.get("time_to_stable_agreement_ms") is not None]
        cls = {"after_new_block": 0, "no_new_block": 0, "unknown": 0}
        have_cls = False
        for r in rs:
            c = r.get("_sink_change_classes") or r.get("sink_change_classes")
            if c:
                have_cls = True
                for k in cls:
                    cls[k] += c.get(k, 0)
        calls = sum(r.get("v21_post_sink_calls_total", 0) or 0 for r in rs)
        fb = sum(r.get("v21_post_sink_fallbacks_total", 0) or 0 for r in rs)
        desc[a] = {
            "n_counted": len(rs),
            "primary_agree": f"{agree}/{n}",
            "crash_missing": crash,
            "vp_quiescent_before_fixed_time": sum(1 for r in rs if r.get("vp_quiescent_before_fixed_time") is True),
            "busy_at_fixed_time": sum(1 for r in rs if r.get("busy_at_fixed_time") is True),
            "cpu_ms_per_blk_median": med([r["cpu_ms_per_blk"] for r in rs if isinstance(r.get("cpu_ms_per_blk"), (int, float))]),
            "max_tips_median": med([r["max_tips"] for r in rs if isinstance(r.get("max_tips"), (int, float))]),
            "time_to_stable_agreement_s_median_uncensored": med([t / 1000 for t in tts]),
            "stable_agreement_censored": sum(1 for r in rs if r.get("stable_agreement_censored") is True),
            "settle_sink_change_classes": cls if have_cls else "instrumentation missing",
            "v21_fallback_rate": round(fb / calls, 6) if calls else None,
        }
    result["descriptive"] = desc
    result["GD_control_warning"] = bool(ngd and (ngd - agd) > 1)
    result["excluded_rows"] = excluded
    return result


# ---------------------------------------------------------------- self test (synthetic only)
def selftest():
    ok = True

    def check(name, cond):
        nonlocal ok
        print(("PASS " if cond else "FAIL ") + name)
        ok = ok and bool(cond)

    check("fisher 15/15 vs 7/15", abs(fisher_two_sided(15, 0, 7, 8) - 0.0021989) < 1e-6)
    check("fisher 5/5 vs 2/5 stage1 value", abs(fisher_two_sided(5, 0, 2, 3) - 0.166667) < 1e-4)
    sched = a30_schedule()
    expected = [["DK21", "DK", "GD"], ["GD", "DK", "DK21"], ["DK21", "DK", "GD"], ["DK21", "GD", "DK"],
                ["GD", "DK21", "DK"], ["DK21", "GD", "DK"], ["GD", "DK", "DK21"], ["DK", "DK21", "GD"],
                ["DK", "DK21", "GD"], ["DK", "GD", "DK21"], ["DK", "GD", "DK21"], ["DK", "DK21", "GD"],
                ["GD", "DK21", "DK"], ["GD", "DK", "DK21"], ["DK21", "GD", "DK"]]
    check("schedule regenerates the committed A30 table", sched == expected)

    def series(agree_from=None, end=905_000, disagree_again=None, crash_at=None, quiet_after=None):
        out = []
        t = 1000
        quiescent_marked = False
        while t <= end:
            eq = agree_from is not None and t >= agree_from and (disagree_again is None or t < disagree_again)
            labels = [1, 1, 1] if eq else [1, 2, 3]
            if crash_at is not None and t >= crash_at:
                labels = [1, None, 3]
            quiet = quiet_after is not None and t >= quiet_after
            row = {"t_ms": t, "sink_label": labels, "vp_quiet_nodes": [quiet] * 3}
            if quiet_after is not None and not quiescent_marked and t >= quiet_after + 15_000:
                row["vp_quiescent_reached"] = True
                row["vp_quiescent_ms"] = quiet_after
                quiescent_marked = True
            out.append(row)
            t += 1000
        return out

    d = derive_from_series(series(agree_from=400_000, quiet_after=420_000))
    check("series agree at 900 s", d[PRIMARY_FIELD] is True and d["primary_sample_t_ms"] == 900_000)
    check("stable agreement start", d["time_to_stable_agreement_ms"] == 400_000 and d["stable_agreement_censored"] is False)
    check("quiescence recorded", d["vp_quiescent_before_fixed_time"] is True and d["busy_at_fixed_time"] is False)
    d = derive_from_series(series(agree_from=300_000, disagree_again=850_000))
    check("agreement lost before 900 s counts as disagreement", d[PRIMARY_FIELD] is False and d["stable_agreement_censored"] is True)
    d = derive_from_series(series(agree_from=901_000, end=910_000))
    check("sample after 900 s is not used", d[PRIMARY_FIELD] is False and d["primary_sample_t_ms"] == 900_000)
    d = derive_from_series(series(agree_from=100_000, end=600_000))
    check("series ending early is missing, not carried forward", d[PRIMARY_FIELD] is None and d["primary_missing_reason"] == "no_sample_within_tolerance")
    d = derive_from_series(series(crash_at=500_000))
    check("crash-missing sink counts as disagreement and is flagged", d[PRIMARY_FIELD] is False and d["primary_missing_reason"] == "crash_missing_sink")

    rng = random.Random(7)
    rows = []
    for b, arms in enumerate(sched, start=1):
        for p, arm in enumerate(arms, start=1):
            agree = {"GD": True, "DK21": True, "DK": rng.random() < 0.45}[arm]
            rows.append({"trial_id": f"b{b}_{arm}", "mode": arm, "block": b, "position": p, "trial": b,
                         PRIMARY_FIELD: agree, "cpu_ms_per_blk": {"GD": 4.5, "DK": 320.0, "DK21": 325.0}[arm] + rng.random(),
                         "max_tips": {"GD": 4, "DK": 70, "DK21": 68}[arm] + rng.randint(0, 5),
                         "busy_at_fixed_time": not agree})
    res = analyze(rows, expect_schedule=True)
    check("synthetic full run analyzed", res["status"] == "analyzed" and not res["problems"])
    e1 = res.get("E1_primary_DK21_vs_DK", {})
    dk_agree = sum(1 for r in rows if r["mode"] == "DK" and r[PRIMARY_FIELD])
    check("primary counts DK", e1.get("DK") == f"{dk_agree}/15" and e1.get("DK21") == "15/15")
    # crash-missing and replacement handling
    rows2 = [dict(r) for r in rows]
    victim = next(r for r in rows2 if r["mode"] == "DK21")
    victim[PRIMARY_FIELD] = False
    victim["primary_missing_reason"] = "crash_missing_sink"
    res2 = analyze(rows2)
    check("crash-missing counted as disagreement", res2["E1_primary_DK21_vs_DK"]["DK21"] == "14/15")
    check("crash-missing listed separately", len(res2["crash_missing_sink_trials"]["DK21"]) == 1)
    check("crash sensitivity excludes it", res2["sensitivity_excluding_crash_missing"]["DK21"] == "14/14")
    rows3 = [dict(r) for r in rows]
    lost = next(r for r in rows3 if r["mode"] == "DK")
    lost["interrupted"] = True
    lost["interruption_reason"] = "synthetic host outage"
    res3 = analyze(rows3, allow_incomplete=True)
    check("interrupted trial excluded and reported", res3["status"] == "analyzed" and any("interrupted" in e[1] for e in res3["excluded_rows"]))
    check("missing slot sensitivity present", "sensitivity_missing_slots" in res3)
    res4 = analyze(rows3)
    check("incomplete run refused without flag", res4["status"] == "not_analyzed")
    # sink-change classification
    ss = [{"t_ms": 1000, "sink_label": [1, 2, 3]}, {"t_ms": 2000, "sink_label": [1, 4, 3]},
          {"t_ms": 3000, "sink_label": [1, 5, 3]}, {"t_ms": 4000, "sink_label": [1, 5, 3]}]
    ps = [{"t_ms": 1000, "body_counts": [10, 10, 10]}, {"t_ms": 2000, "body_counts": [10, 12, 10]},
          {"t_ms": 3000, "body_counts": [10, 12, 10]}, {"t_ms": 4000, "body_counts": [11, 12, 10]}]
    c = classify_sink_changes(ss, ps)
    check("sink changes classified by per-second counter", c["after_new_block"] == 1 and c["no_new_block"] == 1)
    # ops2 fcec3c7 section 4: an end:true snapshot at 900000 ms must not replace the last loop sample
    reg = [x for x in series(end=899_000)]
    check("regression setup: last loop sample at 899000 with unequal sinks",
          reg[-1]["t_ms"] == 899_000 and reg[-1]["sink_label"] == [1, 2, 3])
    reg.append({"t_ms": 900_000, "sink_label": [1, 1, 1], "vp_quiet_nodes": [True] * 3, "end": True})
    d = derive_from_series(reg)
    check("regression: end:true snapshot at 900000 ms does not flip the primary",
          d[PRIMARY_FIELD] is False and d["primary_sample_t_ms"] == 899_000)
    reg2 = [x for x in series(agree_from=100_000, end=899_000)]
    reg2.append({"t_ms": 900_000, "sink_label": [1, 2, 3], "end": True})
    d = derive_from_series(reg2)
    check("end:true snapshot cannot turn agreement into disagreement", d[PRIMARY_FIELD] is True and d["primary_sample_t_ms"] == 899_000)
    d = derive_from_series([{"t_ms": 900_000, "sink_label": [1, 1, 1], "end": True}])
    check("only an end:true sample means no sample", d[PRIMARY_FIELD] is None and d["primary_missing_reason"] == "no_sample_before_fixed_time")

    # series directory: layout <trial_id>/settle_series.json, missing series rule
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        rows_s = [dict(r) for r in rows]
        target = next(r for r in rows_s if r["mode"] == "DK21")
        for r in rows_s:
            dd = Path(td) / r["trial_id"]
            dd.mkdir()
            if r is target:
                continue
            ser = series(agree_from=100_000) if r[PRIMARY_FIELD] else series()
            if r["mode"] == "DK" and not r[PRIMARY_FIELD]:
                for x in ser:
                    x["vp_quiet_nodes"] = [False, False, False]
            (dd / "settle_series.json").write_text(json.dumps(ser), encoding="utf-8")
        res_s = analyze(rows_s, td)
        check("missing series file refuses analysis without flag",
              res_s["status"] == "not_analyzed" and any(target["trial_id"] in p and SERIES_MISSING in p for p in res_s["problems"]))
        check("missing series file is noted, row value not used",
              any(target["trial_id"] in n and "not used" in n for n in res_s["notes"]))
        res_s2 = analyze(rows_s, td, allow_incomplete=True)
        dk21_with_primary = sum(1 for r in rows_s if r["mode"] == "DK21") - 1
        check("missing series file excluded from primary as missing slot",
              res_s2["status"] == "analyzed" and res_s2["E1_primary_DK21_vs_DK"]["DK21"].endswith(f"/{dk21_with_primary}")
              and res_s2["series_files"]["missing"] == [target["trial_id"]] and "sensitivity_missing_slots" in res_s2)
        (Path(td) / target["trial_id"] / "settle_series.json").write_text("{not json", encoding="utf-8")
        res_s3 = analyze(rows_s, td)
        check("unreadable series file treated like a missing one",
              res_s3["status"] == "not_analyzed" and any(SERIES_MISSING in p for p in res_s3["problems"]))
        ser = series(agree_from=100_000)
        ser.append({"t_ms": 900_000, "sink_label": [1, 2, 3], "end": True})
        (Path(td) / target["trial_id"] / "settle_series.json").write_text(json.dumps(ser), encoding="utf-8")
        rows_e = [dict(r) for r in rows_s]
        next(r for r in rows_e if r["trial_id"] == target["trial_id"])[PRIMARY_FIELD] = False
        res_e = analyze(rows_e, td)
        check("series dir round trip: end:true at 900000 ignored, row/series difference reported",
              res_e["status"] == "analyzed" and res_e["E1_primary_DK21_vs_DK"]["DK21"] == "15/15"
              and any("differs from series-derived" in n for n in res_e["notes"]))
        # busy split and sensitivity on this series set: DK disagreements are busy
        sp = res_e["disagreements_at_900s_by_busy"]
        dk_dis = 15 - int(res_e["E1_primary_DK21_vs_DK"]["DK"].split("/")[0])
        check("disagreements split by busy per arm", sp["DK"]["disagreements"] == dk_dis and sp["DK"]["busy_count"] == dk_dis
              and sp["DK21"]["disagreements"] == 0)
        sb = res_e["sensitivity_busy_disagreements"]
        check("busy sensitivity best counts busy disagreements as agree, worst as disagree",
              sb["best"]["DK"] == "15/15" and sb["worst"]["DK"] == res_e["E1_primary_DK21_vs_DK"]["DK"]
              and sb["best"]["DK21"] == "15/15" and sb["worst"]["fisher_two_sided_p"] == res_e["E1_primary_DK21_vs_DK"]["fisher_two_sided_p"])

    # busy sensitivity with a DK21 busy disagreement and a not-busy DK disagreement
    rows_b = [dict(r) for r in rows]
    v21 = [r for r in rows_b if r["mode"] == "DK21"]
    v21[0][PRIMARY_FIELD] = False
    v21[0]["busy_at_fixed_time"] = True
    v21[1][PRIMARY_FIELD] = False
    v21[1]["busy_at_fixed_time"] = False
    for r in rows_b:
        if r["mode"] == "DK":
            r["busy_at_fixed_time"] = False
    res_b = analyze(rows_b)
    sp = res_b["disagreements_at_900s_by_busy"]["DK21"]
    sb = res_b["sensitivity_busy_disagreements"]
    check("busy and not-busy disagreements listed separately", sp["busy"] == [v21[0]["trial_id"]] and sp["not_busy"] == [v21[1]["trial_id"]])
    check("busy sensitivity best reclassifies only busy disagreements",
          sb["best"]["DK21"] == "14/15" and sb["worst"]["DK21"] == "13/15")
    v21[0]["primary_missing_reason"] = "crash_missing_sink"
    res_c = analyze(rows_b)
    check("crash-missing busy disagreement stays disagreement in best", res_c["sensitivity_busy_disagreements"]["best"]["DK21"] == "13/15")
    v21[0].pop("busy_at_fixed_time")
    res_u = analyze(rows_b)
    check("disagreement with unknown busy flag listed and not reclassified",
          res_u["disagreements_at_900s_by_busy"]["DK21"]["busy_unknown"] == [v21[0]["trial_id"]]
          and res_u["sensitivity_busy_disagreements"]["best"]["DK21"] == "13/15")
    print("SELFTEST", "OK" if ok else "FAILED")
    return 0 if ok else 1


def main(argv):
    if "--selftest" in argv:
        return selftest()
    args = [a for a in argv if not a.startswith("--")]
    if not args:
        print(__doc__)
        return 2
    series_dir = None
    if "--series-dir" in argv:
        series_dir = argv[argv.index("--series-dir") + 1]
        args = [a for a in args if a != series_dir]
    rows = load_rows(args[0])
    res = analyze(rows, series_dir, "--allow-incomplete" in argv, "--expect-schedule" in argv)
    print(json.dumps(res, indent=2))
    return 0 if res["status"] == "analyzed" else 3


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
