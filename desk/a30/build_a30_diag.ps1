# Amendment 30: build the two diagnostic release binaries on desk and record their SHA-256.
# Experimental. See DISCLAIMER.md in the repository root.
# Run only after the Amendment 29 Stage 2 run has finished; do not build while it uses desk CPU.
# Builds:
#   base-diag = rusty-kaspa 9e26640 + diag-0001-per-second-counter.patch
#   v21-diag  = rusty-kaspa 9e26640 + 0003-dk-deterministic-sink-search-v2.1.patch + diag-0001-per-second-counter.patch
# Each build uses its own target directory, and kaspa-consensus is cleaned first, so a shared
# target directory cannot reuse a stale consensus library from the other tree.
$ErrorActionPreference = 'Stop'
$base = Join-Path $env:USERPROFILE 'dk-devnet'
$src = Join-Path $base 'src\rusty-kaspa'
$patchDir = Join-Path $base 'a30'
$diag = Join-Path $patchDir 'diag-0001-per-second-counter.patch'
$v21 = Join-Path $base '0003-dk-deterministic-sink-search-v2.1.patch'
$outDir = Join-Path $base 'bin'
New-Item -ItemType Directory -Force -Path $outDir, $patchDir | Out-Null

$stopFile = Join-Path $env:USERPROFILE 'dk-devnet-desk-stage11.stop'
if (Test-Path $stopFile) { throw 'Disk-guard stop file present; not building.' }

function Build-One($name, $applyV21) {
  $wt = Join-Path $base "src\rusty-kaspa-a30-$name"
  if (Test-Path $wt) { git -C $src worktree remove --force $wt 2>$null; if (Test-Path $wt) { Remove-Item -Recurse -Force $wt } }
  git -C $src worktree add --detach $wt 9e26640 | Out-Null
  if ($applyV21) { git -C $wt apply $v21; if ($LASTEXITCODE -ne 0) { throw "v2.1 patch failed on $name" } }
  git -C $wt apply $diag; if ($LASTEXITCODE -ne 0) { throw "diag patch failed on $name" }
  $target = Join-Path $base "target-a30-$name"
  $log = Join-Path $patchDir "build-a30-$name.log"
  $build = @"
`$me = Get-Process -Id `$PID
`$me.ProcessorAffinity = [IntPtr]0xFF0000
`$me.PriorityClass = 'BelowNormal'
`$env:LIBCLANG_PATH = 'C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Tools\Llvm\x64\bin'
`$env:PROTOC = '$base\tools\protoc\bin\protoc.exe'
`$env:CARGO_TARGET_DIR = '$target'
Set-Location '$wt'
& (Join-Path `$env:USERPROFILE '.cargo\bin\cargo.exe') clean --release -p kaspa-consensus
& (Join-Path `$env:USERPROFILE '.cargo\bin\cargo.exe') build --release --bin kaspad -j 6 *> '$log'
"BUILD_EXIT=`$LASTEXITCODE" | Out-File -Append '$log'
"@
  $bp = Join-Path $patchDir "build-a30-$name.ps1"
  Set-Content -Path $bp -Value $build -Encoding ASCII
  $p = Start-Process powershell -ArgumentList '-NoProfile','-File',$bp -WindowStyle Hidden -PassThru -Wait
  $txt = Get-Content $log -Raw
  if ($txt -notmatch 'BUILD_EXIT=0') { throw "build $name failed; see $log" }
  $exe = Join-Path $target 'release\kaspad.exe'
  $dst = Join-Path $outDir "kaspad-a30-$name.exe"
  Copy-Item $exe $dst -Force
  return $dst
}

$baseExe = Build-One 'base-diag' $false
$v21Exe = Build-One 'v21-diag' $true

function Has-Marker($exe, $marker) {
  $bytes = [IO.File]::ReadAllBytes($exe)
  $text = [Text.Encoding]::ASCII.GetString($bytes)
  return $text.Contains($marker)
}
$checks = [ordered]@{
  base_has_a30proc = Has-Marker $baseExe 'A30PROC seq='
  v21_has_a30proc = Has-Marker $v21Exe 'A30PROC seq='
  base_has_post_sink = Has-Marker $baseExe 'DK post-sink pick:'
  v21_has_post_sink = Has-Marker $v21Exe 'DK post-sink pick:'
}
$manifest = [ordered]@{
  amendment = 'A30'
  built_local = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss zzz')
  source_commit = '9e26640'
  diag_patch_sha256 = (Get-FileHash $diag -Algorithm SHA256).Hash
  v21_patch_sha256 = (Get-FileHash $v21 -Algorithm SHA256).Hash
  kaspad_base_diag_sha256 = (Get-FileHash $baseExe -Algorithm SHA256).Hash
  kaspad_v21_diag_sha256 = (Get-FileHash $v21Exe -Algorithm SHA256).Hash
  marker_checks = $checks
}
$manifestPath = Join-Path $patchDir 'a30-binary-hashes.json'
$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $manifestPath -Encoding UTF8
$manifest | ConvertTo-Json -Depth 4
if (-not ($checks.base_has_a30proc -and $checks.v21_has_a30proc -and $checks.v21_has_post_sink) -or $checks.base_has_post_sink) {
  throw 'Marker check failed: expected A30PROC in both binaries and the post-sink line only in v21-diag.'
}
if ($manifest.kaspad_base_diag_sha256 -eq $manifest.kaspad_v21_diag_sha256) { throw 'The two binaries are identical; build is stale.' }
Write-Output "MANIFEST=$manifestPath"
