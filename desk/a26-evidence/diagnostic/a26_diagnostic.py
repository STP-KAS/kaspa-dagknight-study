#!/usr/bin/env python3
"""Reproduce the Amendment 27 draft (634d02a) diagnostic numbers from committed A26 evidence.

Inputs, relative to this script's directory or --root:
  series/*_series.json
  host-capture/*.host.jsonl
  diagnostic/found_offsets.csv
  diagnostic/settle_derived.csv
  ../2027-01-01-a26-sym-1000.csv   (optional, for trial order and public TN14 CPU)

No hashes, addresses, ports or host paths are read or written.
"""
import csv
import json
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if len(sys.argv) > 2 and sys.argv[1] == "--root":
    ROOT = Path(sys.argv[2])

ORDER = [
    (1, "GD", 1), (2, "DK", 1), (3, "GD", 2), (4, "DK", 2), (5, "DK", 3),
    (6, "GD", 3), (7, "GD", 4), (8, "DK", 4), (9, "DK", 5), (10, "GD", 5),
]


def parse(ts):
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def load_found():
    found = {}
    with (ROOT / "diagnostic" / "found_offsets.csv").open() as f:
        for row in csv.DictReader(f):
            key = (row["engine"], int(row["trial"]))
            found.setdefault(key, []).append(float(row["found_offset_s"]))
    return found


def host_file(engine, trial):
    matches = sorted((ROOT / "host-capture").glob(f"desk4_{engine}_t{trial}-*.host.jsonl"))
    if len(matches) != 1:
        raise SystemExit(f"host file for {engine} t{trial}: {matches}")
    return matches[0]


def series_file(order, engine, trial):
    return ROOT / "series" / f"{order:02d}_{engine}_t{trial}_series.json"


