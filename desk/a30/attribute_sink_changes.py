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
  backlog window  from the start of the recorded trial, including arrivals before settle,
                  up to t_prev. Distinct relay blocks at the node form a FIFO queue. Each
                  increase of the processed-block counter removes that many of the oldest
                  queued blocks (never below zero). Only blocks still queued at t_prev form
                  the backlog. A sink change resets the window only if the queue is empty
                  at that change; otherwise the window continues.
Data quality:   actual A30PROC lines (a30proc_raw.json) are checked for gaps of more than
                  2000 ms; relay records are checked for completeness against the decoder
                  status and the recording summary. Affected events are flagged and classified
                  as ambiguous. The primary endpoint does not read this output.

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
import math
import sys
from bisect import bisect_right
from collections import deque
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


COUNTER_STALE_MS = 2000
DIRECTIONS = tuple(f"n{a}_to_n{b}" for a in (1, 2, 3) for b in (1, 2, 3) if a != b)


def _num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def _add(d, key):
    if key not in d:
        d.append(key)


class _Backlog:
    """Estimated FIFO backlog of distinct relay blocks at one node, across the whole trial."""

    def __init__(self, arrivals, counters):
        self.arrivals = arrivals
        self.counters = counters
        self.i = 0
        self.j = 0
        self.q = deque()
        self.prev = 0
        self.decreased = False

    def _arrivals_to(self, t):
        while self.i < len(self.arrivals) and self.arrivals[self.i] <= t:
            self.q.append(self.arrivals[self.i])
            self.i += 1

    def at(self, t):
        while self.j < len(self.counters) and self.counters[self.j][0] <= t:
            ct, cv = self.counters[self.j]
            self.j += 1
            self._arrivals_to(ct)
            dc = cv - self.prev
            if dc < 0:
                self.decreased = True
            for _ in range(max(0, min(dc, len(self.q)))):
                self.q.popleft()
            self.prev = cv
        self._arrivals_to(t)
        return self.q


def _counter_gaps(lines, start, end):
    """Gaps longer than 2000 ms between actual counter lines, including the gap to end."""
    times = [x["t_ms"] for x in lines]
    i = bisect_right(times, start) - 1
    gaps = []
    if i >= 0:
        last = times[i]
        j = i + 1
    else:
        last = start
        j = 0
    first_missing = i < 0
    while j < len(times) and times[j] <= end:
        t = times[j]
        if t - last > COUNTER_STALE_MS:
            gaps.append({"from_ms": last, "to_ms": t, "duration_ms": t - last,
                         "kind": "missing_initial_counter" if first_missing and j == 0 and i < 0 else "between_counter_lines"})
        last = t
        j += 1
    if end - last > COUNTER_STALE_MS:
        gaps.append({"from_ms": last, "to_ms": end, "duration_ms": end - last, "kind": "no_counter_until_end"})
    return gaps


def _event_counter_quality(lines, t_prev, t_cur):
    if lines is None:
        return {"status": "unknown", "flags": ["counter_freshness_unknown"]}
    times = [x["t_ms"] for x in lines]
    i0 = bisect_right(times, t_prev) - 1
    i1 = bisect_right(times, t_cur) - 1
    flags = []
    age0 = None if i0 < 0 else t_prev - times[i0]
    age1 = None if i1 < 0 else t_cur - times[i1]
    if i0 < 0:
        flags.append("counter_stale_or_missing")
        max_gap = None
    else:
        pts = times[i0:i1 + 1] + [t_cur]
        max_gap = max(b - a for a, b in zip(pts, pts[1:]))
        if max_gap > COUNTER_STALE_MS:
            flags.append("counter_stale")
    # Include a counter line within the grace period only if the delta can use it.
    ig = bisect_right(times, t_cur + COUNTER_GRACE_MS) - 1
    end_i = max(i1, ig)
    lo = max(i0, 0)
    for j in range(lo + 1, end_i + 1):
        a, b = lines[j - 1], lines[j]
        if a.get("seq") is not None and b.get("seq") is not None and b["seq"] != a["seq"] + 1:
            _add(flags, "counter_sequence_gap")
        if b["body_counts"] < a["body_counts"]:
            _add(flags, "counter_decreased")
        # A grace-period line with a long preceding gap also leaves the delta uncertain.
        if j > i1 and b["t_ms"] - a["t_ms"] > COUNTER_STALE_MS:
            _add(flags, "counter_stale")
    return {"status": "stale_or_inconsistent" if flags else "fresh",
            "age_at_prev_ms": age0, "age_at_current_ms": age1,
            "max_gap_ms": max_gap, "flags": flags}


