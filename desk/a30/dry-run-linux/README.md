# Amendment 30 Linux dry run (DRAFT)

> Experimental. [Disclaimer](../../../DISCLAIMER.md). Closed private devnet, loopback only. Sanitized per Standing Rule 15.

Short dry run on the Linux box on 2027-01-02, started between 14:34 and 14:36 Brussels time (UTC+1): one trial per arm, 20 s active and 25 s settle. This is the repeat dry run reviewed in [TN10 ops2's audit](../../../audits/ops2-audit-of-a30-draft-rev3.md). All trials are marked as pre-flight checks. They check the code and are not confirmatory results. The Windows harness has not run these changes on desk.

| Path | Content |
|---|---|
| [pf_GD_t1/](pf_GD_t1/), [pf_DK_t1/](pf_DK_t1/), [pf_DK21_t1/](pf_DK21_t1/) | Per-trial series, actual counter lines, relay and acceptance records, decoder status, proxy totals and host capture. |
| [trials.jsonl](trials.jsonl) | The three harness result rows. |
| [linux-binary-hashes.json](linux-binary-hashes.json) | Linux-box binary hashes; not the desk hashes. |
| [attribution-before-repeat.json](attribution-before-repeat.json) | Attribution with the previous script (2c04fdf). |
| [attribution-after-repeat.json](attribution-after-repeat.json) | Attribution with the revised script. |
| [attribution-comparison.json](attribution-comparison.json) | Before/after comparison for this run and summary for the earlier dry run. The earlier run's input series are not included. |
| [attribution-before-earlier.json](attribution-before-earlier.json) | Previous script's attribution output for the earlier dry run. |
| [analyzer-25s.json](analyzer-25s.json) | Analyzer output on a copy of the rows with the pre-flight mark removed and the fixed time set to 25 s. |

## Results

| Arm | Before | After |
|---|---|---|
| GD | 5 new-block | 5 new-block |
| DK | 6 new-block | 6 new-block |
| DK21 | 27 new-block, 1 ambiguous | 27 new-block, 1 ambiguous |
| Total ambiguous | 1/39 | 1/39 |

No change in this dry run was flagged for a stale counter or incomplete relay records. The GD decoder counted 384 blocks and 376 delivered records were written; the 8-block difference is recorded as a note, consistent with blocks still in the delay queue at the end. This dry run predates the proxy fields that count such pending blocks and the harness counts of malformed lines; the revised reader still checks its existing records.

## Sanitization

Process identifiers were replaced, and host-capture files were renamed without process identifiers. Block and sink values are trial-local labels. Binary and script SHA-256 hashes are retained for verification. Structured measurement data are otherwise unchanged, and the attribution of the sanitized files is identical to that of the original files.

Not included: raw node, miner and console logs; binaries and node databases; and the duplicate `relay_chunks.jsonl`, whose records are contained with additional labels in `relay_chunks_labelled.jsonl`.

## Reproduce

From the repository root:

~~~sh
python3 desk/a30/attribute_sink_changes.py --series-dir desk/a30/dry-run-linux --out /tmp/a30-attribution.json
~~~
