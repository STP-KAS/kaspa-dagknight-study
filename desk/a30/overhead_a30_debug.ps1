# Amendment 30 counter-overhead check at node log level debug (DRAFT).
# Experimental. See DISCLAIMER.md in the repository root.
# Paired short DK trials on the closed private devnet, alternating order ABBA:
#   pair 1: no-diag (A28 baseline binary), diag (A30 base-diag binary)
#   pair 2: diag, no-diag
# Both sides run --loglevel=debug (the harness enforces it). 60 s active, 45 s fixed settle.
# Writes only under a30\overhead-check-debug\. Stops on the disk-guard stop file or low disk.
$ErrorActionPreference = 'Stop'
$a30 = Join-Path $env:USERPROFILE 'dk-devnet\a30'
$out = Join-Path $a30 'overhead-check-debug'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$stopFile = Join-Path $env:USERPROFILE 'dk-devnet-desk-stage11.stop'
$nodiag = Join-Path $env:USERPROFILE 'dk-devnet\src\rusty-kaspa\target\release\kaspad.exe'
$diag = Join-Path $env:USERPROFILE 'dk-devnet\bin\kaspad-a30-base-diag.exe'
$env:NODE_LOGLEVEL = 'debug'
Remove-Item Env:V21_LOGLEVEL -ErrorAction SilentlyContinue
$env:A30_PREFLIGHT = '1'
$env:ACTIVE_SEC = '60'
$env:SETTLE_MS = '45000'
$env:A30_FIXED_SETTLE_MS = '45000'
$env:SETTLE_HOLD_MS = '5000'
$env:QUIET_HOLD_MS = '15000'
$env:QUIET_FALLBACK_MS = '30000'
$env:QUIET_CPU_THRESH_MS = '50'
$env:OUT_JSONL = Join-Path $out 'overhead_debug_trials.jsonl'
$env:LOGROOT = Join-Path $out 'logs'
$env:HOST_CAPTURE_DIR = Join-Path $out 'host-capture'
$plan = @(
  @{ id = 'ovd_p1_no_diag_t1'; trial = 1; side = 'no_diag' },
  @{ id = 'ovd_p1_diag_t2'; trial = 2; side = 'diag' },
  @{ id = 'ovd_p2_diag_t3'; trial = 3; side = 'diag' },
  @{ id = 'ovd_p2_no_diag_t4'; trial = 4; side = 'no_diag' }
)
$i = 0
foreach ($t in $plan) {
  $i++
  if (Test-Path $stopFile) { throw 'Disk-guard stop file present; stopping.' }
  $free = (Get-PSDrive C).Free / 1GB
  if ($free -lt 20) { throw "C: free space below 20 GB ($free); stopping." }
  if ($t.side -eq 'diag') {
    $env:KASPAD_EXE = $diag
    $env:A30_HASH_MANIFEST = Join-Path $a30 'a30-binary-hashes.json'
  } else {
    $env:KASPAD_EXE = $nodiag
    $env:A30_HASH_MANIFEST = Join-Path $out 'manifest-nodiag.json'
  }
  $env:KASPAD_V21_EXE = Join-Path $env:USERPROFILE 'dk-devnet\bin\kaspad-a30-v21-diag.exe'
  $env:A30_TRIAL_ID = $t.id
  $h = (Get-FileHash $env:KASPAD_EXE -Algorithm SHA256).Hash
  Write-Output ("{0} start {1} side={2} exe_sha256={3} free_gib={4:N2}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz'), $t.id, $t.side, $h, $free)
  & node (Join-Path $a30 'run_a30.mjs') "desk4:DK:$($t.trial):1000:1:$i" *>> (Join-Path $out 'overhead-debug.console.log')
  if ($LASTEXITCODE -ne 0) { throw "Harness exited with $LASTEXITCODE on $($t.id)" }
  Write-Output ("{0} done {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz'), $t.id)
}
Write-Output 'OVERHEAD_DEBUG_DONE'
