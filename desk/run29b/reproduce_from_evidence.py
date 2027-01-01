#!/usr/bin/env python3
"""Reproduce the pre-specified Run 29b analysis from the committed evidence.

Rebuilds the input layout expected by analyze_run29b.py in a temporary directory.
Synthetic miner lines contain only times reconstructed from found_offsets.json.
Usage: python3 desk/run29b/reproduce_from_evidence.py [--out result.json]
"""
import argparse, json, shutil, subprocess, sys, tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
ev = here / "evidence"
ap = argparse.ArgumentParser()
ap.add_argument("--out")
args = ap.parse_args()
rows = [json.loads(l) for l in (ev / "run29b_a28.jsonl").read_text().splitlines() if l.strip()]
found = {(x["engine"], x["trial"]): x["offsets"] for x in json.loads((ev / "found_offsets.json").read_text())}
from datetime import datetime, timedelta
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    for r in rows:
        e, n = r["mode"], int(r["trial"])
        d = root / "logs" / f"desk4_{e.lower()}_1000ms_t{n}"
        d.mkdir(parents=True)
        for kind in ("series", "settle_series"):
            shutil.copyfile(ev / "trials" / f"{e.lower()}_t{n}_{kind}.json", d / f"{kind}.json")
        t0 = datetime.fromisoformat(r["started"].replace("Z", "+00:00"))
        (d / "miner1.log").write_text("".join(
            f"[{(t0 + timedelta(seconds=o)).isoformat()} INFO] Found a block\n" for o in found[(e, n)]))
    out = root / "result.json"
    subprocess.run([sys.executable, "-B", str(here / "analyze_run29b.py"), "--rows", str(ev / "run29b_a28.jsonl"),
                    "--logs", str(root / "logs"), "--host", str(ev / "host-capture"), "--out", str(out)],
                   check=True, stdout=subprocess.DEVNULL)
    result = json.loads(out.read_text())
    expected = json.loads((ev / "analysis.json").read_text())
    if args.out:
        Path(args.out).write_text(json.dumps(result, indent=2))
    print("identical to committed analysis" if result == expected else "differs from committed analysis")
    sys.exit(0 if result == expected else 1)
