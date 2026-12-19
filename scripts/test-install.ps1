$ErrorActionPreference = "Stop"
if (!$env:GITHUB_ACTIONS) { throw "Use somente o runner descartável" }
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$base = "release/Veloa-Office-$version-x64"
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
  Write-Output "NSIS $variant instalado, PE x64 verificado"
}
node scripts/smoke-native.mjs "$exe"
if ($LASTEXITCODE) { throw "Falha no aplicativo instalado" }
