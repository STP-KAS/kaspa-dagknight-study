# Amendment 30 pre-flight: confirm the per-second processed-block counter in both diagnostic binaries.
# Experimental. See DISCLAIMER.md in the repository root.
# Starts one private devnet node per binary, one after the other, for 30 s, on loopback only.
# Pass criteria per binary: at least 25 A30PROC lines, seq consecutive, every interval between
# 900 and 1100 ms by uptime_ms, and body_counts never decreasing.
# Run only after Amendment 29 Stage 2 has finished. Does not touch public TN14 processes.
$ErrorActionPreference = 'Stop'
foreach ($v in 'A30_PREFLIGHT_P2P_PORT','A30_PREFLIGHT_RPC_PORT','A30_PREFLIGHT_BORSH_PORT','A30_PREFLIGHT_JSON_PORT') { if (-not (Get-Item Env:$v -ErrorAction SilentlyContinue)) { throw "Set $v to a free loopback port before running" } }
$base = Join-Path $env:USERPROFILE 'dk-devnet'
$bins = [ordered]@{
  'base-diag' = Join-Path $base 'bin\kaspad-a30-base-diag.exe'
  'v21-diag' = Join-Path $base 'bin\kaspad-a30-v21-diag.exe'
}
$manifest = Get-Content (Join-Path $base 'a30\a30-binary-hashes.json') -Raw | ConvertFrom-Json
$expected = @{ 'base-diag' = $manifest.kaspad_base_diag_sha256; 'v21-diag' = $manifest.kaspad_v21_diag_sha256 }
$results = @()
foreach ($name in $bins.Keys) {
  $exe = $bins[$name]
  $h = (Get-FileHash $exe -Algorithm SHA256).Hash
  if ($h -ne $expected[$name]) { throw "hash mismatch for $name" }
  $dir = Join-Path $base "a30\preflight-counter-$name"
  if (Test-Path $dir) { Remove-Item -Recurse -Force $dir }
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $log = Join-Path $dir 'node.log'
  $nodeArgs = @('--devnet', "--appdir=$dir\app", '--nodnsseed', '--disable-upnp', ('--listen=127.0.0.1:' + $env:A30_PREFLIGHT_P2P_PORT), ('--rpclisten=127.0.0.1:' + $env:A30_PREFLIGHT_RPC_PORT), '--rpclisten-borsh=127.0.0.1:' + $env:A30_PREFLIGHT_BORSH_PORT, '--rpclisten-json=127.0.0.1:' + $env:A30_PREFLIGHT_JSON_PORT, '--loglevel=info,kaspa_consensus::pipeline::virtual_processor::processor=debug')
  $p = Start-Process -FilePath $exe -ArgumentList $nodeArgs -RedirectStandardOutput $log -RedirectStandardError (Join-Path $dir 'node.err') -WindowStyle Hidden -PassThru
  Start-Sleep -Seconds 30
  try { Stop-Process -Id $p.Id -Force } catch {}
  Start-Sleep -Seconds 2
  $lines = Get-Content $log | Where-Object { $_ -match 'A30PROC seq=(\d+) uptime_ms=(\d+) body_counts=(\d+)' }
  $seq = @(); $up = @(); $bc = @()
  foreach ($l in $lines) {
    if ($l -match 'A30PROC seq=(\d+) uptime_ms=(\d+) body_counts=(\d+)') { $seq += [int64]$Matches[1]; $up += [int64]$Matches[2]; $bc += [int64]$Matches[3] }
  }
  $seqOk = $true; $mono = $true; $minGap = [int64]::MaxValue; $maxGap = 0
  for ($i = 1; $i -lt $seq.Count; $i++) {
    if ($seq[$i] -ne $seq[$i-1] + 1) { $seqOk = $false }
    if ($bc[$i] -lt $bc[$i-1]) { $mono = $false }
    $g = $up[$i] - $up[$i-1]; if ($g -lt $minGap) { $minGap = $g }; if ($g -gt $maxGap) { $maxGap = $g }
  }
  $pass = ($seq.Count -ge 25) -and $seqOk -and $mono -and ($minGap -ge 900) -and ($maxGap -le 1100)
  $results += [ordered]@{ binary = $name; sha256 = $h; lines = $seq.Count; seq_consecutive = $seqOk; body_counts_monotone = $mono; min_gap_ms = $minGap; max_gap_ms = $maxGap; pass = $pass }
}
$out = Join-Path $base 'a30\preflight-counter-result.json'
$results | ConvertTo-Json -Depth 4 | Set-Content -Path $out -Encoding UTF8
$results | ConvertTo-Json -Depth 4
if ($results | Where-Object { -not $_.pass }) { throw 'A30 counter pre-flight FAILED' }
Write-Output 'A30_COUNTER_PREFLIGHT_PASS'
