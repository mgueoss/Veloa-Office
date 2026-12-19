$ErrorActionPreference = "Stop"
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$base = "release/Veloa-Office-$version-x64"
New-Item release -ItemType Directory -Force | Out-Null
$target = "src-tauri/target/release"
foreach ($variant in "compacto","offline") {
    if ($variant -eq "compacto") {
        pnpm run build:windows
    } else {
        # Apenas a instalação do runtime difere. Empacote o mesmo PE.
        pnpm exec tauri bundle --config src-tauri/offline.json --bundles nsis --no-binary-patching
    }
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