def _relay_quality(relay, decoder, summary, loader_issues):
    """Return per-node incomplete-relay flags, informational notes and per-direction counts."""
    glob = list(loader_issues or [])
    per = {f"n{k}": [] for k in (1, 2, 3)}
    notes = {f"n{k}": [] for k in (1, 2, 3)}
    directions = {}
    records = relay if isinstance(relay, list) else []
    if relay is None:
        _add(glob, "relay_file_missing_or_unreadable")
    elif not relay:
        _add(glob, "relay_file_empty")
    for r in records:
        if not isinstance(r, dict) or r.get("receiver") not in per:
            _add(glob, "relay_record_invalid")
            continue
        n = r["receiver"]
        if not _num(r.get("arrival_t_ms_from_settle_start")):
            _add(per[n], "relay_record_invalid")
        if "dir" in r and (r.get("dir") not in DIRECTIONS or not r["dir"].endswith("_to_" + n)):
            _add(per[n], "relay_record_invalid")
    if summary is None:
        _add(glob, "relay_summary_missing_or_unreadable")
    else:
        if summary.get("missing"):
            _add(glob, "relay_summary_reports_missing_files")
        if "proxy_block_records" not in summary or summary.get("proxy_block_records") != len(records):
            _add(glob, "relay_summary_count_mismatch")
        if summary.get("malformed_proxy_block_lines", 0):
            _add(glob, "relay_malformed_lines")
        if summary.get("malformed_proxy_chunk_lines", 0):
            _add(glob, "relay_chunk_malformed_lines")
    if decoder is None:
        _add(glob, "relay_decoder_status_missing_or_unreadable")
    elif not decoder:
        _add(glob, "relay_decoder_status_empty")
    if decoder is not None and summary is not None and isinstance(summary.get("decode_status"), dict):
        if summary["decode_status"] != decoder:
            _add(glob, "relay_decoder_status_mismatch")
    if decoder is not None:
        for direction in DIRECTIONS:
            n = direction.split("_to_")[1]
            recorded = sum(1 for r in records if isinstance(r, dict) and r.get("dir") == direction)
            st = decoder.get(direction)
            if not isinstance(st, dict) or any(not _num(st.get(f)) for f in ("connections", "block_messages", "errors", "undecoded_connections")):
                _add(per[n], "relay_decoder_direction_missing_or_invalid")
                continue
            pending = st.get("pending_delivery_blocks")
            directions[direction] = {"decoded": st["block_messages"], "recorded": recorded,
                                     "difference": st["block_messages"] - recorded,
                                     "pending_delivery_blocks": pending if _num(pending) else None}
            if st["errors"] > 0:
                _add(per[n], "relay_decoder_errors")
            if st["undecoded_connections"] > 0:
                _add(per[n], "relay_undecoded_connections")
            if st["connections"] <= 0:
                _add(per[n], "relay_decoder_no_connections")
            diff = st["block_messages"] - recorded
            if diff < 0:
                _add(per[n], "relay_decoder_count_mismatch")
            elif _num(pending):
                if diff != pending:
                    _add(per[n], "relay_decoder_count_mismatch")
                elif diff > 0:
                    _add(notes[n], "decoded_blocks_pending_in_delay_queue_at_end")
            elif diff > 0:
                # Older proxy versions did not record how many decoded blocks were never forwarded.
                _add(notes[n], "decoded_blocks_exceed_delivered_records_unexplained")
    return {"per_node": {n: list(dict.fromkeys(glob + per[n])) for n in per},
            "notes": notes, "directions": directions}
