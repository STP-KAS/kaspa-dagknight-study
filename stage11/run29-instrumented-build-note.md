# Run 29 instrumented build note (Stage 11)

> Experimental. [Disclaimer](../DISCLAIMER.md). Private devnet only. Built on desk from rusty-kaspa@9e266408. Not run yet.

**Status:** instrumented binary built on desk at 03:13 Brussels, 1 Jan 2027. No Run 29 trial has been run.

**Build:**
- Source copy: separate folder beside the unmodified desk source, so the original tree stays at 9e266408 unchanged.
- Target dir: separate, C:\Users\Remco\dk-devnet\target-run29.
- Binary SHA-256: 9E44CEF20FB74D4157926E478246CFBB497F54AA4CFBBE7384751E19E424F564.
- Build failures before success: protoc was not on PATH (fixed with the official protoc 28.3 win64 release, downloaded to a tools folder); then libclang was not found (fixed by pointing LIBCLANG_PATH at the Visual Studio LLVM x64 folder). Neither changes the source.

**Instrumentation (log tag DKTIMING, level info):**
- resolve_virtual: wall time per call, plus a counter of resolve_virtual calls in progress.
- HeaderProcessor dagknight() call: wall time and parent count per call.
- KColouringLockKey write lock in fill_zone_data: wait time and hold time. Logged only when wait >= 1 ms or hold >= 5 ms, to limit log volume.
- build_block_template: after taking the virtual read lock, logs the template parent count, age in ms since the most recent resolve_virtual commit, whether the template parents equal the parents stored at that commit (sorted comparison), and how many resolve_virtual calls are active.

**Limits to keep in mind before running:**
- The lock log threshold hides short waits; totals of lock wait need that caveat.
- Template age uses a process-local monotonic clock. "same_as_last_commit" compares parent sets, not the time of the template request relative to an in-progress resolve.
- Instrumentation adds logging overhead; compare instrumented DK and GD on the same binary.
- Before timing trials, run a short private devnet check that instrumented and uninstrumented nodes agree on sinks for the same blocks. If they disagree, stop and report privately.