def main():
    found = load_found()
    print("WINDOWS")
    for order, engine, trial in ORDER:
        s = json.loads(series_file(order, engine, trial).read_text())
        ft = found[(engine, trial)]
        print(f"ORDER {order} {engine} t{trial} found {len(ft)}")
        for a in range(0, 300, 30):
            b = a + 30
            seg = [x for x in s if a < x["t_s"] <= b]
            if not seg:
                continue
            node = sum(sum(x["node_cpu_ms"]) for x in seg) / 1000 / 30
            miner = sum(sum(x["miner_cpu_ms"]) for x in seg) / 1000 / 30
            tips = sum(sum(x["tips"]) / 3 for x in seg) / len(seg)
            lag = sum(x["lag"] for x in seg) / len(seg)
            fb = sum(1 for t in ft if a < t <= b)
            print(
                "  %3d-%3d found_bps=%.2f node_cores=%.2f miner_cores=%.2f tips=%.1f lag=%.1f"
                % (a, b, fb / 30, node, miner, tips, lag)
            )

    print("HOST")
    rows = {}
    csv_path = ROOT.parent / "2027-01-01-a26-sym-1000.csv"
    if csv_path.exists():
        with csv_path.open() as f:
            for row in csv.DictReader(f):
                rows[(row["engine"], int(row["trial"]))] = row

    for order, engine, trial in ORDER:
        lines = [json.loads(x) for x in host_file(engine, trial).read_text().splitlines() if x.strip()]
        # trial start is the active phase, recorded 0.5 s after start; use row started if available
        started = None
        if (engine, trial) in rows:
            started = parse(rows[(engine, trial)]["started_utc"])
        phases = [x for x in lines if x.get("kind") == "phase"]
        if started is None:
            active = next(x for x in phases if x.get("phase") == "active")
            started = parse(active["utc"])
        print(
            "ORDER", order, engine, "t" + str(trial),
            "phases",
            [(p.get("phase"), round((parse(p["utc"]) - started).total_seconds(), 1)) for p in phases],
        )
        host = [x for x in lines if x.get("kind") == "host"]
        pubs = [x for x in host if x.get("public") and x["public"].get("miner_cumulative_cpu_s") is not None]
        if len(pubs) >= 2:
            a, b = pubs[0], pubs[-1]
            dt = (parse(b["utc"]) - parse(a["utc"])).total_seconds()
            dn = b["public"]["node_cumulative_cpu_s"] - a["public"]["node_cumulative_cpu_s"]
            dm = b["public"]["miner_cumulative_cpu_s"] - a["public"]["miner_cumulative_cpu_s"]
            print("  public_span_s", round(dt, 1), "pub_node_cores", round(dn / dt, 2), "pub_miner_cores", round(dm / dt, 2))
        for e in lines:
            if e.get("kind") != "event":
                continue
            t = (parse(e["utc"]) - started).total_seconds()
            extra = {k: e[k] for k in ("node", "since_s", "t_s", "count") if k in e}
            print("  EV", e.get("phase"), e.get("tier"), e.get("type"), "t", round(t, 1), extra)
        active = [x for x in host if x.get("phase") == "active" and x.get("cpu_pct") is not None]
        if active:
            vals = [x["cpu_pct"] for x in active]
            print(
                "  active_host", len(active),
                "cpu_mean", round(sum(vals) / len(vals), 1),
                "cpu_min", round(min(vals), 1),
                "cpu_max", round(max(vals), 1),
                "queue_max", max((x.get("processor_queue") or 0) for x in active),
            )
        bins = {}
        for x in active:
            t = (parse(x["utc"]) - started).total_seconds()
            bins.setdefault(int(t // 30) * 30, []).append(x)
        for k in sorted(bins):
            xs = bins[k]
            cpu = sum(x["cpu_pct"] for x in xs) / len(xs)
            q = max((x["processor_queue"] or 0) for x in xs)
            print("  host %3d-%3d n=%d cpu=%.1f qmax=%s" % (k, k + 30, len(xs), cpu, q))

        # stall intervals and found rate inside vs outside
        stalls = []
        for e in lines:
            if e.get("kind") == "event" and e.get("type") == "block_count_stall":
                stalls.append((float(e["since_s"]), float(e["t_s"])))
        merged = []
        for a, b in sorted(stalls):
            if merged and a <= merged[-1][1] + 2:
                merged[-1] = (merged[-1][0], max(merged[-1][1], b))
            else:
                merged.append((a, b))

        def in_stall(t):
            return any(a <= t <= b for a, b in merged)

        s = json.loads(series_file(order, engine, trial).read_text())
        ft = found[(engine, trial)]
        stall_found = stall_time = other_found = other_time = 0.0
        for prev, cur in zip(s, s[1:]):
            a, b = prev["t_s"], cur["t_s"]
            if b > 301:
                continue
            dt = b - a
            fb = sum(1 for t in ft if a < t <= b)
            mid = (a + b) / 2
            if in_stall(mid):
                stall_found += fb
                stall_time += dt
            else:
                other_found += fb
                other_time += dt
        print(
            "  stalls", len(stalls),
            "intervals", [(round(a, 1), round(b, 1)) for a, b in merged],
            "found_bps_stall", None if stall_time == 0 else round(stall_found / stall_time, 2),
            "found_bps_outside", None if other_time == 0 else round(other_found / other_time, 2),
        )
        last = s[-1]
        print("  end_active_blocks", last["blocks"], "spread", max(last["blocks"]) - min(last["blocks"]), "t", last["t_s"])

        # clock check: wall delta minus monotonic t_s delta
        diffs = []
        for a, b in zip(s, s[1:]):
            dw = (parse(b["wall"]) - parse(a["wall"])).total_seconds()
            dm = b["t_s"] - a["t_s"]
            diffs.append(dw - dm)
        print("  clock_wall_minus_mono_absmax_s", round(max(abs(x) for x in diffs), 3))

    print("SETTLE_DERIVED")
    with (ROOT / "diagnostic" / "settle_derived.csv").open() as f:
        for row in csv.DictReader(f):
            print(
                row["order"], row["engine"], "t" + row["trial"], row["node"],
                "split_after", row["split_lines_after_305s"],
                "unique", row["unique_split_points_after_305s"],
                "own_last_found", row["split_matches_own_miner_last_found"],
                "late_lines", row["late_named_hash_lines_after_310s"],
                "late_in_found", row["late_named_hashes_in_found"],
                "delay_med", row["late_found_delay_median_s"],
            )


if __name__ == "__main__":
    main()
