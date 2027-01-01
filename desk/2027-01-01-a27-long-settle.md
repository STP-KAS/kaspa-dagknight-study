# Amendment 27 long-settle check, desk

Experimental. [Disclaimer](../DISCLAIMER.md). Closed private devnet on desk only. Not mainnet and not public TN14. Sanitized per Standing Rule 15.

Pre-registered in [Amendment 27](../docs/amendments/amendment-27.md) at `3629b8f`. Harness SHA-256 `DD4ACA872FB2F31023360C2B5C2BFEA88CB229F7AA4B29C88A3B3710CAF4A0D9`. Symmetric 1000 ms, desk4, 300 s active, 600 s settle, 5 s hold, miners stopped before settle. Seed `2027010127`. Order: GD t1, DK t1, DK t2, GD t2, GD t3, DK t3. Three trials per engine. This check is descriptive. It does not change the Amendment 26 mixed reading.

Run on desk by TN10 ops. Started 19:26:36 Brussels. Finished by 20:40 Brussels. Launcher exited. No private kaspad or miner remained. Public TN14 processes and the disk guard were left untouched. C: ended at 41.77 GiB free. The stop file was absent.

## Time-to-agreement

| Order | Engine | Trial | Time-to-agreement | Censored at 600 s | End block counts | Sinks equal | Counts equal | DK marker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | GD | 1 | 294.999 s | no | 1880, 1880, 1880 | yes | yes | 0 |
| 2 | DK | 1 | 128.765 s | no | 1551, 1551, 1551 | yes | yes | 3362 |
| 3 | DK | 2 | censored | yes | 1456, 1455, 1456 | yes | no | 2690 |
| 4 | GD | 2 | 254.707 s | no | 1923, 1923, 1923 | yes | yes | 0 |
| 5 | GD | 3 | 281.276 s | no | 1917, 1917, 1917 | yes | yes | 0 |
| 6 | DK | 3 | censored | yes | 1211, 1219, 1215 | yes | no | 2191 |

GD agreed in all 3 trials, between 255 s and 295 s. DK agreed in 1 of 3, at 129 s. DK t2 and DK t3 were still censored at 600 s. In both censored trials the three sinks were equal at the end, and the block counts were not.

Topology needed one retry before 2/1/1 on GD t1, DK t1 and DK t2. The gate then passed, and those trials counted.

## Settle trajectories

Sink labels are ordinals within a trial, not block hashes. Block counts can fall during settle.

GD t1 started settle at block counts 1726, 1630, 1730 with three different sinks. At about 90 s the counts were 1968, 1824, 1876, still split. Agreement with the 5 s hold began at 295.0 s, counts 1880, 1880, 1880.

GD t2 started at 1701, 1654, 1723. At about 240 s the counts were 1898, 1783, 1901. Sinks matched at 254.6 s while counts were still 1923, 1923, 1922. Counts matched at 255.7 s.

GD t3 started at 1724, 1660, 1577. One node stayed behind: at about 267 s the counts were 1917, 1917, 1819. Agreement began at 282.0 s.

DK t1 started at 1154, 1024, 1531. Counts moved unevenly, including a drop on node 2 from 1024 to 981. Agreement began at 129.1 s, counts 1551, 1551, 1551.

DK t2 started at 1106, 847, 1287. Node 1 fell from 1106 to 989 by 25 s. From 314.2 s the sinks were equal, but the counts stayed 1456, 1455, 1456 through 600 s. No 5 s hold of both sinks and counts.

DK t3 started at 1192, 990, 780. From 72.3 s the sinks were equal, but the counts stayed 1211, 1219, 1215 through 600 s. The spread did not close.

## Implied Run 29b settle window

Keep **600 s**, with the 5 s hold, and report censoring.

The pre-registration says: if agreement is still censored at 600 s, record that, and do not extend the window after seeing the result. Two DK trials were censored at 600 s. The window is therefore not lengthened. A 90 s window, as in Amendment 26, would have missed every agreement in this check, including all three GD trials. 600 s covered all GD trials and one DK trial. The two censored DK trials had equal sinks and unequal block counts for hundreds of seconds, so a longer window is not assumed to close them.

Run 29b follows, with at least 10 trials per engine. This check does not replace that comparison, and n = 3 per engine is not a confirmatory test.

## Template latency

Measured at the JSON RPC layer, once per node about every 2 s during the active window. The miner does not log template timing.