def attribute(settle_series, proc_series, relay_blocks, node_events, diagnostics=None):
    """Return per-node sink-change events with classes and evidence.

    diagnostics, supplied by attribute_trial_dir, contains actual counter lines per node
    (settle-relative time) and relay completeness results.
    """
    s = sorted((x for x in settle_series if x.get("end") is not True), key=lambda x: x["t_ms"])
    proc = sorted(proc_series, key=lambda x: x["t_ms"]) if proc_series else None
    events = []
    sources = {}
    for k in range(3):
        name = f"n{k + 1}"
        arrivals = None
        distinct = None
        if relay_blocks is not None:
            valid = sorted((r for r in relay_blocks
                            if isinstance(r, dict) and r.get("receiver") == name
                            and _num(r.get("arrival_t_ms_from_settle_start"))),
                           key=lambda r: r["arrival_t_ms_from_settle_start"])
            arrivals = [r["arrival_t_ms_from_settle_start"] for r in valid]
            distinct, labels = [], set()
            for r in valid:
                lab = r.get("block_label")
                if lab is not None:
                    if lab in labels:
                        continue
                    labels.add(lab)
                distinct.append(r["arrival_t_ms_from_settle_start"])
        acc = None
        if node_events is not None:
            acc = sorted((e for e in node_events if e.get("node") == name
                          and isinstance(e.get("t_ms_from_settle_start"), (int, float))),
                         key=lambda e: e["t_ms_from_settle_start"])
        raw_lines = diagnostics["counter_lines"].get(name) if diagnostics is not None else None
        if raw_lines:
            counter_source = "a30proc_raw.json"
            counter_points = [(x["t_ms"], x["body_counts"]) for x in raw_lines]
        else:
            counter_source = "a30proc_series.json"
            counter_points = [(x["t_ms"], x["body_counts"][k]) for x in (proc or [])
                              if isinstance(x.get("body_counts"), list) and len(x["body_counts"]) == 3
                              and x["body_counts"][k] is not None]
        tracker = _Backlog(distinct, counter_points) if distinct is not None else None
        backlog_reset = None
        sources[name] = counter_source
        seen = set()
        prev_change_t = 0  # previous sink change; 0 = settle start, used for supporting events only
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
                pending = list(tracker.at(t_prev))
                backlog = len(pending)
                before = [t for t in arrivals if t <= t_cur]
                since_last = t_cur - before[-1] if before else None
            ev["relay_arrivals_in_interval"] = in_int
            ev["relay_arrivals_in_backlog_window"] = backlog
            ev["backlog_window_reset_ms"] = backlog_reset
            ev["earliest_pending_relay_arrival_ms"] = pending[0] if arrivals is not None and pending else None
            ev["pending_relay_arrivals_before_settle"] = (sum(1 for t in pending if t <= 0)
                                                          if arrivals is not None else None)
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
            if diagnostics is not None:
                cq = _event_counter_quality(raw_lines or None, t_prev, t_cur)
                if c0 is not None and c1 is not None and c1 < c0:
                    _add(cq["flags"], "counter_decreased")
                    cq["status"] = "stale_or_inconsistent"
                rf = list(diagnostics["relay"]["per_node"][name])
                ev["counter_quality"] = cq
                ev["relay_records_incomplete"] = bool(rf)
                ev["data_quality_flags"] = list(cq["flags"]) + rf
                ev["data_quality_notes"] = list(diagnostics["relay"]["notes"][name])
                ev["timing_class"] = cls
                ev["timing_ambiguous_reason"] = reason
                if delta is not None and arrivals is not None and ev["data_quality_flags"]:
                    cls = "ambiguous"
                    reason = ("counter_stale" if any(f.startswith("counter_stale") for f in cq["flags"])
                              else cq["flags"][0] if cq["flags"] else "relay_records_incomplete")
            ev["class"] = cls
            ev["ambiguous_reason"] = reason
            events.append(ev)
            seen.add(b[k])
            prev_change_t = t_cur
            if tracker is not None:
                remaining = tracker.at(t_cur)
                # Do not declare a backlog cleared from missing or stale counter evidence.
                reliable = not (ev.get("counter_quality", {}).get("flags")) and proc is not None and c0 is not None and c1 is not None
                reset = reliable and not remaining
                ev["backlog_reset_after_sink_change"] = bool(reset)
                if reset:
                    backlog_reset = t_cur
    counts = {c: sum(1 for e in events if e["class"] == c) for c in CLASSES}
    per_node = {f"n{k + 1}": {c: sum(1 for e in events if e["node"] == f"n{k + 1}" and e["class"] == c) for c in CLASSES}
                for k in range(3)}
    quality = None
    if diagnostics is not None:
        quality = {"counter_stale_after_ms": COUNTER_STALE_MS, "backlog_counter_source": sources,
                   "per_node": {}, "relay_directions": diagnostics["relay"]["directions"],
                   "flagged_events": sum(1 for e in events if e["data_quality_flags"]),
                   "counts_from_recorded_timing": {c: sum(1 for e in events if e["timing_class"] == c) for c in CLASSES}}
        for k in range(3):
            name = f"n{k + 1}"
            lines = diagnostics["counter_lines"].get(name)
            gaps = _counter_gaps(lines, 0, s[-1]["t_ms"]) if lines and s else None
            seq_gaps = 0
            decreases = 0
            if lines:
                for a, b in zip(lines, lines[1:]):
                    if a.get("seq") is not None and b.get("seq") is not None and b["seq"] != a["seq"] + 1:
                        seq_gaps += 1
                    if b["body_counts"] < a["body_counts"]:
                        decreases += 1
            rf = diagnostics["relay"]["per_node"][name]
            quality["per_node"][name] = {
                "counter_freshness_known": bool(lines),
                "counter_stale_in_settle": bool(gaps) if gaps is not None else None,
                "counter_gaps_in_settle": gaps,
                "counter_sequence_gaps": seq_gaps if lines else None,
                "counter_decreases": decreases if lines else None,
                "relay_records_incomplete": bool(rf),
                "relay_flags": rf,
                "relay_notes": diagnostics["relay"]["notes"][name],
            }
    return {"label": "secondary/exploratory", "period": "settle", "data_quality": quality,
            "windows": {"interval": "(t_prev, t_cur]", "counter_grace_ms": COUNTER_GRACE_MS,
                        "backlog_window": "unprocessed distinct relay arrivals since trial start or last reset, up to t_prev",
                        "counter_stale_after_ms": COUNTER_STALE_MS},
            "counts": counts, "per_node": per_node, "events": events}


