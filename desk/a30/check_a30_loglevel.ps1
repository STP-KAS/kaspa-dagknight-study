# Amendment 30 pre-flight check: identical node log level in every arm (DRAFT).
# Experimental. See DISCLAIMER.md in the repository root.
# Reads a trial JSONL and fails (exit 1) if any row's node_loglevel differs from 'debug',
# if the arms' log levels differ from each other, if an arm is missing, or if the harness
# command-line check of the running node processes did not pass for a row.
param([string]$Jsonl = (Join-Path $env:USERPROFILE 'dk-devnet\a30\a30_preflight_debug.jsonl'))
$ErrorActionPreference = 'Stop'
$required = 'debug'
if (-not (Test-Path $Jsonl)) { Write-Output "A30_LOGLEVEL_PREFLIGHT_FAIL missing $Jsonl"; exit 1 }
$rows = @(Get-Content $Jsonl | Where-Object { $_.Trim() } | ForEach-Object { $_ | ConvertFrom-Json })
$fail = @()
foreach ($arm in 'GD','DK','DK21') { if (-not ($rows | Where-Object { $_.mode -eq $arm })) { $fail += "arm $arm missing" } }
foreach ($r in $rows) {
  if ([string]$r.node_loglevel -ne $required) { $fail += "$($r.trial_id): node_loglevel '$($r.node_loglevel)' is not '$required'" }
  if ($null -eq $r.a30_loglevel_check -or $r.a30_loglevel_check.ok -ne $true) { $fail += "$($r.trial_id): harness command-line log-level check missing or failed" }
}
$byArm = [ordered]@{}
foreach ($arm in 'GD','DK','DK21') { $byArm[$arm] = @($rows | Where-Object { $_.mode -eq $arm } | ForEach-Object { [string]$_.node_loglevel } | Sort-Object -Unique) }
$all = @($rows | ForEach-Object { [string]$_.node_loglevel } | Sort-Object -Unique)
if ($all.Count -ne 1) { $fail += "arms differ: " + (($byArm.Keys | ForEach-Object { "$_=" + ($byArm[$_] -join '|') }) -join ', ') }
$summary = [ordered]@{ jsonl = (Split-Path $Jsonl -Leaf); rows = $rows.Count; required = $required; loglevels_by_arm = $byArm; distinct_loglevels = $all; failures = $fail; pass = ($fail.Count -eq 0) }
$summary | ConvertTo-Json -Depth 5
if ($fail.Count -gt 0) { Write-Output 'A30_LOGLEVEL_PREFLIGHT_FAIL'; exit 1 }
Write-Output 'A30_LOGLEVEL_PREFLIGHT_PASS'
