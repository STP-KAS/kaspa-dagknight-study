# Amendment 26 host-capture verification (2027-01-01, 17:43 Brussels)

> Experimental. [Disclaimer](../DISCLAIMER.md). Closed private devnet preparation on desk only. Sanitized per Standing Rule 15. No Amendment 26 trial is included in this note.

The desk symmetric harness was copied and instrumented with the Amendment 23 host collector. `stage11/desk-host-capture.patch` was applied in the desk harness directory. The generated copy passed a syntax check.

| File | SHA-256 |
|---|---|
| symmetric harness before host capture | `41252F065D0C42D9D34B6FEA339FF5ABEEEFC95D77F92DB5CC6AF10E4CBE7ADD` |
| generated host-capture harness, before marker and end-topology additions | `7EA8324CA0C46CB8D5678DE20A517865722EB7D019EC0A14426D901D513E26F6` |
| host collector | `0ADD77A6B19A5977B421ABB333453E63440E76444875BA1FA70705659688EB5A` |
| desk kaspad release binary | `4C34B5FC73349C0CCE377AA1CD8DA81BBCE24168739C4E49EC73F76961BCBC05` |

The generated harness was then extended, without changing the trial plan, to record post-settle peer topology, per-node `Dagknight selected candidate` counts, and absolute CPU.

## Windows sampler check

A standalone sidecar ran on desk from 17:42:48 to 17:43:07 Brussels and exited 0. The sample file had **6 lines**: 5 host samples plus a shutdown phase line. The summary reported `host_samples: 5`, `status: sidecar_stopped`, `write_errors: 0`, and disk free 40.305 GB on each sample.

Sample times (UTC): 16:42:50.686Z, 16:42:56.520Z, 16:43:01.541Z, 16:43:06.559Z, and 16:43:07.800Z after shutdown. Intervals were about 5 s.

An earlier sidecar at 17:32 Brussels wrote only 1 line because the disk guard stopped it during the 17:33 disk incident. That attempt is not the verification.

The offline self-test on Windows failed earlier: a planned stop recorded signal `SIGTERM`, while the test expected `null` on Windows. The sidecar check above is the Windows write verification.

## Deviation: 17:33 incident

Self-inflicted. Leftover recursive PowerShell scans from this work stayed running. C: dropped to 12.755 GiB and the pagefile reached about 32 GB. The scans were stopped at 17:41 Brussels, after which C: recovered above 20 GB. No Amendment 26 trial had started.
