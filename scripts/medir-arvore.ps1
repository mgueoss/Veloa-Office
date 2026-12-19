# Executar em PowerShell 7 com o aplicativo já estabilizado em perfil de teste.
param(
    [Parameter(Mandatory)][int]$RootId,
    [Parameter(Mandatory)][ValidateSet("electron","native")][string]$Edition,
    [Parameter(Mandatory)][ValidateSet("inicio","editor")][string]$Scene,
    [Parameter(Mandatory)][string]$Commit
)
$ErrorActionPreference = "Stop"
$system = Get-CimInstance Win32_ComputerSystem
$cpu = Get-CimInstance Win32_Processor
$os = Get-CimInstance Win32_OperatingSystem
$video = Get-CimInstance Win32_VideoController
$start = Get-Process -Id $RootId
$clock = [Diagnostics.Stopwatch]::StartNew()
$last = @{}
$rows = @()
do {
  $all = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId
  $ids = @($RootId)
  do {
    $next = @($all | Where-Object { $_.ParentProcessId -in $ids -and $_.ProcessId -notin $ids } |
      Select-Object -ExpandProperty ProcessId)
    $ids += $next
  } while ($next.Count)
  $processes = @(Get-Process -Id $ids -ErrorAction SilentlyContinue)
  if ((Get-Process -Id $RootId).StartTime -ne $start.StartTime) { throw "Processo encerrado" }
  $now = $clock.Elapsed.TotalSeconds
  $delta = 0
  $current = @{}
  foreach ($item in $processes) {
    $key = "$($item.Id)-$($item.StartTime.Ticks)"
    $current[$key] = $item.CPU
    if ($last.ContainsKey($key)) { $delta += $item.CPU - $last[$key] }
  }
  $usage = if ($last.Count) { 100 * $delta / (($now-$previous) * $system.NumberOfLogicalProcessors) }
  $rows += [pscustomobject]@{
    seconds = $now
    privateBytes = ($processes | Measure-Object PrivateMemorySize64 -Sum).Sum
    workingSetBytes = ($processes | Measure-Object WorkingSet64 -Sum).Sum
    cpuPercent = $usage
    processes = @($processes | Select-Object Id,ProcessName,PrivateMemorySize64,WorkingSet64,CPU)
  }
  $last = $current
  $previous = $now
  Start-Sleep -Milliseconds 850
} while ($now - $rows[0].seconds -lt 60)
$folder = "release/bench"
New-Item -ItemType Directory -Path $folder -Force | Out-Null
@{
  edition = $Edition
  scene = $Scene
  commit = $Commit
  os = $os.Caption
  build = $os.BuildNumber
  cpu = $cpu.Name
  ramBytes = $system.TotalPhysicalMemory
  gpu = @($video | Select-Object Name,CurrentHorizontalResolution,CurrentVerticalResolution)
  energy = (powercfg /getactivescheme)
  rows = $rows
} | ConvertTo-Json -Depth 6 | Set-Content "$folder/$Edition-$Scene-$([guid]::NewGuid()).json"
