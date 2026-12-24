# Somente em runner Windows descartável. Não enviar teclas a outras aplicações.
param([Parameter(Mandatory)][string]$Executable, [switch]$ImageRecovery)
$ErrorActionPreference = 'Stop'
$database = Join-Path $env:APPDATA 'com.veloalabs.office.native/office.sqlite'
if (!$env:GITHUB_ACTIONS -or (Test-Path $database)) { throw 'Requer perfil de CI vazio' }
Add-Type -AssemblyName System.Windows.Forms,System.Drawing,UIAutomationClient,UIAutomationTypes
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class OfficeWindow {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, int flags);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
'@
[void][OfficeWindow]::SetProcessDPIAware()
$folder = (New-Item -ItemType Directory -Force -Path release/screens).FullName
function Start-OfficeTest {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $script:app = Start-Process -FilePath $Executable -PassThru
    for ($i=0; $i -lt 100; $i++) {
        $app.Refresh()
        if ($app.HasExited) { throw "Processo encerrado com código $($app.ExitCode)" }
        if ($app.MainWindowHandle -ne [IntPtr]::Zero -and (Test-Path $database)) { break }
        Start-Sleep -Milliseconds 250
    }
    $script:window = $app.MainWindowHandle
    if ($window -eq [IntPtr]::Zero -or !(Test-Path $database)) { throw 'Janela ou SQLite ausente' }
    Write-Output "Janela e SQLite em $($timer.ElapsedMilliseconds) ms"
    [void][OfficeWindow]::SetForegroundWindow($window)
    $script:root = [System.Windows.Automation.AutomationElement]::FromHandle($window)
    Start-Sleep -Seconds 2
    Write-Output "Janela $($app.MainWindowTitle) aberta, SQLite disponível"
}
function Save-OfficeScreen([string]$Name) {
    Start-Sleep -Milliseconds 500
    $rect = $root.Current.BoundingRectangle
    $image = [System.Drawing.Bitmap]::new([int]$rect.Width,[int]$rect.Height)
    $g = [System.Drawing.Graphics]::FromImage($image)
    $dc = $g.GetHdc()
    try { $ok = [OfficeWindow]::PrintWindow($window,$dc,2) }
    finally { $g.ReleaseHdc($dc); $g.Dispose() }
    try {
        if (!$ok) { throw 'PrintWindow falhou' }
        $image.Save((Join-Path $folder "$Name.png"),[System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $image.Dispose() }
}
function Get-OfficeControl([string]$Name) {
    $condition = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::NameProperty,$Name)
    if ($Name -eq "Texto alternativo") {
        $edit = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Edit)
        $condition = [System.Windows.Automation.AndCondition]::new($condition,$edit)
    }
    if ($Name -in @('Notas de teste','Amostra legado')) {
        $withIcon = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::NameProperty,"Documento $Name")
        $condition = [System.Windows.Automation.OrCondition]::new($condition,$withIcon)
    }
    for ($i=0;$i -lt 60;$i++) {
        $element = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$condition)
        # WebView2 appends the localized file selection status to this button's name.
        if (!$element -and $Name -eq 'Arquivo de imagem') {
            $buttons = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Button)
            $element = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants,$buttons) |
                Where-Object { $_.Current.Name.StartsWith('Arquivo de imagem: ') } | Select-Object -First 1
        }
        if ($element) { return $element }
        Start-Sleep -Milliseconds 250
    }
    $labels = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants,[System.Windows.Automation.Condition]::TrueCondition) |
       ForEach-Object { $_.Current.Name } | Where-Object { $_ } | Select-Object -First 40
    throw "Controle '$Name' ausente. Janela de teste: $($labels -join ' | ')"
}
function Invoke-OfficeControl([string]$Name) {
    $element = Get-OfficeControl $Name
    $pattern = $null
    while ($element -and !$element.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern,[ref]$pattern) -and !$element.Current.IsKeyboardFocusable) {
        $element = [System.Windows.Automation.TreeWalker]::ControlViewWalker.GetParent($element)
    }
    if (!$element) { throw "Controle inativo: $Name" }
    if ($pattern) {
      $pattern.Invoke()
    } else {
      $element.SetFocus()
      Send-OfficeKeys '{ENTER}'
    }
    Start-Sleep -Milliseconds 450
}
function Open-OfficeNote {
    Invoke-OfficeControl 'Notas de teste'
    # On WebView2 startup Invoke can leave the Home row focused without opening it.
    # Retry only on the exact Home button, never send text to the editor.
    Start-Sleep -Seconds 1
    $button = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Button)
    $row = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants,$button) |
        Where-Object { $_.Current.Name -in @('Notas de teste','Documento Notas de teste') } | Select-Object -First 1
    if ($row) {
        [void][OfficeWindow]::SetForegroundWindow($window)
        $row.SetFocus()
        Start-Sleep -Milliseconds 250
        if ($row.Current.HasKeyboardFocus -and [OfficeWindow]::GetForegroundWindow() -eq $window) {
            [System.Windows.Forms.SendKeys]::SendWait(' ')
        }
    }
    [void](Get-OfficeControl 'Título do documento')
}
function Send-OfficeKeys([string]$Keys) {
    if ([OfficeWindow]::GetForegroundWindow() -ne $window) {
      [void][OfficeWindow]::SetForegroundWindow($window)
      Start-Sleep -Milliseconds 400
    }
    if ([OfficeWindow]::GetForegroundWindow() -ne $window) { throw 'Janela de teste sem foco' }
    [System.Windows.Forms.SendKeys]::SendWait($Keys)
    Start-Sleep -Milliseconds 350
}
function Select-OfficeBackup([string]$Path) {
    Invoke-OfficeControl 'Importar backup'
    Set-OfficeDialogPath (Resolve-Path $Path).Path
}
function Set-OfficeDialogPath([string]$Path, [switch]$WebPicker) {
    $owners = @($app.Id)
    if ($WebPicker) {
        $owners += @(Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" | Where-Object { $_.ParentProcessId -eq $app.Id } | Select-Object -ExpandProperty ProcessId)
    }
    for ($i=0;$i -lt 75;$i++) {
        $handle = [OfficeWindow]::GetForegroundWindow()
        [uint32]$ownerId = 0
        [void][OfficeWindow]::GetWindowThreadProcessId($handle,[ref]$ownerId)
        if ($ownerId -in $owners -and $handle -ne $window) { break }
        Start-Sleep -Milliseconds 200
    }
    if ($ownerId -notin $owners -or $handle -eq $window) { throw 'O seletor não recebeu o foco' }
    $picker = [System.Windows.Automation.AutomationElement]::FromHandle($handle)
    if ($picker.Current.ClassName -ne '#32770') { throw "Diálogo inesperado: $($picker.Current.ClassName)" }
    Start-Sleep -Milliseconds 500
    [System.Windows.Forms.Clipboard]::SetText($Path)
    if ([OfficeWindow]::GetForegroundWindow() -ne $handle) { throw 'Seletor perdeu o foco' }
    foreach ($key in @('^a', '^v', '{ENTER}')) {
        if ([OfficeWindow]::GetForegroundWindow() -ne $handle) { throw 'Seletor perdeu o foco' }
        [System.Windows.Forms.SendKeys]::SendWait($key)
        Start-Sleep -Milliseconds 150
    }
    Start-Sleep -Seconds 1
}
function Test-OfficeProcesses {
    $all = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name
    $ids = @($app.Id)
    do {
        $next = @($all | Where-Object { $_.ParentProcessId -in $ids -and $_.ProcessId -notin $ids } | Select-Object -ExpandProperty ProcessId)
        $ids += $next
    } while ($next.Count)
    $names = @($all | Where-Object { $_.ProcessId -in $ids } | Select-Object -ExpandProperty Name -Unique)
    Write-Output "Processos do produto: $($names -join ', ')"
    if ('msedgewebview2.exe' -notin $names -or ($names -match '^(node|python.*|msedge|firefox|chrome|electron)\.exe$')) { throw 'Processos inesperados' }
    $ports = @(Get-NetTCPConnection -State Listen | Where-Object { $_.OwningProcess -in $ids })
    if ($ports.Count) { throw 'Porta aberta pela árvore do produto' }
}
function Stop-OfficeTest {
    if ($app -and !$app.HasExited) {
        Stop-Process -Id $app.Id -Force
        [void]$app.WaitForExit(10000)
        Start-Sleep -Seconds 2
    }
}
try {
    Start-OfficeTest
    Test-OfficeProcesses
    $second = Start-Process -FilePath $Executable -PassThru
    if (!$second.WaitForExit(10000) -or $second.ExitCode -ne 0 -or $app.HasExited) { throw 'Instância duplicada' }
    Save-OfficeScreen 'inicio'
    Send-OfficeKeys '^k'
    [void](Get-OfficeControl 'Pesquisar arquivos')
    Send-OfficeKeys '^n'
    $title = Get-OfficeControl 'Título do documento'
    $title.SetFocus()
    Send-OfficeKeys '^aNotas de teste'
    Send-OfficeKeys '{ENTER}'
    Send-OfficeKeys 'Persistencia SQLite'
    Send-OfficeKeys '^s'
    Start-Sleep -Seconds 1
    $checks = @()
    if ($ImageRecovery) {
        $pixel = Get-Content 'tests/pixel.json' -Raw | ConvertFrom-Json
        $png = Join-Path $env:RUNNER_TEMP 'writer-fixture.png'
        [IO.File]::WriteAllBytes($png, [Convert]::FromBase64String($pixel.encoded))
        Invoke-OfficeControl 'Imagem'
        (Get-OfficeControl 'Arquivo de imagem').SetFocus()
        Send-OfficeKeys '{ENTER}'
        Set-OfficeDialogPath $png -WebPicker
        (Get-OfficeControl 'Texto alternativo').SetFocus()
        Send-OfficeKeys 'PixelR4'
        Invoke-OfficeControl 'Aplicar'
        [void](Get-OfficeControl 'Salvo neste dispositivo')
        $checks += '--image'
    }
    Save-OfficeScreen 'editor'
    Stop-OfficeTest
    node scripts/check-sqlite.mjs "$database" @checks
    if ($LASTEXITCODE) { throw 'Revisão ausente após encerramento forçado' }
    Start-OfficeTest
    Open-OfficeNote
    if ($ImageRecovery) {
        [void](Get-OfficeControl 'PixelR4')
        Save-OfficeScreen 'reaberto-com-imagem'
        $app.Refresh()
        Write-Output "Reabertura com PNG. Working set do processo principal $($app.WorkingSet64) bytes. CPU $($app.TotalProcessorTime.TotalMilliseconds) ms."
    }
    Invoke-OfficeControl 'Voltar'
    Invoke-OfficeControl 'Preferências'
    Invoke-OfficeControl 'Escuro'
    Invoke-OfficeControl 'Início'
    Save-OfficeScreen 'inicio-escuro'
    Open-OfficeNote
    Save-OfficeScreen 'editor-escuro'
    Invoke-OfficeControl 'Voltar'
    Send-OfficeKeys '^o'
    Set-OfficeDialogPath (Resolve-Path 'tests/externo.docx').Path
    [void](Get-OfficeControl 'Importar cópia')
    Save-OfficeScreen 'docx'
    Invoke-OfficeControl 'Cancelar'
    Invoke-OfficeControl 'Preferências'
    $invalid = Join-Path $env:RUNNER_TEMP 'invalido.json'
    Set-Content -Path $invalid -Value '{' -Encoding ascii
    Select-OfficeBackup $invalid
    [void](Get-OfficeControl 'Arquivo ou operação inválida.')
    Save-OfficeScreen 'erro'
    Select-OfficeBackup 'tests/electron-v1.json'
    [void](Get-OfficeControl 'Substituir tudo')
    Save-OfficeScreen 'importacao'
    Invoke-OfficeControl 'Substituir tudo'
    Start-Sleep -Seconds 1
    Invoke-OfficeControl 'Início'
    Invoke-OfficeControl 'Amostra legado'
    [void](Get-OfficeControl 'Título do documento')
    Save-OfficeScreen 'migrado'
    Invoke-OfficeControl 'Exportar'
    Save-OfficeScreen 'exportar'
    Invoke-OfficeControl 'PDF com texto selecionável (.pdf)'
    $pdf = Join-Path $env:RUNNER_TEMP 'amostra-writer.pdf'
    Set-OfficeDialogPath $pdf
    [void](Get-OfficeControl 'Arquivo salvo.')
    $bytes = [IO.File]::ReadAllBytes($pdf)
    if ([Text.Encoding]::ASCII.GetString($bytes,0,5) -ne '%PDF-') { throw 'PDF inválido' }
    Copy-Item $pdf (Join-Path $folder 'amostra-writer.pdf')
    Write-Output "PDF direto salvo por diálogo, $($bytes.Length) bytes"
    Stop-OfficeTest
    node scripts/check-sqlite.mjs "$database" --migrated
    if ($LASTEXITCODE) { throw 'Falha na migração do Electron' }
    Write-Output 'Instância única, criação, edição, persistência, encerramento forçado, reabertura e tema verificados.'
} catch {
    if ($root -and !$app.HasExited) { Save-OfficeScreen 'diagnostico' }
    throw
} finally { Stop-OfficeTest }
