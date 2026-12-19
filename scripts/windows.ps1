$ErrorActionPreference = "Stop"
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$base = "release/Veloa-Office-$version-x64"
New-Item release -ItemType Directory -Force | Out-Null
$target = "src-tauri/target/release"
foreach ($variant in "compacto","offline") {
    $script = if ($variant -eq "compacto") { "build:windows" } else { "build:offline" }
    pnpm run $script
    if ($LASTEXITCODE) { throw "Erro no build $variant" }
    $nsis = @(Get-ChildItem "$target/bundle/nsis/*-setup.exe")
    if ($nsis.Count -ne 1) { throw "Esperado um único instalador" }
    Copy-Item $nsis[0].FullName "$base-$variant.exe"
    if ($variant -eq "compacto") { Copy-Item "$target/veloa-office.exe" "$base.exe" }
}
if ((Get-Item "$base-offline.exe").Length -le (Get-Item "$base-compacto.exe").Length) {
    throw "Runtime offline não detectado pelo tamanho"
}
$files = Get-ChildItem "$base*.exe"
$files | ForEach-Object { "$((Get-FileHash $_.FullName).Hash.ToLowerInvariant())  $($_.Name)" } |
    Set-Content release/SHA256SUMS.txt -Encoding ascii
@{
  commit = (git rev-parse HEAD)
  utc = [datetime]::UtcNow.ToString("o")
  rust = (rustc -V)
  node = (node -v)
  pnpm = (pnpm -v)
  tauri = (pnpm exec tauri --version)
  signature = "Sem assinatura Authenticode"
  files = @($files | Select-Object Name,Length)
} | ConvertTo-Json -Depth 4 | Set-Content release/manifest.json
Get-Content release/SHA256SUMS.txt,release/manifest.json
if (!$env:GITHUB_ACTIONS) { return }
$installDir = Join-Path $env:RUNNER_TEMP 'Veloa Office'
foreach ($variant in "compacto","offline") {
  $proc = Start-Process -FilePath "$base-$variant.exe" -ArgumentList "/S /D=$installDir" -Wait -PassThru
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