def _load_relay(p):
    """Load relay records, retaining valid JSON objects and reporting malformed lines."""
    p = Path(p)
    issues = []
    out = []
    try:
        text = p.read_text(encoding="utf-8")
    except (OSError, UnicodeError):
        return None, issues
    for line in text.splitlines():
        if not line.strip():
            continue
        try:
            r = json.loads(line)
        except ValueError:
            _add(issues, "relay_malformed_lines")
            continue
        if not isinstance(r, dict):
            _add(issues, "relay_record_invalid")
            continue
        out.append(r)
    return out, issues


def _settle_wall(d, relay, events):
    totals = _load_json(d / "proxy_settle_totals.json")
    if isinstance(totals, dict) and isinstance(totals.get("settle_start"), dict):
        w = totals["settle_start"].get("wall_ms")
        if _num(w):
            return w
    offsets = set()
    for records, wall, rel in ((relay, "proxy_fwd_wall_ms", "arrival_t_ms_from_settle_start"),
                               (events, "wall_ms", "t_ms_from_settle_start")):
        for r in records or []:
            if isinstance(r, dict) and _num(r.get(wall)) and _num(r.get(rel)):
                offsets.add(r[wall] - r[rel])
    return next(iter(offsets)) if len(offsets) == 1 else None


def attribute_trial_dir(d):
    d = Path(d)
    settle = _load_json(d / "settle_series.json")
    if not isinstance(settle, list):
        return {"trial_dir": d.name, "error": "settle_series.json missing or unreadable"}
    proc = _load_json(d / "a30proc_series.json")
    relay, loader_issues = _load_relay(d / "relay_blocks.jsonl")
    events = _load_jsonl(d / "node_block_events.jsonl")
    raw = _load_json(d / "a30proc_raw.json")
    decoder = _load_json(d / "relay_proxy_decode_status.json")
    summary = _load_json(d / "relay_records_summary.json")
    decoder = decoder if isinstance(decoder, dict) else None
    summary = summary if isinstance(summary, dict) else None
    decoder_source = "relay_proxy_decode_status.json" if decoder is not None else None
    if decoder is None and summary is not None and isinstance(summary.get("decode_status"), dict):
        decoder = summary["decode_status"]
        decoder_source = "relay_records_summary.json"
    wall0 = _settle_wall(d, relay, events)
    counter_lines = {}
    for k in range(3):
        name = f"n{k + 1}"
        counter_lines[name] = None
        if wall0 is None or not isinstance(raw, list) or len(raw) != 3 or not isinstance(raw[k], list):
            continue
        lines = []
        valid = True
        for r in raw[k]:
            if (not isinstance(r, dict) or not _num(r.get("wall_ms")) or not _num(r.get("body_counts"))
                    or not isinstance(r.get("body_counts"), int)):
                valid = False
                break
            lines.append({"t_ms": r["wall_ms"] - wall0, "body_counts": r["body_counts"], "seq": r.get("seq")})
        if valid and lines:
            # Preserve recorded order: an out-of-order timestamp is treated as unknown freshness.
            if all(a["t_ms"] <= b["t_ms"] for a, b in zip(lines, lines[1:])):
                counter_lines[name] = lines
    diagnostics = {"counter_lines": counter_lines,
                   "relay": _relay_quality(relay, decoder, summary, loader_issues)}
    res = attribute(settle, proc if isinstance(proc, list) else None, relay, events, diagnostics=diagnostics)
    res["data_quality"]["relay_decoder_status_source"] = decoder_source
    res["trial_dir"] = d.name
    res["inputs_missing"] = [n for n, v in (("a30proc_series.json", proc), ("relay_blocks.jsonl", relay),
                                            ("node_block_events.jsonl", events), ("a30proc_raw.json", raw),
                                            ("relay_proxy_decode_status.json", _load_json(d / "relay_proxy_decode_status.json")),
                                            ("relay_records_summary.json", summary)) if v is None]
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
    check("previous sink change recorded and unprocessed earlier arrival retained", e6["prev_sink_change_ms"] == 3000 and e6["relay_arrivals_in_backlog_window"] == 1)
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
    # Widened backlog: arrivals before settle and across sink changes.
    r = attribute(settle({2000: [1, 4, 3]}), proc({1500: [0, 1, 0], 2500: [0, 2, 0]}),
                  relay("n2", [-1500, -500]), [])
    e = r["events"][0]
    check("unprocessed pre-settle relay blocks -> backlog-processing",
          e["class"] == "backlog-processing" and e["relay_arrivals_in_backlog_window"] == 2
          and e["pending_relay_arrivals_before_settle"] == 2)

    r = attribute(settle({2000: [1, 4, 3]}), [{"t_ms": -2000, "body_counts": [0, 0, 0]}, {"t_ms": -500, "body_counts": [0, 1, 0]}, {"t_ms": 500, "body_counts": [0, 1, 0]}, {"t_ms": 1500, "body_counts": [0, 2, 0]}, {"t_ms": 2500, "body_counts": [0, 2, 0]}],
                  relay("n2", [-1500]), [])
    check("pre-settle relay block already processed is not backlog",
          r["events"][0]["ambiguous_reason"] == "processed_without_relay_arrival"
          and r["events"][0]["relay_arrivals_in_backlog_window"] == 0)

    r = attribute(settle({2000: [1, 4, 3]}), proc({1500: [0, 1, 0]}), relay("n2", [0]), [])
    check("relay arrival exactly at settle start is included", r["events"][0]["class"] == "backlog-processing")

    ps = proc({2500: [0, 1, 0], 3500: [0, 2, 0], 4500: [0, 3, 0], 6500: [0, 4, 0]})
    r = attribute(settle({3000: [1, 4, 3], 4000: [1, 5, 3], 5000: [1, 6, 3], 7000: [1, 7, 3]}),
                  ps, relay("n2", [1500, 1600, 1700]), [])
    es = r["events"]
    check("one batch persists across successive sink changes while unprocessed",
          [e["class"] for e in es[:3]] == ["backlog-processing"] * 3
          and [e["relay_arrivals_in_backlog_window"] for e in es[:3]] == [3, 2, 1]
          and not es[0]["backlog_reset_after_sink_change"] and not es[1]["backlog_reset_after_sink_change"])
    check("sink change resets backlog window once counter shows it cleared",
          es[2]["backlog_reset_after_sink_change"] and es[3]["backlog_window_reset_ms"] == 5000
          and es[3]["ambiguous_reason"] == "processed_without_relay_arrival")

    r = attribute(settle({3000: [1, 4, 3], 5000: [1, 5, 3]}),
                  proc({1500: [0, 0, 0], 2500: [0, 1, 0], 4500: [0, 2, 0]}),
                  relay("n2", [3200, 3300]), [])
    check("new arrivals after a reset form a new backlog",
          r["events"][1]["class"] == "backlog-processing"
          and r["events"][1]["earliest_pending_relay_arrival_ms"] in (3200, 3300))

    dup = relay("n2", [-1500, -1000])
    dup[1]["block_label"] = dup[0]["block_label"]
    r = attribute(settle({2000: [1, 4, 3]}), [{"t_ms": -2000, "body_counts": [0, 0, 0]}, {"t_ms": -500, "body_counts": [0, 1, 0]}, {"t_ms": 500, "body_counts": [0, 1, 0]}, {"t_ms": 1500, "body_counts": [0, 2, 0]}, {"t_ms": 2500, "body_counts": [0, 2, 0]}], dup, [])
    check("duplicate relay delivery does not leave a permanent backlog",
          r["events"][0]["relay_arrivals_in_backlog_window"] == 0)

    # Directory-level checks of actual counter lines and relay completeness.
    import copy
    import tempfile

    with tempfile.TemporaryDirectory(prefix="a30-selftest-") as tmp:
        td = Path(tmp)

        def write_case(mutate=None):
            wall = 1_000_000
            ss = settle({6000: [1, 4, 3]})
            raw = [[{"wall_ms": wall + t, "seq": j + 1, "uptime_ms": t + 2000,
                     "body_counts": 1 if (k == 1 and t >= -500) else 0, "header_counts": 0}
                    for j, t in enumerate(range(-1000, 11001, 1000))] for k in range(3)]
            rb = [{"receiver": "n2", "dir": "n1_to_n2", "arrival_t_ms_from_settle_start": -1500, "block_label": 1}]
            dec = {dr: {"connections": 1, "messages": 1, "block_messages": 1 if dr == "n1_to_n2" else 0,
                        "errors": 0, "undecoded_connections": 0} for dr in DIRECTIONS}
            case = {"settle_series.json": ss, "a30proc_raw.json": raw, "relay_blocks.jsonl": rb,
                    "node_block_events.jsonl": [], "relay_proxy_decode_status.json": dec,
                    "proxy_settle_totals.json": {"settle_start": {"wall_ms": wall}},
                    "relay_records_summary.json": {"proxy_block_records": 1, "missing": []}}
            if mutate:
                mutate(case)
            for f in td.iterdir():
                f.unlink()
            aligned = []
            for t in range(-1000, 12001, 1000):
                vals = []
                for k in range(3):
                    prior = [x["body_counts"] for x in case.get("a30proc_raw.json", [[], [], []])[k]
                             if x["wall_ms"] - wall <= t]
                    vals.append(prior[-1] if prior else None)
                aligned.append({"t_ms": t, "body_counts": vals})
            case["a30proc_series.json"] = aligned
            if "relay_records_summary.json" in case:
                case["relay_records_summary.json"]["proxy_block_records"] = sum(
                    1 for x in case.get("relay_blocks.jsonl", []) if isinstance(x, dict))
            for f, v in case.items():
                if f.endswith(".jsonl"):
                    text = "".join((x if isinstance(x, str) else json.dumps(x)) + "\n" for x in v)
                    (td / f).write_text(text, encoding="utf-8")
                else:
                    (td / f).write_text(json.dumps(v), encoding="utf-8")
            return attribute_trial_dir(td)

        r = write_case()
        e = r["events"][0]
        check("fresh unchanged counter with complete relay records has no flags",
              e["class"] == "no-new-input" and e["data_quality_flags"] == []
              and r["data_quality"]["flagged_events"] == 0)

        # Direct quality checks fix the exact boundary independently of file alignment.
        boundary = [{"t_ms": t, "body_counts": 0, "seq": j} for j, t in enumerate([3000, 5000, 7000])]
        q = _event_counter_quality(boundary, 5000, 7000)
        check("counter gap of exactly 2000 ms is not stale", q["flags"] == [])
        q = _event_counter_quality([{"t_ms": 3000, "body_counts": 0}], 5000, 5001)
        check("counter age of 2001 ms is stale", "counter_stale" in q["flags"])

        def stop_counter(c):
            c["a30proc_raw.json"][1] = c["a30proc_raw.json"][1][:2]
        r = write_case(stop_counter)
        e = r["events"][0]
        check("carried-forward stale counter is flagged instead of no-new-input",
              e["class"] == "ambiguous" and e["ambiguous_reason"] == "counter_stale"
              and e["timing_class"] == "no-new-input"
              and r["data_quality"]["per_node"]["n2"]["counter_stale_in_settle"] is True)
        check("stale counter on one node does not flag other nodes",
              r["data_quality"]["per_node"]["n1"]["counter_stale_in_settle"] is False)

        def middle_gap(c):
            arr = c["a30proc_raw.json"][1]
            c["a30proc_raw.json"][1] = [x for x in arr if not (5000 <= x["wall_ms"] - 1_000_000 <= 6000)]
            for j, x in enumerate(c["a30proc_raw.json"][1]):
                x["seq"] = j + 1
        r = write_case(middle_gap)
        check("recovered counter gap still flags the affected interval",
              "counter_stale" in r["events"][0]["data_quality_flags"])

        def seq_gap(c):
            for x in c["a30proc_raw.json"][1]:
                if x["wall_ms"] - 1_000_000 >= 6000:
                    x["seq"] += 1
        r = write_case(seq_gap)
        check("missing counter sequence number is flagged",
              "counter_sequence_gap" in r["events"][0]["data_quality_flags"])

        r = write_case(lambda c: c.pop("a30proc_raw.json"))
        check("missing raw counter lines report unknown freshness",
              "counter_freshness_unknown" in r["events"][0]["data_quality_flags"]
              and r["data_quality"]["per_node"]["n2"]["counter_stale_in_settle"] is None)

        r = write_case(lambda c: c.update({"relay_blocks.jsonl": []}))
        check("empty relay file is flagged incomplete",
              "relay_file_empty" in r["events"][0]["data_quality_flags"]
              and r["events"][0]["class"] == "ambiguous")

        r = write_case(lambda c: c.pop("relay_blocks.jsonl"))
        check("missing relay file is flagged incomplete",
              "relay_file_missing_or_unreadable" in r["events"][0]["data_quality_flags"])

        r = write_case(lambda c: c["relay_blocks.jsonl"].append('{"receiver":'))
        check("malformed relay line is flagged and valid records retained",
              "relay_malformed_lines" in r["events"][0]["data_quality_flags"]
              and r["events"][0]["relay_arrivals_to_node_up_to_prev_sample"] == 1)

        r = write_case(lambda c: c["relay_blocks.jsonl"][0].update({"arrival_t_ms_from_settle_start": None}))
        check("relay record without arrival time is flagged",
              "relay_record_invalid" in r["events"][0]["data_quality_flags"])

        r = write_case(lambda c: c["relay_proxy_decode_status.json"]["n1_to_n2"].update({"errors": 1}))
        check("decoder error flags only the receiving node",
              "relay_decoder_errors" in r["events"][0]["data_quality_flags"]
              and not r["data_quality"]["per_node"]["n1"]["relay_records_incomplete"])

        r = write_case(lambda c: c["relay_proxy_decode_status.json"]["n3_to_n2"].update({"undecoded_connections": 1}))
        check("undecoded connection flags incomplete relay records",
              "relay_undecoded_connections" in r["events"][0]["data_quality_flags"])

        r = write_case(lambda c: c.pop("relay_proxy_decode_status.json"))
        check("missing decoder status flags incomplete relay records",
              "relay_decoder_status_missing_or_unreadable" in r["events"][0]["data_quality_flags"])

        r = write_case(lambda c: c["relay_proxy_decode_status.json"].pop("n3_to_n2"))
        check("missing decoder direction flags incomplete relay records",
              "relay_decoder_direction_missing_or_invalid" in r["events"][0]["data_quality_flags"])

        r = write_case(lambda c: c["relay_proxy_decode_status.json"]["n1_to_n2"].update({"block_messages": 0}))
        check("decoder count mismatch flags incomplete relay records",
              "relay_decoder_count_mismatch" in r["events"][0]["data_quality_flags"])

        r = write_case(lambda c: c["relay_proxy_decode_status.json"]["n1_to_n2"].update(
            {"block_messages": 2, "pending_delivery_blocks": 1}))
        check("decoded blocks still in delay queue are noted, not treated as missing deliveries",
              r["events"][0]["data_quality_flags"] == []
              and "decoded_blocks_pending_in_delay_queue_at_end" in r["events"][0]["data_quality_notes"])

        r = write_case(lambda c: c["relay_proxy_decode_status.json"]["n1_to_n2"].update({"block_messages": 2}))
        check("unexplained decoder and delivery difference is reported",
              "decoded_blocks_exceed_delivered_records_unexplained" in r["events"][0]["data_quality_notes"])

        r = write_case(lambda c: c["relay_records_summary.json"].update({"decode_status": copy.deepcopy({}),
                                                                        "malformed_proxy_block_lines": 1}))
        check("harness-reported dropped relay lines and inconsistent status are flagged",
              "relay_malformed_lines" in r["events"][0]["data_quality_flags"]
              and "relay_decoder_status_mismatch" in r["events"][0]["data_quality_flags"])

        # Change a written summary after creation to simulate a truncated relay file.
        write_case()
        sm = json.loads((td / "relay_records_summary.json").read_text())
        sm["proxy_block_records"] = 2
        (td / "relay_records_summary.json").write_text(json.dumps(sm))
        r = attribute_trial_dir(td)
        check("relay record count differing from summary is flagged",
              "relay_summary_count_mismatch" in r["events"][0]["data_quality_flags"])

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
