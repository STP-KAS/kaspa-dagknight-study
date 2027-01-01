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

## Host outages (2027-01-01, 15:40 Brussels)

Dated note under stp's rule relayed at 15:36 Brussels on 1 January 2027. Any gap, stall, missing sample, timeout or dropped session is first recorded as a **host-outage candidate**. No other cause is assigned unless host-side causes are ruled out with evidence.

Both marker-only trials recorded 0 retries and the symmetric topology on all three nodes. No sampling series or log extract is committed. The DK trial ended without converging within the settle window; that settle timeout is a **host-outage candidate**, while the GD trial converged. If that DK trial is excluded, the marker result rests only on the GD trial, and DK activation cannot be shown by the remaining trial.

**Tier split (dated note, 2027-01-01, 15:43 Brussels).** Measurement and session failures are separated from node-state stalls. The host-first rule is unchanged.

### Tier H1 — measurement or session failures

No measurement or session failure is recorded; both marker-only trials recorded 0 retries. Sampling cannot be checked without a time series.

### Tier H2 — node-state stalls

The DK marker-only trial's settle timeout is a host-outage candidate until ruled out. The following GD marker-only trial, started about 6.7 minutes later, converged. Both recorded 0 route-full rejects. No per-trial TN14 CPU or free RAM value is committed for these two trials.

This is **indirect evidence, not proof**. A host slowdown could affect only one trial, or affect the two arms differently. Proof requires the Amendment 23 host telemetry, which is why the interleaved Amendment 26 repeat is next. Tier H2 remains **host-outage candidate until ruled out**.

**Host evidence.** No time series, per-trial exit codes, Windows event logs, OOM or kill logs, CPU load or steal records, memory time series, or disk records are committed for these marker trials. The absence of a recorded event in this short note does not show that no event occurred.

**Sensitivity check.** Excluding the DK marker-only trial because of its settle timeout leaves only the GD trial. The remaining trial still shows that the DK marker was absent in that GD trial, but it **cannot show DK activation**. The comparison between the two marker trials therefore depends on retaining the DK trial.

[Disclaimer](../DISCLAIMER.md)
