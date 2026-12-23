$ErrorActionPreference = "Stop"
if (!$env:GITHUB_ACTIONS) { throw "Use somente o runner descartável" }
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$base = "release/Veloa-Office-$version-x64"
$manifest = Get-Content release/manifest.json -Raw | ConvertFrom-Json
if ($manifest.commit -ne $env:GITHUB_SHA) { throw "SHA do pacote divergente" }
foreach ($file in (Get-ChildItem "$base*.exe")) {
  $digest = (Get-FileHash $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  if ("$digest  $($file.Name)" -notin (Get-Content release/SHA256SUMS.txt)) {
    throw "SHA-256 divergente em $($file.Name)"
  }
}
$installDir = Join-Path $env:RUNNER_TEMP 'Veloa Office'
foreach ($variant in "compacto","offline") {
  $proc = Start-Process -FilePath "$base-$variant.exe" -ArgumentList "/S /D=$installDir" -PassThru
  if (!$proc.WaitForExit(180000)) { throw "NSIS $variant excedeu três minutos" }
  if ($proc.ExitCode) { throw "NSIS $variant retornou $($proc.ExitCode)" }
  $exe = Join-Path $installDir 'veloa-office.exe'
  $bytes = [IO.File]::ReadAllBytes($exe)
  $off = [BitConverter]::ToInt32($bytes,60)
  if ([BitConverter]::ToUInt32($bytes,$off) -ne 0x4550 -or [BitConverter]::ToUInt16($bytes,$off+4) -ne 0x8664) {
    throw "O aplicativo instalado deve ser PE x64"
  }
  if ((Get-FileHash $exe).Hash -ne (Get-FileHash "$base.exe").Hash) {
    throw "NSIS $variant instalou um executável diferente do manifesto"
  }
  Write-Output "NSIS $variant instalado, PE x64 e SHA-256 verificados"
}
pwsh -NoProfile -STA -File ./scripts/smoke-windows.ps1 -Executable "$exe" -ImageRecovery
if ($LASTEXITCODE) { throw "Falha no teste da janela instalada" }
