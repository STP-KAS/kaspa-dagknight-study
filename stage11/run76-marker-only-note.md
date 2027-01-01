# Run 76 marker-only trials (2027-01-01, 11:55 Brussels)

> Experimental. [Disclaimer](../DISCLAIMER.md). Sanitized per Standing Rule 15. These trials are not part of the Run 76 primary set and are not pooled into it.

After the Run 76 primary batch, two marker-only trials ran on the same symmetric harness, one DK and one GD, at 667 ms per link, 300 s active window and 90 s settle. Log filter: `--loglevel=info,kaspa_consensus::pipeline::virtual_processor::processor=debug`, the targeted filter from the [marker pilot note](marker-pilot-note.md). The marker is the `Dagknight selected candidate` debug line.

| Engine | Trial | Started (UTC) | Marker lines n1/n2/n3 | Topology | Retries | CPU ms/block | Route-full | Avg tips | Max tips | Onset | Realized BPS | Converged |
|---|---:|---|---|---|---:|---:|---:|---:|---:|---|---:|---|
| DK | 6 | 10:37:51 | 2402 / 2295 / 2250 | 2/1/1 on all three | 0 | 19.75 | 0 | 2.06 | 12 | none | 8.38 | no |
| GD | 6 | 10:44:33 | 0 / 0 / 0 | 2/1/1 on all three | 0 | 5.06 | 0 | 1.88 | 4 | none | 7.68 | yes |

The DK marker-only trial logged the Dagknight candidate line on every node. The GD marker-only trial logged it on no node, while the same module still wrote other debug lines (for example virtual-processor split-point lines). So the marker separates the engines at runtime: DK was active in the DK trial and not in the GD trial.

Limits:

- This is one marker trial per engine, run after the primary batch, not a per-trial check inside the primary trials. The primary trials stayed at info level, per the marker pilot note.
- The DK marker-only trial had 0 route-full rejects, unlike all 5 primary DK trials at 667 ms (31 to 1153). Its CPU ms/block, 19.75, is close to the lowest primary DK trial (20.63). One trial does not change the primary result, but it shows that a symmetric DK trial at 667 ms can finish without route-full rejects. It is recorded here and not pooled.

## Follow-up (2027-01-01, 12:07 Brussels)

The DK marker-only trial proves that DK was on in that one trial only. It does not prove DK activation in the five primary DK trials. The GD marker-only trial shows that the marker was absent in that one GD trial.
