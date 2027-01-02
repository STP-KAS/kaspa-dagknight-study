#!/usr/bin/env python3
"""Sink-change attribution for Amendment 30 (DRAFT). Secondary/exploratory diagnostic only.

Experimental. See DISCLAIMER.md in the repository root.

For every change of a node's sampled sink between consecutive settle samples, combine:
  1. the per-second A30PROC processed-block counter (a30proc_series.json),
  2. per-block relay arrival times at that node from the relay proxy (relay_blocks.jsonl,
     arrival = proxy forward time, arrival_t_ms_from_settle_start),
  3. the node's Accepted log events (node_block_events.jsonl), supporting evidence only:
     they are batched (up to 1 s or bps*10 events) and can lag behind processing.
Relay block labels and sink labels use separate numbering, so only timing is compared.

Fixed windows (settle time, ms since mining stopped):
  interval        (t_prev, t_cur]   previous and current settle sample of the change
  counter grace   COUNTER_GRACE_MS = 1000 ms after t_cur: the counter is read at the last
                  A30PROC sample at or before t_cur + 1000 ms, because the counter ticks about
                  once per second and may tick just after the sample.
  backlog window  (t_prev_change, t_prev]: relay arrivals to the node after its previous sink
                  change (or after settle start 0 if none) and up to the previous sample.

Classes:
  new-block-since-previous-sample  processed count increased, and a relay block arrived at the
                                   node in the interval.
  backlog-processing               processed count increased, no relay arrival in the interval,
                                   but a relay block arrived in the backlog window.
  no-new-input                     processed count did not increase, and no relay block arrived
                                   in the interval.
  ambiguous                        anything else, with a reason:
                                   counter_missing, relay_records_missing,
                                   processed_without_relay_arrival (processed increased, no relay
                                   arrival in the interval or backlog window: possible local
                                   submission or unrecorded arrival),
                                   relay_arrival_without_processing (relay arrived in the
                                   interval but the processed count did not increase).
The Accepted events never decide the class; they are reported next to it, with an
acceptance_supports flag (accepted blocks logged in the interval) that is supporting only.

Usage:
  attribute_sink_changes.py TRIAL_DIR [TRIAL_DIR ...] [--out FILE]
  attribute_sink_changes.py --series-dir DIR [--out FILE]     (every <trial_id>/ under DIR)
  attribute_sink_changes.py --selftest
"""
import json
import sys
from pathlib import Path

COUNTER_GRACE_MS = 1000
CLASSES = ("new-block-since-previous-sample", "backlog-processing", "no-new-input", "ambiguous")


def _load_json(p):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def _load_jsonl(p):
    p = Path(p)
    if not p.exists():
        return None
    out = []
    try:
        for line in p.read_text(encoding="utf-8").splitlines():
            if line.strip():
                out.append(json.loads(line))
    except (OSError, ValueError):
        return None
    return out


def _counter_at(proc, t, node):
    c = [p for p in proc if p["t_ms"] <= t and isinstance(p.get("body_counts"), list)
         and len(p["body_counts"]) == 3 and p["body_counts"][node] is not None]
    return c[-1]["body_counts"][node] if c else None


