# Amendment 30 launcher (DRAFT). Runs the committed schedule one trial at a time.
# Experimental. See DISCLAIMER.md in the repository root.
# Before every trial it checks the SHA-256 of the binary for that arm against a30-binary-hashes.json
# and stops the run on any mismatch. The harness repeats the check and also hashes the executable
# image of each running node process.
# Do not run until Amendment 30 is marked READY TO LAUNCH and Amendment 29 Stage 2 has finished.
param([switch]$Preflight)
$ErrorActionPreference = 'Stop'
$base = Join-Path $env:USERPROFILE 'dk-devnet\stage11'
$a30 = Join-Path $env:USERPROFILE 'dk-devnet\a30'
$manifestPath = Join-Path $a30 'a30-binary-hashes.json'
$env:A30_HASH_MANIFEST = $manifestPath
$env:KASPAD_EXE = Join-Path $env:USERPROFILE 'dk-devnet\bin\kaspad-a30-base-diag.exe'
$env:KASPAD_V21_EXE = Join-Path $env:USERPROFILE 'dk-devnet\bin\kaspad-a30-v21-diag.exe'
$env:ACTIVE_SEC = '300'
$env:SETTLE_MS = '900000'
$env:A30_FIXED_SETTLE_MS = '900000'
$env:SETTLE_HOLD_MS = '5000'
$env:QUIET_HOLD_MS = '15000'
$env:QUIET_FALLBACK_MS = '30000'
$env:QUIET_CPU_THRESH_MS = '50'
$env:NODE_LOGLEVEL = 'info,kaspa_consensus::pipeline::virtual_processor::processor=debug'
Remove-Item Env:V21_LOGLEVEL -ErrorAction SilentlyContinue
if ($Preflight) {
  $env:A30_PREFLIGHT = '1'
  $env:OUT_JSONL = Join-Path $a30 'a30_preflight.jsonl'
  $env:LOGROOT = Join-Path $a30 'a30-preflight-logs'
  $env:HOST_CAPTURE_DIR = Join-Path $a30 'a30-preflight-host-capture'
} else {
  Remove-Item Env:A30_PREFLIGHT -ErrorAction SilentlyContinue
  $env:OUT_JSONL = Join-Path $a30 'a30_trials.jsonl'
  $env:LOGROOT = Join-Path $a30 'a30-logs'
  $env:HOST_CAPTURE_DIR = Join-Path $a30 'a30-host-capture'
}
$stopFile = Join-Path $env:USERPROFILE 'dk-devnet-desk-stage11.stop'

# Schedule from Amendment 30 (seed 2027010230), blocks of three.
$schedule = @(
  @('DK21','DK','GD'), @('GD','DK','DK21'), @('DK21','DK','GD'), @('DK21','GD','DK'), @('GD','DK21','DK'),
  @('DK21','GD','DK'), @('GD','DK','DK21'), @('DK','DK21','GD'), @('DK','DK21','GD'), @('DK','GD','DK21'),
  @('DK','GD','DK21'), @('DK','DK21','GD'), @('GD','DK21','DK'), @('GD','DK','DK21'), @('DK21','GD','DK')
)
if ($Preflight) { $schedule = @(,@('GD','DK','DK21')) }

$done = @{}
if (Test-Path $env:OUT_JSONL) {
  foreach ($line in Get-Content $env:OUT_JSONL) {
    if ($line.Trim()) { $r = $line | ConvertFrom-Json; $done["$($r.mode):$($r.trial)"] = $true }
  }
}
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
$hashLog = Join-Path $a30 'a30-launch-hash-checks.log'

for ($b = 0; $b -lt $schedule.Count; $b++) {
  for ($p = 0; $p -lt 3; $p++) {
    $mode = $schedule[$b][$p]
    $trial = $b + 1
    if ($done["${mode}:$trial"]) { Write-Output "SKIP $mode t$trial"; continue }
    if (Test-Path $stopFile) { throw 'Disk-guard stop file present; stopping before the next trial.' }
    $free = (Get-PSDrive C).Free / 1GB
    if ($free -lt 20) { throw "C: free space below 20 GB ($free); stopping." }
    $exe = if ($mode -eq 'DK21') { $env:KASPAD_V21_EXE } else { $env:KASPAD_EXE }
    $expected = if ($mode -eq 'DK21') { $manifest.kaspad_v21_diag_sha256 } else { $manifest.kaspad_base_diag_sha256 }
    $actual = (Get-FileHash $exe -Algorithm SHA256).Hash
    $ok = ($actual -eq $expected)
    $rec = "{0} block={1} pos={2} mode={3} trial={4} expected={5} actual={6} ok={7}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz'), ($b+1), ($p+1), $mode, $trial, $expected, $actual, $ok
    Add-Content -Path $hashLog -Value $rec
    Write-Output $rec
    if (-not $ok) { throw "A30 binary hash mismatch before $mode t$trial; run stopped." }
    $env:A30_TRIAL_ID = "b$($b+1)p$($p+1)_${mode}_t$trial"
    $item = "desk4:${mode}:${trial}:1000:$($b+1):$($p+1)"
    & node (Join-Path $a30 'run_a30.mjs') $item *>> (Join-Path $a30 'a30.console.log')
    if ($LASTEXITCODE -ne 0) { throw "Harness exited with $LASTEXITCODE on $item; see console log." }
  }
}
Write-Output 'A30_LAUNCH_DONE'