| Engine | Trial | Median by node, ms | Max, ms |
| --- | --- | --- | --- |
| GD | 1 | 0.3, 0.3, 0.2 | 0.8 |
| GD | 2 | 0.3, 0.3, 0.2 | 0.5 |
| GD | 3 | 0.3, 0.2, 0.2 | 2.2 |
| DK | 1 | 0.4, 0.7, 0.2 | 2.1 |
| DK | 2 | 0.3, 0.4, 0.3 | 2.1 |
| DK | 3 | 0.3, 0.6, 0.4 | 3.1 |

All trials have 149 template samples. DK medians are similar to GD, with a few higher node medians under 1 ms and higher maxima. This does not show a template delay large enough, on this RPC measure, to explain the DK found-rate pattern by itself. It is not a miner-side template wait.

## Per-logical-processor CPU and starvation rule

Every active sample has 24 numeric logical-processor percentages. 149 samples per trial.

Miner logical processors 12-15, mean busy:

| Engine | Trial | Median | Max | Samples with mean above 95% |
| --- | --- | --- | --- | --- |
| GD | 1 | 81.6% | 88.8% | 0 |
| GD | 2 | 83.0% | 90.5% | 0 |
| GD | 3 | 81.8% | 90.4% | 0 |
| DK | 1 | 84.1% | 95.4% | 1 |
| DK | 2 | 88.4% | 99.2% | 27 |
| DK | 3 | 90.5% | 99.4% | 33 |

Starvation rule: miner logical processors 12-15 above 95% busy, and miner CPU down at least 20% from that trial's first 60 s, and found BPS in the stall at least 20% below the outside-stall rate.

GD had no block-count stalls. DK stalls:

- DK t1: 10 stall events, 6 merged intervals from 127.3 s to 282.4 s. Found BPS inside 7.56, outside 7.58. Miner logical-processor means in those intervals stayed at or below 94.4%. Miner CPU did not fall; it was slightly above the first-60 s level.
- DK t2: 6 stall events, 4 merged intervals. Found BPS inside 6.69, outside 7.71, about 13% lower, not 20%. Some samples had miner logical-processor mean above 95%, but not the whole interval. Miner CPU was above the first-60 s level.
- DK t3: 10 stall events, 8 merged intervals. Found BPS inside 7.16, outside 7.75, about 8% lower. Some samples exceeded 95%, not the whole interval. Miner CPU was above the first-60 s level.

No stall met the starvation rule. The DK block-count stalls stay H2 host-outage candidates.

## Clock-jump check

Flag if the absolute wall-versus-monotonic difference exceeds 0.5 s between successive samples. Recorded jumps over 500 ms: 0 in every trial. Largest absolute difference: GD 1.1 ms, DK 1.5 ms.

## Host-outage overlaps

Host capture completed in all 6 trials, 149 sampler records, 0 failed samples, max interval 2.1 s.

- Block-count stalls, recorded as H2 host-outage candidates, occurred only in DK: 10, 6 and 10 events.
- Settle timeout was recorded as H2 on DK t2 and DK t3, the two censored trials.
- Each trial also recorded an H1 OS-event note. Those OS events are informational application events, including repeated application warnings, plus one distributed-COM warning on GD t1. They are not shutdown, disk or crash events. They occur on both engines, so they do not separate the DK stalls.
- Miner exits at the start of settle were planned stops.

The stalls overlap DK active windows. They do not overlap a clock jump, and they do not meet the starvation rule. Host causes are not ruled out.

## Evidence

[desk/a27-long-settle](a27-long-settle/). Rows, active series, settle series, found-time offsets, and host-capture files. Found offsets contain times only.

## Self-audit

- The run was not relaunched after the interruption. Six rows were already in progress and completed under the original launcher.
- Smoke trials remain "smoke, not data" and are not used here.
- The settle window is not extended after seeing censoring.
- Template latency is RPC-layer, not miner-observed.
- Found-rate timestamps are one-second resolution from miner logs.
- n = 3 per engine is descriptive, as pre-registered.

## Session interruption and integrated gap detection

The detached long-settle launcher kept running across a session interruption. It was not relaunched. When the session resumed, 3 of 6 rows were already written, the launcher was still alive, and the run continued to 6 rows.

The integrated smoke check started the host-capture collector inside the harness. The collector records sampler gaps when the interval between samples exceeds its threshold (`stage11/host_capture.mjs`, gap flag `sampler_gap`). In both smoke trials the sampler summary was 30 samples, 0 failed samples, 0 gap events, max interval 2.1 s, threshold 3 s. The long-settle trials likewise recorded 0 gap events. That shows the gap detector was present and reported no gap. It does not show that a real gap would have been flagged, because no gap was injected.