def attribute(settle_series, proc_series, relay_blocks, node_events):
    """Return per-node sink-change events with classes and evidence."""
    s = sorted((x for x in settle_series if x.get("end") is not True), key=lambda x: x["t_ms"])
    proc = sorted(proc_series, key=lambda x: x["t_ms"]) if proc_series else None
    events = []
    for k in range(3):
        name = f"n{k + 1}"
        arrivals = None
        if relay_blocks is not None:
            arrivals = sorted(r["arrival_t_ms_from_settle_start"] for r in relay_blocks
                              if r.get("receiver") == name and isinstance(r.get("arrival_t_ms_from_settle_start"), (int, float)))
        acc = None
        if node_events is not None:
            acc = sorted((e for e in node_events if e.get("node") == name
                          and isinstance(e.get("t_ms_from_settle_start"), (int, float))),
                         key=lambda e: e["t_ms_from_settle_start"])
        seen = set()
        prev_change_t = 0  # settle start
        if s and isinstance(s[0].get("sink_label"), list):
            seen.add(s[0]["sink_label"][k])
        for i in range(1, len(s)):
            a, b = s[i - 1].get("sink_label"), s[i].get("sink_label")
            if not isinstance(a, list) or not isinstance(b, list) or len(a) != 3 or len(b) != 3:
                continue
            if a[k] is None or b[k] is None or a[k] == b[k]:
                continue
            t_prev, t_cur = s[i - 1]["t_ms"], s[i]["t_ms"]
            ev = {"node": name, "t_prev_ms": t_prev, "t_ms": t_cur,
                  "prev_sink_label": a[k], "new_sink_label": b[k],
                  "new_sink_seen_before_on_node": b[k] in seen,
                  "prev_sink_change_ms": prev_change_t}
            reason = None
            # counter
            if proc is None:
                c0 = c1 = None
            else:
                c0 = _counter_at(proc, t_prev, k)
                c1 = _counter_at(proc, t_cur + COUNTER_GRACE_MS, k)
            delta = None if c0 is None or c1 is None else c1 - c0
            ev["processed_before"] = c0
            ev["processed_after"] = c1
            ev["processed_delta"] = delta
            # relay
            if arrivals is None:
                in_int = backlog = None
                since_last = None
            else:
                in_int = sum(1 for t in arrivals if t_prev < t <= t_cur)
                backlog = sum(1 for t in arrivals if prev_change_t < t <= t_prev)
                before = [t for t in arrivals if t <= t_cur]
                since_last = t_cur - before[-1] if before else None
            ev["relay_arrivals_in_interval"] = in_int
            ev["relay_arrivals_in_backlog_window"] = backlog
            ev["ms_since_last_relay_arrival"] = since_last
            ev["relay_arrivals_to_node_up_to_prev_sample"] = None if arrivals is None else sum(1 for t in arrivals if t <= t_prev)
            # accepted events, supporting only
            if acc is None:
                ev["accepted_supporting"] = "missing"
            else:
                win = [e for e in acc if t_prev < e["t_ms_from_settle_start"] <= t_cur]
                since = [e for e in acc if prev_change_t < e["t_ms_from_settle_start"] <= t_cur]
                before = [e for e in acc if e["t_ms_from_settle_start"] <= t_cur]
                n_acc = sum(e.get("blocks_in_line", 1) or 0 for e in win)
                ev["accepted_supporting"] = {
                    "note": "batched and possibly delayed; supporting evidence only",
                    "lines_in_interval": len(win),
                    "blocks_in_interval": n_acc,
                    "relay_blocks_in_interval": sum(e.get("relay_count", 0) or 0 for e in win),
                    "submit_blocks_in_interval": sum(e.get("submit_count", 0) or 0 for e in win),
                    "blocks_since_prev_sink_change": sum(e.get("blocks_in_line", 1) or 0 for e in since),
                    "ms_since_last_acceptance_line": (t_cur - before[-1]["t_ms_from_settle_start"]) if before else None,
                    "acceptance_supports_new_input": n_acc > 0,
                }
            # classification
            if delta is None:
                cls, reason = "ambiguous", "counter_missing"
            elif arrivals is None:
                cls, reason = "ambiguous", "relay_records_missing"
            elif delta > 0 and in_int > 0:
                cls = "new-block-since-previous-sample"
            elif delta > 0 and backlog > 0:
                cls = "backlog-processing"
            elif delta > 0:
                cls, reason = "ambiguous", "processed_without_relay_arrival"
            elif in_int == 0:
                cls = "no-new-input"
            else:
                cls, reason = "ambiguous", "relay_arrival_without_processing"
            ev["class"] = cls
            ev["ambiguous_reason"] = reason
            events.append(ev)
            seen.add(b[k])
            prev_change_t = t_cur
    counts = {c: sum(1 for e in events if e["class"] == c) for c in CLASSES}
    per_node = {f"n{k + 1}": {c: sum(1 for e in events if e["node"] == f"n{k + 1}" and e["class"] == c) for c in CLASSES}
                for k in range(3)}
    return {"label": "secondary/exploratory", "period": "settle",
            "windows": {"interval": "(t_prev, t_cur]", "counter_grace_ms": COUNTER_GRACE_MS,
                        "backlog_window": "(previous sink change of the node or settle start, t_prev]"},
            "counts": counts, "per_node": per_node, "events": events}


