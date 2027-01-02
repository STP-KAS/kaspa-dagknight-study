#!/usr/bin/env python3
"""Pre-committed analyzer for Amendment 30 (fresh confirmatory run, DK baseline vs DK v2.1, GD control).

Experimental. See DISCLAIMER.md in the repository root.

Primary endpoint (E1): `sinks_equal_at_fixed_settle_900s`, sink agreement of all three nodes at the
fixed settle time of 900 s after mining stops. One two-sided Fisher exact test, DK21 vs DK, alpha 0.05.
GD is descriptive only. E2 (cpu_ms_per_blk) and E3 (max_tips) are secondary/exploratory, Mann-Whitney
with Holm across those two only.

Usage:
  analyze_a30.py TRIALS.jsonl --series-dir DIR [--allow-incomplete] [--expect-schedule]
  analyze_a30.py --selftest        (or --self-test)

TRIALS.jsonl: one JSON object per trial (see desk/a30/README.md for the field list).
--series-dir: required for any analysis; directory holding <trial_id>/settle_series.json and
<trial_id>/a30proc_series.json (plus the relay and acceptance records used by
attribute_sink_changes.py). Without it the analyzer exits with an error, except in self-test mode.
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
N_PER_ARM = 20  # Amendment 30 revision after ops2 audit 11988b2 (was 15)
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
    # n = 20 per arm: all six permutations three times, plus the two cyclic rotations starting GD and DK.
    # Each arm then appears 6 or 7 times in each position within a block.
    blocks = perms + perms + perms
    blocks += [("GD", "DK", "DK21"), ("DK", "DK21", "GD")]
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
    out["busy_at_fixed_time"] = busy_from_quiet(quiet)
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


def busy_from_quiet(quiet):
    """busy_at_fixed_time from the primary sample's vp_quiet_nodes (CPU-based: a node is quiet when
    its kaspad CPU delta is below 50 ms in the sample's 1 s interval).
    A node entry is null when its CPU read failed or was missing.
    busy = true if at least one node is known not quiet; false only if all three nodes are known
    quiet; otherwise (no node known busy and at least one CPU reading missing) unknown = None."""
    if not isinstance(quiet, list) or len(quiet) != 3:
        return None
    if any(q is False for q in quiet):
        return True
    if all(q is True for q in quiet):
        return False
    return None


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

    Missing series rule (amendment, 'Series files', reconciled with 'Missing instrumentation in an
    otherwise completed trial does not remove that trial from E1'): when a trial's
    <trial_id>/settle_series.json is absent or unreadable, the harness's own live-computed primary
    field in the row IS used, and the trial is flagged series_file_missing (series_missing). It stays
    in the primary. A sensitivity analysis repeats E1 without the flagged trials. If the row itself
    has no usable primary value, the trial is a missing slot as usual.
    When the series file is present, the series-derived value is used; if it is itself missing
    (no usable sample), the trial is a missing slot.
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
                notes.append(f"{tid}: series file {sp.parent.name}/settle_series.json {problem}; harness row value "
                             f"{PRIMARY_FIELD}={r.get(PRIMARY_FIELD)} used; trial flagged {SERIES_MISSING} "
                             "and kept in the primary if completed")
                r["_series_status"] = SERIES_MISSING
                r["series_missing"] = True
                prepared.append(r)
                continue
            r["series_missing"] = False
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
        if len(by[a]) > N_PER_ARM:
            problems.append(f"{a}: {len(by[a])} counted trials, more than {N_PER_ARM}")
        if len(by[a]) < N_PER_ARM:
            problems.append(f"{a}: {len(by[a])} counted trials, fewer than {N_PER_ARM}")
    if expect_schedule:
        sched = a30_schedule()
        for r in counted:
            b, p = r.get("block"), r.get("position")
            if isinstance(b, int) and isinstance(p, int) and 1 <= b <= N_PER_ARM and 1 <= p <= 3:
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
    # secondary/exploratory sensitivity: crash-missing trials dropped instead of counted as disagreement
    def drop_crash(arm):
        vals = [primary_value(r) for r in by[arm] if not primary_value(r)[1]]
        return sum(1 for v, _ in vals if v is True), len(vals)
    if c21 or cdk:
        x1, m1 = drop_crash("DK21")
        x0, m0 = drop_crash("DK")
        result["sensitivity_excluding_crash_missing"] = {
            "label": "secondary/exploratory",
            "DK21": f"{x1}/{m1}", "DK": f"{x0}/{m0}",
            "fisher_two_sided_p": round(fisher_two_sided(x1, m1 - x1, x0, m0 - x0), 6) if m1 and m0 else None}
    # secondary/exploratory sensitivity: missing slots, best/worst assignment of missing binary outcomes
    if n21 < N_PER_ARM or ndk < N_PER_ARM:
        miss21, missdk = N_PER_ARM - n21, N_PER_ARM - ndk
        best = fisher_two_sided(a21 + miss21, N_PER_ARM - a21 - miss21, adk, N_PER_ARM - adk)
        worst = fisher_two_sided(a21, N_PER_ARM - a21, adk + missdk, N_PER_ARM - adk - missdk)
        result["sensitivity_missing_slots"] = {
            "label": "secondary/exploratory",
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

    # Secondary/exploratory sensitivity: disagreements with busy_at_fixed_time true, and those whose
    # busy flag is unknown, are treated as unknown. Directional bounds for DK21 vs DK:
    #   most favourable to DK21:  DK21's busy/unknown disagreements count as agree, DK's stay disagree
    #   least favourable to DK21: DK21's stay disagree, DK's busy/unknown disagreements count as agree
    # Crash-missing trials stay disagreements in both. Not-busy disagreements are never reclassified.
    def sens_counts(arm, flip):
        agree = n = 0
        for r in by[arm]:
            v, crash = primary_value(r)
            if v is None:
                continue
            n += 1
            if v is True:
                agree += 1
            elif flip and not crash and r.get("busy_at_fixed_time") is not False:
                agree += 1
        return agree, n

    sens = {"label": "secondary/exploratory",
            "rule": ("busy disagreements and disagreements with an unknown busy flag are treated as unknown; "
                     "most favourable to DK21 = DK21's flipped to agree, DK's kept as disagree; "
                     "least favourable to DK21 = DK21's kept as disagree, DK's flipped to agree; "
                     "crash-missing trials stay disagreements"),
            "busy_flag_unknown_disagreements": {a: split[a]["busy_unknown"] for a in ARMS},
            "primary_fisher_two_sided_p": result.get("E1_primary_DK21_vs_DK", {}).get("fisher_two_sided_p")}
    for label, flip21, flipdk in (("most_favourable_to_DK21", True, False), ("least_favourable_to_DK21", False, True)):
        x1, m1 = sens_counts("DK21", flip21)
        x0, m0 = sens_counts("DK", flipdk)
        if m1 and m0:
            p = fisher_two_sided(x1, m1 - x1, x0, m0 - x0)
            sens[label] = {"DK21": f"{x1}/{m1}", "DK": f"{x0}/{m0}",
                           "risk_difference": round(x1 / m1 - x0 / m0, 4),
                           "newcombe_95ci": newcombe_diff(x1, m1, x0, m0),
                           "fisher_two_sided_p": round(p, 6),
                           "improvement_at_alpha": bool(p <= ALPHA and x1 / m1 > x0 / m0)}
    if "most_favourable_to_DK21" in sens and "least_favourable_to_DK21" in sens:
        prim_imp = result.get("E1_primary_DK21_vs_DK", {}).get("confirmatory_improvement")
        flags = {sens["most_favourable_to_DK21"]["improvement_at_alpha"],
                 sens["least_favourable_to_DK21"]["improvement_at_alpha"], prim_imp}
        sens["conclusion_differs_across_primary_and_bounds"] = len(flags) > 1
    sens["GD_descriptive"] = {"as_observed": "{}/{}".format(*sens_counts("GD", False)),
                              "busy_or_unknown_disagreements_as_agree": "{}/{}".format(*sens_counts("GD", True))}
    result["sensitivity_busy_disagreements"] = sens

    # series files
    flagged = [r["_id"] for r in counted if r.get("_series_status") == SERIES_MISSING]
    result["series_files"] = {
        "series_dir_given": bool(series_dir),
        "missing": flagged,
        "rule": ("missing or unreadable settle_series.json: harness row primary used, trial flagged "
                 "series_missing and kept in the primary if completed; sensitivity excludes flagged trials"),
    }
    if flagged:
        def excl(arm):
            vals = [primary_value(r) for r in by[arm] if r.get("_series_status") != SERIES_MISSING]
            return sum(1 for v, _ in vals if v is True), sum(1 for v, _ in vals if v is not None)
        x1, m1 = excl("DK21")
        x0, m0 = excl("DK")
        result["sensitivity_excluding_series_missing"] = {
            "label": "secondary/exploratory", "excluded": flagged,
            "DK21": f"{x1}/{m1}", "DK": f"{x0}/{m0}",
            "fisher_two_sided_p": round(fisher_two_sided(x1, m1 - x1, x0, m0 - x0), 6) if m1 and m0 else None}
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
    expected = [["DK21", "DK", "GD"], ["DK21", "DK", "GD"], ["GD", "DK", "DK21"], ["GD", "DK", "DK21"],
                ["DK21", "GD", "DK"], ["DK", "DK21", "GD"], ["DK", "DK21", "GD"], ["GD", "DK", "DK21"],
                ["GD", "DK21", "DK"], ["DK21", "GD", "DK"], ["DK", "GD", "DK21"], ["GD", "DK21", "DK"],
                ["DK", "DK21", "GD"], ["DK21", "DK", "GD"], ["DK", "DK21", "GD"], ["GD", "DK", "DK21"],
                ["DK21", "GD", "DK"], ["DK", "GD", "DK21"], ["GD", "DK21", "DK"], ["DK", "GD", "DK21"]]
    check("schedule regenerates the committed A30 table (n = 20 per arm)", sched == expected and len(sched) == N_PER_ARM)
    check("schedule: each arm once per block, 6 or 7 times per position",
          all(sorted(b) == ["DK", "DK21", "GD"] for b in sched)
          and all(5 <= sum(1 for b in sched if b[p] == a) <= 7 for p in range(3) for a in ARMS)
          and all(sum(1 for b in sched if b[p] == a) in (6, 7) for p in range(3) for a in ARMS))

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
    check("primary counts DK", e1.get("DK") == f"{dk_agree}/20" and e1.get("DK21") == "20/20")
    # crash-missing and replacement handling
    rows2 = [dict(r) for r in rows]
    victim = next(r for r in rows2 if r["mode"] == "DK21")
    victim[PRIMARY_FIELD] = False
    victim["primary_missing_reason"] = "crash_missing_sink"
    res2 = analyze(rows2)
    check("crash-missing counted as disagreement", res2["E1_primary_DK21_vs_DK"]["DK21"] == "19/20")
    check("crash-missing listed separately", len(res2["crash_missing_sink_trials"]["DK21"]) == 1)
    check("crash sensitivity excludes it", res2["sensitivity_excluding_crash_missing"]["DK21"] == "19/19")
    check("crash sensitivity labelled secondary/exploratory",
          res2["sensitivity_excluding_crash_missing"].get("label") == "secondary/exploratory")
    rows3 = [dict(r) for r in rows]
    lost = next(r for r in rows3 if r["mode"] == "DK")
    lost["interrupted"] = True
    lost["interruption_reason"] = "synthetic host outage"
    res3 = analyze(rows3, allow_incomplete=True)
    check("interrupted trial excluded and reported", res3["status"] == "analyzed" and any("interrupted" in e[1] for e in res3["excluded_rows"]))
    check("missing slot sensitivity present", "sensitivity_missing_slots" in res3)
    check("missing slot sensitivity labelled secondary/exploratory",
          res3.get("sensitivity_missing_slots", {}).get("label") == "secondary/exploratory")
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
        target_row_primary = target[PRIMARY_FIELD]
        res_s = analyze(rows_s, td)
        check("missing series file: completed trial stays in primary with harness row value",
              res_s["status"] == "analyzed" and res_s["E1_primary_DK21_vs_DK"]["DK21"] == "20/20"
              and res_s["series_files"]["missing"] == [target["trial_id"]])
        check("missing series file is noted and flagged series_missing, row value used",
              any(target["trial_id"] in n and "row value" in n and "used" in n and SERIES_MISSING in n for n in res_s["notes"]))
        ex = res_s.get("sensitivity_excluding_series_missing", {})
        check("sensitivity excluding series_missing trials present",
              ex.get("excluded") == [target["trial_id"]] and ex.get("DK21") == "19/19" and ex.get("label") == "secondary/exploratory")
        # row value false with missing series: the row's disagreement is kept
        rows_sf = [dict(r) for r in rows_s]
        next(r for r in rows_sf if r["trial_id"] == target["trial_id"])[PRIMARY_FIELD] = False
        res_sf = analyze(rows_sf, td)
        check("missing series file keeps a row disagreement", res_sf["E1_primary_DK21_vs_DK"]["DK21"] == "19/20"
              and res_sf["sensitivity_excluding_series_missing"]["DK21"] == "19/19")
        # row without a usable primary value and missing series: missing slot as usual
        rows_sn = [dict(r) for r in rows_s]
        tn = next(r for r in rows_sn if r["trial_id"] == target["trial_id"])
        tn[PRIMARY_FIELD] = None
        tn["primary_missing_reason"] = "no_sample_within_tolerance"
        res_sn = analyze(rows_sn, td)
        check("missing series and no row primary value: missing slot, refused without flag",
              res_sn["status"] == "not_analyzed")
        (Path(td) / target["trial_id"] / "settle_series.json").write_text("{not json", encoding="utf-8")
        res_s3 = analyze(rows_s, td)
        check("unreadable series file treated like a missing one (row value kept, flagged)",
              res_s3["status"] == "analyzed" and res_s3["series_files"]["missing"] == [target["trial_id"]]
              and res_s3["E1_primary_DK21_vs_DK"]["DK21"] == ("20/20" if target_row_primary else "19/20"))
        ser = series(agree_from=100_000)
        ser.append({"t_ms": 900_000, "sink_label": [1, 2, 3], "end": True})
        (Path(td) / target["trial_id"] / "settle_series.json").write_text(json.dumps(ser), encoding="utf-8")
        rows_e = [dict(r) for r in rows_s]
        next(r for r in rows_e if r["trial_id"] == target["trial_id"])[PRIMARY_FIELD] = False
        res_e = analyze(rows_e, td)
        check("series dir round trip: end:true at 900000 ignored, row/series difference reported",
              res_e["status"] == "analyzed" and res_e["E1_primary_DK21_vs_DK"]["DK21"] == "20/20"
              and any("differs from series-derived" in n for n in res_e["notes"]))
        # busy split and sensitivity on this series set: DK disagreements are busy
        sp = res_e["disagreements_at_900s_by_busy"]
        dk_dis = 20 - int(res_e["E1_primary_DK21_vs_DK"]["DK"].split("/")[0])
        check("disagreements split by busy per arm", sp["DK"]["disagreements"] == dk_dis and sp["DK"]["busy_count"] == dk_dis
              and sp["DK21"]["disagreements"] == 0)
        sb = res_e["sensitivity_busy_disagreements"]
        check("directional busy sensitivity: DK busy disagreements flip only in least favourable",
              sb["label"] == "secondary/exploratory"
              and sb["least_favourable_to_DK21"]["DK"] == "20/20"
              and sb["most_favourable_to_DK21"]["DK"] == res_e["E1_primary_DK21_vs_DK"]["DK"]
              and sb["most_favourable_to_DK21"]["DK21"] == "20/20")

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
    check("directional: DK21 busy disagreement flips only in most favourable, not-busy stays",
          sb["most_favourable_to_DK21"]["DK21"] == "19/20" and sb["least_favourable_to_DK21"]["DK21"] == "18/20")
    v21[0]["primary_missing_reason"] = "crash_missing_sink"
    res_c = analyze(rows_b)
    check("crash-missing busy disagreement stays disagreement in most favourable",
          res_c["sensitivity_busy_disagreements"]["most_favourable_to_DK21"]["DK21"] == "18/20")
    v21[0].pop("busy_at_fixed_time")
    v21[0].pop("primary_missing_reason", None)
    res_u = analyze(rows_b)
    check("DK21 disagreement with unknown busy flag listed and treated like busy (flips in most favourable)",
          res_u["disagreements_at_900s_by_busy"]["DK21"]["busy_unknown"] == [v21[0]["trial_id"]]
          and res_u["sensitivity_busy_disagreements"]["most_favourable_to_DK21"]["DK21"] == "19/20"
          and res_u["sensitivity_busy_disagreements"]["least_favourable_to_DK21"]["DK21"] == "18/20")

    # ops2 17f1066 example: DK21 12/15 vs DK 6/15, all disagreements busy
    def arm_rows(arm, agree, n=15, busy=True):
        return [{"trial_id": f"x_{arm}_{i}", "mode": arm, "trial": i, PRIMARY_FIELD: i < agree,
                 "busy_at_fixed_time": busy} for i in range(n)]
    rows_o = arm_rows("DK21", 12) + arm_rows("DK", 6) + arm_rows("GD", 15)
    res_o = analyze(rows_o, allow_incomplete=True)
    so = res_o["sensitivity_busy_disagreements"]
    check("ops2 example primary 12/15 vs 6/15 p=0.0604",
          res_o["E1_primary_DK21_vs_DK"]["DK21"] == "12/15" and res_o["E1_primary_DK21_vs_DK"]["DK"] == "6/15"
          and abs(res_o["E1_primary_DK21_vs_DK"]["fisher_two_sided_p"] - 0.0604) < 5e-5)
    check("ops2 example most favourable 15/15 vs 6/15 p=0.0007",
          so["most_favourable_to_DK21"]["DK21"] == "15/15" and so["most_favourable_to_DK21"]["DK"] == "6/15"
          and abs(so["most_favourable_to_DK21"]["fisher_two_sided_p"] - 0.0007) < 5e-5
          and so["most_favourable_to_DK21"]["improvement_at_alpha"] is True)
    check("ops2 example least favourable 12/15 vs 15/15",
          so["least_favourable_to_DK21"]["DK21"] == "12/15" and so["least_favourable_to_DK21"]["DK"] == "15/15"
          and so["least_favourable_to_DK21"]["improvement_at_alpha"] is False)
    check("ops2 example: conclusion differs across primary and bounds is reported",
          so["conclusion_differs_across_primary_and_bounds"] is True and so["label"] == "secondary/exploratory")
    rows_ou = arm_rows("DK21", 12, busy=None) + arm_rows("DK", 6) + arm_rows("GD", 15)
    sou = analyze(rows_ou, allow_incomplete=True)["sensitivity_busy_disagreements"]
    check("unknown busy flags handled like busy: most favourable 15/15 vs 6/15",
          sou["most_favourable_to_DK21"]["DK21"] == "15/15" and sou["most_favourable_to_DK21"]["DK"] == "6/15")

    # busy flag from vp_quiet_nodes with failed CPU reads (null entries)
    check("busy: a known non-quiet node makes busy true even if another read failed", busy_from_quiet([False, None, True]) is True)
    check("busy: all known quiet is not busy", busy_from_quiet([True, True, True]) is False)
    check("busy: failed CPU read and no known busy node is unknown", busy_from_quiet([True, None, True]) is None)
    check("busy: missing list is unknown", busy_from_quiet(None) is None)
    sq = series(agree_from=100_000)
    for x in sq:
        x["vp_quiet_nodes"] = [True, None, True]
    check("series-derived busy unknown when a CPU read failed", derive_from_series(sq)["busy_at_fixed_time"] is None)

    # CLI: --series-dir required except in self-test mode
    import subprocess
    import tempfile as _tf
    me = str(Path(__file__).resolve())
    with _tf.TemporaryDirectory() as td2:
        jl = Path(td2) / "rows.jsonl"
        jl.write_text("\n".join(json.dumps(r) for r in rows_o), encoding="utf-8")
        r1 = subprocess.run([sys.executable, me, str(jl)], capture_output=True, text=True)
        check("CLI without --series-dir exits with error", r1.returncode == 2 and "--series-dir" in (r1.stderr + r1.stdout))
        sd = Path(td2) / "series"
        for r in rows_o:
            (sd / r["trial_id"]).mkdir(parents=True)
            (sd / r["trial_id"] / "settle_series.json").write_text(
                json.dumps(series(agree_from=100_000) if r[PRIMARY_FIELD] else series()), encoding="utf-8")
        r2 = subprocess.run([sys.executable, me, str(jl), "--series-dir", str(sd), "--allow-incomplete"], capture_output=True, text=True)
        check("CLI with --series-dir analyzes", r2.returncode == 0 and json.loads(r2.stdout)["E1_primary_DK21_vs_DK"]["DK21"] == "12/15")
    r3 = subprocess.run([sys.executable, me, "--self-test"], capture_output=True, text=True) if not _IN_SELFTEST_CLI else None
    if r3 is not None:
        check("--self-test runs without --series-dir", r3.returncode == 0 and "SELFTEST OK" in r3.stdout)
    print("SELFTEST", "OK" if ok else "FAILED")
    return 0 if ok else 1


_IN_SELFTEST_CLI = False


def main(argv):
    global _IN_SELFTEST_CLI
    if "--selftest" in argv or "--self-test" in argv:
        _IN_SELFTEST_CLI = True
        return selftest()
    args = [a for a in argv if not a.startswith("--")]
    if not args:
        print(__doc__)
        return 2
    series_dir = None
    if "--series-dir" in argv and argv.index("--series-dir") + 1 < len(argv):
        series_dir = argv[argv.index("--series-dir") + 1]
        args = [a for a in args if a != series_dir]
    if not series_dir:
        print("error: --series-dir DIR is required for the final analysis (only --selftest runs without it)", file=sys.stderr)
        return 2
    rows = load_rows(args[0])
    res = analyze(rows, series_dir, "--allow-incomplete" in argv, "--expect-schedule" in argv)
    print(json.dumps(res, indent=2))
    return 0 if res["status"] == "analyzed" else 3


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