def attribute_trial_dir(d):
    d = Path(d)
    settle = _load_json(d / "settle_series.json")
    if not isinstance(settle, list):
        return {"trial_dir": d.name, "error": "settle_series.json missing or unreadable"}
    proc = _load_json(d / "a30proc_series.json")
    relay = _load_jsonl(d / "relay_blocks.jsonl")
    events = _load_jsonl(d / "node_block_events.jsonl")
    res = attribute(settle, proc if isinstance(proc, list) else None, relay, events)
    res["trial_dir"] = d.name
    res["inputs_missing"] = [n for n, v in (("a30proc_series.json", proc), ("relay_blocks.jsonl", relay),
                                            ("node_block_events.jsonl", events)) if v is None]
    return res


def selftest():
    ok = True
    n = 0

    def check(name, cond):
        nonlocal ok, n
        n += 1
        print(("PASS " if cond else "FAIL ") + name)
        ok = ok and bool(cond)

    def settle(changes):
        # changes: dict t_ms -> sink labels; samples every 1000 ms from 1000 to 10000
        out, cur = [], [1, 2, 3]
        for t in range(1000, 10001, 1000):
            if t in changes:
                cur = changes[t]
            out.append({"t_ms": t, "sink_label": list(cur)})
        out.append({"t_ms": 10050, "sink_label": [9, 9, 9], "end": True})
        return out

    def proc(counts_by_t):
        out = []
        cur = [0, 0, 0]
        for t in range(500, 11001, 1000):
            if t in counts_by_t:
                cur = counts_by_t[t]
            out.append({"t_ms": t, "body_counts": list(cur)})
        return out

    def relay(node, times):
        return [{"receiver": node, "arrival_t_ms_from_settle_start": t, "block_label": i} for i, t in enumerate(times)]

    # node 2 (index 1):
    #  t=3000 change, relay arrived at 2500 in interval, processed increased -> new-block
    #  t=6000 change, processed increased, no relay in interval, relay at 4500 after previous change -> backlog
    #  t=8000 change, processed unchanged, no relay in interval -> no-new-input
    ss = settle({3000: [1, 4, 3], 6000: [1, 5, 3], 8000: [1, 6, 3]})
    ps = proc({2500: [0, 3, 0], 5500: [0, 6, 0]})
    rb = relay("n2", [2500, 4500])
    ev = [{"node": "n2", "t_ms_from_settle_start": 2700, "blocks_in_line": 2, "relay_count": 2, "submit_count": 0}]
    r = attribute(ss, ps, rb, ev)
    cls = [(e["t_ms"], e["class"]) for e in r["events"]]
    check("new block in interval -> new-block-since-previous-sample", (3000, "new-block-since-previous-sample") in cls)
    check("processed later arrival from backlog window -> backlog-processing", (6000, "backlog-processing") in cls)
    check("no processing and no arrival -> no-new-input", (8000, "no-new-input") in cls)
    check("end:true sample ignored", all(e["new_sink_label"] != 9 for e in r["events"]))
    e6 = next(e for e in r["events"] if e["t_ms"] == 6000)
    check("backlog window starts at previous sink change", e6["prev_sink_change_ms"] == 3000 and e6["relay_arrivals_in_backlog_window"] == 1)
    e3 = next(e for e in r["events"] if e["t_ms"] == 3000)
    check("accepted events attached as supporting evidence",
          e3["accepted_supporting"]["blocks_in_interval"] == 2 and e3["accepted_supporting"]["acceptance_supports_new_input"] is True)
    check("counts sum to events", sum(r["counts"].values()) == len(r["events"]) == 3)

    # ambiguous: processed increased with no relay arrival at all
    r = attribute(settle({4000: [1, 4, 3]}), proc({3500: [0, 2, 0]}), [], [])
    check("processed without any relay arrival -> ambiguous", r["events"][0]["class"] == "ambiguous"
          and r["events"][0]["ambiguous_reason"] == "processed_without_relay_arrival")
    # ambiguous: relay arrived but counter unchanged
    r = attribute(settle({4000: [1, 4, 3]}), proc({}), relay("n2", [3500]), [])
    check("relay arrival without processing -> ambiguous", r["events"][0]["class"] == "ambiguous"
          and r["events"][0]["ambiguous_reason"] == "relay_arrival_without_processing")
    # counter missing
    r = attribute(settle({4000: [1, 4, 3]}), None, relay("n2", [3500]), [])
    check("missing counter -> ambiguous counter_missing", r["events"][0]["ambiguous_reason"] == "counter_missing")
    r = attribute(settle({4000: [1, 4, 3]}), proc({3500: [0, 2, 0]}), None, [])
    check("missing relay records -> ambiguous relay_records_missing", r["events"][0]["ambiguous_reason"] == "relay_records_missing")
    # counter grace: counter tick 600 ms after the current sample still counts
    ps = [{"t_ms": 1500, "body_counts": [0, 0, 0]}, {"t_ms": 3500, "body_counts": [0, 0, 0]},
          {"t_ms": 4600, "body_counts": [0, 4, 0]}]
    r = attribute(settle({4000: [1, 4, 3]}), ps, relay("n2", [3200]), [])
    check("counter grace of 1000 ms after current sample", r["events"][0]["class"] == "new-block-since-previous-sample")
    # relay to another node does not count
    r = attribute(settle({4000: [1, 4, 3]}), proc({3500: [0, 2, 0]}), relay("n3", [3200]), [])
    check("relay arrivals to other nodes ignored", r["events"][0]["ambiguous_reason"] == "processed_without_relay_arrival")
    # arrival exactly at t_prev belongs to the backlog window, not the interval
    r = attribute(settle({4000: [1, 4, 3]}), proc({3500: [0, 2, 0]}), relay("n2", [3000]), [])
    check("arrival at t_prev counts as backlog, window is (t_prev, t_cur]", r["events"][0]["class"] == "backlog-processing")
    # missing sink samples are skipped
    ss = settle({4000: [1, 4, 3]})
    ss[1]["sink_label"] = [1, None, 3]
    r = attribute(ss, proc({}), [], [])
    check("samples with missing sink do not create changes", all(e["prev_sink_label"] is not None for e in r["events"]))
    print(f"SELFTEST {'OK' if ok else 'FAILED'} ({n} checks)")
    return 0 if ok else 1


def main(argv):
    if "--selftest" in argv or "--self-test" in argv:
        return selftest()
    out = None
    if "--out" in argv:
        out = argv[argv.index("--out") + 1]
        argv = [a for a in argv if a != out]
    dirs = []
    if "--series-dir" in argv:
        i = argv.index("--series-dir")
        root = Path(argv[i + 1])
        dirs = sorted(p for p in root.iterdir() if p.is_dir())
        argv = [a for a in argv if a != argv[i + 1]]
    dirs += [Path(a) for a in argv if not a.startswith("--")]
    if not dirs:
        print(__doc__)
        return 2
    res = [attribute_trial_dir(d) for d in dirs]
    text = json.dumps(res, indent=1)
    if out:
        Path(out).write_text(text + "\n", encoding="utf-8")
    else:
        print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
